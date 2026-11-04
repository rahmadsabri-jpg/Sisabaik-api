\# SisaBaik API



SisaBaik adalah aplikasi berbasis web untuk membantu menghubungkan penyedia makanan surplus dengan pembeli. Aplikasi ini mendukung pengelolaan penawaran makanan dan proses pemesanan.



\## Teknologi yang Digunakan



\### Backend

\- Node.js

\- Express.js

\- PostgreSQL

\- JSON Web Token (JWT)

\- bcryptjs



\### Frontend

\- Vue 3

\- Vite

\- JavaScript

\- CSS



\## Struktur Proyek



```text

Sisabaik-api/

├── database/             # Database dan kebutuhan SQL

├── frontend/             # Aplikasi antarmuka Vue

│   ├── src/

│   │   ├── assets/       # Aset gambar dan ikon

│   │   ├── components/   # Komponen Vue

│   │   ├── data/         # Data latihan

│   │   └── lib/          # Fungsi pendukung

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



\## Persyaratan



Pastikan perangkat telah memiliki:

\- Node.js versi yang sesuai dengan konfigurasi proyek.

\- npm.

\- PostgreSQL.



\## Konfigurasi Backend



1\. Salin file `.env.example` menjadi `.env`.

2\. Sesuaikan konfigurasi database PostgreSQL dan variabel lingkungan lainnya.

3\. Pastikan PostgreSQL berjalan dan database telah tersedia.



Jangan mengunggah file `.env` ke repository karena dapat berisi informasi rahasia.



\## Menjalankan Backend



Dari direktori utama proyek:



```powershell

npm install

npm run dev

```



Backend berjalan pada:



```text

http://127.0.0.1:3000

```



\## Menjalankan Frontend



Buka terminal baru, kemudian:



```powershell

cd frontend

npm install

npm run dev

```



Buka alamat yang ditampilkan Vite di terminal, biasanya:



```text

http://localhost:5173

```



\## Build Frontend



Untuk memeriksa dan membangun frontend versi produksi:



```powershell

cd frontend

npm run build

```



Hasil build disimpan di folder `frontend/dist`.



\## Pengujian



Beberapa perintah pengujian yang tersedia pada proyek:



```powershell

npm run auth:test

```



```powershell

npm run api:test:chapter7

```



Pengujian tersebut digunakan untuk memeriksa fungsi autentikasi dan API.



\## Fitur Frontend



Antarmuka Vue menyediakan:

\- Tampilan katalog penawaran makanan.

\- Pencarian dan filter kategori.

\- Tampilan pembeli dan penyedia.

\- Komponen kartu penawaran.

\- Formulir penambahan penawaran.

\- Validasi input formulir.

\- Ringkasan informasi penawaran.



\*\*Catatan:\*\* Frontend saat ini menggunakan data latihan lokal. Integrasi frontend dengan API backend perlu dilakukan secara terpisah.



\## Git



Branch pengembangan frontend:



```text

feature/vue-components

```



Repository ini menggunakan `.gitignore` untuk mengecualikan dependensi, file lingkungan, hasil build, dan file backup tertentu.

