# Deploy Gratis — NyemilkuyAh

Panduan ini memakai kombinasi **gratis** yang paling sederhana dan paling aman untuk login mitra:

| Bagian | Layanan | Biaya |
|---|---|---|
| Aplikasi (frontend + backend) | **Render Free Web Service** (Docker) | Gratis |
| Database | **MongoDB Atlas Free** | Gratis |
| Domain | Subdomain `*.onrender.com` | Gratis |

Frontend dan API disajikan dari **satu service/domain yang sama**. Ini penting supaya cookie login tetap berfungsi normal di Chrome/Safari dan tidak terkena pemblokiran third-party cookie.

> Catatan penting: Render Free cocok untuk uji coba/pilot mitra. Render akan menidurkan service setelah 15 menit tanpa traffic (request pertama bisa lambat ±1 menit). Untuk pemakaian produksi serius, sebaiknya nanti upgrade ke paket berbayar atau pindah ke VPS/Fly.io.

---

## 1. Siapkan MongoDB Atlas Free

1. Buat akun di https://www.mongodb.com/cloud/atlas/register
2. Buat cluster **Free** (M0/Free tier).
3. Buat **Database User**:
   - Username: mis. `nyemilkuyah`
   - Password: gunakan password kuat, simpan baik-baik.
4. Buka **Network Access** → **Add IP Address** → pilih **Allow Access from Anywhere** (`0.0.0.0/0`).
   - Ini diperlukan karena Render Free memakai IP keluar yang berubah-ubah.
5. Klik **Connect** → **Drivers** → salin connection string, bentuknya:

```text
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

Ganti `USER` dan `PASSWORD` dengan milik Anda. Jika password mengandung karakter khusus (`@`, `:`, `/`, `#`, dll.), lakukan URL-encode atau gunakan password alfanumerik.

Nama database yang dipakai aplikasi: **`cemilanku`**.

### Memindahkan data lokal ke Atlas (opsional)

Kalau ingin data lama (produk, pesanan, user) ikut pindah, gunakan **MongoDB Compass**:

1. Hubungkan Compass ke MongoDB lokal: `mongodb://localhost:27017`
2. Pilih database `cemilanku`, export collection yang dibutuhkan ke JSON.
3. Hubungkan Compass ke Atlas, buat database `cemilanku`, lalu import JSON tersebut.

Kalau tidak dipindahkan, aplikasi akan membuat data awal (seed) otomatis saat pertama kali berjalan.

> **Penting jika mengimpor collection `users`:** akun demo lokal (`admin@cemilanku.id` / `admin123`, `kasir@cemilanku.id` / `kasir123`, `budi@example.com` / `budi123`) ikut terbawa. Hapus akun-akun itu di Atlas (atau lewat menu manajemen user) sebelum website dibagikan ke mitra. Password owner yang diimpor tetap berlaku; `ADMIN_EMAIL`/`ADMIN_PASSWORD` hanya dipakai untuk membuat owner baru kalau email tersebut belum ada.

---

## 2. Unggah project ke GitHub

Project ini belum berupa repository Git.

1. Buat repository **kosong** di https://github.com/new (jangan centang "Add a README file"), misalnya bernama `nyemilkuyah`.
2. Jika Git belum pernah diatur di komputer ini, isi identitas sekali saja:

```bash
git config --global user.name "Nama Anda"
git config --global user.email "email@anda.com"
```

3. Dari terminal, di folder project:

```bash
cd /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah
git init
git add .
git commit -m "Prepare free deployment"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```

Ganti `USERNAME/REPO` dengan repository GitHub Anda. Saat `git push`, GitHub akan meminta login (browser atau Personal Access Token).

Pastikan file `.env` **tidak ikut ter-commit** (sudah di-ignore). Yang ikut hanya contohnya: `backend/.env.example` dan `frontend/.env.example`.

---

## 3. Deploy ke Render

1. Buat akun di https://render.com (bisa login dengan GitHub).
2. Klik **New** → **Blueprint**.
3. Hubungkan repository GitHub project ini.
4. Render akan membaca `render.yaml` dan membuat service **`nyemilkuyah`**.
5. Isi environment variable yang diminta:

| Key | Nilai |
|---|---|
| `MONGO_URL` | Connection string Atlas dari langkah 1 |
| `ADMIN_EMAIL` | email owner, mis. `owner@domainanda.com` |
| `ADMIN_PASSWORD` | password owner yang kuat (jangan `owner123`) |
| `STORE_WHATSAPP` | nomor WhatsApp toko, format `628...` |

Nilai lain sudah diatur di `render.yaml`:

- `DB_NAME=cemilanku`
- `JWT_SECRET` dibuat otomatis oleh Render
- `COOKIE_SECURE=true`
- `COOKIE_SAMESITE=lax`
- `FRONTEND_URL=https://nyemilkuyah.onrender.com`
- `SEED_DEMO_USERS=false` — akun demo (`admin123`, `kasir123`, `budi123`) **tidak** dibuat di produksi

> Password owner hanya dipakai saat akun owner pertama kali dibuat. Kalau nanti password diubah lewat dashboard, restart/deploy ulang tidak akan mengembalikannya ke `ADMIN_PASSWORD`. Kalau lupa password owner, ubah lewat menu manajemen user atau reset database.

6. Klik **Apply / Create** dan tunggu build selesai.
7. Setelah deploy, buka URL service Anda. Kalau nama `nyemilkuyah` sudah dipakai orang lain, Render akan memberi URL berbeda.
   - Jika URL berbeda, buka **Environment** di Render, ubah `FRONTEND_URL` sesuai URL asli, lalu **Manual Deploy → Deploy latest commit**.

### Cara kerja deployment ini

- Dockerfile membangun React menjadi file statis.
- FastAPI menyajikan file statis tersebut dan semua endpoint `/api` dari origin yang sama.
- QRIS (`/qris.png`) ikut ter-serve dari build frontend.
- Cookie login menjadi first-party karena satu domain.

---

## 4. Verifikasi setelah deploy

Ganti `https://URL-ANDA.onrender.com` dengan URL Render Anda.

1. Health check:

```text
https://URL-ANDA.onrender.com/health
```

Harus mengembalikan:

```json
{"status":"ok"}
```

2. Produk:

```text
https://URL-ANDA.onrender.com/api/products
```

Harus mengembalikan daftar produk (bukan error 500).

3. QRIS:

```text
https://URL-ANDA.onrender.com/qris.png
```

Harus menampilkan gambar QRIS.

4. Login owner di halaman utama, lalu buka dashboard owner/admin.
5. Di Chrome DevTools → **Application → Cookies**, cookie `access_token` harus:
   - `HttpOnly`
   - `Secure`
   - `SameSite=Lax`

Jika login berhasil dan dashboard terbuka, deployment selesai.

---

## 5. Agar tetap bangun untuk mitra (opsional)

Render Free tidur setelah 15 menit tanpa request. Supaya mitra tidak menunggu cold start:

1. Buat akun gratis di https://uptimerobot.com
2. Tambahkan monitor **HTTP(s)** ke:

```text
https://URL-ANDA.onrender.com/health
```

3. Atur interval **5 menit**.

Dengan ping rutin, service tetap bangun. Satu service 24/7 memakai sekitar **730 jam/bulan**, masih di bawah kuota **750 jam gratis** Render. Jangan menambah service Free lain di workspace yang sama agar kuota tidak habis.

Alternatif yang lebih stabil: upgrade service Render ke paket berbayar termurah, atau gunakan Fly.io Free Plan (butuh kartu kredit, kuota kredit bulanan).

---

## 6. Batasan free tier yang perlu diketahui

- **Render Free**: tidur saat idle, RAM 512 MB, bisa restart kapan saja, tanpa SLA. Jangan pakai untuk transaksi yang sangat kritis tanpa upgrade.
- **MongoDB Atlas Free**: storage ±0,5 GB, 500 koneksi, 100 operasi/detik, bisa pause setelah 30 hari tanpa koneksi.
- **File upload**: filesystem Render bersifat sementara. Saat ini gambar produk berupa URL, jadi aman. Kalau nanti ada fitur upload gambar/file, simpan ke Cloudinary/S3, bukan ke disk Render.
- **Backup database**: Atlas Free tidak menyediakan backup otomatis. Lakukan export manual berkala dari MongoDB Compass (database `cemilanku`) dan simpan filenya, terutama setelah ada pesanan/produk baru.
- **Email reset password**: fitur lupa password membutuhkan konfigurasi email (`EMERGENT_EMAIL_KEY`). Tanpa itu, owner tetap bisa mengganti password user lewat endpoint/user management, tetapi email reset otomatis tidak terkirim.
- **Jangan commit `.env`**: semua secret produksi diisi lewat Environment Variables Render.

---

## 7. Setelah ada perubahan kode

Karena `autoDeployTrigger: commit`, setiap `git push` ke branch `main` akan memicu deploy ulang otomatis di Render.

Alur update:

```bash
git add .
git commit -m "update"
git push
```

Setelah deploy selesai, lakukan hard refresh di browser.

---

## 8. Jika ingin domain sendiri

1. Beli domain (mis. `nyemilkuyah.com`).
2. Di Render: **Settings → Custom Domains** → tambahkan domain.
3. Ikuti instruksi DNS dari Render.
4. Ubah `FRONTEND_URL` di Render menjadi `https://domainanda.com`, lalu deploy ulang.

Domain berbayar, tetapi hosting dan TLS/HTTPS-nya tetap gratis di Render.
