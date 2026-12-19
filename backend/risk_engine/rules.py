RISK_SCORES = {
    "low": 0,
    "moderate": 1,
    "high": 2,
    "severe": 3,
    "no_travel": 4,
}

RISK_LABELS = {
    "low": "Low",
    "moderate": "Moderate",
    "high": "High",
    "severe": "Severe",
    "no_travel": "No Travel",
    "unknown": "Unknown",
}

RISK_COLORS = {
    "low": "#22c55e",
    "moderate": "#eab308",
    "high": "#f97316",
    "severe": "#ef4444",
    "no_travel": "#7f1d1d",
    "unknown": "#64748b",
}


def get_base_wind_risk(wind_mph):
    if wind_mph is None:
        return "unknown"
    if wind_mph < 0:
        raise ValueError("wind_mph cannot be negative")
    if wind_mph >= 55:
        return "no_travel"
    if wind_mph >= 45:
        return "severe"
    if wind_mph >= 35:
        return "high"
    if wind_mph >= 25:
        return "moderate"
    return "low"


def get_wind_risk(wind_mph, load_weight_lbs):
    """Apply wind thresholds + cargo weight escalations. Returns (risk, note)."""
    if load_weight_lbs < 0:
        raise ValueError("load_weight_lbs cannot be negative")
    if wind_mph is None:
        return "unknown", None

    if wind_mph >= 55:
        return "no_travel", "Wind >= 55 mph: No Travel for any load"
    if wind_mph >= 45:
        if load_weight_lbs > 30_000:
            return "no_travel", f"Wind {wind_mph:.1f} mph with {load_weight_lbs:,.0f} lb (>30,000 lb) -> No Travel"
        return "severe", None
    if wind_mph >= 35:
        if load_weight_lbs > 40_000:
            return "severe", f"Wind {wind_mph:.1f} mph with {load_weight_lbs:,.0f} lb (>40,000 lb) -> Severe"
        return "high", None
    if wind_mph >= 25:
        return "moderate", None
    return "low", None


def get_rain_risk(rain_in_hr):
    """Thresholds: <0.10 Low, 0.10-0.25 Mod, 0.25-0.50 High, 0.50-1.00 Severe, >1.00 No Travel."""
    if rain_in_hr is None:
        return "unknown"
    if rain_in_hr < 0:
        raise ValueError("rain_in_hr cannot be negative")
    if rain_in_hr > 1.00:
        return "no_travel"
    if rain_in_hr > 0.50:
        return "severe"
    if rain_in_hr > 0.25:
        return "high"
    if rain_in_hr >= 0.10:
        return "moderate"
    return "low"


def get_snow_risk(snow_in_hr):
    """Thresholds: <0.5 Low, 0.5-1.0 Mod, 1.0-2.0 High, 2.0-3.0 Severe, >3.0 No Travel."""
    if snow_in_hr is None:
        return "unknown"
    if snow_in_hr < 0:
        raise ValueError("snow_in_hr cannot be negative")
    if snow_in_hr > 3.0:
        return "no_travel"
    if snow_in_hr > 2.0:
        return "severe"
    if snow_in_hr > 1.0:
        return "high"
    if snow_in_hr >= 0.5:
        return "moderate"
    return "low"
