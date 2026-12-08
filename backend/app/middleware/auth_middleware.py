from datetime import datetime, timedelta, timezone
from typing import Callable, Optional
import bcrypt
import jwt
from bson import ObjectId
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config.database import get_db
from app.config.settings import settings

security_scheme = HTTPBearer(auto_error=False)


def _get_jwt_secret() -> str:
    if not settings.JWT_SECRET:
        raise RuntimeError("JWT_SECRET is not configured on the server.")
    return settings.JWT_SECRET


def _parse_expiry_delta(raw: str) -> timedelta:
    text = str(raw or "7d").strip().lower()
    if text.endswith("d") and text[:-1].isdigit():
        return timedelta(days=int(text[:-1]))
    if text.endswith("h") and text[:-1].isdigit():
        return timedelta(hours=int(text[:-1]))
    if text.endswith("m") and text[:-1].isdigit():
        return timedelta(minutes=int(text[:-1]))
    if text.isdigit():
        return timedelta(seconds=int(text))
    return timedelta(days=7)


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using bcrypt."""
    salt = bcrypt.gensalt(rounds=10)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a stored bcrypt hash."""
    if not hashed_password:
        return False
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except Exception:
        return False


def create_access_token(user_id: str, role: str) -> str:
    """Issue a signed HS256 JWT containing user id and strict role."""
    now = datetime.now(timezone.utc)
    exp = now + _parse_expiry_delta(settings.JWT_EXPIRES_IN)
    payload = {
        "id": user_id,
        "role": role,
        "iat": now,
        "exp": exp,
    }
    return jwt.encode(payload, _get_jwt_secret(), algorithm="HS256")


def _lookup_account_by_token(token: str) -> dict:
    try:
        decoded = jwt.decode(token, _get_jwt_secret(), algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail="Session expired. Please log in again.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid session token. Please log in again.",
        )

    user_id = decoded.get("id")
    role = decoded.get("role")
    if not user_id or not ObjectId.is_valid(str(user_id)):
        raise HTTPException(status_code=401, detail="Invalid session token.")

    db = get_db()
    oid = ObjectId(str(user_id))

    if role == "customer":
        user = db.customers.find_one({"_id": oid}, {"password": 0})
        if not user or not user.get("isActive", True):
            raise HTTPException(status_code=401, detail="Customer account not found or inactive.")
        # Always enforce stored role, never elevate
        user["role"] = "customer"
        return user

    if role in ("admin", "kitchen"):
        user = db.admins.find_one({"_id": oid}, {"password": 0})
        if not user or not user.get("isActive", True):
            raise HTTPException(status_code=401, detail="Account not found or inactive.")
        if user.get("role") != role:
            raise HTTPException(status_code=401, detail="Session role mismatch. Please log in again.")
        return user

    raise HTTPException(status_code=401, detail="Invalid session role.")


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security_scheme),
) -> dict:
    """FastAPI dependency that validates Bearer JWT and returns the active user document."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required. Please log in.",
        )
    return _lookup_account_by_token(credentials.credentials)


def get_optional_customer(
    credentials: HTTPAuthorizationCredentials | None = Depends(security_scheme),
) -> Optional[dict]:
    """Optional customer resolver for guest-or-authenticated QR ordering."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        return None
    try:
        user = _lookup_account_by_token(credentials.credentials)
        return user if user.get("role") == "customer" else None
    except HTTPException:
        return None


def require_roles(*roles: str) -> Callable:
    """Role-based authorization dependency factory."""

    def _checker(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") not in roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to access this resource.",
            )
        return user

    return _checker
