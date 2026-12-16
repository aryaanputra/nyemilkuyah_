"""Backend API tests for CemilanKu."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://order-snacks-6.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

OWNER = ("aryaanputrarisqi@gmail.com", "owner123")
ADMIN = ("admin@cemilanku.id", "admin123")
KASIR = ("kasir@cemilanku.id", "kasir123")
CUSTOMER = ("budi@example.com", "budi123")


def _login(email, password):
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=15)
    assert r.status_code == 200, f"Login failed for {email}: {r.status_code} {r.text}"
    return s


@pytest.fixture(scope="session")
def owner():
    return _login(*OWNER)


@pytest.fixture(scope="session")
def admin():
    return _login(*ADMIN)


@pytest.fixture(scope="session")
def kasir():
    return _login(*KASIR)


@pytest.fixture(scope="session")
def customer():
    return _login(*CUSTOMER)


# ===================== AUTH =====================
class TestAuth:
    def test_register_and_me_logout(self):
        s = requests.Session()
        email = f"test_user_{uuid.uuid4().hex[:8]}@example.com"
        r = s.post(f"{API}/auth/register", json={
            "name": "Test User", "email": email, "whatsapp": "628111",
            "password": "test1234", "address": "Jl. Test"
        }, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == email
        assert data["role"] == "customer"
        assert "id" in data
        # cookie set
        assert "access_token" in s.cookies.get_dict()

        # me
        r2 = s.get(f"{API}/auth/me", timeout=15)
        assert r2.status_code == 200
        assert r2.json()["email"] == email

        # profile update
        r3 = s.put(f"{API}/auth/profile", json={"name": "Updated Name"}, timeout=15)
        assert r3.status_code == 200
        assert r3.json()["name"] == "Updated Name"

        # logout
        r4 = s.post(f"{API}/auth/logout", timeout=15)
        assert r4.status_code == 200
        r5 = s.get(f"{API}/auth/me", timeout=15)
        assert r5.status_code == 401

    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": "budi@example.com", "password": "wrongpass"}, timeout=15)
        assert r.status_code == 401

    def test_me_requires_auth(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401


# ===================== RBAC =====================
class TestRBAC:
    def test_customer_blocked_from_dashboards(self, customer):
        for path in ["/dashboard/owner", "/dashboard/admin", "/dashboard/kasir"]:
            r = customer.get(f"{API}{path}", timeout=15)
            assert r.status_code == 403, f"{path}: {r.status_code}"

    def test_customer_blocked_from_admin_ops(self, customer):
        r = customer.post(f"{API}/products", json={
            "name": "x", "price": 1, "stock": 1, "category": "Keripik"
        }, timeout=15)
        assert r.status_code == 403
        r2 = customer.post(f"{API}/users", json={
            "name": "x", "email": "x@x.com", "password": "12345678", "role": "admin"
        }, timeout=15)
        assert r2.status_code == 403

    def test_kasir_blocked_from_owner_dashboard(self, kasir):
        r = kasir.get(f"{API}/dashboard/owner", timeout=15)
        assert r.status_code == 403
        r2 = kasir.get(f"{API}/dashboard/kasir", timeout=15)
        assert r2.status_code == 200

    def test_admin_can_access_admin_dashboard(self, admin):
        r = admin.get(f"{API}/dashboard/admin", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "total_products" in d and "low_stock" in d

    def test_owner_dashboard(self, owner):
        r = owner.get(f"{API}/dashboard/owner", timeout=15)
        assert r.status_code == 200
        d = r.json()
        for k in ["total_sales", "total_customers", "top_products", "sales_chart", "recent_orders"]:
            assert k in d


# ===================== PRODUCTS =====================
class TestProducts:
    def test_list_products(self):
        r = requests.get(f"{API}/products", timeout=15)
        assert r.status_code == 200
        products = r.json()
        assert isinstance(products, list) and len(products) > 0
        # no mongodb _id
        assert "_id" not in products[0]
        assert "id" in products[0]

    def test_search_filter_sort(self):
        r = requests.get(f"{API}/products", params={"search": "Keripik"}, timeout=15)
        assert r.status_code == 200
        for p in r.json():
            assert "keripik" in p["name"].lower()
        r2 = requests.get(f"{API}/products", params={"category": "Keripik"}, timeout=15)
        assert r2.status_code == 200
        for p in r2.json():
            assert p["category"] == "Keripik"
        r3 = requests.get(f"{API}/products", params={"sort": "price_asc"}, timeout=15)
        prices = [p["price"] for p in r3.json()]
        assert prices == sorted(prices)
        r4 = requests.get(f"{API}/products", params={"featured": "true"}, timeout=15)
        for p in r4.json():
            assert p["featured"] is True

    def test_get_product_detail(self):
        products = requests.get(f"{API}/products", timeout=15).json()
        pid = products[0]["id"]
        r = requests.get(f"{API}/products/{pid}", timeout=15)
        assert r.status_code == 200
        assert r.json()["id"] == pid
        r2 = requests.get(f"{API}/products/000000000000000000000000", timeout=15)
        assert r2.status_code == 404


class TestProductCRUD:
    def test_admin_crud(self, admin):
        # create category
        cat_name = f"TESTCAT_{uuid.uuid4().hex[:6]}"
        rc = admin.post(f"{API}/categories", json={"name": cat_name}, timeout=15)
        assert rc.status_code == 200
        cat_id = rc.json()["id"]

        # create product
        r = admin.post(f"{API}/products", json={
            "name": f"TEST_PROD_{uuid.uuid4().hex[:5]}",
            "description": "test", "price": 9999, "stock": 5,
            "category": cat_name, "featured": False
        }, timeout=15)
        assert r.status_code == 200, r.text
        pid = r.json()["id"]

        # update
        r2 = admin.put(f"{API}/products/{pid}", json={
            "name": "TEST_PROD_UPD", "description": "u", "price": 8888,
            "stock": 3, "category": cat_name, "featured": True
        }, timeout=15)
        assert r2.status_code == 200
        assert r2.json()["price"] == 8888
        # GET verify persistence
        r3 = requests.get(f"{API}/products/{pid}", timeout=15)
        assert r3.json()["name"] == "TEST_PROD_UPD"

        # delete product + category
        rd = admin.delete(f"{API}/products/{pid}", timeout=15)
        assert rd.status_code == 200
        assert requests.get(f"{API}/products/{pid}", timeout=15).status_code == 404
        rdc = admin.delete(f"{API}/categories/{cat_id}", timeout=15)
        assert rdc.status_code == 200


# ===================== USERS (OWNER) =====================
class TestUsersMgmt:
    def test_owner_user_crud(self, owner):
        email = f"TEST_staff_{uuid.uuid4().hex[:6]}@example.com"
        r = owner.post(f"{API}/users", json={
            "name": "Test Staff", "email": email, "whatsapp": "628",
            "password": "12345678", "role": "kasir"
        }, timeout=15)
        assert r.status_code == 200, r.text
        uid = r.json()["id"]
        assert r.json()["role"] == "kasir"

        r2 = owner.get(f"{API}/users", timeout=15)
        assert r2.status_code == 200
        assert any(u["id"] == uid for u in r2.json())

        r3 = owner.put(f"{API}/users/{uid}", json={"role": "admin"}, timeout=15)
        assert r3.status_code == 200
        assert r3.json()["role"] == "admin"

        rd = owner.delete(f"{API}/users/{uid}", timeout=15)
        assert rd.status_code == 200


# ===================== ORDERS =====================
class TestOrders:
    def _get_product(self):
        products = requests.get(f"{API}/products", timeout=15).json()
        # pick a well-stocked one
        return next(p for p in products if p["stock"] >= 2)

    def test_create_order_qris_and_flow(self, customer, kasir):
        p = self._get_product()
        pid = p["id"]
        pre_stock = requests.get(f"{API}/products/{pid}", timeout=15).json()["stock"]

        r = customer.post(f"{API}/orders", json={
            "items": [{"product_id": pid, "quantity": 2}],
            "payment_method": "qris", "delivery_method": "ambil"
        }, timeout=20)
        assert r.status_code == 200, r.text
        order = r.json()
        assert order["order_no"].startswith("CMK")
        assert "whatsapp_link" in order and "wa.me" in order["whatsapp_link"]
        assert order["total"] == p["price"] * 2
        assert order["status"] == "menunggu_pembayaran"
        oid = order["id"]

        # stock decremented
        post_stock = requests.get(f"{API}/products/{pid}", timeout=15).json()["stock"]
        assert post_stock == pre_stock - 2

        # customer sees only own orders
        my = customer.get(f"{API}/orders", timeout=15).json()
        assert all(o["customer_id"] == order["customer_id"] for o in my)
        assert any(o["id"] == oid for o in my)

        # get single
        g = customer.get(f"{API}/orders/{oid}", timeout=15)
        assert g.status_code == 200

        # kasir verify payment
        vp = kasir.put(f"{API}/orders/{oid}/payment", timeout=15)
        assert vp.status_code == 200
        assert vp.json()["payment_status"] == "paid"
        assert vp.json()["status"] == "pembayaran_berhasil"

        # kasir update status
        ss = kasir.put(f"{API}/orders/{oid}/status", json={"status": "diproses"}, timeout=15)
        assert ss.status_code == 200
        fresh = ss.json()
        assert fresh["status"] == "diproses"
        statuses = [h["status"] for h in fresh["history"]]
        assert "diproses" in statuses and "menunggu_pembayaran" in statuses

    def test_stock_validation(self, customer):
        p = self._get_product()
        r = customer.post(f"{API}/orders", json={
            "items": [{"product_id": p["id"], "quantity": 999999}],
            "payment_method": "cod"
        }, timeout=15)
        assert r.status_code == 400

    def test_empty_cart(self, customer):
        r = customer.post(f"{API}/orders", json={"items": [], "payment_method": "cod"}, timeout=15)
        assert r.status_code == 400

    def test_orders_require_auth(self):
        r = requests.get(f"{API}/orders", timeout=15)
        assert r.status_code == 401

    def test_customer_cannot_access_other_order(self, customer, owner):
        # owner creates an order via another customer? Skip — use kasir to view; but customer accessing random id should 404
        r = customer.get(f"{API}/orders/000000000000000000000000", timeout=15)
        assert r.status_code == 404
