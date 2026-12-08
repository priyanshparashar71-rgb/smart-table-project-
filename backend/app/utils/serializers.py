from datetime import datetime, timezone
from typing import Any
from bson import ObjectId


def format_iso_datetime(dt: datetime) -> str:
    """Serialize naive or aware datetime to ISO-8601 UTC string ending with Z."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    return dt.isoformat().replace("+00:00", "Z")


def serialize_doc(value: Any) -> Any:
    """Recursively convert MongoDB ObjectId and datetime values into JSON-safe types."""
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return format_iso_datetime(value)
    if isinstance(value, list):
        return [serialize_doc(item) for item in value]
    if isinstance(value, dict):
        return {k: serialize_doc(v) for k, v in value.items()}
    return value
