# Movie Diary Cloud

Movie Diary memakai **Vercel Private Blob** dan Vercel Functions. Guest Mode tetap menyimpan arsip di browser. Akun cloud menyimpan arsip terpisah per pengguna.

## Setup Vercel

1. Push project ke GitHub dan buka project Movie Diary di Vercel.
2. Di **Storage**, buat atau hubungkan Blob store dengan akses **Private**. Hubungkan ke project dan environment Production yang digunakan.
3. Di **Settings → Environment Variables**, tambahkan `MOVIE_DIARY_SESSION_SECRET`. Gunakan nilai acak minimal 32 byte. Contoh perintah pembuat nilai di terminal

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   Simpan hasilnya di Vercel saja. Jangan commit atau bagikan nilainya. Mengganti secret akan mengakhiri semua sesi yang ada.

4. Redeploy setelah menghubungkan Blob dan menyimpan variable. Vercel menyediakan kredensial Blob untuk Functions pada project yang terhubung. Untuk pengembangan lokal, gunakan `vercel dev` dan kredensial Blob yang diizinkan untuk project di environment lokal yang diabaikan Git.

## Menggunakan akun

- Pilih **Account → Continue as guest** untuk memakai arsip browser.
- Pilih **Cloud account → Create account**. Username memakai 3–32 huruf, angka, atau garis bawah. Password minimal 12 karakter.
- Simpan recovery code yang ditampilkan sekali saat pendaftaran. Kode dan username diperlukan untuk reset password. Tidak ada layanan email pemulihan.
- Setelah login, pilih **Merge guest archive** untuk menyalin data lokal. Entri dengan ID yang sama di cloud dipertahankan. Arsip Guest tetap terpisah.
- **Export archive** dan **Import archive** tetap berfungsi di kedua mode. Import mengganti arsip yang sedang aktif setelah konfirmasi. Arsip cloud akan disinkronkan ke akun.
- Masuk dengan akun yang sama di perangkat lain untuk memuat arsip. Perangkat yang sedang terbuka memeriksa perubahan saat kembali fokus dan setiap lima menit. Jika dua perangkat mengubah revisi yang sama, pilih versi yang dipertahankan di panel akun.

## Catatan operasional

Arsip cloud dibatasi 3 MB per akun pada implementasi ini. URL poster tetap bisa disimpan sebagai teks. Simpan backup JSON secara berkala. Batas dan biaya Blob/Functions mengikuti paket Vercel. Untuk aplikasi publik, pertimbangkan aturan rate limit tambahan di Vercel Firewall dan pantau penggunaan.

Password disimpan dengan scrypt dan salt. Sesi memakai cookie HttpOnly yang ditandatangani. API memeriksa asal permintaan, membatasi percobaan autentikasi, dan memeriksa pemilik arsip. Akses ke Blob harus tetap private.

Jalankan pengujian lokal dengan `npm test`. Pengujian memakai penyimpanan simulasi. Pengujian end-to-end dengan Blob asli memerlukan project Vercel yang sudah terhubung.
