from rest_framework import serializers


class TripAnalyzeRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(min_length=2)
    destination = serializers.CharField(min_length=2)
    departure_time = serializers.DateTimeField()
    load_weight_lbs = serializers.FloatField(min_value=0.0, max_value=200_000.0)
    interval_miles = serializers.ChoiceField(choices=[10, 25, 50], default=25)
