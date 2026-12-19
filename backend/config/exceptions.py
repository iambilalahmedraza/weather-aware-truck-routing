from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Return consistent JSON error payloads across all API endpoints."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict) and "detail" in data:
        response.data = {"error": str(data["detail"]), "status_code": response.status_code}
    elif isinstance(data, dict) and "error" not in data:
        response.data = {
            "error": "Invalid request parameters",
            "fields": data,
            "status_code": response.status_code,
        }
    return response
