# Auth Testing — CemilanKu (custom JWT)

Seeded accounts (see test_credentials.md):
- owner: aryaanputrarisqi@gmail.com / owner123
- admin: admin@cemilanku.id / admin123
- kasir: kasir@cemilanku.id / kasir123
- customer: budi@example.com / budi123

## API smoke
curl -c c.txt -X POST http://localhost:8001/api/auth/login -H "Content-Type: application/json" -d '{"email":"budi@example.com","password":"budi123"}'
curl -b c.txt http://localhost:8001/api/auth/me

Login sets httpOnly access_token + refresh_token cookies and returns the user. /me returns same user via cookies.

## Password reset
For local token capture set FRONTEND_URL="http://localhost:3000" in backend/.env and restart backend; the reset link is written to backend log. Restore https origin afterwards.

Endpoints: /api/auth/forgot-password (generic 200 always), /api/auth/reset-password (token+password).
Rate limit: 5 reset requests / 15 min per email. Brute force: 5 failed logins / 15 min lockout, cleared on reset.
