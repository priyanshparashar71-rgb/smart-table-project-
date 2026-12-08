from app.services.dashboard_service import (
    get_dashboard_stats_data,
    get_popular_items_data,
    get_revenue_overview_data,
)


def get_dashboard_stats() -> dict:
    return {"success": True, "data": get_dashboard_stats_data()}


def get_revenue_overview(days: int = 7) -> dict:
    clamped = min(max(int(days or 7), 1), 30)
    return {"success": True, "days": clamped, "data": get_revenue_overview_data(clamped)}


def get_popular_items(limit: int = 6) -> dict:
    return {"success": True, "data": get_popular_items_data(limit)}
