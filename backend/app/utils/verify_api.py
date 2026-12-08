"""
Comprehensive End-to-End Verification Suite for 3-Portal Role-Based Smart Table QR.
Tests Customer Portal, Admin Portal, Kitchen Portal, RBAC isolation, QR system,
staff credential management, categories, settings, sales reports, and order lifecycle.
"""
from io import BytesIO
from bson import ObjectId
from PIL import Image
from fastapi.testclient import TestClient

from app.config.database import get_db
from app.config.settings import settings
from app.main import app


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (20, 20), color=(184, 134, 11))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def run_verification() -> None:
    created_customer_id = None
    created_staff_id = None
    created_cat_id = None
    created_table_id = None
    created_menu_id = None
    created_order_id = None
    created_review_id = None

    with TestClient(app) as client:
        db = get_db()

        try:
            # 1. Health, Public Settings & Swagger UI
            health = client.get("/api/health")
            assert health.status_code == 200 and health.json()["database"] == "connected"
            pub_settings = client.get("/api/settings/public")
            assert pub_settings.status_code == 200 and pub_settings.json()["data"]["restaurantName"]
            pub_cats = client.get("/api/categories")
            assert pub_cats.status_code == 200 and len(pub_cats.json()["data"]) >= 6
            assert client.get("/docs").status_code == 200
            print("✓ 1. Health, public restaurant settings, categories, and /docs verified")

            # 2. Customer Registration & Login + Privilege Escalation Prevention
            test_cust_email = "e2e.customer@smarttableqr.com"
            db.customers.delete_one({"email": test_cust_email})

            reg = client.post(
                "/api/customer/auth/register",
                json={
                    "name": "E2E Customer",
                    "email": test_cust_email,
                    "phone": "9998887776",
                    "password": "CustPass@123",
                    "role": "admin",  # Attempt privilege escalation - must be ignored
                },
            )
            assert reg.status_code == 201, reg.text
            cust_data = reg.json()["user"]
            created_customer_id = cust_data["id"]
            assert cust_data["role"] == "customer"
            cust_token = reg.json()["token"]
            cust_headers = {"Authorization": f"Bearer {cust_token}"}

            cust_login = client.post(
                "/api/customer/auth/login",
                json={"email": test_cust_email, "password": "CustPass@123"},
            )
            assert cust_login.status_code == 200
            assert client.get("/api/customer/auth/me", headers=cust_headers).status_code == 200

            # Customer must NOT be able to log into Admin or Kitchen portals
            assert client.post(
                "/api/admin/auth/login",
                json={"email": test_cust_email, "password": "CustPass@123"},
            ).status_code == 401
            assert client.post(
                "/api/kitchen/auth/login",
                json={"email": test_cust_email, "password": "CustPass@123"},
            ).status_code == 401
            print("✓ 2. Customer registration, login, and role lock verified")

            # 3. Customer Cannot Access Admin or Kitchen Routes
            assert client.get("/api/dashboard/stats", headers=cust_headers).status_code == 403
            assert client.get("/api/admin/staff", headers=cust_headers).status_code == 403
            assert client.get("/api/admin/customers", headers=cust_headers).status_code == 403
            assert client.get("/api/admin/settings", headers=cust_headers).status_code == 403
            assert client.get("/api/admin/reports/sales", headers=cust_headers).status_code == 403
            assert client.get("/api/tables", headers=cust_headers).status_code == 403
            assert client.get("/api/kitchen/orders", headers=cust_headers).status_code == 403
            print("✓ 3. Customer blocked (403) from all Admin & Kitchen routes")

            # 4. Admin Exclusive Login
            admin_login = client.post(
                "/api/admin/auth/login",
                json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
            )
            assert admin_login.status_code == 200, admin_login.text
            admin_token = admin_login.json()["token"]
            admin_headers = {"Authorization": f"Bearer {admin_token}"}
            assert client.get("/api/admin/auth/me", headers=admin_headers).status_code == 200

            # Kitchen default demo cannot log into Admin Portal
            assert client.post(
                "/api/admin/auth/login",
                json={"email": settings.KITCHEN_EMAIL, "password": settings.KITCHEN_PASSWORD},
            ).status_code == 401
            print("✓ 4. Exclusive Admin authentication verified")

            # 5. Admin Creates & Manages Individual Kitchen Staff Credentials
            test_chef_email = "e2e.chef@smarttableqr.com"
            db.admins.delete_one({"email": test_chef_email})

            staff_res = client.post(
                "/api/admin/staff",
                headers=admin_headers,
                json={
                    "name": "Chef E2E",
                    "email": test_chef_email,
                    "password": "ChefPass@123",
                    "phone": "9876500000",
                    "shift": "Evening",
                },
            )
            assert staff_res.status_code == 201, staff_res.text
            created_staff_id = staff_res.json()["data"]["_id"]

            # Kitchen staff logs in with their own credentials
            k_login = client.post(
                "/api/kitchen/auth/login",
                json={"email": test_chef_email, "password": "ChefPass@123"},
            )
            assert k_login.status_code == 200, k_login.text
            kitchen_token = k_login.json()["token"]
            kitchen_headers = {"Authorization": f"Bearer {kitchen_token}"}

            # Admin resets kitchen staff password and verifies new password works
            reset_pw = client.patch(
                f"/api/admin/staff/{created_staff_id}/reset-password",
                headers=admin_headers,
                json={"newPassword": "ChefNew@456"},
            )
            assert reset_pw.status_code == 200
            assert client.post(
                "/api/kitchen/auth/login",
                json={"email": test_chef_email, "password": "ChefNew@456"},
            ).status_code == 200
            print("✓ 5. Admin Kitchen Staff creation, login, and password reset verified")

            # 6. Kitchen Staff Cannot Access Admin / Revenue / Customer / Settings / Delete Menu
            assert client.get("/api/dashboard/stats", headers=kitchen_headers).status_code == 403
            assert client.get("/api/admin/customers", headers=kitchen_headers).status_code == 403
            assert client.get("/api/admin/settings", headers=kitchen_headers).status_code == 403
            assert client.get("/api/admin/reports/sales", headers=kitchen_headers).status_code == 403
            assert client.get("/api/tables", headers=kitchen_headers).status_code == 403
            assert client.delete("/api/menu/000000000000000000000000", headers=kitchen_headers).status_code == 403
            print("✓ 6. Kitchen staff strictly blocked (403) from Admin/Financial/Settings/Menu routes")

            # 7. Admin Table & QR Creation + Category & Menu Creation
            test_table_num = 97
            db.tables.delete_one({"tableNumber": test_table_num})
            tbl_res = client.post(
                "/api/tables",
                headers=admin_headers,
                json={
                    "tableNumber": test_table_num,
                    "name": "QR Verify Table 97",
                    "capacity": 4,
                    "location": "Patio",
                    "frontendUrl": "https://smart-table.example.com",
                },
            )
            assert tbl_res.status_code == 201, tbl_res.text
            created_table_id = tbl_res.json()["data"]["_id"]
            table_token = tbl_res.json()["data"]["tableToken"]
            assert tbl_res.json()["data"]["qrCodeUrl"] == f"https://smart-table.example.com/table/{table_token}"

            # Public QR table verify
            verify_res = client.get(f"/api/tables/verify/{table_token}")
            assert verify_res.status_code == 200 and verify_res.json()["data"]["tableNumber"] == test_table_num

            # Create custom category + menu item
            cat_res = client.post(
                "/api/admin/categories",
                headers=admin_headers,
                json={"name": "E2E Specials", "displayOrder": 99},
            )
            assert cat_res.status_code == 201, cat_res.text
            created_cat_id = cat_res.json()["data"]["_id"]

            menu_res = client.post(
                "/api/menu",
                headers=admin_headers,
                data={
                    "name": "Royal Gold Thali",
                    "description": "E2E verified specialty thali",
                    "price": "450",
                    "category": "E2E Specials",
                    "available": "true",
                },
                files={"imageFile": ("thali.png", _make_png_bytes(), "image/png")},
            )
            assert menu_res.status_code == 201, menu_res.text
            created_menu_id = menu_res.json()["data"]["_id"]
            print("✓ 7. QR Table (/table/97), Category, and Menu CRUD verified")

            # 8. Customer Places Order & Views Order History
            ord_res = client.post(
                "/api/orders",
                headers=cust_headers,
                json={
                    "tableId": test_table_num,
                    "customerNote": "Extra saffron please",
                    "items": [{"menuItemId": created_menu_id, "quantity": 2, "price": 1}],
                },
            )
            assert ord_res.status_code == 201, ord_res.text
            order_doc = ord_res.json()["data"]
            created_order_id = order_doc["_id"]
            order_number = order_doc["orderNumber"]
            assert order_doc["totalAmount"] == 900.0

            cust_orders = client.get("/api/customer/orders", headers=cust_headers)
            assert cust_orders.status_code == 200
            assert any(o["orderNumber"] == order_number for o in cust_orders.json()["data"])
            print(f"✓ 8. Customer placed order {order_number} (₹900) and viewed it in order history")

            # 9. Kitchen Sees Order & Updates Status -> Served
            k_orders = client.get("/api/kitchen/orders?status=Active", headers=kitchen_headers)
            assert k_orders.status_code == 200
            assert any(o["orderNumber"] == order_number for o in k_orders.json()["data"])

            for st in ["Accepted", "Preparing", "Ready", "Served"]:
                upd = client.patch(
                    f"/api/kitchen/orders/{created_order_id}/status",
                    headers=kitchen_headers,
                    json={"status": st},
                )
                assert upd.status_code == 200 and upd.json()["data"]["status"] == st

            assert client.get(f"/api/tables/verify/{test_table_num}").json()["data"]["status"] == "Available"
            print("✓ 9. Kitchen KDS received order and transitioned status through Served")

            # 10. Admin Customers, Sales Report, Settings, and Review
            cust_admin_list = client.get("/api/admin/customers?search=e2e.customer", headers=admin_headers)
            assert cust_admin_list.status_code == 200
            matched_cust = cust_admin_list.json()["data"][0]
            assert matched_cust["orderCount"] >= 1 and matched_cust["totalSpent"] >= 900.0

            report = client.get("/api/admin/reports/sales", headers=admin_headers)
            assert report.status_code == 200 and report.json()["summary"]["totalRevenue"] >= 900.0

            rev_res = client.post(
                "/api/reviews",
                json={
                    "customerName": "E2E Customer",
                    "tableNumber": test_table_num,
                    "orderNumber": order_number,
                    "rating": 5,
                    "comment": "Awesome 3-portal redesign!",
                },
            )
            assert rev_res.status_code == 201
            created_review_id = rev_res.json()["data"]["_id"]
            print("✓ 10. Admin Customer metrics, Sales Reports, and Customer Review verified")

            # 11. Deactivating Kitchen Staff Blocks Future Login
            deact = client.put(
                f"/api/admin/staff/{created_staff_id}",
                headers=admin_headers,
                json={"isActive": False},
            )
            assert deact.status_code == 200
            assert client.post(
                "/api/kitchen/auth/login",
                json={"email": test_chef_email, "password": "ChefNew@456"},
            ).status_code == 403
            print("✓ 11. Kitchen staff deactivation immediately blocks login")

            print("\nALL 3-PORTAL END-TO-END VERIFICATION TESTS PASSED!")

        finally:
            if created_review_id and ObjectId.is_valid(created_review_id):
                db.reviews.delete_one({"_id": ObjectId(created_review_id)})
            if created_order_id and ObjectId.is_valid(created_order_id):
                db.orders.delete_one({"_id": ObjectId(created_order_id)})
            if created_menu_id:
                client.delete(f"/api/menu/{created_menu_id}", headers={"Authorization": f"Bearer {admin_token}"}) if 'admin_token' in locals() else db.menuitems.delete_one({"_id": ObjectId(created_menu_id)})
            if created_cat_id and ObjectId.is_valid(created_cat_id):
                db.categories.delete_one({"_id": ObjectId(created_cat_id)})
            if created_table_id and ObjectId.is_valid(created_table_id):
                db.tables.delete_one({"_id": ObjectId(created_table_id)})
            if created_staff_id and ObjectId.is_valid(created_staff_id):
                db.admins.delete_one({"_id": ObjectId(created_staff_id)})
            if created_customer_id and ObjectId.is_valid(created_customer_id):
                db.customers.delete_one({"_id": ObjectId(created_customer_id)})


if __name__ == "__main__":
    run_verification()
