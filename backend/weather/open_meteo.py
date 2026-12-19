from datetime import datetime, timedelta, timezone
import hashlib
import math
import time
import requests
from django.core.cache import cache

from risk_engine.calculator import calculate_checkpoint_risk

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
BATCH_SIZE = 50
CM_PER_INCH = 2.54
WEATHER_CACHE_TTL = 60 * 30  # 30 minutes


def _to_utc(dt):
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _seconds_until_rate_limit_reset(response):
    """How long to wait after a 429, capped at 60s so the web worker does not time out."""
    retry_after = response.headers.get("Retry-After", "")
    if retry_after.isdigit():
        return min(int(retry_after), 60)
    reset_at = response.headers.get("X-RateLimit-Reset", "")
    if reset_at.isdigit():
        return min(max(int(reset_at) - int(time.time()), 1), 60)
    return 15


def _fetch_batch(points, start_date, end_date):
    """Fetch hourly weather for up to 50 (lat, lng) points in one Open-Meteo request."""
    lats = ",".join(f"{p['lat']:.4f}" for p in points)
    lngs = ",".join(f"{p['lng']:.4f}" for p in points)

    raw_key = f"{lats}|{lngs}|{start_date}|{end_date}"
    cache_key = "weather:" + hashlib.md5(raw_key.encode("utf-8")).hexdigest()
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    params = {
        "latitude": lats,
        "longitude": lngs,
        "hourly": "wind_speed_10m,rain,snowfall,temperature_2m",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "temperature_unit": "fahrenheit",
        "timezone": "UTC",
        "start_date": start_date,
        "end_date": end_date,
    }

    response = requests.get(OPEN_METEO_URL, params=params, timeout=20)
    if response.status_code == 429:
        # Open-Meteo limits are per minute, so wait for the window to reset (max 60s) and retry once.
        time.sleep(_seconds_until_rate_limit_reset(response))
        response = requests.get(OPEN_METEO_URL, params=params, timeout=20)

    response.raise_for_status()
    data = response.json()

    # Open-Meteo returns a dict for 1 point and a list of dicts for multiple points.
    result = [data] if isinstance(data, dict) else data
    cache.set(cache_key, result, WEATHER_CACHE_TTL)
    return result


def fetch_hourly_forecasts(points, start_dt, end_dt):
    """Batch-fetch Open-Meteo hourly forecasts for a list of {'lat', 'lng'} dicts."""
    if not points:
        return []

    start_utc = _to_utc(start_dt)
    end_utc = _to_utc(end_dt)
    start_date = start_utc.strftime("%Y-%m-%d")
    end_date = end_utc.strftime("%Y-%m-%d")

    results = []
    for i in range(0, len(points), BATCH_SIZE):
        chunk = points[i : i + BATCH_SIZE]
        results.extend(_fetch_batch(chunk, start_date, end_date))
    return results


def _convert_snowfall_to_inches(value, unit):
    if value is None:
        return None
    # Open-Meteo returns snowfall in cm even when precipitation_unit=inch.
    if (unit or "").lower() == "cm":
        return round(value / CM_PER_INCH, 3)
    return round(value, 3)


def pick_weather_at_time(forecast_payload, target_dt):
    """Extract nearest hourly weather sample to target_dt (UTC).

    Returns explicit None fields if target_dt is outside the forecast window
    or data is missing — never fabricates zeros.
    """
    hourly = (forecast_payload or {}).get("hourly") or {}
    units = (forecast_payload or {}).get("hourly_units") or {}
    times = hourly.get("time") or []

    if not times:
        return {
            "wind_mph": None,
            "rain_in_hr": None,
            "snow_in_hr": None,
            "temperature_f": None,
            "forecast_time_iso": None,
        }

    target_utc = _to_utc(target_dt)
    # Round to nearest whole hour for matching Open-Meteo's hourly timestamps.
    rounded = target_utc.replace(minute=0, second=0, microsecond=0)
    if target_utc.minute >= 30:
        rounded += timedelta(hours=1)
    target_key = rounded.strftime("%Y-%m-%dT%H:%M")

    try:
        idx = times.index(target_key)
    except ValueError:
        return {
            "wind_mph": None,
            "rain_in_hr": None,
            "snow_in_hr": None,
            "temperature_f": None,
            "forecast_time_iso": None,
        }

    def _at(key):
        arr = hourly.get(key) or []
        return arr[idx] if idx < len(arr) else None

    wind = _at("wind_speed_10m")
    rain = _at("rain")
    snow = _convert_snowfall_to_inches(_at("snowfall"), units.get("snowfall", "cm"))
    temp = _at("temperature_2m")

    return {
        "wind_mph": round(wind, 1) if wind is not None else None,
        "rain_in_hr": round(rain, 3) if rain is not None else None,
        "snow_in_hr": snow,
        "temperature_f": round(temp, 1) if temp is not None else None,
        "forecast_time_iso": f"{times[idx]}:00+00:00",
    }


def _point_near_any_route(lat, lng, sampled_route_pts, max_deg_sq):
    for r_lng, r_lat in sampled_route_pts:
        dlat = lat - r_lat
        dlng = lng - r_lng
        if (dlat * dlat + dlng * dlng) <= max_deg_sq:
            return True
    return False


def build_corridor_grid_points(routes, target_points=48):
    """Generate lat/lng points forming a corridor band around all candidate routes."""
    all_coords = []
    for route in routes:
        coords = route.get("coordinates") or []
        step = max(1, len(coords) // 40)
        all_coords.extend(coords[::step])
        if coords:
            all_coords.append(coords[-1])

    if not all_coords:
        return []

    lngs = [c[0] for c in all_coords]
    lats = [c[1] for c in all_coords]
    min_lat, max_lat = min(lats), max(lats)
    min_lng, max_lng = min(lngs), max(lngs)

    lat_span = max(max_lat - min_lat, 0.4)
    lng_span = max(max_lng - min_lng, 0.4)
    pad_lat = lat_span * 0.15
    pad_lng = lng_span * 0.15

    min_lat -= pad_lat
    max_lat += pad_lat
    min_lng -= pad_lng
    max_lng += pad_lng

    # Build a roughly square grid and keep points near the route corridor.
    rows = max(5, int(math.sqrt(target_points * 1.8)))
    cols = max(5, int(math.sqrt(target_points * 1.8)))
    corridor_radius_deg = max(lat_span, lng_span) * 0.22
    max_deg_sq = corridor_radius_deg * corridor_radius_deg

    grid = []
    for r in range(rows):
        lat = min_lat + (max_lat - min_lat) * (r / max(rows - 1, 1))
        for c in range(cols):
            lng = min_lng + (max_lng - min_lng) * (c / max(cols - 1, 1))
            if _point_near_any_route(lat, lng, all_coords, max_deg_sq):
                grid.append({"lat": round(lat, 4), "lng": round(lng, 4)})

    if len(grid) > target_points:
        stride = max(1, len(grid) // target_points)
        grid = grid[::stride][:target_points]

    return grid


def fetch_corridor_heatmap(routes, departure_dt, load_weight_lbs, hours=48):
    """Fetch 0..48h hourly weather grid along the trip corridor for smooth client scrubbing."""
    grid_points = build_corridor_grid_points(routes)
    if not grid_points:
        return {"hours": [], "points": []}

    start_utc = _to_utc(departure_dt).replace(minute=0, second=0, microsecond=0)
    end_utc = start_utc + timedelta(hours=hours)
    forecasts = fetch_hourly_forecasts(grid_points, start_utc, end_utc)

    hour_timestamps = [
        (start_utc + timedelta(hours=h)).isoformat() for h in range(hours + 1)
    ]

    points_out = []
    for pt, payload in zip(grid_points, forecasts):
        hourly_values = []
        for h in range(hours + 1):
            t = start_utc + timedelta(hours=h)
            w = pick_weather_at_time(payload, t)
            risk = calculate_checkpoint_risk(
                wind_mph=w["wind_mph"],
                rain_in_hr=w["rain_in_hr"],
                snow_in_hr=w["snow_in_hr"],
                load_weight_lbs=load_weight_lbs,
            )
            hourly_values.append(
                {
                    "wind_mph": w["wind_mph"],
                    "rain_in_hr": w["rain_in_hr"],
                    "snow_in_hr": w["snow_in_hr"],
                    "risk_score": risk["risk_score"],
                    "risk_level": risk["risk_level"],
                }
            )
        points_out.append(
            {
                "lat": pt["lat"],
                "lng": pt["lng"],
                "hourly": hourly_values,
            }
        )

    return {
        "hours": hour_timestamps,
        "points": points_out,
    }
