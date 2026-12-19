import requests
from django.conf import settings

METERS_PER_MILE = 1609.344


def fetch_routes(origin, destination):
    """Fetch up to 3 genuine alternative routes from OSRMRoute.

    Never fabricates extra routes if the API returns fewer than 3.
    """
    api_key = settings.OSRMROUTE_API_KEY
    if not api_key:
        raise RuntimeError("OSRMROUTE_API_KEY is not configured in backend/.env")

    coords_part = f"{origin['lng']},{origin['lat']};{destination['lng']},{destination['lat']}"
    url = f"{settings.OSRMROUTE_BASE_URL}/driving/{coords_part}"

    def _call(alternatives_param, timeout_s):
        return requests.get(
            url,
            params={
                "overview": "full",
                "geometries": "geojson",
                "alternatives": alternatives_param,
            },
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=timeout_s,
        )

    try:
        response = _call("3", 30)
    except requests.Timeout:
        # Very long cross-border corridors can time out computing 3 alternatives;
        # retry once for the primary real route rather than failing outright.
        response = _call("false", 35)

    if response.status_code in (400, 422):
        raise ValueError(
            "No drivable truck route found between these locations. "
            "Make sure both origin and destination are connected by road."
        )

    response.raise_for_status()
    payload = response.json()

    if payload.get("code") != "Ok" or not payload.get("routes"):
        message = payload.get("message") or "No routes returned by routing provider"
        raise ValueError(message)

    routes = []
    for idx, raw in enumerate(payload["routes"][:3], start=1):
        geometry = raw.get("geometry") or {}
        coordinates = geometry.get("coordinates") or []
        if len(coordinates) < 2:
            continue

        distance_miles = round(raw["distance"] / METERS_PER_MILE, 2)
        duration_seconds = round(float(raw["duration"]), 1)

        routes.append(
            {
                "route_id": f"route_{idx}",
                "name": f"Route {idx}",
                "distance_miles": distance_miles,
                "duration_seconds": duration_seconds,
                "coordinates": coordinates,
            }
        )

    if not routes:
        raise ValueError("Routing provider returned no valid route geometries")

    return routes
