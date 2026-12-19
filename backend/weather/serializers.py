from rest_framework import serializers


class CheckpointQuerySerializer(serializers.Serializer):
    lat = serializers.FloatField(min_value=-90.0, max_value=90.0)
    lng = serializers.FloatField(min_value=-180.0, max_value=180.0)
    eta_iso = serializers.DateTimeField()


class WeatherCheckpointsRequestSerializer(serializers.Serializer):
    checkpoints = CheckpointQuerySerializer(many=True, min_length=1)
