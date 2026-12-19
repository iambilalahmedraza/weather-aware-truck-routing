from django.urls import path

from risk_engine.views import calculate_risk_view

urlpatterns = [
    path("calculate/", calculate_risk_view, name="risk-calculate"),
]
