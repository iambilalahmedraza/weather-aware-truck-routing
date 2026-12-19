from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import pytest
from rest_framework.test import APIClient

from weather.open_meteo import (
    build_corridor_grid_points,
    fetch_hourly_forecasts,
    pick_weather_at_time,
)


def test_pick_weather_at_time_converts_snow_cm_to_inches():
    payload = {
        "hourly_units": {"snowfall": "cm", "rain": "inch", "wind_speed_10m": "mp/h"},
        "hourly": {
            "time": ["2026-12-18T08:00", "2026-12-18T09:00"],
            "wind_speed_10m": [20.4, 42.6],
            "rain": [0.05, 0.3],
            "snowfall": [0.0, 5.08],  # 5.08 cm == 2.0 inches
            "temperature_2m": [32.1, 29.8],
        },
    }
    # 08:40 rounds to 09:00
    target = datetime(2026, 12, 18, 8, 40, tzinfo=timezone.utc)
    weather = pick_weather_at_time(payload, target)

    assert weather["wind_mph"] == 42.6
    assert weather["rain_in_hr"] == 0.3
    assert weather["snow_in_hr"] == pytest.approx(2.0, abs=0.01)
    assert weather["temperature_f"] == 29.8
    assert weather["forecast_time_iso"] == "2026-12-18T09:00:00+00:00"


def test_pick_weather_out_of_range_returns_explicit_nones():
    payload = {
        "hourly": {
            "time": ["2026-12-18T08:00"],
            "wind_speed_10m": [15.0],
            "rain": [0.0],
            "snowfall": [0.0],
            "temperature_2m": [40.0],
        }
    }
    far_future = datetime(2027, 1, 1, 12, 0, tzinfo=timezone.utc)
    weather = pick_weather_at_time(payload, far_future)

    assert weather["wind_mph"] is None
    assert weather["rain_in_hr"] is None
    assert weather["snow_in_hr"] is None
    assert weather["forecast_time_iso"] is None


@patch("weather.open_meteo.requests.get")
def test_fetch_hourly_forecasts_wraps_single_point_dict_in_list(mock_get):
    mock_resp = MagicMock()
    mock_resp.json.return_value = {"hourly": {"time": ["2026-12-18T08:00"]}}
    mock_get.return_value = mock_resp

    dt = datetime(2026, 12, 18, 8, 0, tzinfo=timezone.utc)
    result = fetch_hourly_forecasts([{"lat": 41.8, "lng": -87.6}], dt, dt)

    assert isinstance(result, list)
    assert len(result) == 1


def test_build_corridor_grid_points_bounds_and_cap():
    routes = [
        {"coordinates": [[-87.6, 41.8], [-86.8, 40.7], [-86.1, 39.7]]},
    ]
    pts = build_corridor_grid_points(routes, target_points=40)
    assert 5 <= len(pts) <= 40
    for pt in pts:
        assert "lat" in pt and "lng" in pt


@patch("weather.views.fetch_hourly_forecasts")
def test_checkpoint_weather_endpoint(mock_fetch):
    mock_fetch.return_value = [
        {
            "hourly_units": {"snowfall": "cm"},
            "hourly": {
                "time": ["2026-12-18T08:00"],
                "wind_speed_10m": [38.0],
                "rain": [0.12],
                "snowfall": [0.0],
                "temperature_2m": [35.0],
            },
        }
    ]
    client = APIClient()
    response = client.post(
        "/api/weather/checkpoints/",
        {
            "checkpoints": [
                {"lat": 41.8, "lng": -87.6, "eta_iso": "2026-12-18T08:10:00Z"}
            ]
        },
        format="json",
    )
    assert response.status_code == 200
    cp = response.json()["checkpoints"][0]
    assert cp["weather"]["wind_mph"] == 38.0
    assert cp["weather"]["rain_in_hr"] == 0.12
