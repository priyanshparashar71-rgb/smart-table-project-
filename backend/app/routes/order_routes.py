from typing import Optional
from fastapi import APIRouter, Depends

from app.controllers.order_controller import (
    create_order,
    get_order_by_id,
    get_orders,
    track_order_public,
    update_order_status,
)
from app.middleware.auth_middleware import get_optional_customer, require_roles
from app.middleware.rate_limiter import public_submission_limiter
from app.schemas.order import OrderCreate, OrderStatusUpdate

router = APIRouter(prefix="/api/orders", tags=["Orders & Kitchen Display"])


@router.post("", status_code=201, summary="Place customer order from QR menu (Guest or Customer)")
@router.post("/", status_code=201, include_in_schema=False)
def create_order_route(
    payload: OrderCreate,
    customer: Optional[dict] = Depends(get_optional_customer),
    _rate_limit: None = Depends(public_submission_limiter),
):
    return create_order(payload, customer=customer)


@router.get("/track/{order_number}", summary="Track live order status by orderNumber (Public)")
def track_order_route(order_number: str):
    return track_order_public(order_number)


@router.get("", summary="List and filter orders (Admin/Kitchen)")
@router.get("/", include_in_schema=False)
def list_orders_route(
    status: Optional[str] = None,
    tableNumber: Optional[str] = None,
    date: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 100,
    _user: dict = Depends(require_roles("admin", "kitchen")),
):
    return get_orders(
        status=status,
        tableNumber=tableNumber,
        date=date,
        search=search,
        limit=limit,
    )


@router.get("/{order_id}", summary="Get order details by ID (Admin/Kitchen)")
def get_order_route(
    order_id: str,
    _user: dict = Depends(require_roles("admin", "kitchen")),
):
    return get_order_by_id(order_id)


@router.patch("/{order_id}/status", summary="Update order status (Admin/Kitchen)")
def update_order_status_route(
    order_id: str,
    payload: OrderStatusUpdate,
    user: dict = Depends(require_roles("admin", "kitchen")),
):
    return update_order_status(order_id, payload, user)
