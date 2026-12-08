from fastapi import APIRouter, Depends

from app.controllers.customer_controller import (
    get_customer_me,
    get_customer_orders,
    login_customer,
    register_customer,
    update_customer_profile,
)
from app.middleware.auth_middleware import require_roles
from app.middleware.rate_limiter import auth_limiter
from app.schemas.customer import (
    CustomerLoginRequest,
    CustomerProfileUpdate,
    CustomerRegisterRequest,
)

router = APIRouter(prefix="/api/customer", tags=["Customer Portal"])


@router.post("/auth/register", status_code=201, summary="Register a new customer account")
def customer_register_route(
    payload: CustomerRegisterRequest,
    _rate_limit: None = Depends(auth_limiter),
):
    return register_customer(payload)


@router.post("/auth/login", summary="Customer account sign in")
def customer_login_route(
    payload: CustomerLoginRequest,
    _rate_limit: None = Depends(auth_limiter),
):
    return login_customer(payload)


@router.get("/auth/me", summary="Get current logged-in customer")
def customer_me_route(user: dict = Depends(require_roles("customer"))):
    return get_customer_me(user)


@router.get("/profile", summary="Get customer profile")
def customer_profile_route(user: dict = Depends(require_roles("customer"))):
    return get_customer_me(user)


@router.put("/profile", summary="Update customer profile")
def customer_profile_update_route(
    payload: CustomerProfileUpdate,
    user: dict = Depends(require_roles("customer")),
):
    return update_customer_profile(user, payload)


@router.get("/orders", summary="Get logged-in customer's previous and active orders")
def customer_orders_route(user: dict = Depends(require_roles("customer"))):
    return get_customer_orders(user)
