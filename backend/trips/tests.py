from unittest.mock import patch

from rest_framework.test import APIClient


def _mock_forecast(wind, rain=0.0, snow_cm=0.0):
    return {
        "hourly_units": {"snowfall": "cm", "rain": "inch", "wind_speed_10m": "mp/h"},
        "hourly": {
            "time": [
                "2026-12-18T08:00",
                "2026-12-18T09:00",
                "2026-12-18T10:00",
                "2026-12-18T11:00",
            ],
            "wind_speed_10m": [wind, wind, wind, wind],
            "rain": [rain, rain, rain, rain],
            "snowfall": [snow_cm, snow_cm, snow_cm, snow_cm],
            "temperature_2m": [34.0, 34.0, 34.0, 34.0],
        },
    }


@patch("trips.services.fetch_corridor_heatmap")
@patch("trips.services.fetch_hourly_forecasts")
@patch("trips.services.fetch_routes")
@patch("trips.services.geocode_location")
def test_analyze_trip_end_to_end_ranks_safest_route(
    mock_geocode, mock_routes, mock_weather, mock_heatmap
):
    mock_geocode.side_effect = [
        {"query": "Chicago, IL", "display_name": "Chicago, IL", "lat": 40.0, "lng": -100.0},
        {"query": "Omaha, NE", "display_name": "Omaha, NE", "lat": 41.0, "lng": -100.0},
    ]
    # Route 1 is faster (1.5h) but hits 42 mph wind with 45k lb load -> Severe!
    # Route 2 is slower (2.0h) with 15 mph wind -> Low!
    mock_routes.return_value = [
        {
            "route_id": "route_1",
            "name": "Route 1",
            "distance_miles": 69.1,
            "duration_seconds": 5400.0,
            "coordinates": [[-100.0, 40.0], [-100.0, 41.0]],
        },
        {
            "route_id": "route_2",
            "name": "Route 2",
            "distance_miles": 75.0,
            "duration_seconds": 7200.0,
            "coordinates": [[-100.0, 40.0], [-99.8, 40.5], [-100.0, 41.0]],
        },
    ]

    # Each route sampled at 50 mi -> 3 checkpoints per route (0, 50, ~69/75) = 6 total
    mock_weather.return_value = [
        _mock_forecast(42.0),
        _mock_forecast(42.0),
        _mock_forecast(42.0),
        _mock_forecast(15.0),
        _mock_forecast(15.0),
        _mock_forecast(15.0),
    ]
    mock_heatmap.return_value = {"hours": ["2026-12-18T08:00:00+00:00"], "points": []}

    client = APIClient()
    response = client.post(
        "/api/trips/analyze/",
        {
            "origin": "Chicago, IL",
            "destination": "Omaha, NE",
            "departure_time": "2026-12-18T08:00:00Z",
            "load_weight_lbs": 45000,
            "interval_miles": 50,
        },
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["recommendation"]["recommended_route_id"] == "route_2"
    assert body["routes"][0]["route_id"] == "route_2"
    assert body["routes"][0]["is_recommended"] is True
    assert body["routes"][1]["route_id"] == "route_1"
    assert body["routes"][1]["risk_summary"]["overall_risk"] == "severe"
    assert len(body["routes"][0]["segments"]) == len(body["routes"][0]["checkpoints"])
