# PRD — CemilanKu (Toko Cemilan Online)

## Problem Statement
Website toko cemilan berbasis peran (role-based) untuk mengelola produk, pemesanan, pembayaran (simulasi QRIS/COD), status pesanan, riwayat transaksi, dashboard pengelola, dan notifikasi WhatsApp. Mobile-first, Bahasa Indonesia.

## Architecture
- Frontend: React 19 (CRA/craco), TailwindCSS, shadcn/ui, recharts, sonner, react-router. Warm "spice" theme (terracotta #D9531E, turmeric #EAA122, oat #FAF6F0).
- Backend: FastAPI, all routes under `/api`. Auth in `auth.py` (custom JWT, httpOnly cookies, bcrypt, role guards). Business logic in `server.py`.
- DB: MongoDB (motor). Collections: users, categories, products, orders, login_attempts, password_reset_tokens, password_reset_requests.
- Integrations: WhatsApp via wa.me deep link (whatsapp_link on orders). Password reset email via Emergent managed key. NOTE: Payment (QRIS/COD) is a SIMULATION verified manually by kasir — no real gateway.

## User Personas / Roles
- Owner: highest access — business dashboard, sales chart, top products, all orders, user management.
- Admin: product & category CRUD, stock/price, order processing.
- Kasir: order queue by status, verify payment, change status, WhatsApp preview.
- Pelanggan (customer): browse, search, cart, checkout, track order, history, profile.

## Implemented (2026-06-23)
- Custom JWT auth (register/login/logout/me/refresh/profile) + full password reset flow. RBAC enforced (customer blocked from staff endpoints, 403).
- Product catalog: search, category filter, sort, featured; product detail with qty.
- Client-side cart (localStorage); server-side orders with unique order_no, stock decrement, subtotal/total.
- Checkout: pemesan data, ambil/kirim, QRIS/COD, note. Order tracker with progress stepper, QRIS QR display, WhatsApp confirmation button.
- Order history; profile management.
- Owner dashboard (KPIs, 7-day sales area chart, top products, recent orders, user CRUD).
- Admin dashboard (product CRUD dialog, category management, low-stock KPI, order management tabs).
- Kasir dashboard (status KPIs, order queue with verify-payment + status change + WA).
- Seeded owner/admin/kasir/customer + 5 categories + 10 products with reliable images.
- Tested: 18/18 backend pytest pass; frontend flows verified 100%.

## Seed Credentials
Owner aryaanputrarisqi@gmail.com/owner123 · Admin admin@cemilanku.id/admin123 · Kasir kasir@cemilanku.id/kasir123 · Customer budi@example.com/budi123

## Backlog (not yet built)
- P1: Real payment gateway (Midtrans/Xendit) replacing QRIS simulation; WhatsApp gateway (Fonnte/Twilio) for automated sends on status change.
- P1: Product image upload (object storage) instead of URL field.
- P2: Atomic order_no via counters collection; store created_at as BSON datetime with indexes.
- P2: Order search/pagination for staff; sales report export.
- P2: Customer product reviews/ratings; reorder button.

## Next Tasks
- Await user review of MVP; prioritize payment/WhatsApp gateway integration when keys available.
