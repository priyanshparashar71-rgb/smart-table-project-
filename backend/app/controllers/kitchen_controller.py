from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException

from app.config.database import get_db
from app.middleware.auth_middleware import create_access_token, verify_password
from app.schemas.auth import LoginRequest
from app.schemas.order import OrderStatusUpdate
from app.services.order_service import list_orders, update_order_status_record
from app.utils.serializers import serialize_doc
from app.utils.validators import parse_object_id

KITCHEN_ALLOWED_TRANSITIONS = {"Accepted", "Preparing", "Ready", "Served"}


def login_kitchen_staff(payload: LoginRequest) -> dict:
    """Exclusive Kitchen Staff login — enforces individual credentials and active status."""
    email = payload.email.lower().strip()
    if not email or not payload.password:
        raise HTTPException(status_code=400, detail="Email and password are required.")

    db = get_db()
    user = db.admins.find_one({"email": email, "role": "kitchen"})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid kitchen staff email or password.")

    if not user.get("isActive", True):
        raise HTTPException(
            status_code=403,
            detail="Your kitchen account has been deactivated by the administrator.",
        )

    if not verify_password(payload.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid kitchen staff email or password.")

    now = datetime.now(timezone.utc)
    db.admins.update_one({"_id": user["_id"]}, {"$set": {"lastLogin": now, "updatedAt": now}})

    token = create_access_token(str(user["_id"]), "kitchen")
    return {
        "success": True,
        "message": "Kitchen staff login successful.",
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
            "role": "kitchen",
            "shift": user.get("shift", "Full Day"),
            "lastLogin": serialize_doc(now),
        },
    }


def get_kitchen_orders(status: Optional[str] = "Active") -> dict:
    """Return kitchen tickets stripped of sensitive admin/revenue metadata."""
    orders = list_orders(status=status or "Active", limit=150)
    sanitized = []
    for ord_doc in orders:
        sanitized.append(
            {
                "_id": ord_doc["_id"],
                "orderNumber": ord_doc["orderNumber"],
                "tableNumber": ord_doc["tableNumber"],
                "table": ord_doc.get("table"),
                "customerName": ord_doc.get("customerName", "Guest"),
                "customerNote": ord_doc.get("customerNote", ""),
                "items": [
                    {
                        "name": item["name"],
                        "quantity": item["quantity"],
                    }
                    for item in ord_doc.get("items", [])
                ],
                "status": ord_doc["status"],
                "createdAt": ord_doc["createdAt"],
                "updatedAt": ord_doc["updatedAt"],
            }
        )

    # Also compute quick queue counts for the Kitchen Portal header
    db = get_db()
    counts_agg = list(
        db.orders.aggregate([{"$group": {"_id": "$status", "count": {"$sum": 1}}}])
    )
    counts = {row["_id"]: int(row["count"]) for row in counts_agg}

    return {
        "success": True,
        "totalOrders": len(sanitized),
        "counts": {
            "Pending": counts.get("Pending", 0),
            "Accepted": counts.get("Accepted", 0),
            "Preparing": counts.get("Preparing", 0),
            "Ready": counts.get("Ready", 0),
            "Served": counts.get("Served", 0),
        },
        "data": sanitized,
    }


def update_kitchen_order_status(order_id: str, payload: OrderStatusUpdate) -> dict:
    """Kitchen staff status transition (`Accepted`, `Preparing`, `Ready`, `Served`)."""
    if payload.status not in KITCHEN_ALLOWED_TRANSITIONS:
        raise HTTPException(
            status_code=403,
            detail="Kitchen staff can only mark orders as Accepted, Preparing, Ready, or Served.",
        )
    oid = parse_object_id(order_id, "id")
    updated = update_order_status_record(oid, payload.status, "kitchen")
    return {
        "success": True,
        "message": f"Order {updated['orderNumber']} marked as {payload.status}.",
        "data": updated,
    }
