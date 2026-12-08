from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from fastapi import HTTPException

from app.config.database import get_db
from app.models.enums import ACTIVE_ORDER_STATUSES, ORDER_STATUSES
from app.schemas.order import OrderCreate
from app.utils.order_number import generate_order_number
from app.utils.serializers import serialize_doc
from app.utils.validators import escape_regex

UNAVAILABLE_TABLE_MESSAGE = (
    "Sorry, this table is currently unavailable. Please contact restaurant staff."
)


def _populate_tables(db, orders: list[dict]) -> list[dict]:
    """Attach live table document or preserved `tableSnapshot` if the table was deleted."""
    table_ids = list({o["table"] for o in orders if isinstance(o.get("table"), ObjectId)})
    table_map: dict = {}
    if table_ids:
        table_docs = db.tables.find(
            {"_id": {"$in": table_ids}},
            {"tableNumber": 1, "tableToken": 1, "name": 1, "location": 1, "status": 1},
        )
        table_map = {doc["_id"]: doc for doc in table_docs}

    for order in orders:
        t_id = order.get("table")
        if isinstance(t_id, ObjectId) and t_id in table_map:
            order["table"] = table_map[t_id]
        elif order.get("tableSnapshot"):
            order["table"] = order["tableSnapshot"]
    return orders


def _resolve_valid_table(db, raw_ref: str) -> dict:
    """Resolve and validate table by `tableToken` (primary), ObjectId, or `tableNumber`."""
    cleaned = str(raw_ref or "").strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Table identifier is required to place an order.")

    table_doc = db.tables.find_one({"tableToken": cleaned})
    if not table_doc and ObjectId.is_valid(cleaned) and len(cleaned) == 24:
        table_doc = db.tables.find_one({"_id": ObjectId(cleaned)})
    if not table_doc:
        try:
            table_num = int(cleaned)
            if table_num >= 1:
                table_doc = db.tables.find_one({"tableNumber": table_num})
        except ValueError:
            table_doc = None

    if not table_doc:
        raise HTTPException(status_code=404, detail=UNAVAILABLE_TABLE_MESSAGE)

    if not table_doc.get("isActive", True) or table_doc.get("status") == "Unavailable":
        raise HTTPException(status_code=403, detail=UNAVAILABLE_TABLE_MESSAGE)

    return table_doc


def create_order_record(payload: OrderCreate, customer: Optional[dict] = None) -> dict:
    """Validate table token + items against MongoDB and persist order with server-computed totals."""
    db = get_db()

    if customer is None:
        settings_doc = db.restaurant_settings.find_one(
            {"key": "default"}, {"allowGuestOrdering": 1}
        )
        if settings_doc and settings_doc.get("allowGuestOrdering") is False:
            raise HTTPException(
                status_code=401,
                detail="Please sign in to your customer account to place an order.",
            )

    raw_table = payload.resolved_table_ref()
    if raw_table is None or str(raw_table).strip() == "":
        raise HTTPException(status_code=400, detail="Table QR token is required to place an order.")

    table_doc = _resolve_valid_table(db, str(raw_table))

    quantity_map: dict[str, int] = {}
    for entry in payload.items:
        item_id = entry.resolved_item_id()
        if not item_id or not ObjectId.is_valid(item_id):
            raise HTTPException(
                status_code=400,
                detail="One or more menu item identifiers are invalid.",
            )
        next_qty = quantity_map.get(item_id, 0) + entry.quantity
        if next_qty > 50:
            raise HTTPException(
                status_code=400,
                detail="Item quantity must be a whole number between 1 and 50.",
            )
        quantity_map[item_id] = next_qty

    menu_object_ids = [ObjectId(k) for k in quantity_map.keys()]
    db_items = list(db.menuitems.find({"_id": {"$in": menu_object_ids}}))
    db_item_map = {str(item["_id"]): item for item in db_items}

    verified_items = []
    total_amount = 0.0

    for item_id, qty in quantity_map.items():
        db_item = db_item_map.get(item_id)
        if not db_item:
            raise HTTPException(
                status_code=404,
                detail="One of the selected menu items no longer exists.",
            )
        if not db_item.get("available", True):
            raise HTTPException(
                status_code=400,
                detail=f'"{db_item["name"]}" is currently unavailable.',
            )

        unit_price = float(db_item["price"])
        subtotal = round(unit_price * qty, 2)
        total_amount += subtotal

        verified_items.append(
            {
                "menuItem": db_item["_id"],
                "name": db_item["name"],
                "price": unit_price,
                "quantity": qty,
                "subtotal": subtotal,
            }
        )

    total_amount = round(total_amount, 2)

    order_number = generate_order_number()
    for _ in range(5):
        if db.orders.find_one({"orderNumber": order_number}, {"_id": 1}) is None:
            break
        order_number = generate_order_number()

    now = datetime.now(timezone.utc)
    resolved_customer_name = (payload.customerName or "").strip()
    if not resolved_customer_name:
        resolved_customer_name = customer["name"] if customer else "Guest"

    order_doc = {
        "orderNumber": order_number,
        "table": table_doc["_id"],
        "tableNumber": table_doc["tableNumber"],
        "tableToken": table_doc.get("tableToken", ""),
        "tableSnapshot": {
            "_id": str(table_doc["_id"]),
            "tableNumber": table_doc["tableNumber"],
            "tableToken": table_doc.get("tableToken", ""),
            "name": table_doc.get("name") or f"Table {table_doc['tableNumber']}",
            "location": table_doc.get("location") or "Main Hall",
        },
        "customerId": customer["_id"] if customer else None,
        "customerName": resolved_customer_name,
        "customerNote": (payload.customerNote or "").strip(),
        "items": verified_items,
        "totalAmount": total_amount,
        "status": "Pending",
        "createdAt": now,
        "updatedAt": now,
    }

    result = db.orders.insert_one(order_doc)
    order_doc["_id"] = result.inserted_id

    if table_doc.get("status") == "Available":
        db.tables.update_one(
            {"_id": table_doc["_id"]},
            {"$set": {"status": "Occupied", "updatedAt": now}},
        )

    return serialize_doc(order_doc)


def list_orders(
    status: Optional[str] = None,
    table_number: Optional[str] = None,
    date_str: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 100,
    customer_id: Optional[ObjectId] = None,
) -> list[dict]:
    """Query, filter, and populate orders from MongoDB."""
    db = get_db()
    query: dict = {}

    if customer_id is not None:
        query["customerId"] = customer_id

    if status and status != "All":
        if status == "Active":
            query["status"] = {"$in": ACTIVE_ORDER_STATUSES}
        elif status == "Completed":
            query["status"] = {"$in": ["Ready", "Served"]}
        elif status in ORDER_STATUSES:
            query["status"] = status

    if table_number:
        try:
            t_num = int(table_number)
            if t_num >= 1:
                query["tableNumber"] = t_num
        except ValueError:
            pass

    if date_str:
        try:
            parsed_date = datetime.strptime(date_str.strip(), "%Y-%m-%d")
            day_start = parsed_date.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(
                timezone.utc
            )
            day_end = parsed_date.replace(
                hour=23, minute=59, second=59, microsecond=999000
            ).astimezone(timezone.utc)
            query["createdAt"] = {"$gte": day_start, "$lte": day_end}
        except ValueError:
            pass

    if search and search.strip():
        raw_search = search.strip()
        safe = escape_regex(raw_search)
        or_conditions: list[dict] = [
            {"orderNumber": {"$regex": safe, "$options": "i"}},
            {"customerName": {"$regex": safe, "$options": "i"}},
        ]
        if ObjectId.is_valid(raw_search):
            or_conditions.append({"_id": ObjectId(raw_search)})
        query["$or"] = or_conditions

    safe_limit = min(max(int(limit or 100), 1), 500)
    orders = list(db.orders.find(query).sort("createdAt", -1).limit(safe_limit))
    orders = _populate_tables(db, orders)
    return serialize_doc(orders)


def update_order_status_record(order_id: ObjectId, next_status: str, user_role: str) -> dict:
    """Transition an order's status and auto-release table if no active orders remain."""
    db = get_db()
    order = db.orders.find_one({"_id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    if order.get("status") == "Cancelled":
        raise HTTPException(status_code=400, detail="A cancelled order cannot be modified.")

    if next_status == "Cancelled":
        if user_role != "admin":
            raise HTTPException(status_code=403, detail="Only admins can cancel orders.")
        if order.get("status") == "Served":
            raise HTTPException(
                status_code=400,
                detail="Cannot cancel an order that has already been served.",
            )

    now = datetime.now(timezone.utc)
    db.orders.update_one(
        {"_id": order_id},
        {"$set": {"status": next_status, "updatedAt": now}},
    )
    order["status"] = next_status
    order["updatedAt"] = now

    if next_status in ("Served", "Cancelled"):
        remaining_active = db.orders.count_documents(
            {
                "table": order["table"],
                "status": {"$in": ACTIVE_ORDER_STATUSES},
            }
        )
        if remaining_active == 0:
            db.tables.update_one(
                {"_id": order["table"], "status": "Occupied"},
                {"$set": {"status": "Available", "updatedAt": now}},
            )

    return serialize_doc(order)
