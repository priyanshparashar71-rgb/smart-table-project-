from typing import Optional
from fastapi import APIRouter, Depends

from app.controllers.auth_controller import get_me
from app.controllers.kitchen_controller import (
    get_kitchen_orders,
    login_kitchen_staff,
    update_kitchen_order_status,
)
from app.middleware.auth_middleware import require_roles
from app.middleware.rate_limiter import auth_limiter
from app.schemas.auth import LoginRequest
from app.schemas.order import OrderStatusUpdate

router = APIRouter(prefix="/api/kitchen", tags=["Kitchen Portal"])


@router.post("/auth/login", summary="Exclusive Kitchen Staff login")
def kitchen_login_route(
    payload: LoginRequest,
    _rate_limit: None = Depends(auth_limiter),
):
    return login_kitchen_staff(payload)


@router.get("/auth/me", summary="Get authenticated kitchen staff member")
def kitchen_me_route(user: dict = Depends(require_roles("kitchen"))):
    return get_me(user)


@router.get("/orders", summary="List orders for Kitchen Display System (Kitchen)")
def kitchen_orders_route(
    status: Optional[str] = "Active",
    _user: dict = Depends(require_roles("kitchen")),
):
    return get_kitchen_orders(status=status)


@router.patch("/orders/{order_id}/status", summary="Update order status from KDS (Kitchen)")
def kitchen_order_status_route(
    order_id: str,
    payload: OrderStatusUpdate,
    _user: dict = Depends(require_roles("kitchen")),
):
    return update_kitchen_order_status(order_id, payload)
