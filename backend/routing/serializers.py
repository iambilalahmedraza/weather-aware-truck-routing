from rest_framework import serializers


class GenerateRoutesRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(min_length=2)
    destination = serializers.CharField(min_length=2)
    departure_time = serializers.DateTimeField()
    interval_miles = serializers.ChoiceField(choices=[10, 25, 50], default=25)
