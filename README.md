# NyemilkuyAh

Aplikasi toko camilan: React (frontend) + FastAPI (backend) + MongoDB.

## Menjalankan di komputer (VS Code)

1. Buka folder project ini di VS Code (root project, bukan `backend/` atau `frontend/`).
2. Jalankan task **`Dev: start all`** (`Cmd+Shift+P` → **Tasks: Run Task**).
3. Buka `http://localhost:3000` di Chrome.
4. Untuk menghentikan: task **`Dev: stop servers`**.

### Jika muncul error 500

Biasanya MongoDB belum berjalan, sehingga backend hidup tanpa database. Perbaiki dengan urutan:

1. Jalankan task **`Dev: stop servers`**.
2. Jalankan lagi **`Dev: start all`** (task backend sekarang menunggu MongoDB siap lebih dulu).
3. Cek log jika masih gagal:
   - `.data/log/mongod.log` (database)
   - panel terminal task **`Backend: FastAPI`** (backend)

Cek cepat dari browser: `http://localhost:8000/api/products` harus menampilkan JSON produk, bukan `Internal Server Error`.

## Hosting gratis untuk mitra

Ikuti panduan langkah demi langkah di **[DEPLOYMENT.md](DEPLOYMENT.md)**:

- Render Free Web Service (Docker) untuk frontend + backend dalam satu domain
- MongoDB Atlas Free untuk database
- URL gratis `https://nama-service.onrender.com`

## Struktur singkat

- `backend/` — FastAPI, autentikasi cookie/JWT, seed data
- `frontend/` — React (Create React App + CRACO)
- `Dockerfile` — build produksi frontend + backend dalam satu image
- `render.yaml` — blueprint deploy Render
- `DEPLOYMENT.md` — panduan hosting gratis
