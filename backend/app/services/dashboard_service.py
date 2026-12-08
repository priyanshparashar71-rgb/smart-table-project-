from datetime import datetime, timedelta, timezone

from app.config.database import get_db
from app.models.enums import ORDER_STATUSES
from app.utils.serializers import serialize_doc


def get_dashboard_stats_data() -> dict:
    """Aggregate real-time KPI statistics from MongoDB collections."""
    db = get_db()

    start_of_today = (
        datetime.now()
        .replace(hour=0, minute=0, second=0, microsecond=0)
        .astimezone(timezone.utc)
    )

    total_orders = db.orders.count_documents({})
    order_status_agg = list(
        db.orders.aggregate([{"$group": {"_id": "$status", "count": {"$sum": 1}}}])
    )
    today_revenue_agg = list(
        db.orders.aggregate(
            [
                {
                    "$match": {
                        "createdAt": {"$gte": start_of_today},
                        "status": {"$ne": "Cancelled"},
                    }
                },
                {
                    "$group": {
                        "_id": None,
                        "revenue": {"$sum": "$totalAmount"},
                        "count": {"$sum": 1},
                    }
                },
            ]
        )
    )
    total_revenue_agg = list(
        db.orders.aggregate(
            [
                {"$match": {"status": {"$ne": "Cancelled"}}},
                {"$group": {"_id": None, "revenue": {"$sum": "$totalAmount"}}},
            ]
        )
    )
    table_status_agg = list(
        db.tables.aggregate(
            [
                {"$match": {"isActive": True}},
                {"$group": {"_id": "$status", "count": {"$sum": 1}}},
            ]
        )
    )
    recent_orders = list(
        db.orders.find(
            {},
            {
                "orderNumber": 1,
                "tableNumber": 1,
                "customerName": 1,
                "items": 1,
                "totalAmount": 1,
                "status": 1,
                "createdAt": 1,
            },
        )
        .sort("createdAt", -1)
        .limit(8)
    )
    review_stats_agg = list(
        db.reviews.aggregate(
            [
                {
                    "$group": {
                        "_id": None,
                        "averageRating": {"$avg": "$rating"},
                        "totalReviews": {"$sum": 1},
                    }
                }
            ]
        )
    )
    total_menu_items = db.menuitems.count_documents({})

    order_status_overview = {s: 0 for s in ORDER_STATUSES}
    for row in order_status_agg:
        key = row.get("_id")
        if key in order_status_overview:
            order_status_overview[key] = row["count"]

    table_counts = {"Available": 0, "Occupied": 0, "Reserved": 0}
    for row in table_status_agg:
        key = row.get("_id")
        if key in table_counts:
            table_counts[key] = row["count"]

    total_tables = (
        table_counts["Available"] + table_counts["Occupied"] + table_counts["Reserved"]
    )
    today_revenue = float(today_revenue_agg[0]["revenue"]) if today_revenue_agg else 0.0
    today_orders_count = int(today_revenue_agg[0]["count"]) if today_revenue_agg else 0
    total_revenue = float(total_revenue_agg[0]["revenue"]) if total_revenue_agg else 0.0

    raw_avg = review_stats_agg[0].get("averageRating") if review_stats_agg else None
    average_rating = round(float(raw_avg), 1) if raw_avg else 0
    total_reviews = int(review_stats_agg[0]["totalReviews"]) if review_stats_agg else 0

    return {
        "totalOrders": total_orders,
        "todayOrdersCount": today_orders_count,
        "todayRevenue": round(today_revenue, 2),
        "totalRevenue": round(total_revenue, 2),
        "totalTables": total_tables,
        "availableTables": table_counts["Available"],
        "occupiedTables": table_counts["Occupied"],
        "reservedTables": table_counts["Reserved"],
        "pendingOrders": order_status_overview["Pending"],
        "completedOrders": order_status_overview["Served"],
        "cancelledOrders": order_status_overview["Cancelled"],
        "activeOrders": (
            order_status_overview["Pending"]
            + order_status_overview["Accepted"]
            + order_status_overview["Preparing"]
            + order_status_overview["Ready"]
        ),
        "orderStatusOverview": order_status_overview,
        "recentOrders": serialize_doc(recent_orders),
        "averageRating": average_rating,
        "totalReviews": total_reviews,
        "totalMenuItems": total_menu_items,
    }


def get_revenue_overview_data(days: int = 7) -> list[dict]:
    """Aggregate daily revenue and order count over the past N days."""
    db = get_db()
    clamped_days = min(max(int(days or 7), 1), 30)

    local_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(
        days=clamped_days - 1
    )
    utc_start = local_start.astimezone(timezone.utc)

    agg = list(
        db.orders.aggregate(
            [
                {
                    "$match": {
                        "createdAt": {"$gte": utc_start},
                        "status": {"$ne": "Cancelled"},
                    }
                },
                {
                    "$group": {
                        "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt"}},
                        "revenue": {"$sum": "$totalAmount"},
                        "orders": {"$sum": 1},
                    }
                },
                {"$sort": {"_id": 1}},
            ]
        )
    )

    by_date = {row["_id"]: row for row in agg}
    series = []

    for i in range(clamped_days):
        d = local_start + timedelta(days=i)
        iso_date = d.strftime("%Y-%m-%d")
        label = d.strftime("%b %d").replace(" 0", " ")
        found = by_date.get(iso_date)
        series.append(
            {
                "date": iso_date,
                "label": label,
                "revenue": round(float(found["revenue"]), 2) if found else 0,
                "orders": int(found["orders"]) if found else 0,
            }
        )

    return series


def get_popular_items_data(limit: int = 6) -> list[dict]:
    """Aggregate top-selling menu items from non-cancelled orders."""
    db = get_db()
    clamped_limit = min(max(int(limit or 6), 1), 20)

    items = list(
        db.orders.aggregate(
            [
                {"$match": {"status": {"$ne": "Cancelled"}}},
                {"$unwind": "$items"},
                {
                    "$group": {
                        "_id": "$items.menuItem",
                        "name": {"$first": "$items.name"},
                        "totalOrdered": {"$sum": "$items.quantity"},
                        "totalRevenue": {"$sum": "$items.subtotal"},
                    }
                },
                {"$sort": {"totalOrdered": -1, "totalRevenue": -1}},
                {"$limit": clamped_limit},
                {
                    "$lookup": {
                        "from": "menuitems",
                        "localField": "_id",
                        "foreignField": "_id",
                        "as": "menuDetails",
                    }
                },
                {
                    "$unwind": {
                        "path": "$menuDetails",
                        "preserveNullAndEmptyArrays": True,
                    }
                },
                {
                    "$project": {
                        "menuItemId": "$_id",
                        "name": {"$ifNull": ["$menuDetails.name", "$name"]},
                        "category": {"$ifNull": ["$menuDetails.category", "Menu"]},
                        "price": {"$ifNull": ["$menuDetails.price", 0]},
                        "image": {"$ifNull": ["$menuDetails.image", ""]},
                        "totalOrdered": 1,
                        "totalRevenue": {"$round": ["$totalRevenue", 2]},
                    }
                },
            ]
        )
    )

    return serialize_doc(items)
