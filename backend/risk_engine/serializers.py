from rest_framework import serializers


class CheckpointWeatherSerializer(serializers.Serializer):
    distance_miles = serializers.FloatField(min_value=0.0)
    wind_mph = serializers.FloatField(min_value=0.0, allow_null=True, required=False)
    rain_in_hr = serializers.FloatField(min_value=0.0, allow_null=True, required=False)
    snow_in_hr = serializers.FloatField(min_value=0.0, allow_null=True, required=False)
    temperature_f = serializers.FloatField(allow_null=True, required=False)


class RiskCalculateRequestSerializer(serializers.Serializer):
    load_weight_lbs = serializers.FloatField(min_value=0.0)
    checkpoints = CheckpointWeatherSerializer(many=True, min_length=1)
