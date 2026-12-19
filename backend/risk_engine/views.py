from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from risk_engine.calculator import calculate_checkpoint_risk, calculate_route_summary
from risk_engine.serializers import RiskCalculateRequestSerializer


@api_view(["POST"])
def calculate_risk_view(request):
    serializer = RiskCalculateRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    load_weight_lbs = data["load_weight_lbs"]

    checkpoints = []
    for cp in data["checkpoints"]:
        risk = calculate_checkpoint_risk(
            wind_mph=cp.get("wind_mph"),
            rain_in_hr=cp.get("rain_in_hr"),
            snow_in_hr=cp.get("snow_in_hr"),
            load_weight_lbs=load_weight_lbs,
        )
        checkpoints.append({"distance_miles": cp["distance_miles"], **risk})

    summary = calculate_route_summary(checkpoints)
    return Response(
        {
            "load_weight_lbs": load_weight_lbs,
            "summary": summary,
            "checkpoints": checkpoints,
        }
    )
