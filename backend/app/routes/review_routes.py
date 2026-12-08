from typing import Optional
from fastapi import APIRouter, Depends

from app.controllers.review_controller import create_review, get_reviews
from app.middleware.rate_limiter import public_submission_limiter
from app.schemas.review import ReviewCreate

router = APIRouter(prefix="/api/reviews", tags=["Customer Reviews"])


@router.get("", summary="List customer reviews and rating summary (Public)")
@router.get("/", include_in_schema=False)
def list_reviews_route(rating: Optional[str] = None, limit: int = 100):
    return get_reviews(rating=rating, limit=limit)


@router.post("", status_code=201, summary="Submit a customer review (Public)")
@router.post("/", status_code=201, include_in_schema=False)
def create_review_route(
    payload: ReviewCreate,
    _rate_limit: None = Depends(public_submission_limiter),
):
    return create_review(payload)
