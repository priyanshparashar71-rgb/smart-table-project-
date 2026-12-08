from typing import Optional
from fastapi import APIRouter, Body, Depends, Request

from app.controllers.table_controller import (
    create_table,
    delete_table,
    download_all_table_qrs_zip,
    download_table_qr_png,
    generate_all_table_qrs,
    get_tables,
    update_table,
    verify_table_public,
)
from app.middleware.auth_middleware import require_roles
from app.schemas.table import TableCreate, TableUpdate

router = APIRouter(prefix="/api/tables", tags=["Tables & QR Codes"])


@router.get("/verify/{table_identifier}", summary="Verify scanned table QR token or number (Public)")
def verify_table_route(table_identifier: str):
    return verify_table_public(table_identifier)


@router.post("/qr/generate-all", summary="Generate missing/updated QR codes for all tables (Admin)")
def generate_all_qrs_route(
    request: Request,
    payload: Optional[dict] = Body(default=None),
    _user: dict = Depends(require_roles("admin")),
):
    frontend_url = (payload or {}).get("frontendUrl")
    return generate_all_table_qrs(request, frontend_url=frontend_url)


@router.get("/qr/download-all", summary="Download all table QR codes as a ZIP archive (Admin)")
def download_all_qrs_route(
    request: Request,
    _user: dict = Depends(require_roles("admin")),
):
    return download_all_table_qrs_zip(request)


@router.get("/{table_id}/qr/download", summary="Download branded PNG QR code for a single table (Admin)")
def download_single_qr_route(
    table_id: str,
    request: Request,
    _user: dict = Depends(require_roles("admin")),
):
    return download_table_qr_png(table_id, request)


@router.get("", summary="List all restaurant tables (Admin)")
@router.get("/", include_in_schema=False)
def list_tables_route(
    status: Optional[str] = None,
    _user: dict = Depends(require_roles("admin")),
):
    return get_tables(status=status)


@router.post("", status_code=201, summary="Create table and generate unique QR code (Admin)")
@router.post("/", status_code=201, include_in_schema=False)
def create_table_route(
    payload: TableCreate,
    request: Request,
    _user: dict = Depends(require_roles("admin")),
):
    return create_table(payload, request)


@router.put("/{table_id}", summary="Update table details, availability, or regenerate QR token (Admin)")
def update_table_route(
    table_id: str,
    payload: TableUpdate,
    request: Request,
    _user: dict = Depends(require_roles("admin")),
):
    return update_table(table_id, payload, request)


@router.delete("/{table_id}", summary="Safely delete table preserving historical orders (Admin)")
def delete_table_route(
    table_id: str,
    _user: dict = Depends(require_roles("admin")),
):
    return delete_table(table_id)
