import requests
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from routing.geocoding import geocode_location
from routing.osrm_client import fetch_routes
from routing.sampler import sample_route_checkpoints
from routing.serializers import GenerateRoutesRequestSerializer


@api_view(["POST"])
def generate_routes_view(request):
    """POST /api/routes/generate/ — geocode, fetch up to 3 routes, sample checkpoints + ETAs."""
    serializer = GenerateRoutesRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    try:
        origin = geocode_location(data["origin"])
        destination = geocode_location(data["destination"])
        routes = fetch_routes(origin, destination)
    except ValueError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except requests.RequestException as exc:
        return Response(
            {"error": f"Upstream routing/geocoding request failed: {exc}"},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    for route in routes:
        route["checkpoints"] = sample_route_checkpoints(
            coordinates=route["coordinates"],
            duration_seconds=route["duration_seconds"],
            departure_dt=data["departure_time"],
            interval_miles=data["interval_miles"],
        )

    return Response(
        {
            "origin": origin,
            "destination": destination,
            "departure_time": data["departure_time"].isoformat(),
            "interval_miles": data["interval_miles"],
            "route_count": len(routes),
            "routes": routes,
        }
    )
