from fastapi import APIRouter, Depends

from app.controllers.dashboard_controller import (
    get_dashboard_stats,
    get_popular_items,
    get_revenue_overview,
)
from app.middleware.auth_middleware import require_roles

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Admin Dashboard Analytics"],
    dependencies=[Depends(require_roles("admin"))],
)


@router.get("/stats", summary="Get aggregated dashboard KPIs (Admin)")
def dashboard_stats_route():
    return get_dashboard_stats()


@router.get("/revenue", summary="Get daily sales overview chart data (Admin)")
def dashboard_revenue_route(days: int = 7):
    return get_revenue_overview(days=days)


@router.get("/popular-items", summary="Get top ordered menu items (Admin)")
def dashboard_popular_items_route(limit: int = 6):
    return get_popular_items(limit=limit)
