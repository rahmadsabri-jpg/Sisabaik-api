# SisaBaik API

SisaBaik adalah aplikasi berbasis web untuk membantu menghubungkan penyedia makanan surplus dengan pembeli. Aplikasi ini mendukung pengelolaan penawaran makanan dan proses pemesanan.

## Teknologi yang Digunakan

### Backend
- Node.js
- Express.js
- PostgreSQL
- JSON Web Token (JWT)
- bcryptjs
- sharp (konversi foto ke WebP)

### Frontend
- Vue 3
- Vue Router
- Vite
- JavaScript
- CSS

## Struktur Proyek

```text
Sisabaik-api/
├── database/             # Skrip SQL dan migrasi
├── frontend/             # Aplikasi antarmuka Vue
│   ├── src/
│   │   ├── assets/       # Aset gambar dan ikon
│   │   ├── components/   # Komponen Vue
│   │   ├── data/         # Data latihan
│   │   └── lib/          # Fungsi pendukung (API, sesi, tampilan)
│   ├── index.html
│   └── package.json
├── public/               # File publik backend
├── scripts/              # Skrip pengujian dan utilitas
├── src/                  # Kode sumber backend
├── .env.example          # Contoh konfigurasi lingkungan
├── .gitignore
├── package.json
├── package-lock.json
└── server.js
```

## Persyaratan

- Node.js 22 atau lebih baru (dikembangkan dengan v24.22.3)
- npm
- PostgreSQL

## Konfigurasi Backend

1. Salin file `.env.example` menjadi `.env`.
2. Sesuaikan konfigurasi database PostgreSQL dan variabel lingkungan lainnya.
3. Pastikan PostgreSQL berjalan dan database telah tersedia.

Jangan mengunggah file `.env` ke repository karena dapat berisi informasi rahasia.

## Menjalankan Aplikasi

### Mode pengembangan (dua terminal)

Terminal 1, di folder root:

```powershell
npm install 
npm run dev
```

Backend berjalan di `http://127.0.0.1:3000`.

Terminal 2, di folder `frontend`:

```powershell
cd frontend
npm install 
npm run dev
```


Buka `http://127.0.0.1:5173`. Vite meneruskan permintaan `/api` ke backend di port 3000, sehingga browser hanya berhubungan dengan satu alamat.

### Preview hasil build

Di folder `frontend`, dengan backend tetap berjalan di port 3000:
```powershell
npm run build
npm run preview
```

Buka `http://127.0.0.1:4173`. Folder `frontend/dist` adalah hasil build, bukan pengganti source.

### Build lokal satu layanan

Di folder root:
```powershell
npm run build
npm run start:local
```

Buka `http://127.0.0.1:3000`. Express menyajikan aplikasi Vue hasil build dan `/api` pada satu alamat. `start:local` menjalankan server dengan `NODE_ENV=production` dan membaca `.env` yang sama.

Catatan:
- Hentikan `npm run dev` di root terlebih dahulu. Keduanya memakai port 3000, jika tidak muncul error `EADDRINUSE`.
- Perubahan source Vue baru terlihat setelah `npm run build` diulang.
- Pemeriksaan kesehatan layanan: `http://127.0.0.1:3000/api/health`.

## Pengujian

Skrip pengujian otomatis (jalankan dari folder root, satu perintah per baris):

```powershell
npm run api:test:chapter7
npm run auth:test
npm run workflow:test
```

- `api:test:chapter7`: validasi input, CRUD penawaran, pencarian/filter/pagination, dan alur pesanan dasar.
- `auth:test`: autentikasi, kepemilikan data, dan snapshot pesanan.
- `workflow:test`: foto dan fallback, reservasi dan pemulihan stok, konfirmasi, serah terima berbayar dan gratis, pembatalan, edit usang, konkurensi, dan angka dashboard. Skrip ini menghapus fixture miliknya sendiri.

`api:test:chapter7` dan `auth:test` meninggalkan data fixture di database. Gunakan database pengembangan, bukan data demo atau produksi.

## Fitur Frontend

Antarmuka Vue menyediakan:
- Katalog penawaran makanan dari API, dengan pencarian, filter kategori, dan pagination dari server.
- Pendaftaran dan login untuk pembeli dan penyedia, serta logout.
- Profil usaha penyedia dan status verifikasi.
- Pengelolaan penawaran (tambah, ubah, hapus) dengan foto opsional.
- Pembuatan pesanan, detail pesanan, dan tindakan sesuai peran.
- Dashboard pembeli dan penyedia.
- Validasi formulir, status memuat, error, dan hasil kosong.

**Catatan:** Sejak Chapter 10, frontend terhubung ke API backend. Katalog, akun, pesanan, dan dashboard memakai data dari PostgreSQL, bukan data latihan lokal.

## Integrasi Chapter 10

### Alur dan aturan

**Pendaftaran.** Pembeli dan penyedia mendaftar sendiri dengan email unik dan kata sandi pilihan sendiri. Kata sandi disimpan sebagai hash, bukan teks asli.

**Peninjauan usaha.** Penyedia baru berstatus menunggu verifikasi. Selama itu, menu usaha (Penawaran saya, Pesanan, Dashboard) dibatasi. Setelah operator memverifikasi, penyedia menekan **Periksa status** agar akses diperbarui.

**Foto penawaran.** Foto (PNG, JPEG, atau WebP, maksimum 2 MiB) dikirim sebagai data URL, diverifikasi dan dikonversi ke WebP oleh server (sharp), lalu disimpan di database dan dilayani lewat `GET /api/penawaran/:id/foto`. SVG dan berkas palsu ditolak. Penawaran tanpa foto memakai ilustrasi kategori.

**Versi penawaran.** Setiap penawaran memiliki versi. Edit yang memakai versi lama ditolak dengan `409 OFFER_CHANGED`, supaya edit yang usang tidak menimpa stok yang berubah akibat pesanan.

**Aksi pesanan.** Perubahan status dilakukan lewat `POST /api/pesanan/:id/aksi` dan divalidasi server menurut peran dan status terkini (tolak, terima, siap diambil, batal, selesai). Aksi yang tidak sesuai urutan ditolak dengan `409 ORDER_STATE_CONFLICT`.

**Reservasi dan pemulihan stok.** Stok dikurangi satu kali saat pesanan dibuat (reservasi). Harga selalu diambil dari server sebagai snapshot, bukan dari klien. Stok dikembalikan satu kali saat pesanan dibatalkan atau ditolak. Pesanan yang sudah selesai atau dibatalkan tidak dapat diproses lagi.

**Pembayaran di tempat.** Pembayaran dan pengambilan dicatat bersamaan saat serah terima. Pesanan gratis selesai tanpa pembayaran uang.

**Kepemilikan data.** Pembeli dan penyedia lain yang meminta detail pesanan asing menerima 404. Pembeli yang mengakses aksi penyedia menerima 403.

### Definisi metrik dashboard

- Reservasi (pesanan menunggu atau siap diambil) belum dihitung sebagai pendapatan, belanja, atau pengambilan.
- Belanja pembeli dan pendapatan penyedia dihitung saat pesanan selesai dan dibayar.
- Penghematan adalah selisih nilai normal dan harga penawaran pada pesanan selesai.
- Pesanan gratis menambah jumlah unit dan selisih harga normal, tetapi tidak menambah belanja atau pendapatan.
- Pesanan dibatalkan tidak dihitung sebagai belanja atau pendapatan.
- Angka dashboard adalah agregat seluruh pesanan pada akun, bukan hanya halaman pertama.

### Hasil pengujian aktual

- `npm run api:test:chapter7`: 36 pemeriksaan lulus.
- `npm run auth:test`: 45 pemeriksaan lulus.
- `npm run workflow:test`: 26 skenario lulus.
- `npm run build` pada root dan di folder `frontend`: berhasil tanpa error.
- `npm run start:local`: aplikasi Vue dan `/api` tersaji di `http://127.0.0.1:3000`; `/api/health` mengembalikan status `ok` dengan database `connected`; katalog tampil dari data API.

Kendala yang ditemui dan perbaikannya:
- Script `build` dan `start:local` tersedia di `package.json` root untuk menjalankan aplikasi dalam mode production.
- `EADDRINUSE` pada port 3000 karena backend `npm run dev` masih berjalan. Proses dihentikan sebelum menjalankan `start:local`.

### Batas saat ini

- Font lokal Plus Jakarta Sans dan `style.css` lengkap dari pendamping belum terpasang, sehingga tampilan memakai font cadangan sistem.
- Token sesi hanya disimpan di memori, sehingga sesi hilang saat halaman di-refresh (data di PostgreSQL tidak hilang).
- Belum ada payment gateway.
- Belum ada reset kata sandi dan verifikasi email.
- Belum ada idempotency key untuk permintaan yang terputus; periksa daftar pesanan sebelum mengirim ulang.
- Belum ada pembaruan realtime.
- Penghematan biaya penjual belum dapat dihitung dari nilai normal makanan.
- Pengujian deployment lokal telah lulus 10 pemeriksaan melalui `npm run deploy:test`. Deployment cloud pada hosting dan HTTPS serta pengujian konkurensi lintas koneksi PostgreSQL masih belum dilakukan.

## Git

Branch integrasi Chapter 10:

```text
feature/fullstack-vue
```
Repository ini menggunakan `.gitignore` untuk mengecualikan dependensi, file lingkungan, hasil build (`dist/`), dan file cadangan (`*.backup`, `*.bak`, `*.sebelum-*`).
