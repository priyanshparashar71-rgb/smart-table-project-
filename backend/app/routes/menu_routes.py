from typing import Optional
from fastapi import APIRouter, Depends, Request

from app.controllers.menu_controller import (
    create_menu_item,
    delete_menu_item,
    get_menu_item_by_id,
    get_menu_items,
    update_menu_item,
)
from app.middleware.auth_middleware import require_roles

router = APIRouter(prefix="/api/menu", tags=["Digital Menu"])


@router.get("", summary="List menu items with filters (Public)")
@router.get("/", include_in_schema=False)
def list_menu_route(
    category: Optional[str] = None,
    search: Optional[str] = None,
    available: Optional[str] = None,
    veg: Optional[str] = None,
):
    return get_menu_items(
        category=category,
        search=search,
        available=available,
        veg=veg,
    )


@router.get("/{item_id}", summary="Get single menu item (Public)")
def get_menu_item_route(item_id: str):
    return get_menu_item_by_id(item_id)


@router.post("", status_code=201, summary="Create menu item with optional image upload (Admin)")
@router.post("/", status_code=201, include_in_schema=False)
async def create_menu_item_route(
    request: Request,
    _user: dict = Depends(require_roles("admin")),
):
    return await create_menu_item(request)


@router.put("/{item_id}", summary="Update menu item (Admin)")
async def update_menu_item_route(
    item_id: str,
    request: Request,
    _user: dict = Depends(require_roles("admin")),
):
    return await update_menu_item(item_id, request)


@router.delete("/{item_id}", summary="Delete menu item (Admin)")
def delete_menu_item_route(
    item_id: str,
    _user: dict = Depends(require_roles("admin")),
):
    return delete_menu_item(item_id)
