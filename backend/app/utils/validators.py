import re
from typing import Any
from bson import ObjectId
from fastapi import HTTPException


def parse_object_id(value: str, label: str = "id") -> ObjectId:
    """Validate and convert a string into a BSON ObjectId."""
    if not value or not ObjectId.is_valid(str(value)):
        raise HTTPException(status_code=400, detail=f"Invalid {label} provided.")
    return ObjectId(str(value))


def escape_regex(text: str = "") -> str:
    """Escape regex metacharacters to prevent unsafe MongoDB regex queries."""
    return re.escape(str(text))


def parse_bool(value: Any, fallback: bool = True) -> bool:
    """Parse boolean values arriving from either JSON or multipart FormData."""
    if value is None or value == "":
        return fallback
    if isinstance(value, bool):
        return value
    lowered = str(value).strip().lower()
    if lowered == "true":
        return True
    if lowered == "false":
        return False
    return fallback
