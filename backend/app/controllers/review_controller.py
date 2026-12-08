from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException

from app.config.database import get_db
from app.schemas.review import ReviewCreate
from app.utils.serializers import serialize_doc


def create_review(payload: ReviewCreate) -> dict:
    """Public customer review submission."""
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        "customerName": payload.customerName.strip(),
        "tableNumber": payload.tableNumber,
        "orderNumber": (payload.orderNumber or "").strip(),
        "rating": payload.rating,
        "comment": payload.comment.strip(),
        "createdAt": now,
        "updatedAt": now,
    }

    res = db.reviews.insert_one(doc)
    doc["_id"] = res.inserted_id

    return {
        "success": True,
        "message": "Thank you for your feedback!",
        "data": serialize_doc(doc),
    }


def get_reviews(rating: Optional[str] = None, limit: int = 100) -> dict:
    """Public & Admin review listing with rating breakdown and average score."""
    db = get_db()
    query: dict = {}

    if rating:
        try:
            r = int(rating)
            if 1 <= r <= 5:
                query["rating"] = r
        except ValueError:
            pass

    safe_limit = min(max(int(limit or 100), 1), 500)
    reviews = list(db.reviews.find(query).sort("createdAt", -1).limit(safe_limit))

    summary_agg = list(
        db.reviews.aggregate([{"$group": {"_id": "$rating", "count": {"$sum": 1}}}])
    )

    distribution = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    total_reviews = 0
    rating_sum = 0

    for row in summary_agg:
        star = row.get("_id")
        if isinstance(star, int) and 1 <= star <= 5:
            count = int(row["count"])
            distribution[str(star)] = count
            total_reviews += count
            rating_sum += star * count

    average_rating = round(rating_sum / total_reviews, 1) if total_reviews > 0 else 0

    return {
        "success": True,
        "stats": {
            "averageRating": average_rating,
            "totalReviews": total_reviews,
            "distribution": distribution,
        },
        "data": serialize_doc(reviews),
    }
