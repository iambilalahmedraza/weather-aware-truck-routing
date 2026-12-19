import pytest
from rest_framework.test import APIClient

from risk_engine.calculator import (
    calculate_checkpoint_risk,
    calculate_route_summary,
    get_checkpoint_mile_weights,
)
from risk_engine.rules import (
    get_base_wind_risk,
    get_rain_risk,
    get_snow_risk,
    get_wind_risk,
)


@pytest.mark.parametrize(
    ("wind_mph", "expected"),
    [
        (0.0, "low"),
        (24.9, "low"),
        (25.0, "moderate"),
        (34.0, "moderate"),
        (34.9, "moderate"),
        (35.0, "high"),
        (44.0, "high"),
        (44.9, "high"),
        (45.0, "severe"),
        (54.0, "severe"),
        (54.9, "severe"),
        (55.0, "no_travel"),
        (70.0, "no_travel"),
        (None, "unknown"),
    ],
)
def test_base_wind_thresholds(wind_mph, expected):
    assert get_base_wind_risk(wind_mph) == expected


@pytest.mark.parametrize(
    ("rain_in_hr", "expected"),
    [
        (0.0, "low"),
        (0.09, "low"),
        (0.10, "moderate"),
        (0.25, "moderate"),
        (0.26, "high"),
        (0.50, "high"),
        (0.60, "severe"),
        (1.00, "severe"),
        (1.01, "no_travel"),
        (None, "unknown"),
    ],
)
def test_rain_thresholds(rain_in_hr, expected):
    assert get_rain_risk(rain_in_hr) == expected


@pytest.mark.parametrize(
    ("snow_in_hr", "expected"),
    [
        (0.0, "low"),
        (0.49, "low"),
        (0.5, "moderate"),
        (1.0, "moderate"),
        (1.1, "high"),
        (2.0, "high"),
        (2.1, "severe"),
        (3.0, "severe"),
        (3.1, "no_travel"),
        (None, "unknown"),
    ],
)
def test_snow_thresholds(snow_in_hr, expected):
    assert get_snow_risk(snow_in_hr) == expected


def test_load_wind_rules():
    # Wind >= 55 -> No Travel for any load
    assert get_wind_risk(55.0, 0)[0] == "no_travel"
    assert get_wind_risk(60.0, 80_000)[0] == "no_travel"

    # Wind 45-54 + >30,000 lb -> No Travel; exact 30,000 stays Severe
    assert get_wind_risk(45.0, 31_000)[0] == "no_travel"
    assert get_wind_risk(45.0, 30_000)[0] == "severe"

    # Wind 35-44 + >40,000 lb -> Severe; exact 40,000 stays High
    assert get_wind_risk(42.0, 45_000)[0] == "severe"
    assert get_wind_risk(42.0, 40_000)[0] == "high"


def test_required_assessment_cases():
    assert calculate_checkpoint_risk(55.0, 0.0, 0.0, 10_000)["risk_level"] == "no_travel"
    assert calculate_checkpoint_risk(45.0, 0.0, 0.0, 31_000)["risk_level"] == "no_travel"

    wind_escalated = calculate_checkpoint_risk(42.0, 0.05, 0.0, 45_000)
    assert wind_escalated["risk_level"] == "severe"
    assert wind_escalated["breakdown"]["wind_base"] == "high"
    assert wind_escalated["dominant_factors"] == ["wind"]

    rain_severe = calculate_checkpoint_risk(10.0, 0.60, 0.0, 20_000)
    assert rain_severe["risk_level"] == "severe"
    assert rain_severe["dominant_factors"] == ["rain"]

    snow_no_travel = calculate_checkpoint_risk(10.0, 0.0, 3.1, 20_000)
    assert snow_no_travel["risk_level"] == "no_travel"
    assert snow_no_travel["dominant_factors"] == ["snow"]


def test_combined_conditions_uses_highest_risk():
    result = calculate_checkpoint_risk(15.0, 0.60, 0.8, 20_000)
    assert result["risk_level"] == "severe"
    assert result["dominant_factors"] == ["rain"]


def test_missing_weather_flagged_explicitly():
    missing = calculate_checkpoint_risk(None, None, None, 25_000)
    assert missing["risk_level"] == "unknown"
    assert missing["risk_score"] is None
    assert missing["weather_missing"] is True
    assert missing["missing_fields"] == ["wind_mph", "rain_in_hr", "snow_in_hr"]

    partial = calculate_checkpoint_risk(30.0, None, 0.0, 25_000)
    assert partial["risk_level"] == "moderate"
    assert partial["weather_missing"] is False
    assert partial["missing_fields"] == ["rain_in_hr"]


def test_route_summary_distance_weighted_miles_and_score():
    weights = get_checkpoint_mile_weights([0.0, 25.0, 50.0, 75.0, 100.0])
    assert weights == [12.5, 25.0, 25.0, 25.0, 12.5]

    low = calculate_checkpoint_risk(10.0, 0.0, 0.0, 20_000)
    high = calculate_checkpoint_risk(36.0, 0.0, 0.0, 20_000)
    severe = calculate_checkpoint_risk(42.0, 0.0, 0.0, 45_000)

    summary = calculate_route_summary(
        [
            {"distance_miles": 0.0, **low},
            {"distance_miles": 25.0, **high},
            {"distance_miles": 50.0, **severe},
            {"distance_miles": 75.0, **low},
            {"distance_miles": 100.0, **low},
        ]
    )
    assert summary["total_miles"] == 100.0
    assert summary["severe_miles"] == 25.0
    assert summary["high_miles"] == 25.0
    assert summary["low_miles"] == 50.0
    assert summary["has_no_travel"] is False
    assert summary["overall_risk"] == "severe"
    assert summary["average_risk_score"] == pytest.approx(1.25)


def test_risk_calculate_endpoint():
    client = APIClient()
    response = client.post(
        "/api/risk/calculate/",
        {
            "load_weight_lbs": 45000,
            "checkpoints": [
                {"distance_miles": 0, "wind_mph": 15, "rain_in_hr": 0, "snow_in_hr": 0},
                {"distance_miles": 25, "wind_mph": 42, "rain_in_hr": 0.05, "snow_in_hr": 0},
                {"distance_miles": 50, "wind_mph": 15, "rain_in_hr": 0, "snow_in_hr": 0},
            ],
        },
        format="json",
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["checkpoints"][1]["risk_level"] == "severe"
    assert payload["summary"]["severe_miles"] == 25.0
    assert payload["summary"]["overall_risk"] == "severe"
