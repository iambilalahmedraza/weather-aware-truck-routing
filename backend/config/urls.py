"""Root URL configuration for Weather-Aware Truck Routing API."""

from django.contrib import admin
from django.urls import include, path

from config.views import health_check

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/risk/", include("risk_engine.urls")),
    path("api/routes/", include("routing.urls")),
    path("api/routes/", include("recommendations.urls")),
    path("api/weather/", include("weather.urls")),
    path("api/trips/", include("trips.urls")),
]
