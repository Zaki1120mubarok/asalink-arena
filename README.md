# ASALink Arena

## Menjalankan game lintas perangkat

Jalankan backend dan frontend di komputer host:

```powershell
cd backend
npm install
npm run dev
```

Buka terminal kedua:

```powershell
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

Halaman utama menampilkan login guru. Siapkan akun guru di database terlebih
dahulu (akun contoh tersedia di `backend/database/seed.sql`). Setelah masuk,
gunakan tombol **Keluar** di menu samping untuk mengakhiri sesi dan kembali ke
halaman login.

Buka URL **Network** yang dicetak Vite dari komputer host, lalu gunakan menu
**Sesi game** untuk membuat QR. Pastikan ponsel siswa dan komputer host berada
di jaringan yang sama dan firewall mengizinkan koneksi ke port `3000` dan
`5173`. Jangan buka halaman host melalui `localhost` jika QR akan dipindai
ponsel.

Host memilih kelas yang sudah disiapkan, membagikan QR, menunggu siswa mengisi
nama dan NIS, lalu menekan **Mulai Game untuk Semua Siswa**. Siswa masuk ke
ruang tunggu dan mulai pada hitung mundur yang sama.

Kelas, siswa, mapel tambahan, profil guru, bank soal, sesi game aktif, dan hasil
permainan disimpan melalui API backend ke MySQL. Sesi yang belum selesai
disimpan agar bisa dipulihkan setelah backend restart; data sesi runtime lama
dibersihkan setelah 24 jam, sedangkan hasil laporan tetap tersimpan.

Untuk database lama, jalankan sekali migrasi SQL yang tersedia di
`backend/database/migrations/`, termasuk
`20261224_add_teacher_preferences.sql` untuk menyimpan pengaturan default guru.
Untuk database baru, gunakan
`backend/database/schema.sql`. Laporan lama di `backend/data/laporan.json` dapat
dipindahkan dengan `node database/migrate-legacy-reports.mjs` dari folder
`backend`; jika ada beberapa akun guru, tentukan pemiliknya melalui `GURU_ID`.

Mapel dapat ditentukan sendiri untuk setiap kelas. Saat menambah soal, pilih
kelas dan mapel, lalu pilih bab yang sudah pernah dipakai atau ketik bab baru.
Bank soal lama yang tersimpan di browser diimpor satu kali saat dashboard
dibuka. Untuk server API selain `http://<host>:3000/api`, atur `VITE_API_URL`
pada environment frontend.

email; mryansyifaul@gmail.com
pwsd; admin
