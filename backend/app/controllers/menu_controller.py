from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException, Request, UploadFile

from app.config.database import get_db
from app.models.enums import MENU_CATEGORIES
from app.services.upload_service import remove_local_upload_if_owned, save_menu_image
from app.utils.serializers import serialize_doc
from app.utils.validators import escape_regex, parse_bool, parse_object_id


def _get_allowed_categories(db) -> list[str]:
    cats = list(
        db.categories.find({"isActive": True}, {"name": 1}).sort("displayOrder", 1)
    )
    if cats:
        return [c["name"] for c in cats]
    return MENU_CATEGORIES


def get_menu_items(
    category: Optional[str] = None,
    search: Optional[str] = None,
    available: Optional[str] = None,
    veg: Optional[str] = None,
) -> dict:
    """Public menu listing with category, availability, veg, and search filters."""
    db = get_db()
    allowed_categories = _get_allowed_categories(db)
    query: dict = {}

    if category and category != "All":
        query["category"] = category

    if available == "true":
        query["available"] = True
    elif available == "false":
        query["available"] = False

    if veg == "true":
        query["isVegetarian"] = True

    if search and search.strip():
        safe = escape_regex(search.strip())
        query["$or"] = [
            {"name": {"$regex": safe, "$options": "i"}},
            {"description": {"$regex": safe, "$options": "i"}},
        ]

    items = list(db.menuitems.find(query).sort([("category", 1), ("createdAt", -1)]))
    return {
        "success": True,
        "totalItems": len(items),
        "categories": allowed_categories,
        "data": serialize_doc(items),
    }


def get_menu_item_by_id(item_id: str) -> dict:
    """Return a single menu item by ObjectId."""
    oid = parse_object_id(item_id, "id")
    db = get_db()
    item = db.menuitems.find_one({"_id": oid})
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found.")

    return {"success": True, "data": serialize_doc(item)}


async def _extract_payload_and_file(request: Request) -> tuple[dict, Optional[UploadFile]]:
    """Support both multipart/form-data (with imageFile) and application/json payloads."""
    content_type = (request.headers.get("content-type") or "").lower()
    if "application/json" in content_type:
        body = await request.json()
        if not isinstance(body, dict):
            raise HTTPException(status_code=400, detail="Invalid JSON request body.")
        return body, None

    form = await request.form()
    data: dict = {}
    upload: Optional[UploadFile] = None
    for key, value in form.multi_items():
        if hasattr(value, "filename") and hasattr(value, "read"):
            if key == "imageFile" and value.filename:
                upload = value
        else:
            data[key] = value
    return data, upload


async def create_menu_item(request: Request) -> dict:
    """Admin creates a menu item with optional uploaded image or URL."""
    db = get_db()
    allowed_categories = _get_allowed_categories(db)
    data, upload = await _extract_payload_and_file(request)

    name = str(data.get("name") or "").strip()
    description = str(data.get("description") or "").strip()
    raw_price = data.get("price")
    category = str(data.get("category") or "").strip()

    if not name or not description or raw_price is None or raw_price == "" or not category:
        raise HTTPException(
            status_code=400,
            detail="Name, description, price, and category are required.",
        )

    if len(name) < 2 or len(name) > 120:
        raise HTTPException(
            status_code=400,
            detail="Item name must be between 2 and 120 characters.",
        )

    try:
        parsed_price = float(raw_price)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="Price must be a valid non-negative number.")

    if parsed_price < 0:
        raise HTTPException(status_code=400, detail="Price must be a valid non-negative number.")

    if category not in allowed_categories:
        raise HTTPException(
            status_code=400,
            detail=f"Category must be one of: {', '.join(allowed_categories)}",
        )

    image_url = str(data.get("image") or "").strip()
    if upload is not None:
        image_url = await save_menu_image(upload)

    raw_prep = data.get("prepTimeMinutes")
    prep_time = 15
    if raw_prep is not None and raw_prep != "":
        try:
            pt = int(float(raw_prep))
            if 1 <= pt <= 180:
                prep_time = pt
        except (TypeError, ValueError):
            pass

    now = datetime.now(timezone.utc)
    doc = {
        "name": name,
        "description": description[:500],
        "price": round(parsed_price, 2),
        "category": category,
        "image": image_url,
        "isVegetarian": parse_bool(data.get("isVegetarian"), True),
        "prepTimeMinutes": prep_time,
        "available": parse_bool(data.get("available"), True),
        "createdAt": now,
        "updatedAt": now,
    }

    res = db.menuitems.insert_one(doc)
    doc["_id"] = res.inserted_id

    return {
        "success": True,
        "message": "Menu item created successfully.",
        "data": serialize_doc(doc),
    }


async def update_menu_item(item_id: str, request: Request) -> dict:
    """Admin updates a menu item (supports both FormData with file upload and JSON)."""
    oid = parse_object_id(item_id, "id")
    db = get_db()
    allowed_categories = _get_allowed_categories(db)
    item = db.menuitems.find_one({"_id": oid})
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found.")

    data, upload = await _extract_payload_and_file(request)
    updates: dict = {}

    if "name" in data and data["name"] is not None:
        cleaned_name = str(data["name"]).strip()
        if len(cleaned_name) < 2 or len(cleaned_name) > 120:
            raise HTTPException(
                status_code=400,
                detail="Item name must be between 2 and 120 characters.",
            )
        updates["name"] = cleaned_name

    if "description" in data and data["description"] is not None:
        updates["description"] = str(data["description"]).strip()[:500]

    if "price" in data and data["price"] is not None and data["price"] != "":
        try:
            parsed_price = float(data["price"])
        except (TypeError, ValueError):
            raise HTTPException(
                status_code=400,
                detail="Price must be a valid non-negative number.",
            )
        if parsed_price < 0:
            raise HTTPException(
                status_code=400,
                detail="Price must be a valid non-negative number.",
            )
        updates["price"] = round(parsed_price, 2)

    if "category" in data and data["category"] is not None:
        cat = str(data["category"]).strip()
        if cat not in allowed_categories:
            raise HTTPException(
                status_code=400,
                detail=f"Category must be one of: {', '.join(allowed_categories)}",
            )
        updates["category"] = cat

    if "isVegetarian" in data and data["isVegetarian"] is not None:
        updates["isVegetarian"] = parse_bool(
            data["isVegetarian"], item.get("isVegetarian", True)
        )

    if "available" in data and data["available"] is not None:
        updates["available"] = parse_bool(data["available"], item.get("available", True))

    if (
        "prepTimeMinutes" in data
        and data["prepTimeMinutes"] is not None
        and data["prepTimeMinutes"] != ""
    ):
        try:
            pt = int(float(data["prepTimeMinutes"]))
            if 1 <= pt <= 180:
                updates["prepTimeMinutes"] = pt
        except (TypeError, ValueError):
            pass

    if upload is not None:
        remove_local_upload_if_owned(item.get("image"))
        updates["image"] = await save_menu_image(upload)
    elif "image" in data and data["image"] is not None:
        next_img = str(data["image"]).strip()
        if next_img != item.get("image", ""):
            remove_local_upload_if_owned(item.get("image"))
            updates["image"] = next_img

    if updates:
        updates["updatedAt"] = datetime.now(timezone.utc)
        db.menuitems.update_one({"_id": oid}, {"$set": updates})
        item.update(updates)

    return {
        "success": True,
        "message": "Menu item updated successfully.",
        "data": serialize_doc(item),
    }


def delete_menu_item(item_id: str) -> dict:
    """Admin deletes a menu item and removes its uploaded image if local."""
    oid = parse_object_id(item_id, "id")
    db = get_db()
    deleted = db.menuitems.find_one_and_delete({"_id": oid})
    if not deleted:
        raise HTTPException(status_code=404, detail="Menu item not found.")

    remove_local_upload_if_owned(deleted.get("image"))

    return {
        "success": True,
        "message": f"{deleted['name']} deleted from menu.",
    }
