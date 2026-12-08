from typing import Optional
from fastapi import APIRouter, Depends

from app.controllers.auth_controller import get_me
from app.controllers.admin_portal_controller import (
    create_category,
    create_kitchen_staff,
    delete_category,
    delete_kitchen_staff,
    get_admin_settings,
    get_public_settings,
    get_sales_report,
    list_categories,
    list_customers,
    list_kitchen_staff,
    login_admin_only,
    reset_kitchen_staff_password,
    update_admin_settings,
    update_category,
    update_customer_status,
    update_kitchen_staff,
)
from app.middleware.auth_middleware import require_roles
from app.middleware.rate_limiter import auth_limiter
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

router = APIRouter(tags=["Admin Portal & Public Config"])


# ---------------- Public Config & Categories ---------------- #


@router.get("/api/categories", summary="List active food categories (Public)")
def public_categories_route():
    return list_categories(include_inactive=False)


@router.get("/api/settings/public", summary="Get public restaurant info (Public)")
def public_settings_route():
    return get_public_settings()


# ---------------- Admin Auth ---------------- #


@router.post("/api/admin/auth/login", summary="Exclusive Admin login")
def admin_login_route(
    payload: LoginRequest,
    _rate_limit: None = Depends(auth_limiter),
):
    return login_admin_only(payload)


@router.get("/api/admin/auth/me", summary="Get authenticated admin")
def admin_me_route(user: dict = Depends(require_roles("admin"))):
    return get_me(user)


# ---------------- Kitchen Staff Management (Admin Only) ---------------- #


@router.get("/api/admin/staff", summary="List kitchen staff accounts (Admin)")
def list_staff_route(_user: dict = Depends(require_roles("admin"))):
    return list_kitchen_staff()


@router.post("/api/admin/staff", status_code=201, summary="Create kitchen staff account (Admin)")
def create_staff_route(
    payload: KitchenStaffCreate,
    _user: dict = Depends(require_roles("admin")),
):
    return create_kitchen_staff(payload)


@router.put("/api/admin/staff/{staff_id}", summary="Update or toggle kitchen staff active status (Admin)")
def update_staff_route(
    staff_id: str,
    payload: KitchenStaffUpdate,
    _user: dict = Depends(require_roles("admin")),
):
    return update_kitchen_staff(staff_id, payload)


@router.patch("/api/admin/staff/{staff_id}/reset-password", summary="Reset kitchen staff password (Admin)")
def reset_staff_pw_route(
    staff_id: str,
    payload: KitchenStaffPasswordReset,
    _user: dict = Depends(require_roles("admin")),
):
    return reset_kitchen_staff_password(staff_id, payload)


@router.delete("/api/admin/staff/{staff_id}", summary="Delete kitchen staff account (Admin)")
def delete_staff_route(
    staff_id: str,
    _user: dict = Depends(require_roles("admin")),
):
    return delete_kitchen_staff(staff_id)


# ---------------- Customer Management (Admin Only) ---------------- #


@router.get("/api/admin/customers", summary="List registered customers and spend metrics (Admin)")
def list_customers_route(
    search: Optional[str] = None,
    _user: dict = Depends(require_roles("admin")),
):
    return list_customers(search=search)


@router.patch("/api/admin/customers/{customer_id}/status", summary="Activate or deactivate customer account (Admin)")
def toggle_customer_status_route(
    customer_id: str,
    payload: CustomerStatusUpdate,
    _user: dict = Depends(require_roles("admin")),
):
    return update_customer_status(customer_id, payload)


# ---------------- Category Management (Admin Only) ---------------- #


@router.get("/api/admin/categories", summary="List all categories including inactive (Admin)")
def admin_categories_route(_user: dict = Depends(require_roles("admin"))):
    return list_categories(include_inactive=True)


@router.post("/api/admin/categories", status_code=201, summary="Create food category (Admin)")
def create_category_route(
    payload: CategoryCreate,
    _user: dict = Depends(require_roles("admin")),
):
    return create_category(payload)


@router.put("/api/admin/categories/{cat_id}", summary="Update food category (Admin)")
def update_category_route(
    cat_id: str,
    payload: CategoryUpdate,
    _user: dict = Depends(require_roles("admin")),
):
    return update_category(cat_id, payload)


@router.delete("/api/admin/categories/{cat_id}", summary="Delete unused food category (Admin)")
def delete_category_route(
    cat_id: str,
    _user: dict = Depends(require_roles("admin")),
):
    return delete_category(cat_id)


# ---------------- Restaurant Settings (Admin Only) ---------------- #


@router.get("/api/admin/settings", summary="Get restaurant settings (Admin)")
def get_admin_settings_route(_user: dict = Depends(require_roles("admin"))):
    return get_admin_settings()


@router.put("/api/admin/settings", summary="Update restaurant settings and regenerate QR URLs if needed (Admin)")
def update_admin_settings_route(
    payload: RestaurantSettingsUpdate,
    _user: dict = Depends(require_roles("admin")),
):
    return update_admin_settings(payload)


# ---------------- Sales Reports (Admin Only) ---------------- #


@router.get("/api/admin/reports/sales", summary="Generate date-range sales report (Admin)")
def sales_report_route(
    startDate: Optional[str] = None,
    endDate: Optional[str] = None,
    _user: dict = Depends(require_roles("admin")),
):
    return get_sales_report(start_date=startDate, end_date=endDate)
