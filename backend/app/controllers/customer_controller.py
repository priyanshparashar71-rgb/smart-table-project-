from datetime import datetime, timezone
from fastapi import HTTPException

from app.config.database import get_db
from app.middleware.auth_middleware import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.schemas.customer import (
    CustomerLoginRequest,
    CustomerProfileUpdate,
    CustomerRegisterRequest,
)
from app.services.order_service import list_orders
from app.utils.serializers import serialize_doc


def _format_customer(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "email": doc["email"],
        "phone": doc.get("phone", ""),
        "role": "customer",
        "isActive": doc.get("isActive", True),
        "lastLogin": serialize_doc(doc.get("lastLogin")),
        "createdAt": serialize_doc(doc.get("createdAt")),
    }


def register_customer(payload: CustomerRegisterRequest) -> dict:
    """Register a brand-new customer account (never allows admin or kitchen role)."""
    db = get_db()
    email = payload.email.lower().strip()

    if db.customers.find_one({"email": email}):
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    doc = {
        "name": payload.name.strip(),
        "email": email,
        "phone": (payload.phone or "").strip(),
        "password": hash_password(payload.password),
        "role": "customer",
        "isActive": True,
        "lastLogin": now,
        "createdAt": now,
        "updatedAt": now,
    }

    res = db.customers.insert_one(doc)
    doc["_id"] = res.inserted_id
    token = create_access_token(str(doc["_id"]), "customer")

    return {
        "success": True,
        "message": "Account created successfully!",
        "token": token,
        "user": _format_customer(doc),
    }


def login_customer(payload: CustomerLoginRequest) -> dict:
    """Authenticate an existing customer account."""
    email = payload.email.lower().strip()
    if not email or not payload.password:
        raise HTTPException(status_code=400, detail="Email and password are required.")

    db = get_db()
    customer = db.customers.find_one({"email": email})
    if not customer:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if not customer.get("isActive", True):
        raise HTTPException(
            status_code=403,
            detail="Your customer account has been deactivated. Contact support.",
        )

    if not verify_password(payload.password, customer.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    now = datetime.now(timezone.utc)
    db.customers.update_one(
        {"_id": customer["_id"]},
        {"$set": {"lastLogin": now, "updatedAt": now}},
    )
    customer["lastLogin"] = now

    token = create_access_token(str(customer["_id"]), "customer")
    return {
        "success": True,
        "message": "Signed in successfully.",
        "token": token,
        "user": _format_customer(customer),
    }


def get_customer_me(user: dict) -> dict:
    return {"success": True, "user": _format_customer(user)}


def update_customer_profile(user: dict, payload: CustomerProfileUpdate) -> dict:
    db = get_db()
    now = datetime.now(timezone.utc)
    updates = {
        "name": payload.name.strip(),
        "phone": (payload.phone or "").strip(),
        "updatedAt": now,
    }
    db.customers.update_one({"_id": user["_id"]}, {"$set": updates})
    user.update(updates)
    return {
        "success": True,
        "message": "Profile updated successfully.",
        "user": _format_customer(user),
    }


def get_customer_orders(user: dict) -> dict:
    orders = list_orders(limit=100, customer_id=user["_id"])
    return {
        "success": True,
        "totalOrders": len(orders),
        "data": orders,
    }
