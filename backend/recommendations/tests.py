from rest_framework.test import APIClient

from recommendations.ranking import rank_routes


def _route(
    route_id,
    *,
    severe_miles=0.0,
    high_miles=0.0,
    average_risk_score=0.0,
    duration_seconds=18000.0,
    no_travel_miles=0.0,
    has_no_travel=False,
    distance_miles=300.0,
):
    return {
        "route_id": route_id,
        "name": f"Route {route_id}",
        "distance_miles": distance_miles,
        "duration_seconds": duration_seconds,
        "risk_summary": {
            "no_travel_miles": no_travel_miles,
            "severe_miles": severe_miles,
            "high_miles": high_miles,
            "moderate_miles": 0.0,
            "low_miles": max(0.0, distance_miles - no_travel_miles - severe_miles - high_miles),
            "unknown_miles": 0.0,
            "total_miles": distance_miles,
            "average_risk_score": average_risk_score,
            "has_no_travel": has_no_travel or no_travel_miles > 0,
        },
    }


def test_prefers_fewest_severe_miles_over_shorter_time():
    routes = [
        _route("A", severe_miles=12, high_miles=20, average_risk_score=2.1, duration_seconds=5 * 3600),
        _route("B", severe_miles=0, high_miles=35, average_risk_score=1.8, duration_seconds=5.5 * 3600),
        _route("C", severe_miles=5, high_miles=10, average_risk_score=2.0, duration_seconds=4.5 * 3600),
    ]
    result = rank_routes(routes)
    assert result["recommended_route_id"] == "B"
    assert [r["route_id"] for r in result["ranked_routes"]] == ["B", "C", "A"]
    assert result["ranked_routes"][0]["is_recommended"] is True


def test_tie_breaks_by_high_miles_then_avg_risk_then_duration():
    by_high = rank_routes([
        _route("A", severe_miles=0, high_miles=30, average_risk_score=1.0, duration_seconds=10000),
        _route("B", severe_miles=0, high_miles=10, average_risk_score=1.5, duration_seconds=15000),
    ])
    assert by_high["recommended_route_id"] == "B"

    by_avg = rank_routes([
        _route("A", severe_miles=0, high_miles=10, average_risk_score=1.4, duration_seconds=10000),
        _route("B", severe_miles=0, high_miles=10, average_risk_score=0.8, duration_seconds=14000),
    ])
    assert by_avg["recommended_route_id"] == "B"

    by_time = rank_routes([
        _route("A", severe_miles=0, high_miles=0, average_risk_score=0.5, duration_seconds=16200),
        _route("B", severe_miles=0, high_miles=0, average_risk_score=0.5, duration_seconds=14400),
    ])
    assert by_time["recommended_route_id"] == "B"


def test_no_travel_route_disqualified_below_travelable():
    result = rank_routes([
        _route("A", no_travel_miles=10, severe_miles=0, duration_seconds=10000),
        _route("B", no_travel_miles=0, severe_miles=25, duration_seconds=18000),
    ])
    assert result["recommended_route_id"] == "B"
    assert result["all_routes_unsafe"] is False
    assert result["ranked_routes"][0]["travelable"] is True
    assert result["ranked_routes"][1]["travelable"] is False


def test_all_routes_no_travel_warns_and_sets_no_recommendation():
    result = rank_routes([
        _route("A", no_travel_miles=50, duration_seconds=12000),
        _route("B", no_travel_miles=15, duration_seconds=15000),
    ])
    assert result["all_routes_unsafe"] is True
    assert result["recommended_route_id"] is None
    assert result["warning"] is not None
    assert result["ranked_routes"][0]["route_id"] == "B"
    assert result["ranked_routes"][0]["is_recommended"] is False


def test_recommend_routes_endpoint():
    client = APIClient()
    response = client.post(
        "/api/routes/recommend/",
        {
            "routes": [
                {
                    "route_id": "r1",
                    "name": "I-80 Direct",
                    "distance_miles": 250,
                    "duration_seconds": 18000,
                    "severe_miles": 25,
                    "high_miles": 10,
                    "average_risk_score": 1.6,
                },
                {
                    "route_id": "r2",
                    "name": "I-76 South",
                    "distance_miles": 275,
                    "duration_seconds": 19800,
                    "severe_miles": 0,
                    "high_miles": 20,
                    "average_risk_score": 1.2,
                },
            ]
        },
        format="json",
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["recommended_route_id"] == "r2"
    assert payload["ranked_routes"][0]["rank"] == 1
