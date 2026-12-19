from django.urls import path

from routing.views import generate_routes_view

urlpatterns = [
    path("generate/", generate_routes_view, name="routes-generate"),
]
