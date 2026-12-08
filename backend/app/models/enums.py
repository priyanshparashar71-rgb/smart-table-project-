from enum import Enum


class UserRole(str, Enum):
    ADMIN = "admin"
    KITCHEN = "kitchen"
    CUSTOMER = "customer"


# Backwards-compatible alias
StaffRole = UserRole


class TableStatus(str, Enum):
    AVAILABLE = "Available"
    OCCUPIED = "Occupied"
    RESERVED = "Reserved"
    UNAVAILABLE = "Unavailable"


class MenuCategory(str, Enum):
    STARTERS = "Starters"
    MAIN_COURSE = "Main Course"
    RICE = "Rice"
    BREADS = "Breads"
    DESSERTS = "Desserts"
    BEVERAGES = "Beverages"


class OrderStatus(str, Enum):
    PENDING = "Pending"
    ACCEPTED = "Accepted"
    PREPARING = "Preparing"
    READY = "Ready"
    SERVED = "Served"
    CANCELLED = "Cancelled"


TABLE_STATUSES = [s.value for s in TableStatus]
MENU_CATEGORIES = [c.value for c in MenuCategory]
ORDER_STATUSES = [s.value for s in OrderStatus]
ACTIVE_ORDER_STATUSES = [
    OrderStatus.PENDING.value,
    OrderStatus.ACCEPTED.value,
    OrderStatus.PREPARING.value,
    OrderStatus.READY.value,
]
