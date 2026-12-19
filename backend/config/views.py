from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def health_check(request):
    return Response(
        {
            "status": "ok",
            "providers": {
                "osrmroute_configured": bool(settings.OSRMROUTE_API_KEY),
                "mapbox_configured": bool(settings.MAPBOX_ACCESS_TOKEN),
                "geocoding_provider": "nominatim",
                "weather_provider": "open-meteo",
            },
        }
    )
