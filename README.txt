# Tiketin — Versi Terpisah

## Struktur folder
- `index.html` — halaman utama yang merangkai seluruh bagian.
- `components/` — potongan HTML: header, beranda, daftar konser, panduan, footer, pemesanan, keranjang/e-ticket, cek pesanan, notifikasi, pembayaran, login, dan admin.
- `css/style.css` — seluruh CSS khusus Tiketin.
- `js/tailwind-config.js` — konfigurasi warna dan font Tailwind.
- `js/bootstrap.js` — memuat komponen HTML dan file JavaScript secara berurutan.
- `js/data-dan-tampilan.js` — data konser, state, utilitas, render beranda/katalog.
- `js/transaksi-akun-admin.js` — pemesanan, keranjang, pembayaran, timer, login, tiket, dan admin.

## Cara menjalankan
Karena HTML komponen dimuat menggunakan `fetch()`, jangan buka `index.html` dengan klik dua kali (`file://`). Jalankan lewat server lokal.

### Windows
1. Ekstrak ZIP.
2. Buka folder `Tiketin_Terpisah`.
3. Klik address bar File Explorer, ketik `cmd`, lalu Enter.
4. Jalankan: `py -m http.server 8000`
5. Buka Chrome: `http://localhost:8000`

### Android / Termux
Masuk ke folder proyek, lalu jalankan `python -m http.server 8000`; buka `http://127.0.0.1:8000` di browser yang sama.

Catatan: Tailwind, Google Fonts, dan QRCode.js masih memakai CDN sehingga perlu internet. Data akun/transaksi masih memakai localStorage browser seperti versi sebelumnya; pemisahan file tidak otomatis mengubahnya menjadi database server.
