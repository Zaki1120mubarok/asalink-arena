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

Buka URL **Network** yang dicetak Vite dari komputer host, lalu gunakan menu
**Sesi game** untuk membuat QR. Pastikan ponsel siswa dan komputer host berada
di jaringan yang sama dan firewall mengizinkan koneksi ke port `3000` dan
`5173`. Jangan buka halaman host melalui `localhost` jika QR akan dipindai
ponsel.

Host memilih kelas yang sudah disiapkan, membagikan QR, menunggu siswa mengisi
nama dan NIS, lalu menekan **Mulai Game untuk Semua Siswa**. Siswa masuk ke
ruang tunggu dan mulai pada hitung mundur yang sama.

Mapel dapat ditentukan sendiri untuk setiap kelas. Saat menambah soal, pilih
kelas dan mapel, lalu pilih bab yang sudah pernah dipakai atau ketik bab baru.
Bank soal dan daftar mapel disimpan pada browser guru dan dipisahkan menurut
kelas.

Ruang game saat ini disimpan di memori backend, sehingga hanya aktif selama
proses backend berjalan. Untuk server API selain `http://<host>:3000/api`,
atur `VITE_API_URL` pada environment frontend.
