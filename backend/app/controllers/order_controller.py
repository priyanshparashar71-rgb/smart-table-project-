from typing import Optional
from fastapi import HTTPException

from app.config.database import get_db
from app.models.enums import ORDER_STATUSES
from app.schemas.order import OrderCreate, OrderStatusUpdate
from app.services.order_service import (
    _populate_tables,
    create_order_record,
    list_orders,
    update_order_status_record,
)
from app.utils.serializers import serialize_doc
from app.utils.validators import parse_object_id


def create_order(payload: OrderCreate, customer: Optional[dict] = None) -> dict:
    """Public or authenticated-customer order creation."""
    order = create_order_record(payload, customer=customer)
    return {
        "success": True,
        "message": f"Order {order['orderNumber']} placed successfully!",
        "data": order,
    }


def get_orders(
    status: Optional[str] = None,
    tableNumber: Optional[str] = None,
    date: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 100,
) -> dict:
    """Admin & Kitchen order listing."""
    orders = list_orders(
        status=status,
        table_number=tableNumber,
        date_str=date,
        search=search,
        limit=limit,
    )
    return {
        "success": True,
        "totalOrders": len(orders),
        "statuses": ORDER_STATUSES,
        "data": orders,
    }


def get_order_by_id(order_id: str) -> dict:
    """Admin & Kitchen single order retrieval."""
    oid = parse_object_id(order_id, "id")
    db = get_db()
    order = db.orders.find_one({"_id": oid})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    _populate_tables(db, [order])
    return {"success": True, "data": serialize_doc(order)}


def track_order_public(order_number: str) -> dict:
    """Public order tracking endpoint used by customer confirmation screen."""
    cleaned = str(order_number or "").strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Order number is required.")

    db = get_db()
    order = db.orders.find_one(
        {"orderNumber": cleaned},
        {
            "orderNumber": 1,
            "tableNumber": 1,
            "customerName": 1,
            "items": 1,
            "totalAmount": 1,
            "status": 1,
            "createdAt": 1,
            "updatedAt": 1,
        },
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    return {"success": True, "data": serialize_doc(order)}


def update_order_status(order_id: str, payload: OrderStatusUpdate, user: dict) -> dict:
    """Admin & Kitchen order status transition."""
    oid = parse_object_id(order_id, "id")
    updated = update_order_status_record(oid, payload.status, user.get("role", "kitchen"))
    return {
        "success": True,
        "message": f"Order {updated['orderNumber']} updated to {payload.status}.",
        "data": updated,
    }
