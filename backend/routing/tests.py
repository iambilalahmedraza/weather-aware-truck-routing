from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import pytest
from rest_framework.test import APIClient

from routing.geocoding import geocode_location
from routing.osrm_client import fetch_routes
from routing.sampler import haversine_miles, sample_route_checkpoints


def test_haversine_known_distance():
    # ~1 degree of latitude is ~69.09 miles
    dist = haversine_miles(40.0, -100.0, 41.0, -100.0)
    assert dist == pytest.approx(69.09, abs=0.2)


def test_sample_checkpoints_25_mile_interval_and_etas():
    # Straight north line of ~138.18 miles (2 degrees latitude)
    coords = [[-100.0, 40.0], [-100.0, 41.0], [-100.0, 42.0]]
    departure = datetime(2026, 12, 18, 8, 0, tzinfo=timezone.utc)
    duration_seconds = 7200  # 2 hours

    cps = sample_route_checkpoints(coords, duration_seconds, departure, interval_miles=25)

    assert cps[0]["distance_miles"] == 0.0
    assert cps[0]["eta_iso"] == "2026-12-18T08:00:00+00:00"
    assert cps[1]["distance_miles"] == 25.0
    assert cps[2]["distance_miles"] == 50.0
    assert cps[-1]["distance_miles"] == pytest.approx(138.18, abs=0.3)
    assert cps[-1]["eta_iso"] == "2026-12-18T10:00:00+00:00"

    # Midpoint at 50% distance should be ~1 hour after departure
    mid_eta = datetime.fromisoformat(cps[3]["eta_iso"])  # 75 mi is just past halfway
    assert mid_eta > datetime(2026, 12, 18, 9, 0, tzinfo=timezone.utc)


@pytest.mark.parametrize("interval", [10, 25, 50])
def test_sample_checkpoints_supports_10_25_50(interval):
    coords = [[-100.0, 40.0], [-100.0, 41.0]]  # ~69.1 mi
    departure = datetime(2026, 12, 18, 8, 0, tzinfo=timezone.utc)
    cps = sample_route_checkpoints(coords, 3600, departure, interval_miles=interval)
    assert cps[0]["distance_miles"] == 0.0
    assert cps[-1]["distance_miles"] == pytest.approx(69.09, abs=0.2)
    assert len(cps) >= 3


def test_sample_checkpoints_rejects_invalid_interval():
    coords = [[-100.0, 40.0], [-100.0, 41.0]]
    departure = datetime(2026, 12, 18, 8, 0, tzinfo=timezone.utc)
    with pytest.raises(ValueError):
        sample_route_checkpoints(coords, 3600, departure, interval_miles=15)


@patch("routing.osrm_client.requests.get")
def test_fetch_routes_parses_alternatives_and_never_fabricates(mock_get, settings):
    settings.OSRMROUTE_API_KEY = "test-key"
    mock_resp = MagicMock()
    mock_resp.json.return_value = {
        "code": "Ok",
        "routes": [
            {
                "distance": 160934.4,  # 100 mi
                "duration": 5400,
                "geometry": {"coordinates": [[-87.6, 41.8], [-86.1, 39.7]]},
            },
            {
                "distance": 177027.84,  # 110 mi
                "duration": 6000,
                "geometry": {"coordinates": [[-87.6, 41.8], [-86.5, 40.5], [-86.1, 39.7]]},
            },
        ],
    }
    mock_get.return_value = mock_resp

    routes = fetch_routes({"lat": 41.8, "lng": -87.6}, {"lat": 39.7, "lng": -86.1})

    # Only 2 returned by provider -> never fabricate a 3rd
    assert len(routes) == 2
    assert routes[0]["distance_miles"] == 100.0
    assert routes[1]["distance_miles"] == 110.0

    # Verify Bearer auth header and alternatives=3 param
    _, kwargs = mock_get.call_args
    assert kwargs["headers"]["Authorization"] == "Bearer test-key"
    assert kwargs["params"]["alternatives"] == "3"


def test_fetch_routes_requires_api_key(settings):
    settings.OSRMROUTE_API_KEY = ""
    with pytest.raises(RuntimeError, match="OSRMROUTE_API_KEY"):
        fetch_routes({"lat": 41.8, "lng": -87.6}, {"lat": 39.7, "lng": -86.1})


@patch("routing.geocoding.requests.get")
def test_geocode_location_success_and_not_found(mock_get):
    ok_resp = MagicMock()
    ok_resp.json.return_value = [
        {"lat": "41.8781", "lon": "-87.6298", "display_name": "Chicago, IL, USA"}
    ]
    mock_get.return_value = ok_resp

    place = geocode_location("Chicago, IL")
    assert place["lat"] == pytest.approx(41.8781)
    assert place["lng"] == pytest.approx(-87.6298)

    empty_resp = MagicMock()
    empty_resp.json.return_value = []
    mock_get.return_value = empty_resp
    with pytest.raises(ValueError, match="Location not found"):
        geocode_location("NowhereXYZ123")


@patch("routing.views.fetch_routes")
@patch("routing.views.geocode_location")
def test_generate_routes_endpoint(mock_geocode, mock_fetch):
    mock_geocode.side_effect = [
        {"query": "Chicago, IL", "display_name": "Chicago, IL", "lat": 41.8, "lng": -87.6},
        {"query": "Indianapolis, IN", "display_name": "Indianapolis, IN", "lat": 39.7, "lng": -86.1},
    ]
    mock_fetch.return_value = [
        {
            "route_id": "route_1",
            "name": "Route 1",
            "distance_miles": 180.0,
            "duration_seconds": 10800.0,
            "coordinates": [[-87.6, 41.8], [-86.8, 40.7], [-86.1, 39.7]],
        }
    ]

    client = APIClient()
    response = client.post(
        "/api/routes/generate/",
        {
            "origin": "Chicago, IL",
            "destination": "Indianapolis, IN",
            "departure_time": "2026-12-18T08:00:00Z",
            "interval_miles": 25,
        },
        format="json",
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["route_count"] == 1
    assert len(payload["routes"][0]["checkpoints"]) >= 3
    assert payload["routes"][0]["checkpoints"][0]["distance_miles"] == 0.0
