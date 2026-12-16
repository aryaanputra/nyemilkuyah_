"""Authentication utilities: password hashing, JWT, current-user + role guards."""
import os
import hashlib
import secrets
import logging
from datetime import datetime, timezone, timedelta

import bcrypt
import jwt
import httpx
from html import escape
from urllib.parse import urlparse
from bson import ObjectId
from fastapi import HTTPException, Request, Depends

logger = logging.getLogger(__name__)

JWT_ALGORITHM = "HS256"
ACCESS_MINUTES = 15
REFRESH_DAYS = 7

EMAIL_BASE_URL = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip().rstrip("/") or "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ.get("EMERGENT_EMAIL_KEY", "")
EMAIL_FROM_NAME = os.environ.get("EMAIL_FROM_NAME") or "CemilanKu"


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str, role: str, token_version: int = 0) -> str:
    payload = {
        "sub": user_id, "email": email, "role": role, "ver": token_version,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_MINUTES), "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str, token_version: int = 0) -> str:
    payload = {
        "sub": user_id, "ver": token_version,
        "exp": datetime.now(timezone.utc) + timedelta(days=REFRESH_DAYS), "type": "refresh",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def _cookie_opts():
    """Cookie flags for local development and HTTPS production.

    Local dev (http://localhost) must not use Secure. Production on HTTPS
    should use Secure. SameSite=Lax is enough when the site and API share an
    origin (the recommended single-service deployment); use SameSite=None only
    when the frontend and API are on different sites.
    """
    frontend_urls = [
        os.environ.get("FRONTEND_URL", ""),
        *os.environ.get("FRONTEND_URLS", "").split(","),
    ]
    explicit_secure = os.environ.get("COOKIE_SECURE")
    if explicit_secure is not None:
        secure = explicit_secure.strip().lower() in ("1", "true", "yes", "on")
    else:
        secure = any(u.strip().startswith("https://") for u in frontend_urls)

    samesite = os.environ.get("COOKIE_SAMESITE", "").strip().lower()
    if samesite not in ("lax", "strict", "none"):
        samesite = "none" if secure else "lax"
    if samesite == "none":
        secure = True
    return {"secure": secure, "samesite": samesite}


def set_auth_cookies(response, access_token: str, refresh_token: str):
    opts = _cookie_opts()
    response.set_cookie(key="access_token", value=access_token, httponly=True,
                        max_age=ACCESS_MINUTES * 60, path="/", **opts)
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True,
                        max_age=REFRESH_DAYS * 86400, path="/", **opts)


def clear_auth_cookies(response):
    opts = _cookie_opts()
    response.delete_cookie("access_token", path="/", **opts)
    response.delete_cookie("refresh_token", path="/", **opts)


def public_user(user: dict) -> dict:
    user = dict(user)
    user["id"] = str(user.pop("_id"))
    user.pop("password_hash", None)
    user.pop("token_version", None)
    ca = user.get("created_at")
    if isinstance(ca, datetime):
        user["created_at"] = ca.isoformat()
    return user


_db_ref = {"db": None}


def bind_db(db):
    _db_ref["db"] = db


def get_db():
    return _db_ref["db"]


async def get_current_user(request: Request) -> dict:
    db = get_db()
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Belum login")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token tidak valid")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User tidak ditemukan")
        if payload.get("ver", 0) != user.get("token_version", 0):
            raise HTTPException(status_code=401, detail="Sesi kedaluwarsa")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token kedaluwarsa")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token tidak valid")


def require_roles(*roles):
    async def guard(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="Akses ditolak untuk peran Anda")
        return user
    return guard


# ---- Brute force ----
async def check_lockout(email: str):
    db = get_db()
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=15)
    count = await db.login_attempts.count_documents({"email": email, "ts": {"$gt": cutoff.isoformat()}})
    if count >= 5:
        raise HTTPException(status_code=429, detail="Terlalu banyak percobaan. Coba lagi dalam 15 menit.")


async def record_failed_login(ip: str, email: str):
    db = get_db()
    await db.login_attempts.insert_one({
        "identifier": f"{ip}:{email}", "email": email,
        "ts": datetime.now(timezone.utc).isoformat(),
    })


async def clear_login_attempts(email: str):
    db = get_db()
    await db.login_attempts.delete_many({"email": email})


# ---- Password reset ----
async def create_reset_token(user: dict) -> str:
    db = get_db()
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    await db.password_reset_tokens.insert_one({
        "token_hash": token_hash, "user_id": str(user["_id"]), "email": user["email"],
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=1), "used": False,
    })
    return token


async def reset_requests_over_limit(email: str) -> bool:
    db = get_db()
    await db.password_reset_requests.insert_one({"email": email, "created_at": datetime.now(timezone.utc)})
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=15)
    count = await db.password_reset_requests.count_documents({"email": email, "created_at": {"$gt": cutoff}})
    return count > 5


async def send_password_reset_email(to_email: str, token: str) -> bool:
    base = os.environ.get("FRONTEND_URL", "").rstrip("/")
    link = f"{base}/reset-password?token={token}"
    if not EMAIL_KEY or EMAIL_KEY.startswith("{") or not base.startswith("https://"):
        if urlparse(base).hostname in ("localhost", "127.0.0.1", "::1"):
            logger.warning("Email not configured; password reset link: %s", link)
        else:
            logger.error("Password reset email not configured (EMERGENT_EMAIL_KEY / FRONTEND_URL)")
        return False
    brand = escape(EMAIL_FROM_NAME)
    html = (
        f'<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Arial,sans-serif">'
        f'<p>Kami menerima permintaan reset password akun {brand} Anda.</p>'
        f'<p><a href="{escape(link)}">Reset password Anda</a></p>'
        f'<p>Tautan ini berlaku 1 jam dan hanya dapat dipakai sekali. Abaikan email ini jika Anda tidak memintanya.</p>'
        f'<p style="font-size:12px;color:#888">Dikirim oleh {brand}. Kami tidak pernah meminta password lewat email.</p>'
        f'</td></tr></table>'
    )
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                headers={"X-Email-Key": EMAIL_KEY},
                json={"to": [to_email], "subject": f"Reset password {EMAIL_FROM_NAME} Anda",
                      "html": html, "from_name": EMAIL_FROM_NAME},
            )
        resp.raise_for_status()
        return True
    except Exception as e:
        logger.error(f"Password reset email failed: {e}")
        return False
