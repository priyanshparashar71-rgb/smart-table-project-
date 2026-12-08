from fastapi import APIRouter, Depends

from app.controllers.auth_controller import get_me, login_staff, logout_staff
from app.middleware.auth_middleware import get_current_user
from app.middleware.rate_limiter import auth_limiter
from app.schemas.auth import LoginRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", summary="Staff login (Admin or Kitchen)")
def login_route(
    payload: LoginRequest,
    _rate_limit: None = Depends(auth_limiter),
):
    return login_staff(payload)


@router.post("/logout", summary="Staff logout")
def logout_route(_user: dict = Depends(get_current_user)):
    return logout_staff()


@router.get("/me", summary="Get currently authenticated staff user")
def me_route(user: dict = Depends(get_current_user)):
    return get_me(user)
