from datetime import datetime, timedelta, timezone

from app.config.database import connect_db, get_db
from app.config.settings import settings
from app.middleware.auth_middleware import hash_password
from app.models.enums import MENU_CATEGORIES
from app.services.qr_service import generate_table_qr

SAMPLE_MENU = [
    {
        "name": "Paneer Tikka Platter",
        "description": "Char-grilled cottage cheese marinated in spiced yogurt, served with mint chutney.",
        "price": 260,
        "category": "Starters",
        "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 15,
        "available": True,
    },
    {
        "name": "Crispy Veg Spring Rolls",
        "description": "Golden fried rolls stuffed with julienned vegetables and glass noodles.",
        "price": 190,
        "category": "Starters",
        "image": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 12,
        "available": True,
    },
    {
        "name": "Paneer Butter Masala",
        "description": "Rich tomato and cashew gravy simmered with butter, cream, and soft paneer cubes.",
        "price": 290,
        "category": "Main Course",
        "image": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 18,
        "available": True,
    },
    {
        "name": "Butter Chicken",
        "description": "Tandoori chicken simmered in velvety spiced tomato-butter makhani sauce.",
        "price": 340,
        "category": "Main Course",
        "image": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": False,
        "prepTimeMinutes": 20,
        "available": True,
    },
    {
        "name": "Dal Makhani",
        "description": "Slow-cooked black lentils finished with fresh cream and aromatic tempering.",
        "price": 230,
        "category": "Main Course",
        "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 15,
        "available": True,
    },
    {
        "name": "Hyderabadi Veg Dum Biryani",
        "description": "Fragrant basmati rice layered with spiced seasonal vegetables, saffron, and mint.",
        "price": 240,
        "category": "Rice",
        "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 20,
        "available": True,
    },
    {
        "name": "Jeera Rice",
        "description": "Steamed long-grain basmati rice tempered with roasted cumin seeds and ghee.",
        "price": 150,
        "category": "Rice",
        "image": "https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 10,
        "available": True,
    },
    {
        "name": "Garlic Butter Naan",
        "description": "Soft tandoor-baked leavened flatbread brushed with roasted garlic and butter.",
        "price": 75,
        "category": "Breads",
        "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 8,
        "available": True,
    },
    {
        "name": "Tandoori Roti",
        "description": "Whole wheat flatbread baked fresh in a traditional clay tandoor.",
        "price": 40,
        "category": "Breads",
        "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 6,
        "available": True,
    },
    {
        "name": "Warm Gulab Jamun (2 pcs)",
        "description": "Soft milk-solid dumplings soaked in cardamom and rose-scented sugar syrup.",
        "price": 110,
        "category": "Desserts",
        "image": "https://images.unsplash.com/photo-1589119908995-c6837fa14848?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 5,
        "available": True,
    },
    {
        "name": "Chocolate Brownie Sundae",
        "description": "Warm fudge brownie topped with vanilla bean ice cream and dark chocolate drizzle.",
        "price": 180,
        "category": "Desserts",
        "image": "https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 8,
        "available": True,
    },
    {
        "name": "Classic Cold Coffee",
        "description": "Chilled espresso blended with creamy milk, vanilla ice cream, and cocoa dust.",
        "price": 130,
        "category": "Beverages",
        "image": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 5,
        "available": True,
    },
    {
        "name": "Fresh Mint Mojito (Mocktail)",
        "description": "Sparkling lime cooler muddled with garden-fresh mint leaves and crushed ice.",
        "price": 120,
        "category": "Beverages",
        "image": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80",
        "isVegetarian": True,
        "prepTimeMinutes": 5,
        "available": True,
    },
]

SAMPLE_REVIEWS = [
    {
        "customerName": "Aarav Sharma",
        "tableNumber": 2,
        "orderNumber": "",
        "rating": 5,
        "comment": "Scanning the QR at the table made ordering effortless. Paneer Butter Masala and Garlic Naan arrived piping hot!",
    },
    {
        "customerName": "Priya Nair",
        "tableNumber": 4,
        "orderNumber": "",
        "rating": 5,
        "comment": "Loved seeing live kitchen updates on my phone. Great ambiance and super quick service.",
    },
    {
        "customerName": "Rohan Verma",
        "tableNumber": 1,
        "orderNumber": "",
        "rating": 4,
        "comment": "Hyderabadi Biryani and Cold Coffee were delicious. Very clean digital menu experience.",
    },
    {
        "customerName": "Sneha Kulkarni",
        "tableNumber": 5,
        "orderNumber": "",
        "rating": 5,
        "comment": "Zero waiting for menus or bills. Smooth ordering and generous portions.",
    },
]


def ensure_staff_accounts() -> None:
    """Create default Admin and Kitchen accounts only if they do not already exist."""
    db = get_db()
    now = datetime.now(timezone.utc)

    admin_email = settings.ADMIN_EMAIL.lower().strip()
    if not db.admins.find_one({"email": admin_email}):
        db.admins.insert_one(
            {
                "name": "Restaurant Admin",
                "email": admin_email,
                "password": hash_password(settings.ADMIN_PASSWORD),
                "role": "admin",
                "isActive": True,
                "lastLogin": None,
                "createdAt": now,
                "updatedAt": now,
            }
        )

    kitchen_email = settings.KITCHEN_EMAIL.lower().strip()
    if not db.admins.find_one({"email": kitchen_email}):
        db.admins.insert_one(
            {
                "name": "Head Chef (KDS)",
                "email": kitchen_email,
                "password": hash_password(settings.KITCHEN_PASSWORD),
                "role": "kitchen",
                "shift": "Full Day",
                "phone": "",
                "isActive": True,
                "lastLogin": None,
                "createdAt": now,
                "updatedAt": now,
            }
        )


def ensure_default_categories_and_settings() -> None:
    """Ensure food categories and restaurant settings exist idempotently."""
    db = get_db()
    now = datetime.now(timezone.utc)

    if db.categories.count_documents({}) == 0:
        for idx, cat_name in enumerate(MENU_CATEGORIES, start=1):
            db.categories.insert_one(
                {
                    "name": cat_name,
                    "description": f"{cat_name} dishes",
                    "displayOrder": idx,
                    "isActive": True,
                    "createdAt": now,
                    "updatedAt": now,
                }
            )

    if not db.restaurant_settings.find_one({"key": "default"}):
        db.restaurant_settings.insert_one(
            {
                "key": "default",
                "restaurantName": "Smart Table QR Bistro",
                "tagline": "Fine Dining & Contactless Table Ordering",
                "address": "101 Heritage Boulevard, Connaught Place, New Delhi",
                "phone": "+91 98765 43210",
                "email": "hello@smarttableqr.com",
                "openingHours": "11:00 AM – 11:30 PM (Daily)",
                "currency": "INR",
                "allowGuestOrdering": True,
                "deployedFrontendUrl": "",
                "createdAt": now,
                "updatedAt": now,
            }
        )


def ensure_sample_customer() -> None:
    """Ensure one demo customer account exists when customers collection is empty."""
    db = get_db()
    now = datetime.now(timezone.utc)
    if db.customers.count_documents({}) == 0:
        db.customers.insert_one(
            {
                "name": "Aarav Guest",
                "email": "customer@smarttableqr.com",
                "phone": "9876543210",
                "password": hash_password("Customer@1234"),
                "role": "customer",
                "isActive": True,
                "lastLogin": None,
                "createdAt": now,
                "updatedAt": now,
            }
        )


def seed_database(silent: bool = False) -> None:
    """Idempotently seed initial data without touching existing records."""
    db = get_db()
    now = datetime.now(timezone.utc)

    ensure_staff_accounts()
    ensure_default_categories_and_settings()
    ensure_sample_customer()

    # Tables
    if db.tables.count_documents({}) == 0:
        table_configs = [
            {"tableNumber": 1, "name": "Table 1", "capacity": 2, "location": "Window Side", "status": "Available"},
            {"tableNumber": 2, "name": "Table 2", "capacity": 4, "location": "Main Hall", "status": "Occupied"},
            {"tableNumber": 3, "name": "Table 3", "capacity": 4, "location": "Main Hall", "status": "Available"},
            {"tableNumber": 4, "name": "Table 4", "capacity": 6, "location": "Family Lounge", "status": "Reserved"},
            {"tableNumber": 5, "name": "Table 5", "capacity": 4, "location": "Patio", "status": "Occupied"},
            {"tableNumber": 6, "name": "Table 6", "capacity": 2, "location": "Patio", "status": "Available"},
        ]
        tables = []
        for cfg in table_configs:
            token, qr_url, qr_data_url = generate_table_qr(cfg["tableNumber"])
            doc = {
                **cfg,
                "tableToken": token,
                "qrCodeUrl": qr_url,
                "qrCodeDataUrl": qr_data_url,
                "isActive": True,
                "createdAt": now,
                "updatedAt": now,
            }
            res = db.tables.insert_one(doc)
            doc["_id"] = res.inserted_id
            tables.append(doc)
    else:
        tables = list(db.tables.find().sort("tableNumber", 1))
        for tbl in tables:
            if not tbl.get("tableToken"):
                token, qr_url, qr_data_url = generate_table_qr(tbl["tableNumber"])
                db.tables.update_one(
                    {"_id": tbl["_id"]},
                    {
                        "$set": {
                            "tableToken": token,
                            "qrCodeUrl": qr_url,
                            "qrCodeDataUrl": qr_data_url,
                            "updatedAt": now,
                        }
                    },
                )
                tbl["tableToken"] = token
                tbl["qrCodeUrl"] = qr_url
                tbl["qrCodeDataUrl"] = qr_data_url

    # Menu Items
    if db.menuitems.count_documents({}) == 0:
        menu_docs = [{**item, "createdAt": now, "updatedAt": now} for item in SAMPLE_MENU]
        db.menuitems.insert_many(menu_docs)
        menu_items = list(db.menuitems.find())
    else:
        menu_items = list(db.menuitems.find())

    # Sample Orders
    if db.orders.count_documents({}) == 0 and len(tables) >= 5 and len(menu_items) >= 13:
        def build_items(pairs: list[tuple[int, int]]) -> dict:
            built = []
            for idx, qty in pairs:
                m = menu_items[idx]
                built.append(
                    {
                        "menuItem": m["_id"],
                        "name": m["name"],
                        "price": m["price"],
                        "quantity": qty,
                        "subtotal": m["price"] * qty,
                    }
                )
            total = sum(i["subtotal"] for i in built)
            return {"items": built, "totalAmount": total}

        seed_orders = [
            {
                "orderNumber": "ORD-SEED-1001",
                "table": tables[0]["_id"],
                "tableNumber": tables[0]["tableNumber"],
                "customerName": "Aarav Sharma",
                "customerNote": "",
                **build_items([(2, 1), (7, 2), (11, 2)]),
                "status": "Served",
                "createdAt": now - timedelta(days=3),
                "updatedAt": now - timedelta(days=3),
            },
            {
                "orderNumber": "ORD-SEED-1002",
                "table": tables[2]["_id"],
                "tableNumber": tables[2]["tableNumber"],
                "customerName": "Meera Patel",
                "customerNote": "",
                **build_items([(0, 1), (5, 2), (12, 2)]),
                "status": "Served",
                "createdAt": now - timedelta(days=2),
                "updatedAt": now - timedelta(days=2),
            },
            {
                "orderNumber": "ORD-SEED-1003",
                "table": tables[3]["_id"],
                "tableNumber": tables[3]["tableNumber"],
                "customerName": "Kabir Mehta",
                "customerNote": "",
                **build_items([(3, 2), (7, 3), (9, 2)]),
                "status": "Served",
                "createdAt": now - timedelta(days=1),
                "updatedAt": now - timedelta(days=1),
            },
            {
                "orderNumber": "ORD-SEED-1004",
                "table": tables[1]["_id"],
                "tableNumber": tables[1]["tableNumber"],
                "customerName": "Ananya Rao",
                "customerNote": "Less spicy please",
                **build_items([(0, 1), (2, 1), (7, 2)]),
                "status": "Preparing",
                "createdAt": now - timedelta(hours=1),
                "updatedAt": now - timedelta(hours=1),
            },
            {
                "orderNumber": "ORD-SEED-1005",
                "table": tables[4]["_id"],
                "tableNumber": tables[4]["tableNumber"],
                "customerName": "Vikram Singh",
                "customerNote": "",
                **build_items([(5, 1), (11, 2), (10, 1)]),
                "status": "Pending",
                "createdAt": now - timedelta(minutes=10),
                "updatedAt": now - timedelta(minutes=10),
            },
        ]
        db.orders.insert_many(seed_orders)

    # Sample Reviews
    if db.reviews.count_documents({}) == 0:
        review_docs = [{**r, "createdAt": now, "updatedAt": now} for r in SAMPLE_REVIEWS]
        db.reviews.insert_many(review_docs)

    if not silent:
        print("Python seed completed successfully.")


if __name__ == "__main__":
    connect_db()
    seed_database(silent=False)
