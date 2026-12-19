from risk_engine.rules import (
    RISK_COLORS,
    RISK_LABELS,
    RISK_SCORES,
    get_base_wind_risk,
    get_rain_risk,
    get_snow_risk,
    get_wind_risk,
)


def calculate_checkpoint_risk(wind_mph, rain_in_hr, snow_in_hr, load_weight_lbs):
    """Combine wind (load-adjusted), rain, and snow using the worst risk level."""
    missing_fields = []
    if wind_mph is None:
        missing_fields.append("wind_mph")
    if rain_in_hr is None:
        missing_fields.append("rain_in_hr")
    if snow_in_hr is None:
        missing_fields.append("snow_in_hr")

    wind_base = get_base_wind_risk(wind_mph)
    wind_risk, load_note = get_wind_risk(wind_mph, load_weight_lbs)
    rain_risk = get_rain_risk(rain_in_hr)
    snow_risk = get_snow_risk(snow_in_hr)

    factors = {"wind": wind_risk, "rain": rain_risk, "snow": snow_risk}
    known = {k: v for k, v in factors.items() if v != "unknown"}

    if not known:
        return {
            "risk_level": "unknown",
            "risk_label": RISK_LABELS["unknown"],
            "risk_color": RISK_COLORS["unknown"],
            "risk_score": None,
            "breakdown": {
                "wind_base": wind_base,
                "wind": wind_risk,
                "rain": rain_risk,
                "snow": snow_risk,
            },
            "load_rule_applied": None,
            "dominant_factors": [],
            "weather_missing": True,
            "missing_fields": missing_fields,
        }

    worst_level = max(known.values(), key=lambda level: RISK_SCORES[level])
    dominant = [name for name, level in known.items() if level == worst_level]

    return {
        "risk_level": worst_level,
        "risk_label": RISK_LABELS[worst_level],
        "risk_color": RISK_COLORS[worst_level],
        "risk_score": RISK_SCORES[worst_level],
        "breakdown": {
            "wind_base": wind_base,
            "wind": wind_risk,
            "rain": rain_risk,
            "snow": snow_risk,
        },
        "load_rule_applied": load_note,
        "dominant_factors": dominant,
        "weather_missing": False,
        "missing_fields": missing_fields,
    }


def get_checkpoint_mile_weights(distances):
    """Split each interval at its midpoint so checkpoint spans sum to total route distance."""
    n = len(distances)
    if n == 0:
        return []
    if n == 1:
        return [0.0]

    for i in range(1, n):
        if distances[i] < distances[i - 1]:
            raise ValueError("Checkpoint distances must be non-decreasing")

    weights = []
    for i in range(n):
        left = (distances[i] - distances[i - 1]) / 2.0 if i > 0 else 0.0
        right = (distances[i + 1] - distances[i]) / 2.0 if i < n - 1 else 0.0
        weights.append(left + right)
    return weights


def calculate_route_summary(checkpoints):
    """Aggregate evaluated checkpoints (with distance_miles and risk_level) into route metrics."""
    if not checkpoints:
        return {
            "overall_risk": "unknown",
            "overall_risk_label": RISK_LABELS["unknown"],
            "overall_risk_color": RISK_COLORS["unknown"],
            "no_travel_miles": 0.0,
            "severe_miles": 0.0,
            "high_miles": 0.0,
            "moderate_miles": 0.0,
            "low_miles": 0.0,
            "unknown_miles": 0.0,
            "total_miles": 0.0,
            "average_risk_score": None,
            "has_no_travel": False,
            "missing_weather_checkpoints": 0,
        }

    ordered = sorted(checkpoints, key=lambda cp: cp["distance_miles"])
    distances = [cp["distance_miles"] for cp in ordered]
    weights = get_checkpoint_mile_weights(distances)

    miles = {
        "no_travel": 0.0,
        "severe": 0.0,
        "high": 0.0,
        "moderate": 0.0,
        "low": 0.0,
        "unknown": 0.0,
    }
    weighted_score_sum = 0.0
    known_miles = 0.0
    known_scores = []
    missing_count = 0
    has_no_travel = False

    for cp, span in zip(ordered, weights):
        level = cp["risk_level"]
        miles[level] += span
        if level == "no_travel":
            has_no_travel = True

        score = cp.get("risk_score")
        if cp.get("weather_missing") or score is None:
            missing_count += 1
        else:
            weighted_score_sum += score * span
            known_miles += span
            known_scores.append(score)

    total_miles = distances[-1] - distances[0] if len(distances) > 1 else 0.0

    if known_miles > 0:
        avg_score = round(weighted_score_sum / known_miles, 3)
    elif known_scores:
        avg_score = round(sum(known_scores) / len(known_scores), 3)
    else:
        avg_score = None

    known_levels = [cp["risk_level"] for cp in ordered if cp["risk_level"] != "unknown"]
    overall = max(known_levels, key=lambda lvl: RISK_SCORES[lvl]) if known_levels else "unknown"

    return {
        "overall_risk": overall,
        "overall_risk_label": RISK_LABELS[overall],
        "overall_risk_color": RISK_COLORS[overall],
        "no_travel_miles": round(miles["no_travel"], 2),
        "severe_miles": round(miles["severe"], 2),
        "high_miles": round(miles["high"], 2),
        "moderate_miles": round(miles["moderate"], 2),
        "low_miles": round(miles["low"], 2),
        "unknown_miles": round(miles["unknown"], 2),
        "total_miles": round(total_miles, 2),
        "average_risk_score": avg_score,
        "has_no_travel": has_no_travel,
        "missing_weather_checkpoints": missing_count,
    }
