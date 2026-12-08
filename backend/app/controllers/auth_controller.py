from datetime import datetime, timezone
from fastapi import HTTPException

from app.config.database import get_db
from app.middleware.auth_middleware import create_access_token, verify_password
from app.schemas.auth import LoginRequest
from app.utils.serializers import serialize_doc


def login_staff(payload: LoginRequest) -> dict:
    """Authenticate Admin or Kitchen staff and return JWT + user payload."""
    email = payload.email.lower().strip()
    password = payload.password

    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required.")

    db = get_db()
    user = db.admins.find_one({"email": email})
    if not user or not user.get("isActive", True):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if not verify_password(password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    now = datetime.now(timezone.utc)
    db.admins.update_one({"_id": user["_id"]}, {"$set": {"lastLogin": now, "updatedAt": now}})

    token = create_access_token(str(user["_id"]), user.get("role", "admin"))
    return {
        "success": True,
        "message": "Login successful.",
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
            "role": user.get("role", "admin"),
            "lastLogin": serialize_doc(now),
        },
    }


def get_me(user: dict) -> dict:
    """Return currently authenticated staff account details."""
    return {
        "success": True,
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
            "role": user.get("role", "admin"),
            "lastLogin": serialize_doc(user.get("lastLogin")),
        },
    }


def logout_staff() -> dict:
    """Acknowledge client-side JWT logout."""
    return {"success": True, "message": "Logged out successfully."}
