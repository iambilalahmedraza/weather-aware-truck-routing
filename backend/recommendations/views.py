from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from recommendations.ranking import rank_routes
from recommendations.serializers import RecommendRoutesRequestSerializer
from risk_engine.rules import RISK_COLORS, RISK_LABELS


def _infer_overall_risk(item):
    if item["has_no_travel"] or item["no_travel_miles"] > 0:
        return "no_travel"
    if item["severe_miles"] > 0:
        return "severe"
    if item["high_miles"] > 0:
        return "high"
    if item["moderate_miles"] > 0:
        return "moderate"
    if item["low_miles"] > 0 or item["average_risk_score"] is not None:
        return "low"
    return "unknown"


@api_view(["POST"])
def recommend_routes_view(request):
    serializer = RecommendRoutesRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    routes = []
    for item in serializer.validated_data["routes"]:
        has_no_travel = item["has_no_travel"] or item["no_travel_miles"] > 0
        overall = _infer_overall_risk(item)
        routes.append(
            {
                "route_id": item["route_id"],
                "name": item["name"] or item["route_id"],
                "distance_miles": round(item["distance_miles"], 2),
                "duration_seconds": round(item["duration_seconds"], 1),
                "risk_summary": {
                    "overall_risk": overall,
                    "overall_risk_label": RISK_LABELS[overall],
                    "overall_risk_color": RISK_COLORS[overall],
                    "no_travel_miles": round(item["no_travel_miles"], 2),
                    "severe_miles": round(item["severe_miles"], 2),
                    "high_miles": round(item["high_miles"], 2),
                    "moderate_miles": round(item["moderate_miles"], 2),
                    "low_miles": round(item["low_miles"], 2),
                    "unknown_miles": round(item["unknown_miles"], 2),
                    "total_miles": round(item["distance_miles"], 2),
                    "average_risk_score": item["average_risk_score"],
                    "has_no_travel": has_no_travel,
                    "missing_weather_checkpoints": 0,
                },
            }
        )

    return Response(rank_routes(routes))
