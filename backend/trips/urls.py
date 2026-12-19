from django.urls import path

from trips.views import analyze_trip_view

urlpatterns = [
    path("analyze/", analyze_trip_view, name="trips-analyze"),
]
