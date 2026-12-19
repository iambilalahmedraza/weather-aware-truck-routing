from rest_framework import serializers


class RouteSummaryInputSerializer(serializers.Serializer):
    route_id = serializers.CharField()
    name = serializers.CharField(required=False, default="")
    distance_miles = serializers.FloatField(min_value=0.0)
    duration_seconds = serializers.FloatField(min_value=0.0)
    no_travel_miles = serializers.FloatField(min_value=0.0, default=0.0)
    severe_miles = serializers.FloatField(min_value=0.0, default=0.0)
    high_miles = serializers.FloatField(min_value=0.0, default=0.0)
    moderate_miles = serializers.FloatField(min_value=0.0, default=0.0)
    low_miles = serializers.FloatField(min_value=0.0, default=0.0)
    unknown_miles = serializers.FloatField(min_value=0.0, default=0.0)
    average_risk_score = serializers.FloatField(min_value=0.0, allow_null=True)
    has_no_travel = serializers.BooleanField(default=False)


class RecommendRoutesRequestSerializer(serializers.Serializer):
    routes = RouteSummaryInputSerializer(many=True, min_length=1)
