from datetime import datetime

from recommendations.ranking import rank_routes
from risk_engine.calculator import calculate_checkpoint_risk, calculate_route_summary
from routing.geocoding import geocode_location
from routing.osrm_client import fetch_routes
from routing.sampler import haversine_miles, sample_route_checkpoints
from weather.open_meteo import (
    fetch_corridor_heatmap,
    fetch_hourly_forecasts,
    pick_weather_at_time,
)


def _interpolate_point_at_distance(coordinates, cumulative, target_miles):
    if target_miles <= 0:
        return coordinates[0]
    if target_miles >= cumulative[-1]:
        return coordinates[-1]

    for i in range(len(cumulative) - 1):
        if cumulative[i + 1] >= target_miles:
            seg_len = cumulative[i + 1] - cumulative[i]
            ratio = (target_miles - cumulative[i]) / seg_len if seg_len > 0 else 0.0
            lng1, lat1 = coordinates[i]
            lng2, lat2 = coordinates[i + 1]
            return [
                round(lng1 + (lng2 - lng1) * ratio, 6),
                round(lat1 + (lat2 - lat1) * ratio, 6),
            ]
    return coordinates[-1]


def build_risk_segments(coordinates, checkpoints):
    """Slice route polyline into colored segments matching each checkpoint's Voronoi span."""
    if len(coordinates) < 2 or not checkpoints:
        return []

    cumulative = [0.0]
    for i in range(1, len(coordinates)):
        lng1, lat1 = coordinates[i - 1]
        lng2, lat2 = coordinates[i]
        cumulative.append(cumulative[-1] + haversine_miles(lat1, lng1, lat2, lng2))

    total = cumulative[-1]
    distances = [cp["distance_miles"] for cp in checkpoints]
    segments = []

    for idx, cp in enumerate(checkpoints):
        start_d = (distances[idx - 1] + distances[idx]) / 2.0 if idx > 0 else 0.0
        end_d = (
            (distances[idx] + distances[idx + 1]) / 2.0
            if idx < len(checkpoints) - 1
            else total
        )
        if end_d <= start_d:
            continue

        seg_coords = [_interpolate_point_at_distance(coordinates, cumulative, start_d)]
        for pt_idx, d in enumerate(cumulative):
            if start_d < d < end_d:
                seg_coords.append(coordinates[pt_idx])
        seg_coords.append(_interpolate_point_at_distance(coordinates, cumulative, end_d))

        segments.append(
            {
                "checkpoint_index": cp["index"],
                "risk_level": cp["risk_level"],
                "risk_color": cp["risk_color"],
                "coordinates": seg_coords,
            }
        )

    return segments


def analyze_trip(
    origin_query,
    destination_query,
    departure_dt,
    load_weight_lbs,
    interval_miles=25,
):
    """Orchestrate geocoding, routing, checkpoint weather, risk, ranking, and 0-48h heatmap."""
    origin = geocode_location(origin_query)
    destination = geocode_location(destination_query)
    routes = fetch_routes(origin, destination)

    all_checkpoints = []
    for route in routes:
        cps = sample_route_checkpoints(
            coordinates=route["coordinates"],
            duration_seconds=route["duration_seconds"],
            departure_dt=departure_dt,
            interval_miles=interval_miles,
        )
        route["checkpoints"] = cps
        all_checkpoints.extend(cps)

    etas = [datetime.fromisoformat(cp["eta_iso"]) for cp in all_checkpoints]
    forecasts = fetch_hourly_forecasts(all_checkpoints, min(etas), max(etas))

    # Attach weather + risk to each checkpoint in order.
    cursor = 0
    for route in routes:
        evaluated_cps = []
        for cp in route["checkpoints"]:
            payload = forecasts[cursor] if cursor < len(forecasts) else None
            cursor += 1
            eta_dt = datetime.fromisoformat(cp["eta_iso"])
            weather = pick_weather_at_time(payload, eta_dt)
            risk = calculate_checkpoint_risk(
                wind_mph=weather["wind_mph"],
                rain_in_hr=weather["rain_in_hr"],
                snow_in_hr=weather["snow_in_hr"],
                load_weight_lbs=load_weight_lbs,
            )
            evaluated_cps.append(
                {
                    **cp,
                    "weather": weather,
                    **risk,
                }
            )

        route["checkpoints"] = evaluated_cps
        route["risk_summary"] = calculate_route_summary(evaluated_cps)
        route["segments"] = build_risk_segments(route["coordinates"], evaluated_cps)

    ranking = rank_routes(routes)
    heatmap = fetch_corridor_heatmap(
        routes=routes,
        departure_dt=departure_dt,
        load_weight_lbs=load_weight_lbs,
        hours=48,
    )

    return {
        "trip": {
            "origin": origin,
            "destination": destination,
            "departure_time": departure_dt.isoformat(),
            "load_weight_lbs": load_weight_lbs,
            "interval_miles": interval_miles,
            "route_count": len(routes),
        },
        "recommendation": {
            "recommended_route_id": ranking["recommended_route_id"],
            "all_routes_unsafe": ranking["all_routes_unsafe"],
            "warning": ranking["warning"],
        },
        "routes": ranking["ranked_routes"],
        "heatmap": heatmap,
    }
