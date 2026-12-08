from typing import Optional
from pymongo import MongoClient, ASCENDING, DESCENDING, TEXT
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config.settings import settings

_client: Optional[MongoClient] = None
_db: Optional[Database] = None


def connect_db() -> Database:
    """Initialize and verify the PyMongo MongoClient connection to MongoDB Atlas."""
    global _client, _db

    if _db is not None:
        return _db

    if not settings.MONGODB_URI:
        raise RuntimeError("MONGODB_URI is not defined in environment variables.")

    _client = MongoClient(
        settings.MONGODB_URI,
        serverSelectionTimeoutMS=10000,
        tz_aware=True,
    )
    _client.admin.command("ping")
    _db = _client[settings.MONGODB_DB_NAME]
    ensure_indexes(_db)
    print(f"MongoDB Connected (PyMongo): db={_db.name}")
    return _db


def ensure_indexes(db: Database) -> None:
    """Create non-destructive indexes across all collections."""
    try:
        db.admins.create_index([("email", ASCENDING)], unique=True)
        db.admins.create_index([("role", ASCENDING)])

        db.customers.create_index([("email", ASCENDING)], unique=True)
        db.customers.create_index([("isActive", ASCENDING)])

        db.categories.create_index([("name", ASCENDING)], unique=True)
        db.restaurant_settings.create_index([("key", ASCENDING)], unique=True)

        db.tables.create_index([("tableNumber", ASCENDING)], unique=True)
        db.tables.create_index([("tableToken", ASCENDING)], unique=True, sparse=True)
        db.tables.create_index([("status", ASCENDING)])

        db.menuitems.create_index([("category", ASCENDING)])
        db.menuitems.create_index([("available", ASCENDING)])
        db.menuitems.create_index([("name", TEXT), ("description", TEXT)])

        db.orders.create_index([("orderNumber", ASCENDING)], unique=True)
        db.orders.create_index([("tableNumber", ASCENDING)])
        db.orders.create_index([("tableToken", ASCENDING)])
        db.orders.create_index([("customerId", ASCENDING)])
        db.orders.create_index([("status", ASCENDING)])
        db.orders.create_index([("createdAt", DESCENDING)])

        db.reviews.create_index([("rating", ASCENDING)])
        db.reviews.create_index([("createdAt", DESCENDING)])
    except PyMongoError as exc:
        print(f"Warning ensuring MongoDB indexes: {exc}")


def get_db() -> Database:
    """Return active PyMongo database instance, connecting if needed."""
    if _db is None:
        return connect_db()
    return _db


def check_db_health() -> str:
    """Return 'connected' or 'disconnected' based on live ping."""
    try:
        if _client is None:
            return "disconnected"
        _client.admin.command("ping")
        return "connected"
    except Exception:
        return "disconnected"


def close_db() -> None:
    """Close MongoClient cleanly on application shutdown."""
    global _client, _db
    if _client is not None:
        _client.close()
        _client = None
        _db = None
