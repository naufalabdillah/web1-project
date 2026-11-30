# Gate-IN (Gate Internet) Web Project

**Nama:** Muhamad Naufal Abdilah  
**NIM:** 24552011325  
**Kelas:** TIF RP 24B CID

## Struktur Folder
- **`frontend/`** — File antarmuka web (HTML, CSS, JavaScript)
- **`backend/`** — Server Express (`backend/server.js`) dan API routes (`backend/routes/`)
- **`database/`** — Konfigurasi koneksi, schema, seed data (`database/db.js`), dan file SQLite (`database/gatein.db`)

## Struktur Halaman
1. **Halaman Utama (`frontend/index.html`)** — Menampilkan halaman selamat datang, ringkasan detail informasi, dan pilihan paket internet dari `/api/paket`.
![alt text](screenshot/halaman_utama.jpeg)
![alt text](screenshot/halaman_utama_2.jpeg)

2. **Halaman Detail Informasi (`frontend/detail.html`)** — Tampil ketika pengguna memilih salah satu informasi (`detail.html?id=...`).
![alt text](screenshot/halaman_detail_informasi.jpeg)

3. **Halaman Login (`frontend/login.html`)** — Menggunakan fungsi JavaScript `validasiLogin(event)` dengan struktur percabangan `if / else`: jika login berhasil maka masuk ke halaman utama (`index.html`), jika tidak maka masuk ke halaman registrasi (`register.html`).
![alt text](screenshot/halaman_login.jpeg)

4. **Halaman Registrasi (`frontend/register.html`)** — Formulir pendaftaran akun pelanggan baru sekaligus memilih paket internet.
![alt text](screenshot/halaman_register.jpeg)

5. **Halaman Beranda (`frontend/beranda.html`)** — Halaman setelah login yang hanya berisi paket internet yang dipilih dan tagihan paketnya.
![alt text](screenshot/halaman_beranda.jpeg)

## Daftar Endpoint CRUD API

### 1. Informasi (`/api/informasi`)
- `GET /api/informasi` — Ambil semua informasi
![alt text](screenshot/get.info.jpeg)

- `GET /api/informasi/:id` — Ambil detail satu informasi
![alt text](screenshot/get.info.id.jpeg)

- `POST /api/informasi` — Tambah informasi baru
![alt text](screenshot/post.info.jpeg)

- `PUT /api/informasi/:id` — Ubah informasi
![alt text](screenshot/put.info.id.jpeg)

- `DELETE /api/informasi/:id` — Hapus informasi
![alt text](screenshot/delete.info.jpeg)

### 2. Paket Internet (`/api/paket`)
- `GET /api/paket` — Ambil semua paket internet
- `GET /api/paket/:id` — Ambil detail satu paket
- `POST /api/paket` — Tambah paket baru
- `PUT /api/paket/:id` — Ubah data paket
- `DELETE /api/paket/:id` — Hapus paket

### 3. Users & Autentikasi (`/api/users`, `/api/register`, `/api/login`)
- `GET /api/users` — Ambil semua data user
- `GET /api/users/:id` — Ambil data user beserta paketnya
- `POST /api/users` atau `POST /api/register` — Tambah/registrasi user baru
- `PUT /api/users/:id` — Perbarui data user / ganti paket internet
- `DELETE /api/users/:id` — Hapus user
- `POST /api/login` — Verifikasi login user

### 4. Tagihan (`/api/tagihan`)
- `GET /api/tagihan` (opsional `?user_id=`) — Ambil semua tagihan atau tagihan milik user tertentu
- `GET /api/tagihan/:id` — Ambil satu tagihan
- `POST /api/tagihan` — Buat tagihan baru
- `PUT /api/tagihan/:id` — Perbarui tagihan (misal `status_bayar: "Lunas"`)
- `DELETE /api/tagihan/:id` — Hapus tagihan

## Menjalankan Proyek
```bash
npm start
```
Lalu buka `http://localhost:3000`.
