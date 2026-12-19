import requests
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from weather.open_meteo import fetch_hourly_forecasts, pick_weather_at_time
from weather.serializers import WeatherCheckpointsRequestSerializer


@api_view(["POST"])
def checkpoint_weather_view(request):
    """POST /api/weather/checkpoints/ — fetch Open-Meteo weather at each checkpoint ETA."""
    serializer = WeatherCheckpointsRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    checkpoints = serializer.validated_data["checkpoints"]
    etas = [cp["eta_iso"] for cp in checkpoints]

    try:
        forecasts = fetch_hourly_forecasts(checkpoints, min(etas), max(etas))
    except requests.RequestException as exc:
        return Response(
            {"error": f"Open-Meteo request failed: {exc}"},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    results = []
    for cp, payload in zip(checkpoints, forecasts):
        weather = pick_weather_at_time(payload, cp["eta_iso"])
        results.append(
            {
                "lat": cp["lat"],
                "lng": cp["lng"],
                "eta_iso": cp["eta_iso"].isoformat(),
                "weather": weather,
            }
        )

    return Response({"checkpoints": results})
