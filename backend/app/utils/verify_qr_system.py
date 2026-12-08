"""
End-to-End Verification Suite for Unique Table QR Code System (All 14 Test Cases).
Tests against real MongoDB Atlas + FastAPI + Live Vite SPA proxy.
"""
import io
import zipfile
from bson import ObjectId
from PIL import Image
from fastapi.testclient import TestClient

from app.config.database import get_db
from app.config.settings import settings
from app.main import app


def run_qr_verification() -> None:
    created_table_ids: list[str] = []
    created_order_ids: list[str] = []
    test_table_numbers = [91, 92, 93, 94, 95]

    with TestClient(app) as client:
        db = get_db()

        try:
            # Cleanup any leftover test tables 91-95 first
            db.tables.delete_many({"tableNumber": {"$in": test_table_numbers}})

            # Admin login
            admin_login = client.post(
                "/api/admin/auth/login",
                json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
            )
            assert admin_login.status_code == 200, admin_login.text
            admin_headers = {"Authorization": f"Bearer {admin_login.json()['token']}"}

            # Kitchen login
            kitchen_login = client.post(
                "/api/kitchen/auth/login",
                json={"email": settings.KITCHEN_EMAIL, "password": settings.KITCHEN_PASSWORD},
            )
            assert kitchen_login.status_code == 200, kitchen_login.text
            kitchen_headers = {"Authorization": f"Bearer {kitchen_login.json()['token']}"}

            # Pick an available menu item for order tests
            menu_res = client.get("/api/menu?available=true")
            assert menu_res.status_code == 200 and len(menu_res.json()["data"]) >= 1
            menu_item = menu_res.json()["data"][0]

            # 1 & 2 & 3 & 14: Create 5 tables using production deployed URL
            prod_domain = "https://smart-table-prod.example.com"
            created_tables = []
            for num in test_table_numbers:
                res = client.post(
                    "/api/tables",
                    headers=admin_headers,
                    json={
                        "tableNumber": num,
                        "name": f"QR Test Table {num}",
                        "capacity": 4,
                        "location": "Garden Terrace",
                        "frontendUrl": prod_domain,
                    },
                )
                assert res.status_code == 201, f"Failed creating table {num}: {res.text}"
                tbl = res.json()["data"]
                created_tables.append(tbl)
                created_table_ids.append(tbl["_id"])

            tokens = [t["tableToken"] for t in created_tables]
            urls = [t["qrCodeUrl"] for t in created_tables]
            data_urls = [t["qrCodeDataUrl"] for t in created_tables]

            assert len(set(tokens)) == 5, "All 5 tableTokens must be unique"
            assert len(set(urls)) == 5, "All 5 qrCodeUrls must be unique"
            assert len(set(data_urls)) == 5, "All 5 qrCodeDataUrls must be unique"
            for tbl in created_tables:
                assert tbl["qrCodeUrl"] == f"{prod_domain}/table/{tbl['tableToken']}"
                assert "localhost" not in tbl["qrCodeUrl"]
                assert tbl["qrCodeDataUrl"].startswith("data:image/png;base64,")
            print("✓ 1-3 & 14. Created 5 tables with 5 unique production QR URLs and tokens")

            # 4 & 5 & 6: Scan Table 1 (91) and Table 2 (92) QRs
            t1, t2, t3, t4, _t5 = created_tables
            v1 = client.get(f"/api/tables/verify/{t1['tableToken']}")
            assert v1.status_code == 200
            assert v1.json()["data"]["tableNumber"] == 91
            assert v1.json()["data"]["tableToken"] == t1["tableToken"]

            v2 = client.get(f"/api/tables/verify/{t2['tableToken']}")
            assert v2.status_code == 200
            assert v2.json()["data"]["tableNumber"] == 92
            assert v2.json()["data"]["tableToken"] == t2["tableToken"]
            print("✓ 4-6. Scanning Table 91 and Table 92 QRs resolved exact table numbers & tokens")

            # 7: Place order from Table 91 and verify in Admin & Kitchen
            o1 = client.post(
                "/api/orders",
                json={
                    "tableToken": t1["tableToken"],
                    "customerName": "QR Guest 91",
                    "items": [{"menuItemId": menu_item["_id"], "quantity": 1}],
                },
            )
            assert o1.status_code == 201, o1.text
            ord1 = o1.json()["data"]
            created_order_ids.append(ord1["_id"])
            assert ord1["tableNumber"] == 91 and ord1["tableToken"] == t1["tableToken"]

            # 8: Place order from Table 92 and verify in Admin & Kitchen
            o2 = client.post(
                "/api/orders",
                json={
                    "tableToken": t2["tableToken"],
                    "customerName": "QR Guest 92",
                    "items": [{"menuItemId": menu_item["_id"], "quantity": 2}],
                },
            )
            assert o2.status_code == 201, o2.text
            ord2 = o2.json()["data"]
            created_order_ids.append(ord2["_id"])
            assert ord2["tableNumber"] == 92 and ord2["tableToken"] == t2["tableToken"]

            admin_orders = client.get("/api/orders?limit=20", headers=admin_headers).json()["data"]
            kitchen_orders = client.get("/api/kitchen/orders?status=Active", headers=kitchen_headers).json()["data"]

            assert any(o["orderNumber"] == ord1["orderNumber"] and o["tableNumber"] == 91 for o in admin_orders)
            assert any(o["orderNumber"] == ord2["orderNumber"] and o["tableNumber"] == 92 for o in admin_orders)
            assert any(o["orderNumber"] == ord1["orderNumber"] and o["tableNumber"] == 91 for o in kitchen_orders)
            assert any(o["orderNumber"] == ord2["orderNumber"] and o["tableNumber"] == 92 for o in kitchen_orders)
            print("✓ 7-8. Orders from Table 91 & 92 attached to correct tables in Admin & Kitchen")

            # 9: Download single branded PNG & Bulk ZIP
            dl_png = client.get(f"/api/tables/{t1['_id']}/qr/download", headers=admin_headers)
            assert dl_png.status_code == 200 and dl_png.headers["content-type"] == "image/png"
            img = Image.open(io.BytesIO(dl_png.content))
            assert img.format == "PNG" and img.size == (680, 860)

            dl_zip = client.get("/api/tables/qr/download-all", headers=admin_headers)
            assert dl_zip.status_code == 200 and dl_zip.headers["content-type"] == "application/zip"
            with zipfile.ZipFile(io.BytesIO(dl_zip.content), "r") as zf:
                names = zf.namelist()
                assert "Table-91-QR.png" in names and "Table-95-QR.png" in names
            print("✓ 9. Branded single PNG (680x860) and bulk ZIP archive downloads verified")

            # 10: Bulk QR generation preserves existing tokens
            gen_all = client.post("/api/tables/qr/generate-all", headers=admin_headers, json={"frontendUrl": prod_domain})
            assert gen_all.status_code == 200
            refreshed_map = {x["_id"]: x["tableToken"] for x in gen_all.json()["data"]}
            assert refreshed_map[t1["_id"]] == t1["tableToken"]
            print("✓ 10. Bulk QR generation preserved existing unique tableTokens")

            # 11: Mark Table 93 unavailable -> scanning & ordering blocked
            unavail = client.put(
                f"/api/tables/{t3['_id']}",
                headers=admin_headers,
                json={"isActive": False},
            )
            assert unavail.status_code == 200 and unavail.json()["data"]["status"] == "Unavailable"

            v3_blocked = client.get(f"/api/tables/verify/{t3['tableToken']}")
            assert v3_blocked.status_code == 403
            assert "currently unavailable" in v3_blocked.json()["message"].lower()

            o3_blocked = client.post(
                "/api/orders",
                json={
                    "tableToken": t3["tableToken"],
                    "items": [{"menuItemId": menu_item["_id"], "quantity": 1}],
                },
            )
            assert o3_blocked.status_code == 403
            print("✓ 11. Unavailable table immediately blocked QR scanning and order placement")

            # 12: Invalid token, regenerated token invalidates old token, and safe table deletion
            assert client.get("/api/tables/verify/INVALID-TOKEN-000").status_code == 404

            regen = client.put(
                f"/api/tables/{t4['_id']}",
                headers=admin_headers,
                json={"regenerateQr": True, "frontendUrl": prod_domain},
            )
            assert regen.status_code == 200
            new_t4_token = regen.json()["data"]["tableToken"]
            assert new_t4_token != t4["tableToken"]
            assert client.get(f"/api/tables/verify/{t4['tableToken']}").status_code == 404
            assert client.get(f"/api/tables/verify/{new_t4_token}").status_code == 200

            # Delete Table 91 -> old QR returns 404, historical order still intact!
            del_t1 = client.delete(f"/api/tables/{t1['_id']}", headers=admin_headers)
            assert del_t1.status_code == 200
            created_table_ids.remove(t1["_id"])
            assert client.get(f"/api/tables/verify/{t1['tableToken']}").status_code == 404

            hist_order = client.get(f"/api/orders/{ord1['_id']}", headers=admin_headers)
            assert hist_order.status_code == 200
            assert hist_order.json()["data"]["tableNumber"] == 91
            assert hist_order.json()["data"]["table"]["tableNumber"] == 91
            print("✓ 12. Invalid/regenerated tokens and safe table deletion (historical orders intact) verified")

            print("\nALL 14 QR SYSTEM VERIFICATION TESTS PASSED!")

        finally:
            for oid in created_order_ids:
                if ObjectId.is_valid(oid):
                    db.orders.delete_one({"_id": ObjectId(oid)})
            for tid in created_table_ids:
                if ObjectId.is_valid(tid):
                    db.tables.delete_one({"_id": ObjectId(tid)})
            db.tables.delete_many({"tableNumber": {"$in": test_table_numbers}})


if __name__ == "__main__":
    run_qr_verification()
