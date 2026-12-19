import math
from datetime import timedelta

EARTH_RADIUS_MILES = 3958.7613
ALLOWED_INTERVALS = (10, 25, 50)


def haversine_miles(lat1, lng1, lat2, lng2):
    """Great-circle distance between two lat/lng points in miles."""
    lat1_r, lng1_r = math.radians(lat1), math.radians(lng1)
    lat2_r, lng2_r = math.radians(lat2), math.radians(lng2)

    dlat = lat2_r - lat1_r
    dlng = lng2_r - lng1_r

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlng / 2) ** 2
    )
    return 2 * EARTH_RADIUS_MILES * math.asin(math.sqrt(a))


def sample_route_checkpoints(coordinates, duration_seconds, departure_dt, interval_miles=25):
    """Sample [lng, lat] route polyline every 10/25/50 miles with proportional ETAs.

    Always includes origin (0 mi) and destination (total distance).
    """
    if interval_miles not in ALLOWED_INTERVALS:
        raise ValueError(f"interval_miles must be one of {ALLOWED_INTERVALS}")
    if not coordinates or len(coordinates) < 2:
        raise ValueError("Route must contain at least 2 coordinates")

    cumulative = [0.0]
    for i in range(1, len(coordinates)):
        prev_lng, prev_lat = coordinates[i - 1]
        curr_lng, curr_lat = coordinates[i]
        step = haversine_miles(prev_lat, prev_lng, curr_lat, curr_lng)
        cumulative.append(cumulative[-1] + step)

    total_miles = cumulative[-1]

    targets = [0.0]
    dist = float(interval_miles)
    while dist < total_miles - 0.05:
        targets.append(dist)
        dist += interval_miles
    if total_miles > 0:
        targets.append(total_miles)

    checkpoints = []
    seg_idx = 0

    for cp_index, target in enumerate(targets):
        while seg_idx < len(cumulative) - 2 and cumulative[seg_idx + 1] < target:
            seg_idx += 1

        seg_start = cumulative[seg_idx]
        seg_end = cumulative[seg_idx + 1]
        seg_len = seg_end - seg_start

        start_lng, start_lat = coordinates[seg_idx]
        end_lng, end_lat = coordinates[seg_idx + 1]

        if seg_len > 0:
            ratio = max(0.0, min(1.0, (target - seg_start) / seg_len))
        else:
            ratio = 0.0

        lng = start_lng + (end_lng - start_lng) * ratio
        lat = start_lat + (end_lat - start_lat) * ratio

        progress = (target / total_miles) if total_miles > 0 else 0.0
        eta = departure_dt + timedelta(seconds=duration_seconds * progress)

        checkpoints.append(
            {
                "index": cp_index,
                "distance_miles": round(target, 2),
                "lat": round(lat, 6),
                "lng": round(lng, 6),
                "eta_iso": eta.isoformat(),
            }
        )

    return checkpoints
