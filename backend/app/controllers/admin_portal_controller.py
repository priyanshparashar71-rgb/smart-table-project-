from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException

from app.config.database import get_db
from app.middleware.auth_middleware import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.schemas.admin_portal import (
    CategoryCreate,
    CategoryUpdate,
    CustomerStatusUpdate,
    KitchenStaffCreate,
    KitchenStaffPasswordReset,
    KitchenStaffUpdate,
    RestaurantSettingsUpdate,
)
from app.schemas.auth import LoginRequest
from app.services.qr_service import generate_table_qr
from app.utils.serializers import serialize_doc
from app.utils.validators import escape_regex, parse_object_id


def login_admin_only(payload: LoginRequest) -> dict:
    """Exclusive Admin login endpoint — rejects kitchen or customer credentials."""
    email = payload.email.lower().strip()
    if not email or not payload.password:
        raise HTTPException(status_code=400, detail="Email and password are required.")

    db = get_db()
    user = db.admins.find_one({"email": email, "role": "admin"})
    if not user or not user.get("isActive", True):
        raise HTTPException(status_code=401, detail="Invalid admin email or password.")

    if not verify_password(payload.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid admin email or password.")

    now = datetime.now(timezone.utc)
    db.admins.update_one({"_id": user["_id"]}, {"$set": {"lastLogin": now, "updatedAt": now}})

    token = create_access_token(str(user["_id"]), "admin")
    return {
        "success": True,
        "message": "Admin login successful.",
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
            "role": "admin",
            "lastLogin": serialize_doc(now),
        },
    }


# ---------------- Kitchen Staff Management ---------------- #


def list_kitchen_staff() -> dict:
    db = get_db()
    staff = list(
        db.admins.find({"role": "kitchen"}, {"password": 0}).sort("createdAt", -1)
    )
    return {
        "success": True,
        "totalStaff": len(staff),
        "data": serialize_doc(staff),
    }


def create_kitchen_staff(payload: KitchenStaffCreate) -> dict:
    db = get_db()
    email = payload.email.lower().strip()
    if db.admins.find_one({"email": email}):
        raise HTTPException(
            status_code=409,
            detail="A staff account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    doc = {
        "name": payload.name.strip(),
        "email": email,
        "password": hash_password(payload.password),
        "phone": (payload.phone or "").strip(),
        "shift": (payload.shift or "Full Day").strip(),
        "role": "kitchen",
        "isActive": True,
        "lastLogin": None,
        "createdAt": now,
        "updatedAt": now,
    }
    res = db.admins.insert_one(doc)
    doc["_id"] = res.inserted_id
    doc.pop("password", None)

    return {
        "success": True,
        "message": f"Kitchen staff account created for {doc['name']}.",
        "data": serialize_doc(doc),
    }


def update_kitchen_staff(staff_id: str, payload: KitchenStaffUpdate) -> dict:
    oid = parse_object_id(staff_id, "id")
    db = get_db()
    staff = db.admins.find_one({"_id": oid, "role": "kitchen"}, {"password": 0})
    if not staff:
        raise HTTPException(status_code=404, detail="Kitchen staff account not found.")

    updates: dict = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.phone is not None:
        updates["phone"] = payload.phone.strip()
    if payload.shift is not None:
        updates["shift"] = payload.shift.strip() or "Full Day"
    if payload.isActive is not None:
        updates["isActive"] = payload.isActive

    if updates:
        updates["updatedAt"] = datetime.now(timezone.utc)
        db.admins.update_one({"_id": oid}, {"$set": updates})
        staff.update(updates)

    return {
        "success": True,
        "message": "Kitchen staff updated successfully.",
        "data": serialize_doc(staff),
    }


def reset_kitchen_staff_password(staff_id: str, payload: KitchenStaffPasswordReset) -> dict:
    oid = parse_object_id(staff_id, "id")
    db = get_db()
    staff = db.admins.find_one({"_id": oid, "role": "kitchen"})
    if not staff:
        raise HTTPException(status_code=404, detail="Kitchen staff account not found.")

    now = datetime.now(timezone.utc)
    db.admins.update_one(
        {"_id": oid},
        {"$set": {"password": hash_password(payload.newPassword), "updatedAt": now}},
    )
    return {
        "success": True,
        "message": f"Password reset successfully for {staff['name']}.",
    }


def delete_kitchen_staff(staff_id: str) -> dict:
    oid = parse_object_id(staff_id, "id")
    db = get_db()
    deleted = db.admins.find_one_and_delete({"_id": oid, "role": "kitchen"})
    if not deleted:
        raise HTTPException(status_code=404, detail="Kitchen staff account not found.")
    return {
        "success": True,
        "message": f"Kitchen staff account ({deleted['email']}) deleted.",
    }


# ---------------- Customer Management ---------------- #


def list_customers(search: Optional[str] = None) -> dict:
    db = get_db()
    query: dict = {}
    if search and search.strip():
        safe = escape_regex(search.strip())
        query["$or"] = [
            {"name": {"$regex": safe, "$options": "i"}},
            {"email": {"$regex": safe, "$options": "i"}},
            {"phone": {"$regex": safe, "$options": "i"}},
        ]

    customers = list(db.customers.find(query, {"password": 0}).sort("createdAt", -1))

    # Aggregate order totals per registered customerId
    order_stats_agg = list(
        db.orders.aggregate(
            [
                {"$match": {"customerId": {"$ne": None}, "status": {"$ne": "Cancelled"}}},
                {
                    "$group": {
                        "_id": "$customerId",
                        "orderCount": {"$sum": 1},
                        "totalSpent": {"$sum": "$totalAmount"},
                        "lastOrderAt": {"$max": "$createdAt"},
                    }
                },
            ]
        )
    )
    stats_map = {row["_id"]: row for row in order_stats_agg}

    enriched = []
    for cust in customers:
        st = stats_map.get(cust["_id"], {})
        cust["orderCount"] = int(st.get("orderCount", 0))
        cust["totalSpent"] = round(float(st.get("totalSpent", 0)), 2)
        cust["lastOrderAt"] = st.get("lastOrderAt")
        enriched.append(cust)

    return {
        "success": True,
        "totalCustomers": len(enriched),
        "data": serialize_doc(enriched),
    }


def update_customer_status(customer_id: str, payload: CustomerStatusUpdate) -> dict:
    oid = parse_object_id(customer_id, "id")
    db = get_db()
    cust = db.customers.find_one({"_id": oid}, {"password": 0})
    if not cust:
        raise HTTPException(status_code=404, detail="Customer account not found.")

    now = datetime.now(timezone.utc)
    db.customers.update_one(
        {"_id": oid},
        {"$set": {"isActive": payload.isActive, "updatedAt": now}},
    )
    cust["isActive"] = payload.isActive
    cust["updatedAt"] = now

    return {
        "success": True,
        "message": f"Customer account {'activated' if payload.isActive else 'deactivated'}.",
        "data": serialize_doc(cust),
    }


# ---------------- Category Management ---------------- #


def list_categories(include_inactive: bool = False) -> dict:
    db = get_db()
    query = {} if include_inactive else {"isActive": True}
    cats = list(db.categories.find(query).sort([("displayOrder", 1), ("name", 1)]))

    # Attach item count per category
    counts_agg = list(
        db.menuitems.aggregate([{"$group": {"_id": "$category", "count": {"$sum": 1}}}])
    )
    counts_map = {row["_id"]: int(row["count"]) for row in counts_agg}
    for c in cats:
        c["itemCount"] = counts_map.get(c["name"], 0)

    return {"success": True, "data": serialize_doc(cats)}


def create_category(payload: CategoryCreate) -> dict:
    db = get_db()
    name = payload.name.strip()
    if db.categories.find_one({"name": {"$regex": f"^{escape_regex(name)}$", "$options": "i"}}):
        raise HTTPException(status_code=409, detail=f'Category "{name}" already exists.')

    now = datetime.now(timezone.utc)
    doc = {
        "name": name,
        "description": (payload.description or "").strip(),
        "displayOrder": payload.displayOrder or 10,
        "isActive": True,
        "createdAt": now,
        "updatedAt": now,
    }
    res = db.categories.insert_one(doc)
    doc["_id"] = res.inserted_id
    doc["itemCount"] = 0

    return {
        "success": True,
        "message": f'Category "{name}" created.',
        "data": serialize_doc(doc),
    }


def update_category(cat_id: str, payload: CategoryUpdate) -> dict:
    oid = parse_object_id(cat_id, "id")
    db = get_db()
    cat = db.categories.find_one({"_id": oid})
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")

    old_name = cat["name"]
    updates: dict = {}

    if payload.name is not None:
        next_name = payload.name.strip()
        conflict = db.categories.find_one(
            {
                "_id": {"$ne": oid},
                "name": {"$regex": f"^{escape_regex(next_name)}$", "$options": "i"},
            }
        )
        if conflict:
            raise HTTPException(status_code=409, detail=f'Category "{next_name}" already exists.')
        updates["name"] = next_name

    if payload.description is not None:
        updates["description"] = payload.description.strip()
    if payload.displayOrder is not None:
        updates["displayOrder"] = payload.displayOrder
    if payload.isActive is not None:
        updates["isActive"] = payload.isActive

    if updates:
        updates["updatedAt"] = datetime.now(timezone.utc)
        db.categories.update_one({"_id": oid}, {"$set": updates})
        if "name" in updates and updates["name"] != old_name:
            db.menuitems.update_many(
                {"category": old_name}, {"$set": {"category": updates["name"]}}
            )
        cat.update(updates)

    return {
        "success": True,
        "message": "Category updated.",
        "data": serialize_doc(cat),
    }


def delete_category(cat_id: str) -> dict:
    oid = parse_object_id(cat_id, "id")
    db = get_db()
    cat = db.categories.find_one({"_id": oid})
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")

    in_use = db.menuitems.count_documents({"category": cat["name"]})
    if in_use > 0:
        raise HTTPException(
            status_code=400,
            detail=f'Cannot delete "{cat["name"]}" because {in_use} menu item(s) belong to it.',
        )

    db.categories.delete_one({"_id": oid})
    return {"success": True, "message": f'Category "{cat["name"]}" deleted.'}


# ---------------- Restaurant Settings ---------------- #


def get_public_settings() -> dict:
    db = get_db()
    doc = db.restaurant_settings.find_one(
        {"key": "default"},
        {
            "restaurantName": 1,
            "tagline": 1,
            "address": 1,
            "phone": 1,
            "email": 1,
            "openingHours": 1,
            "currency": 1,
            "allowGuestOrdering": 1,
        },
    )
    if not doc:
        doc = {
            "restaurantName": "Smart Table QR Bistro",
            "tagline": "Fine Dining & Contactless Table Ordering",
            "address": "",
            "phone": "",
            "email": "",
            "openingHours": "11:00 AM – 11:30 PM",
            "currency": "INR",
            "allowGuestOrdering": True,
        }
    return {"success": True, "data": serialize_doc(doc)}


def get_admin_settings() -> dict:
    db = get_db()
    doc = db.restaurant_settings.find_one({"key": "default"})
    return {"success": True, "data": serialize_doc(doc or {})}


def update_admin_settings(payload: RestaurantSettingsUpdate) -> dict:
    db = get_db()
    updates: dict = {}
    for field in (
        "restaurantName",
        "tagline",
        "address",
        "phone",
        "email",
        "openingHours",
        "allowGuestOrdering",
        "deployedFrontendUrl",
    ):
        val = getattr(payload, field)
        if val is not None:
            if isinstance(val, str):
                cleaned = val.strip()
                if field == "deployedFrontendUrl":
                    cleaned = cleaned.rstrip("/")
                    if cleaned and not (
                        cleaned.startswith("http://") or cleaned.startswith("https://")
                    ):
                        raise HTTPException(
                            status_code=400,
                            detail="Deployed Frontend URL must start with http:// or https://",
                        )
                updates[field] = cleaned
            else:
                updates[field] = val

    now = datetime.now(timezone.utc)
    updates["updatedAt"] = now

    db.restaurant_settings.update_one(
        {"key": "default"},
        {"$set": updates, "$setOnInsert": {"key": "default", "createdAt": now}},
        upsert=True,
    )

    # Refresh all table QR codes if deployedFrontendUrl was updated (preserving existing tableTokens)
    if "deployedFrontendUrl" in updates:
        tables = list(db.tables.find({}, {"_id": 1, "tableNumber": 1, "tableToken": 1}))
        for tbl in tables:
            token, qr_url, qr_data_url = generate_table_qr(
                tbl["tableNumber"],
                table_token=tbl.get("tableToken"),
            )
            db.tables.update_one(
                {"_id": tbl["_id"]},
                {
                    "$set": {
                        "tableToken": token,
                        "qrCodeUrl": qr_url,
                        "qrCodeDataUrl": qr_data_url,
                        "updatedAt": now,
                    }
                },
            )

    doc = db.restaurant_settings.find_one({"key": "default"})
    return {
        "success": True,
        "message": "Restaurant settings saved successfully.",
        "data": serialize_doc(doc),
    }


# ---------------- Sales Reports ---------------- #


def get_sales_report(start_date: Optional[str] = None, end_date: Optional[str] = None) -> dict:
    db = get_db()

    if end_date:
        try:
            end_dt = datetime.strptime(end_date.strip(), "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid endDate format (YYYY-MM-DD).")
    else:
        end_dt = datetime.now()

    if start_date:
        try:
            start_dt = datetime.strptime(start_date.strip(), "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startDate format (YYYY-MM-DD).")
    else:
        start_dt = end_dt - timedelta(days=29)

    utc_start = start_dt.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(
        timezone.utc
    )
    utc_end = end_dt.replace(hour=23, minute=59, second=59, microsecond=999000).astimezone(
        timezone.utc
    )

    date_match = {"createdAt": {"$gte": utc_start, "$lte": utc_end}}

    summary_agg = list(
        db.orders.aggregate(
            [
                {"$match": date_match},
                {
                    "$group": {
                        "_id": None,
                        "totalOrders": {"$sum": 1},
                        "completedOrders": {
                            "$sum": {"$cond": [{"$eq": ["$status", "Served"]}, 1, 0]}
                        },
                        "cancelledOrders": {
                            "$sum": {"$cond": [{"$eq": ["$status", "Cancelled"]}, 1, 0]}
                        },
                        "totalRevenue": {
                            "$sum": {
                                "$cond": [
                                    {"$ne": ["$status", "Cancelled"]},
                                    "$totalAmount",
                                    0,
                                ]
                            }
                        },
                    }
                },
            ]
        )
    )

    summary_row = summary_agg[0] if summary_agg else {}
    total_orders = int(summary_row.get("totalOrders", 0))
    cancelled_orders = int(summary_row.get("cancelledOrders", 0))
    completed_orders = int(summary_row.get("completedOrders", 0))
    total_revenue = round(float(summary_row.get("totalRevenue", 0)), 2)
    valid_orders = max(total_orders - cancelled_orders, 0)
    avg_order_value = round(total_revenue / valid_orders, 2) if valid_orders > 0 else 0

    daily_breakdown = list(
        db.orders.aggregate(
            [
                {"$match": {**date_match, "status": {"$ne": "Cancelled"}}},
                {
                    "$group": {
                        "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt"}},
                        "orders": {"$sum": 1},
                        "revenue": {"$sum": "$totalAmount"},
                    }
                },
                {"$sort": {"_id": -1}},
                {
                    "$project": {
                        "_id": 0,
                        "date": "$_id",
                        "orders": 1,
                        "revenue": {"$round": ["$revenue", 2]},
                    }
                },
            ]
        )
    )

    category_breakdown = list(
        db.orders.aggregate(
            [
                {"$match": {**date_match, "status": {"$ne": "Cancelled"}}},
                {"$unwind": "$items"},
                {
                    "$lookup": {
                        "from": "menuitems",
                        "localField": "items.menuItem",
                        "foreignField": "_id",
                        "as": "menuDoc",
                    }
                },
                {"$unwind": {"path": "$menuDoc", "preserveNullAndEmptyArrays": True}},
                {
                    "$group": {
                        "_id": {"$ifNull": ["$menuDoc.category", "Other"]},
                        "quantitySold": {"$sum": "$items.quantity"},
                        "revenue": {"$sum": "$items.subtotal"},
                    }
                },
                {"$sort": {"revenue": -1}},
                {
                    "$project": {
                        "_id": 0,
                        "category": "$_id",
                        "quantitySold": 1,
                        "revenue": {"$round": ["$revenue", 2]},
                    }
                },
            ]
        )
    )

    top_items = list(
        db.orders.aggregate(
            [
                {"$match": {**date_match, "status": {"$ne": "Cancelled"}}},
                {"$unwind": "$items"},
                {
                    "$group": {
                        "_id": "$items.name",
                        "quantitySold": {"$sum": "$items.quantity"},
                        "revenue": {"$sum": "$items.subtotal"},
                    }
                },
                {"$sort": {"revenue": -1}},
                {"$limit": 10},
                {
                    "$project": {
                        "_id": 0,
                        "name": "$_id",
                        "quantitySold": 1,
                        "revenue": {"$round": ["$revenue", 2]},
                    }
                },
            ]
        )
    )

    return {
        "success": True,
        "range": {
            "startDate": start_dt.strftime("%Y-%m-%d"),
            "endDate": end_dt.strftime("%Y-%m-%d"),
        },
        "summary": {
            "totalOrders": total_orders,
            "completedOrders": completed_orders,
            "cancelledOrders": cancelled_orders,
            "totalRevenue": total_revenue,
            "averageOrderValue": avg_order_value,
        },
        "dailyBreakdown": daily_breakdown,
        "categoryBreakdown": category_breakdown,
        "topItems": top_items,
    }
