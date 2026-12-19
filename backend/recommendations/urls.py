from django.urls import path

from recommendations.views import recommend_routes_view

urlpatterns = [
    path("recommend/", recommend_routes_view, name="routes-recommend"),
]
