import requests
from rest_framework import status
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from trips.serializers import TripAnalyzeRequestSerializer
from trips.services import analyze_trip


class TripAnalyzeThrottle(AnonRateThrottle):
    scope = "trip_analyze"


@api_view(["POST"])
@throttle_classes([TripAnalyzeThrottle])
def analyze_trip_view(request):
    """POST /api/trips/analyze/ — full weather-aware truck route analysis."""
    serializer = TripAnalyzeRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    try:
        result = analyze_trip(
            origin_query=data["origin"],
            destination_query=data["destination"],
            departure_dt=data["departure_time"],
            load_weight_lbs=data["load_weight_lbs"],
            interval_miles=data["interval_miles"],
        )
    except ValueError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except requests.HTTPError as exc:
        upstream = getattr(exc.response, "status_code", None)
        if upstream == 429:
            return Response(
                {
                    "error": (
                        "The weather service is busy right now. "
                        "Please wait about a minute and try again."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(
            {"error": "A routing or weather service is temporarily unavailable. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except requests.RequestException:
        return Response(
            {"error": "Could not reach a routing or weather service. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response(result)
