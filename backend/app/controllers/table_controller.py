from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException, Request, Response

from app.config.database import get_db
from app.models.enums import TABLE_STATUSES
from app.schemas.table import TableCreate, TableUpdate
from app.services.qr_service import (
    build_branded_qr_png,
    build_bulk_qr_zip,
    generate_table_qr,
    resolve_frontend_base_url,
)
from app.utils.serializers import serialize_doc
from app.utils.validators import parse_object_id

UNAVAILABLE_TABLE_MESSAGE = (
    "Sorry, this table is currently unavailable. Please contact restaurant staff."
)


def _get_restaurant_name(db) -> str:
    doc = db.restaurant_settings.find_one({"key": "default"}, {"restaurantName": 1})
    return (doc or {}).get("restaurantName") or "Smart Table QR Bistro"


def get_tables(status: Optional[str] = None) -> dict:
    """List all restaurant tables sorted by tableNumber."""
    db = get_db()
    query: dict = {}
    if status and status in TABLE_STATUSES:
        query["status"] = status

    tables = list(db.tables.find(query).sort("tableNumber", 1))
    return {
        "success": True,
        "totalTables": len(tables),
        "data": serialize_doc(tables),
    }


def verify_table_public(table_identifier: str) -> dict:
    """
    Public QR scan verification endpoint.
    Resolves table by unique `tableToken` (primary) or numeric `tableNumber` (fallback),
    and enforces active/available state.
    """
    raw = str(table_identifier or "").strip()
    if not raw:
        raise HTTPException(status_code=400, detail=UNAVAILABLE_TABLE_MESSAGE)

    db = get_db()
    projection = {
        "tableNumber": 1,
        "tableToken": 1,
        "name": 1,
        "capacity": 1,
        "location": 1,
        "status": 1,
        "isActive": 1,
    }

    table = db.tables.find_one({"tableToken": raw}, projection)
    if not table:
        try:
            num = int(raw)
            if num >= 1:
                table = db.tables.find_one({"tableNumber": num}, projection)
        except ValueError:
            table = None

    if not table:
        raise HTTPException(status_code=404, detail=UNAVAILABLE_TABLE_MESSAGE)

    if not table.get("isActive", True) or table.get("status") == "Unavailable":
        raise HTTPException(status_code=403, detail=UNAVAILABLE_TABLE_MESSAGE)

    return {"success": True, "data": serialize_doc(table)}


def create_table(payload: TableCreate, request: Request) -> dict:
    """Create a new restaurant table and automatically generate a unique QR token & PNG."""
    db = get_db()
    existing = db.tables.find_one({"tableNumber": payload.tableNumber})
    if existing:
        raise HTTPException(status_code=409, detail=f"Table {payload.tableNumber} already exists.")

    is_active = payload.isActive and payload.status != "Unavailable"
    effective_status = "Unavailable" if not is_active else payload.status

    table_token, qr_url, qr_data_url = generate_table_qr(
        payload.tableNumber,
        table_token=None,
        frontend_base_url=payload.frontendUrl,
        request=request,
    )

    now = datetime.now(timezone.utc)
    doc = {
        "tableNumber": payload.tableNumber,
        "tableToken": table_token,
        "name": (payload.name or "").strip() or f"Table {payload.tableNumber}",
        "capacity": payload.capacity,
        "location": (payload.location or "").strip() or "Main Hall",
        "status": effective_status,
        "qrCodeUrl": qr_url,
        "qrCodeDataUrl": qr_data_url,
        "isActive": is_active,
        "createdAt": now,
        "updatedAt": now,
    }

    res = db.tables.insert_one(doc)
    doc["_id"] = res.inserted_id

    return {
        "success": True,
        "message": f"Table {payload.tableNumber} created with unique QR code.",
        "data": serialize_doc(doc),
    }


def update_table(table_id: str, payload: TableUpdate, request: Request) -> dict:
    """
    Update table details/availability.
    Preserves existing `tableToken` on ordinary edits; regenerates a brand-new token
    only when `regenerateQr=True` (invalidating the previous token).
    """
    oid = parse_object_id(table_id, "id")
    db = get_db()
    table = db.tables.find_one({"_id": oid})
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    updates: dict = {}

    if payload.tableNumber is not None and payload.tableNumber != table["tableNumber"]:
        conflict = db.tables.find_one(
            {"tableNumber": payload.tableNumber, "_id": {"$ne": oid}}
        )
        if conflict:
            raise HTTPException(
                status_code=409,
                detail=f"Table {payload.tableNumber} already exists.",
            )
        updates["tableNumber"] = payload.tableNumber

    effective_number = updates.get("tableNumber", table["tableNumber"])

    if payload.name is not None:
        updates["name"] = payload.name.strip() or f"Table {effective_number}"
    if payload.capacity is not None:
        updates["capacity"] = payload.capacity
    if payload.location is not None:
        updates["location"] = payload.location.strip() or "Main Hall"

    # Synchronize status and isActive availability cleanly
    if payload.isActive is not None and payload.status is None:
        updates["isActive"] = payload.isActive
        if not payload.isActive:
            updates["status"] = "Unavailable"
        elif table.get("status") == "Unavailable":
            updates["status"] = "Available"
    elif payload.status is not None:
        updates["status"] = payload.status
        if payload.isActive is not None:
            updates["isActive"] = payload.isActive and payload.status != "Unavailable"
        else:
            updates["isActive"] = payload.status != "Unavailable"

    # Handle QR token preservation vs explicit regeneration
    existing_token = table.get("tableToken")
    if payload.regenerateQr:
        new_token, qr_url, qr_data_url = generate_table_qr(
            effective_number,
            table_token=None,  # Force brand-new token, invalidating old token
            frontend_base_url=payload.frontendUrl,
            request=request,
        )
        updates["tableToken"] = new_token
        updates["qrCodeUrl"] = qr_url
        updates["qrCodeDataUrl"] = qr_data_url
    elif not existing_token:
        # Backfill missing token safely if legacy table lacked one
        new_token, qr_url, qr_data_url = generate_table_qr(
            effective_number,
            table_token=None,
            frontend_base_url=payload.frontendUrl,
            request=request,
        )
        updates["tableToken"] = new_token
        updates["qrCodeUrl"] = qr_url
        updates["qrCodeDataUrl"] = qr_data_url

    if updates:
        updates["updatedAt"] = datetime.now(timezone.utc)
        db.tables.update_one({"_id": oid}, {"$set": updates})
        table.update(updates)

    return {
        "success": True,
        "message": (
            "Table updated and new QR token generated (previous QR invalidated)."
            if payload.regenerateQr
            else "Table updated successfully."
        ),
        "data": serialize_doc(table),
    }


def delete_table(table_id: str) -> dict:
    """
    Safely delete a table while preserving historical order snapshots so past
    orders in Admin, Kitchen, and Customer history never break.
    """
    oid = parse_object_id(table_id, "id")
    db = get_db()
    table = db.tables.find_one({"_id": oid})
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    # Preserve snapshot on historical orders referencing this table
    db.orders.update_many(
        {"table": oid},
        {
            "$set": {
                "tableSnapshot": {
                    "_id": str(oid),
                    "tableNumber": table.get("tableNumber"),
                    "tableToken": table.get("tableToken"),
                    "name": table.get("name") or f"Table {table.get('tableNumber')}",
                    "location": table.get("location") or "Main Hall",
                    "status": "Deleted",
                }
            }
        },
    )

    db.tables.delete_one({"_id": oid})

    return {
        "success": True,
        "message": f"Table #{table['tableNumber']} deleted. Historical order records preserved.",
    }


def download_table_qr_png(table_id: str, request: Request) -> Response:
    """Generate and stream a high-quality branded PNG QR poster for a single table."""
    oid = parse_object_id(table_id, "id")
    db = get_db()
    table = db.tables.find_one({"_id": oid})
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    if not table.get("tableToken"):
        token, qr_url, qr_data_url = generate_table_qr(table["tableNumber"], request=request)
        db.tables.update_one(
            {"_id": oid},
            {"$set": {"tableToken": token, "qrCodeUrl": qr_url, "qrCodeDataUrl": qr_data_url}},
        )
        table["tableToken"] = token
        table["qrCodeUrl"] = qr_url

    restaurant_name = _get_restaurant_name(db)
    png_bytes = build_branded_qr_png(table, restaurant_name=restaurant_name)
    filename = f"Table-{table['tableNumber']}-QR.png"

    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def generate_all_table_qrs(request: Request, frontend_url: Optional[str] = None) -> dict:
    """
    Generate or refresh QR codes for all existing tables.
    Preserves existing unique `tableToken` values (never regenerates tokens unnecessarily).
    """
    db = get_db()
    tables = list(db.tables.find().sort("tableNumber", 1))
    now = datetime.now(timezone.utc)
    base_url = resolve_frontend_base_url(frontend_url, request)

    updated_count = 0
    for tbl in tables:
        existing_token = tbl.get("tableToken")
        expected_url = f"{base_url}/table/{existing_token}" if existing_token else ""
        if existing_token and tbl.get("qrCodeUrl") == expected_url and tbl.get("qrCodeDataUrl"):
            continue

        token, qr_url, qr_data_url = generate_table_qr(
            tbl["tableNumber"],
            table_token=existing_token,
            frontend_base_url=frontend_url,
            request=request,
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
        updated_count += 1

    refreshed = list(db.tables.find().sort("tableNumber", 1))
    return {
        "success": True,
        "message": f"QR codes verified for all {len(refreshed)} tables ({updated_count} updated).",
        "totalTables": len(refreshed),
        "updatedCount": updated_count,
        "data": serialize_doc(refreshed),
    }


def download_all_table_qrs_zip(request: Request) -> Response:
    """Package branded PNG QR posters for all tables into a downloadable ZIP file."""
    db = get_db()
    tables = list(db.tables.find().sort("tableNumber", 1))
    if not tables:
        raise HTTPException(status_code=404, detail="No tables available to export.")

    for tbl in tables:
        if not tbl.get("tableToken"):
            token, qr_url, qr_data_url = generate_table_qr(tbl["tableNumber"], request=request)
            db.tables.update_one(
                {"_id": tbl["_id"]},
                {"$set": {"tableToken": token, "qrCodeUrl": qr_url, "qrCodeDataUrl": qr_data_url}},
            )
            tbl["tableToken"] = token
            tbl["qrCodeUrl"] = qr_url

    restaurant_name = _get_restaurant_name(db)
    zip_bytes = build_bulk_qr_zip(tables, restaurant_name=restaurant_name)

    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="smart-table-qr-codes.zip"'},
    )
