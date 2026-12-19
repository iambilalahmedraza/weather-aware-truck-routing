import hashlib
import requests
from django.core.cache import cache

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "WeatherAwareTruckRouting/1.0"
GEOCODE_CACHE_TTL = 60 * 60  # 1 hour


def geocode_location(query):
    """Geocode a place name or address to lat/lng using OpenStreetMap Nominatim."""
    cleaned = (query or "").strip()
    if not cleaned:
        raise ValueError("Location query cannot be empty")

    cache_key = "geocode:" + hashlib.md5(cleaned.lower().encode("utf-8")).hexdigest()
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    response = requests.get(
        NOMINATIM_URL,
        params={"q": cleaned, "format": "json", "limit": 1},
        headers={"User-Agent": USER_AGENT},
        timeout=10,
    )
    response.raise_for_status()
    results = response.json()

    if not results:
        raise ValueError(f"Location not found: {cleaned}")

    top = results[0]
    place = {
        "query": cleaned,
        "display_name": top.get("display_name", cleaned),
        "lat": float(top["lat"]),
        "lng": float(top["lon"]),
    }
    cache.set(cache_key, place, GEOCODE_CACHE_TTL)
    return place
