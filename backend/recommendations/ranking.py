import math


def _format_duration(seconds):
    total_minutes = int(round(seconds / 60.0))
    hours, minutes = divmod(total_minutes, 60)
    return f"{hours}h {minutes}m" if hours > 0 else f"{minutes}m"


def _sort_key(route):
    """Lexicographical sort: safe before no_travel -> severe -> high -> avg risk -> time."""
    rs = route["risk_summary"]
    avg = rs["average_risk_score"]
    avg_score = round(avg, 4) if avg is not None else math.inf
    return (
        1 if rs["has_no_travel"] else 0,
        round(rs["no_travel_miles"], 4),
        round(rs["severe_miles"], 4),
        round(rs["high_miles"], 4),
        avg_score,
        round(route["duration_seconds"], 2),
    )


def _reason_for_winner(winner, runner_up):
    w = winner["risk_summary"]
    if w["has_no_travel"]:
        if not runner_up:
            return "Contains No Travel conditions; delay departure advised."
        r = runner_up["risk_summary"]
        return (
            f"All routes have No Travel conditions; least exposure "
            f"({w['no_travel_miles']:.1f} mi vs {r['no_travel_miles']:.1f} mi). Delay departure advised."
        )

    if not runner_up:
        return "Only available route; no No Travel conditions detected."

    r = runner_up["risk_summary"]
    if r["has_no_travel"]:
        return f"Avoids No Travel conditions ({r['no_travel_miles']:.1f} mi on {runner_up['name']})."
    if round(w["severe_miles"], 4) < round(r["severe_miles"], 4):
        return f"Fewest Severe miles ({w['severe_miles']:.1f} mi vs {r['severe_miles']:.1f} mi on {runner_up['name']})."
    if round(w["high_miles"], 4) < round(r["high_miles"], 4):
        return f"Tied on Severe miles; fewest High miles ({w['high_miles']:.1f} mi vs {r['high_miles']:.1f} mi on {runner_up['name']})."

    w_avg = w["average_risk_score"] if w["average_risk_score"] is not None else math.inf
    r_avg = r["average_risk_score"] if r["average_risk_score"] is not None else math.inf
    if round(w_avg, 4) < round(r_avg, 4):
        return f"Lowest average risk ({w_avg:.2f} vs {r_avg:.2f} on {runner_up['name']})."

    if winner["duration_seconds"] < runner_up["duration_seconds"]:
        return (
            f"Equal weather risk; shortest travel time "
            f"({_format_duration(winner['duration_seconds'])} vs "
            f"{_format_duration(runner_up['duration_seconds'])} on {runner_up['name']})."
        )
    return "Best overall balance of weather safety and travel time."


def _reason_for_alternative(route, winner):
    c = route["risk_summary"]
    w = winner["risk_summary"]
    if c["has_no_travel"] and not w["has_no_travel"]:
        return f"Disqualified: {c['no_travel_miles']:.1f} mi in No Travel conditions."
    if c["has_no_travel"]:
        return f"Unsafe: {c['no_travel_miles']:.1f} mi in No Travel conditions."
    if round(c["severe_miles"], 4) > round(w["severe_miles"], 4):
        return f"More Severe miles ({c['severe_miles']:.1f} mi vs {w['severe_miles']:.1f} mi)."
    if round(c["high_miles"], 4) > round(w["high_miles"], 4):
        return f"More High miles ({c['high_miles']:.1f} mi vs {w['high_miles']:.1f} mi)."

    c_avg = c["average_risk_score"] if c["average_risk_score"] is not None else math.inf
    w_avg = w["average_risk_score"] if w["average_risk_score"] is not None else math.inf
    if round(c_avg, 4) > round(w_avg, 4):
        return f"Higher average risk ({c_avg:.2f} vs {w_avg:.2f})."

    if route["duration_seconds"] > winner["duration_seconds"]:
        return (
            f"Longer travel time ({_format_duration(route['duration_seconds'])} "
            f"vs {_format_duration(winner['duration_seconds'])})."
        )
    return "Alternative route with equivalent risk profile."


def rank_routes(routes):
    """Rank route dicts lexicographically and flag the recommended option."""
    if not routes:
        return {
            "recommended_route_id": None,
            "all_routes_unsafe": False,
            "warning": None,
            "ranked_routes": [],
        }

    ordered = sorted(routes, key=_sort_key)
    all_unsafe = all(r["risk_summary"]["has_no_travel"] for r in ordered)
    warning = (
        "All routes contain No Travel weather conditions for this cargo load. "
        "Consider delaying departure."
        if all_unsafe
        else None
    )

    winner = ordered[0]
    runner_up = ordered[1] if len(ordered) > 1 else None

    ranked = []
    for idx, route in enumerate(ordered, start=1):
        is_top = idx == 1
        ranked.append(
            {
                **route,
                "rank": idx,
                "is_recommended": is_top and not all_unsafe,
                "travelable": not route["risk_summary"]["has_no_travel"],
                "recommendation_reason": (
                    _reason_for_winner(winner, runner_up)
                    if is_top
                    else _reason_for_alternative(route, winner)
                ),
            }
        )

    return {
        "recommended_route_id": None if all_unsafe else winner["route_id"],
        "all_routes_unsafe": all_unsafe,
        "warning": warning,
        "ranked_routes": ranked,
    }
