from django.urls import path

from weather.views import checkpoint_weather_view

urlpatterns = [
    path("checkpoints/", checkpoint_weather_view, name="weather-checkpoints"),
]
