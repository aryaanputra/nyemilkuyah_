from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import re
import logging
from datetime import datetime, timezone, timedelta

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, BackgroundTasks
from fastapi.responses import FileResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional

import auth as A

# ---- DB ----
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=5000)
db = client[os.environ['DB_NAME']]
A.bind_db(db)

app = FastAPI(title="CemilanKu API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

STORE_WHATSAPP = os.environ.get("STORE_WHATSAPP", "6281387299788")
STORE_NAME = os.environ.get("STORE_NAME", "CemilanKu")
STATIC_DIR = Path(os.environ.get("STATIC_DIR", ROOT_DIR / "static")).resolve()

ORDER_FLOW = ["menunggu_pembayaran", "pembayaran_berhasil", "diproses", "siap", "selesai"]
STATUS_LABEL = {
    "menunggu_pembayaran": "Menunggu Pembayaran",
    "pembayaran_berhasil": "Pembayaran Berhasil",
    "diproses": "Diproses",
    "siap": "Siap Diambil/Dikirim",
    "selesai": "Selesai",
    "dibatalkan": "Dibatalkan",
}


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def oid(id_str: str) -> ObjectId:
    try:
        return ObjectId(id_str)
    except Exception:
        raise HTTPException(status_code=400, detail="ID tidak valid")


def ser(doc: dict) -> dict:
    if not doc:
        return doc
    doc = dict(doc)
    doc["id"] = str(doc.pop("_id"))
    return doc


# =========================================================
#  MODELS
# =========================================================
class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    whatsapp: str
    password: str
    address: Optional[str] = ""


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    name: Optional[str] = None
    whatsapp: Optional[str] = None
    address: Optional[str] = None


class UserCreateIn(BaseModel):
    name: str
    email: EmailStr
    whatsapp: Optional[str] = ""
    password: str
    role: str  # admin | kasir | owner | customer


class UserUpdateIn(BaseModel):
    name: Optional[str] = None
    whatsapp: Optional[str] = None
    role: Optional[str] = None
    password: Optional[str] = None


class CategoryIn(BaseModel):
    name: str
    slug: Optional[str] = None


class ProductIn(BaseModel):
    name: str
    description: Optional[str] = ""
    price: float
    stock: int = 0
    category: str
    image: Optional[str] = ""
    spicy_level: int = 0
    weight: Optional[str] = ""
    featured: bool = False


class OrderItemIn(BaseModel):
    product_id: str
    quantity: int


class OrderIn(BaseModel):
    items: List[OrderItemIn]
    payment_method: str  # qris | cod
    delivery_method: str = "ambil"  # ambil | kirim
    address: Optional[str] = ""
    note: Optional[str] = ""


class StatusIn(BaseModel):
    status: str


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str
    password: str


GENERIC_RESET = {"message": "Jika email terdaftar, tautan reset telah dikirim."}


# =========================================================
#  AUTH
# =========================================================
@api.post("/auth/register")
async def register(body: RegisterIn, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")
    doc = {
        "name": body.name, "email": email, "whatsapp": body.whatsapp,
        "address": body.address or "", "password_hash": A.hash_password(body.password),
        "role": "customer", "token_version": 0, "created_at": datetime.now(timezone.utc),
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    at = A.create_access_token(str(res.inserted_id), email, "customer", 0)
    rt = A.create_refresh_token(str(res.inserted_id), 0)
    A.set_auth_cookies(response, at, rt)
    return A.public_user(doc)


@api.post("/auth/login")
async def login(body: LoginIn, request: Request, response: Response):
    email = body.email.lower()
    ip = request.client.host if request.client else "?"
    await A.check_lockout(email)
    user = await db.users.find_one({"email": email})
    if not user or not A.verify_password(body.password, user["password_hash"]):
        await A.record_failed_login(ip, email)
        raise HTTPException(status_code=401, detail="Email atau password salah")
    await A.clear_login_attempts(email)
    tv = user.get("token_version", 0)
    at = A.create_access_token(str(user["_id"]), email, user["role"], tv)
    rt = A.create_refresh_token(str(user["_id"]), tv)
    A.set_auth_cookies(response, at, rt)
    return A.public_user(user)


@api.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(A.get_current_user)):
    A.clear_auth_cookies(response)
    return {"message": "Logout berhasil"}


@api.get("/auth/me")
async def me(user: dict = Depends(A.get_current_user)):
    return A.public_user(user)


@api.post("/auth/refresh")
async def refresh(request: Request, response: Response):
    import jwt as _jwt
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Belum login")
    try:
        payload = _jwt.decode(token, A.get_jwt_secret(), algorithms=[A.JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Token tidak valid")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user or payload.get("ver", 0) != user.get("token_version", 0):
            raise HTTPException(status_code=401, detail="Sesi kedaluwarsa")
        at = A.create_access_token(str(user["_id"]), user["email"], user["role"], user.get("token_version", 0))
        opts = A._cookie_opts()
        response.set_cookie(key="access_token", value=at, httponly=True,
                            max_age=A.ACCESS_MINUTES * 60, path="/", **opts)
        return A.public_user(user)
    except _jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token tidak valid")


@api.put("/auth/profile")
async def update_profile(body: ProfileIn, user: dict = Depends(A.get_current_user)):
    upd = {k: v for k, v in body.model_dump().items() if v is not None}
    if upd:
        await db.users.update_one({"_id": user["_id"]}, {"$set": upd})
    fresh = await db.users.find_one({"_id": user["_id"]})
    return A.public_user(fresh)


@api.post("/auth/forgot-password")
async def forgot_password(body: ForgotIn, background_tasks: BackgroundTasks):
    email = body.email.lower()
    over = await A.reset_requests_over_limit(email)
    if over:
        return GENERIC_RESET
    user = await db.users.find_one({"email": email})
    if not user:
        return GENERIC_RESET
    token = await A.create_reset_token(user)
    background_tasks.add_task(A.send_password_reset_email, user["email"], token)
    return GENERIC_RESET


@api.post("/auth/reset-password")
async def reset_password(body: ResetIn):
    import hashlib
    h = hashlib.sha256(body.token.encode()).hexdigest()
    now = datetime.now(timezone.utc)
    doc = await db.password_reset_tokens.find_one_and_update(
        {"token_hash": h, "used": False, "expires_at": {"$gt": now}},
        {"$set": {"used": True}},
    )
    if not doc:
        raise HTTPException(status_code=400, detail="Tautan tidak valid atau kedaluwarsa")
    await db.users.update_one(
        {"_id": ObjectId(doc["user_id"])},
        {"$set": {"password_hash": A.hash_password(body.password)}, "$inc": {"token_version": 1}},
    )
    await db.password_reset_tokens.delete_many({"user_id": doc["user_id"], "used": False})
    await A.clear_login_attempts(doc["email"])
    return {"message": "Password berhasil diubah. Silakan login."}


# =========================================================
#  USERS (owner)
# =========================================================
@api.get("/users")
async def list_users(role: Optional[str] = None, user: dict = Depends(A.require_roles("owner"))):
    q = {"role": role} if role else {}
    users = await db.users.find(q).sort("created_at", -1).to_list(1000)
    return [A.public_user(u) for u in users]


@api.post("/users")
async def create_user(body: UserCreateIn, user: dict = Depends(A.require_roles("owner"))):
    if body.role not in ("owner", "admin", "kasir", "customer"):
        raise HTTPException(status_code=400, detail="Role tidak valid")
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")
    doc = {
        "name": body.name, "email": email, "whatsapp": body.whatsapp or "",
        "address": "", "password_hash": A.hash_password(body.password),
        "role": body.role, "token_version": 0, "created_at": datetime.now(timezone.utc),
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    return A.public_user(doc)


@api.put("/users/{uid}")
async def update_user(uid: str, body: UserUpdateIn, user: dict = Depends(A.require_roles("owner"))):
    upd = {}
    for k in ("name", "whatsapp", "role"):
        v = getattr(body, k)
        if v is not None:
            upd[k] = v
    if body.password:
        upd["password_hash"] = A.hash_password(body.password)
    if upd:
        await db.users.update_one({"_id": oid(uid)}, {"$set": upd})
    fresh = await db.users.find_one({"_id": oid(uid)})
    if not fresh:
        raise HTTPException(status_code=404, detail="User tidak ditemukan")
    return A.public_user(fresh)


@api.delete("/users/{uid}")
async def delete_user(uid: str, user: dict = Depends(A.require_roles("owner"))):
    if str(user["_id"]) == uid:
        raise HTTPException(status_code=400, detail="Tidak dapat menghapus akun sendiri")
    await db.users.delete_one({"_id": oid(uid)})
    return {"message": "User dihapus"}


# =========================================================
#  CATEGORIES
# =========================================================
def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


@api.get("/categories")
async def list_categories():
    cats = await db.categories.find().sort("name", 1).to_list(1000)
    return [ser(c) for c in cats]


@api.post("/categories")
async def create_category(body: CategoryIn, user: dict = Depends(A.require_roles("owner", "admin"))):
    slug = body.slug or slugify(body.name)
    if await db.categories.find_one({"slug": slug}):
        raise HTTPException(status_code=400, detail="Kategori sudah ada")
    doc = {"name": body.name, "slug": slug, "created_at": now_iso()}
    res = await db.categories.insert_one(doc)
    doc["_id"] = res.inserted_id
    return ser(doc)


@api.delete("/categories/{cid}")
async def delete_category(cid: str, user: dict = Depends(A.require_roles("owner", "admin"))):
    await db.categories.delete_one({"_id": oid(cid)})
    return {"message": "Kategori dihapus"}


# =========================================================
#  PRODUCTS
# =========================================================
@api.get("/products")
async def list_products(search: Optional[str] = None, category: Optional[str] = None,
                        sort: Optional[str] = None, featured: Optional[bool] = None):
    q = {}
    if search:
        q["name"] = {"$regex": re.escape(search), "$options": "i"}
    if category and category != "all":
        q["category"] = category
    if featured is not None:
        q["featured"] = featured
    cursor = db.products.find(q)
    if sort == "price_asc":
        cursor = cursor.sort("price", 1)
    elif sort == "price_desc":
        cursor = cursor.sort("price", -1)
    elif sort == "popular":
        cursor = cursor.sort("sold", -1)
    else:
        cursor = cursor.sort("created_at", -1)
    products = await cursor.to_list(1000)
    return [ser(p) for p in products]


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"_id": oid(pid)})
    if not p:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan")
    return ser(p)


@api.post("/products")
async def create_product(body: ProductIn, user: dict = Depends(A.require_roles("owner", "admin"))):
    doc = body.model_dump()
    doc.update({"sold": 0, "created_at": now_iso()})
    res = await db.products.insert_one(doc)
    doc["_id"] = res.inserted_id
    return ser(doc)


@api.put("/products/{pid}")
async def update_product(pid: str, body: ProductIn, user: dict = Depends(A.require_roles("owner", "admin"))):
    await db.products.update_one({"_id": oid(pid)}, {"$set": body.model_dump()})
    p = await db.products.find_one({"_id": oid(pid)})
    if not p:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan")
    return ser(p)


@api.delete("/products/{pid}")
async def delete_product(pid: str, user: dict = Depends(A.require_roles("owner", "admin"))):
    await db.products.delete_one({"_id": oid(pid)})
    return {"message": "Produk dihapus"}


# =========================================================
#  ORDERS
# =========================================================
def build_wa_message(order: dict) -> str:
    lines = [
        f"Halo {STORE_NAME}! 👋",
        f"Konfirmasi pesanan *#{order['order_no']}*",
        f"Nama: {order['customer_name']}",
        "",
        "*Detail Pesanan:*",
    ]
    for it in order["items"]:
        lines.append(f"• {it['name']} x{it['quantity']} = Rp {int(it['subtotal']):,}".replace(",", "."))
    lines += [
        "",
        f"Total: *Rp {int(order['total']):,}*".replace(",", "."),
        f"Metode Bayar: {order['payment_method'].upper()}",
        f"Pengambilan: {'Dikirim' if order['delivery_method'] == 'kirim' else 'Diambil di toko'}",
        f"Status Bayar: {order['payment_status']}",
        f"Status Pesanan: {STATUS_LABEL.get(order['status'], order['status'])}",
    ]
    if order.get("address"):
        lines.append(f"Alamat: {order['address']}")
    lines.append("\nMohon segera diproses. Terima kasih! 🙏")
    return "\n".join(lines)


def wa_link(order: dict) -> str:
    from urllib.parse import quote
    return f"https://wa.me/{STORE_WHATSAPP}?text={quote(build_wa_message(order))}"


async def next_order_no() -> str:
    count = await db.orders.count_documents({})
    return f"CMK{datetime.now().strftime('%y%m%d')}{count + 1:04d}"


@api.post("/orders")
async def create_order(body: OrderIn, user: dict = Depends(A.get_current_user)):
    if not body.items:
        raise HTTPException(status_code=400, detail="Keranjang kosong")
    items = []
    total = 0.0
    for it in body.items:
        p = await db.products.find_one({"_id": oid(it.product_id)})
        if not p:
            raise HTTPException(status_code=404, detail=f"Produk tidak ditemukan")
        if it.quantity < 1:
            continue
        if p.get("stock", 0) < it.quantity:
            raise HTTPException(status_code=400, detail=f"Stok {p['name']} tidak cukup")
        subtotal = p["price"] * it.quantity
        total += subtotal
        items.append({
            "product_id": str(p["_id"]), "name": p["name"], "price": p["price"],
            "quantity": it.quantity, "subtotal": subtotal, "image": p.get("image", ""),
        })
    if not items:
        raise HTTPException(status_code=400, detail="Keranjang kosong")

    payment_status = "pending"
    order = {
        "order_no": await next_order_no(),
        "customer_id": str(user["_id"]),
        "customer_name": user["name"],
        "customer_whatsapp": user.get("whatsapp", ""),
        "items": items,
        "total": total,
        "payment_method": body.payment_method,
        "payment_status": payment_status,
        "delivery_method": body.delivery_method,
        "address": body.address or user.get("address", ""),
        "note": body.note or "",
        "status": "menunggu_pembayaran",
        "history": [{"status": "menunggu_pembayaran", "at": now_iso()}],
        "created_at": now_iso(),
    }
    res = await db.orders.insert_one(order)
    order["_id"] = res.inserted_id
    # decrement stock + increment sold
    for it in items:
        await db.products.update_one({"_id": oid(it["product_id"])},
                                     {"$inc": {"stock": -it["quantity"], "sold": it["quantity"]}})
    out = ser(order)
    out["whatsapp_link"] = wa_link(order)
    return out


@api.get("/orders")
async def list_orders(status: Optional[str] = None, user: dict = Depends(A.get_current_user)):
    q = {}
    if user["role"] == "customer":
        q["customer_id"] = str(user["_id"])
    if status and status != "all":
        q["status"] = status
    orders = await db.orders.find(q).sort("created_at", -1).to_list(2000)
    return [ser(o) for o in orders]


@api.get("/orders/{oid_str}")
async def get_order(oid_str: str, user: dict = Depends(A.get_current_user)):
    o = await db.orders.find_one({"_id": oid(oid_str)})
    if not o:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")
    if user["role"] == "customer" and o["customer_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Akses ditolak")
    out = ser(o)
    out["whatsapp_link"] = wa_link(o)
    return out


@api.put("/orders/{oid_str}/status")
async def update_status(oid_str: str, body: StatusIn,
                        user: dict = Depends(A.require_roles("owner", "admin", "kasir"))):
    if body.status not in STATUS_LABEL:
        raise HTTPException(status_code=400, detail="Status tidak valid")
    o = await db.orders.find_one({"_id": oid(oid_str)})
    if not o:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")
    await db.orders.update_one(
        {"_id": oid(oid_str)},
        {"$set": {"status": body.status},
         "$push": {"history": {"status": body.status, "at": now_iso()}}},
    )
    fresh = await db.orders.find_one({"_id": oid(oid_str)})
    out = ser(fresh)
    out["whatsapp_link"] = wa_link(fresh)
    return out


@api.put("/orders/{oid_str}/payment")
async def verify_payment(oid_str: str, user: dict = Depends(A.require_roles("owner", "admin", "kasir"))):
    o = await db.orders.find_one({"_id": oid(oid_str)})
    if not o:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")
    upd = {"payment_status": "paid"}
    push = None
    if o["status"] == "menunggu_pembayaran":
        upd["status"] = "pembayaran_berhasil"
        push = {"history": {"status": "pembayaran_berhasil", "at": now_iso()}}
    q = {"$set": upd}
    if push:
        q["$push"] = push
    await db.orders.update_one({"_id": oid(oid_str)}, q)
    fresh = await db.orders.find_one({"_id": oid(oid_str)})
    out = ser(fresh)
    out["whatsapp_link"] = wa_link(fresh)
    return out


# =========================================================
#  DASHBOARDS
# =========================================================
async def _sales_summary():
    orders = await db.orders.find({"payment_status": "paid"}).to_list(5000)
    total_sales = sum(o["total"] for o in orders)
    return total_sales, len(orders)


@api.get("/dashboard/owner")
async def dash_owner(user: dict = Depends(A.require_roles("owner"))):
    total_sales, paid_count = await _sales_summary()
    total_tx = await db.orders.count_documents({})
    total_customers = await db.users.count_documents({"role": "customer"})
    total_products = await db.products.count_documents({})
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_orders = await db.orders.count_documents({"created_at": {"$regex": f"^{today}"}})
    processing = await db.orders.count_documents({"status": "diproses"})

    # top products
    top = await db.products.find().sort("sold", -1).limit(5).to_list(5)
    top_products = [{"name": p["name"], "sold": p.get("sold", 0),
                     "revenue": p.get("sold", 0) * p["price"]} for p in top]

    # sales chart last 7 days
    chart = []
    for i in range(6, -1, -1):
        d = (datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d")
        day_orders = await db.orders.find(
            {"payment_status": "paid", "created_at": {"$regex": f"^{d}"}}).to_list(2000)
        chart.append({"date": d[5:], "total": sum(o["total"] for o in day_orders)})

    recent = await db.orders.find().sort("created_at", -1).limit(6).to_list(6)
    return {
        "total_sales": total_sales, "total_transactions": total_tx,
        "total_customers": total_customers, "total_products": total_products,
        "today_orders": today_orders, "processing_orders": processing,
        "paid_transactions": paid_count,
        "top_products": top_products, "sales_chart": chart,
        "recent_orders": [ser(o) for o in recent],
    }


@api.get("/dashboard/admin")
async def dash_admin(user: dict = Depends(A.require_roles("owner", "admin"))):
    total_products = await db.products.count_documents({})
    total_categories = await db.categories.count_documents({})
    total_orders = await db.orders.count_documents({})
    low_stock = await db.products.find({"stock": {"$lt": 10}}).sort("stock", 1).limit(10).to_list(10)
    recent = await db.orders.find().sort("created_at", -1).limit(6).to_list(6)
    status_counts = {}
    for s in ORDER_FLOW:
        status_counts[s] = await db.orders.count_documents({"status": s})
    return {
        "total_products": total_products, "total_categories": total_categories,
        "total_orders": total_orders,
        "low_stock": [ser(p) for p in low_stock],
        "recent_orders": [ser(o) for o in recent],
        "status_counts": status_counts,
    }


@api.get("/dashboard/kasir")
async def dash_kasir(user: dict = Depends(A.require_roles("owner", "admin", "kasir"))):
    counts = {}
    for s in ORDER_FLOW:
        counts[s] = await db.orders.count_documents({"status": s})
    waiting = await db.orders.count_documents({"payment_status": "pending"})
    paid = await db.orders.count_documents({"payment_status": "paid"})
    return {"status_counts": counts, "waiting_payment": waiting, "paid": paid}


@api.get("/")
async def api_root():
    return {"message": "CemilanKu API"}


@app.get("/")
async def root():
    return {
        "message": "NyemilkuyAh API",
        "docs": "/docs",
        "health": "/health",
        "api": "/api",
    }


@app.get("/health")
@api.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/v1/models")
async def models_probe():
    # Harmless stub for local tooling/preview probes (OpenAI-compatible shape).
    return {"object": "list", "data": []}


# =========================================================
#  STARTUP
# =========================================================
async def seed():
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.password_reset_tokens.create_index("token_hash", unique=True)
    await db.login_attempts.create_index("email")
    await db.login_attempts.create_index("identifier")
    await db.password_reset_requests.create_index("email")
    await db.password_reset_requests.create_index("created_at", expireAfterSeconds=900)

    owner_email = os.environ.get("ADMIN_EMAIL", "owner@cemilanku.id").lower()
    owner_pw = os.environ.get("ADMIN_PASSWORD", "owner123")
    staff = [
        {"email": owner_email, "name": "Owner CemilanKu", "role": "owner", "pw": owner_pw, "wa": "6281234567890"},
    ]
    # Demo staff/customer accounts are convenient locally but must not exist on
    # a public deployment (their passwords are documented in the repo).
    if os.environ.get("SEED_DEMO_USERS", "true").strip().lower() not in ("0", "false", "no", "off"):
        staff.extend([
            {"email": "admin@cemilanku.id", "name": "Admin CemilanKu", "role": "admin", "pw": "admin123", "wa": "6281234500002"},
            {"email": "kasir@cemilanku.id", "name": "Kasir CemilanKu", "role": "kasir", "pw": "kasir123", "wa": "6281234500003"},
            {"email": "budi@example.com", "name": "Budi Santoso", "role": "customer", "pw": "budi123", "wa": "6281299900001"},
        ])
    for s in staff:
        # Only create missing users: never overwrite a password or role that was
        # changed through the dashboard.
        if await db.users.find_one({"email": s["email"]}) is None:
            await db.users.insert_one({
                "name": s["name"], "email": s["email"], "whatsapp": s["wa"], "address": "",
                "password_hash": A.hash_password(s["pw"]), "role": s["role"],
                "token_version": 0, "created_at": datetime.now(timezone.utc),
            })

    if await db.categories.count_documents({}) == 0:
        cats = ["Keripik", "Kerupuk", "Manisan", "Pedas", "Tradisional"]
        for c in cats:
            await db.categories.insert_one({"name": c, "slug": slugify(c), "created_at": now_iso()})

    if await db.products.count_documents({}) == 0:
        imgs = [
            "https://images.pexels.com/photos/7375364/pexels-photo-7375364.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.unsplash.com/photo-1613919113640-25732ec5e61f?crop=entropy&cs=srgb&fm=jpg&q=85&w=800",
            "https://images.pexels.com/photos/35644152/pexels-photo-35644152.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.pexels.com/photos/35644145/pexels-photo-35644145.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.unsplash.com/photo-1715758622182-157127b3f5ec?crop=entropy&cs=srgb&fm=jpg&q=85&w=800",
            "https://images.pexels.com/photos/12865864/pexels-photo-12865864.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.pexels.com/photos/11413390/pexels-photo-11413390.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "https://images.unsplash.com/photo-1764349844260-1c53c2318872?crop=entropy&cs=srgb&fm=jpg&q=85&w=800",
            "https://images.unsplash.com/photo-1609130549171-b7da75df12c8?crop=entropy&cs=srgb&fm=jpg&q=85&w=800",
            "https://images.pexels.com/photos/7375323/pexels-photo-7375323.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        ]
        sample = [
            ("Keripik Singkong Balado", "Keripik", 15000, 50, 2, "150gr", True, "Keripik singkong renyah dengan bumbu balado pedas manis khas."),
            ("Keripik Pisang Manis", "Keripik", 13000, 40, 0, "150gr", True, "Keripik pisang manis gurih, camilan favorit segala usia."),
            ("Kerupuk Kemplang Palembang", "Kerupuk", 25000, 30, 1, "250gr", True, "Kerupuk ikan khas Palembang, gurih dan renyah."),
            ("Kerupuk Udang", "Kerupuk", 20000, 25, 0, "200gr", False, "Kerupuk udang premium dengan aroma khas laut."),
            ("Manisan Mangga", "Manisan", 18000, 35, 1, "200gr", False, "Manisan mangga asam manis segar."),
            ("Basreng Pedas Daun Jeruk", "Pedas", 16000, 60, 3, "150gr", True, "Baso goreng pedas dengan aroma daun jeruk, bikin nagih."),
            ("Makaroni Pedas Level 5", "Pedas", 14000, 45, 5, "120gr", True, "Makaroni kering super pedas level 5 untuk pecinta pedas."),
            ("Rengginang Tradisional", "Tradisional", 22000, 20, 0, "250gr", False, "Rengginang ketan tradisional gurih renyah."),
            ("Emping Melinjo", "Tradisional", 28000, 15, 0, "200gr", False, "Emping melinjo asli, camilan tradisional bercita rasa khas."),
            ("Keripik Tempe", "Keripik", 12000, 8, 1, "150gr", False, "Keripik tempe tipis renyah, gurih dan sehat."),
        ]
        for i, (name, cat, price, stock, spicy, weight, feat, desc) in enumerate(sample):
            await db.products.insert_one({
                "name": name, "description": desc, "price": price, "stock": stock,
                "category": cat, "image": imgs[i], "spicy_level": spicy,
                "weight": weight, "featured": feat, "sold": (i * 3) % 20,
                "created_at": now_iso(),
            })
    logger.info("Seed complete")


@app.on_event("startup")
async def on_startup():
    try:
        await seed()
    except Exception as e:
        logger.warning(
            "Startup seed/DB init failed (MongoDB may be unavailable at %s). "
            "Start MongoDB and restart the backend. Error: %s",
            os.environ.get("MONGO_URL", "?"),
            e,
        )


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api)


def _frontend_origins():
    raw = [os.environ.get("FRONTEND_URL", "")]
    raw.extend(os.environ.get("FRONTEND_URLS", "").split(","))
    origins = {
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    }
    for value in raw:
        value = value.strip().rstrip("/")
        if value:
            origins.add(value)
    return sorted(origins)


app.add_middleware(
    CORSMiddleware,
    allow_origins=_frontend_origins(),
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Single-service deployment: serve the React build from FastAPI so the site
# and API share one origin (cookies stay first-party, no CORS issues).
_STATIC_INDEX = STATIC_DIR / "index.html"
if _STATIC_INDEX.is_file():
    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend(full_path: str):
        first_segment = full_path.split("/", 1)[0]
        if first_segment in {"api", "docs", "redoc", "openapi.json"}:
            raise HTTPException(status_code=404)
        candidate = (STATIC_DIR / full_path).resolve()
        try:
            candidate.relative_to(STATIC_DIR)
        except ValueError:
            raise HTTPException(status_code=404)
        if candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_STATIC_INDEX)
