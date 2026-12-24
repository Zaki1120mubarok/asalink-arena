USE dolan;

-- Password akun guru default: admin
INSERT INTO guru (id, nama, email, password_hash, mapel, sekolah) VALUES
(1, 'Budi Santoso, S.Pd.', 'mryansyifaul@gmail.com', '$2a$10$XizmXJ/m.2YJC8iiFIycXOlKU.jpphN6pL.qDQFEJTKp54trTX26C', 'Informatika', 'SMA Negeri 1 Belitang');

INSERT INTO kelas (id, guru_id, nama, jenjang, tahun_ajaran, mapel, kode_gabung) VALUES
(1, 1, 'XI IPA 1', 'SMA', '2026/2027 · Ganjil', 'Informatika', 'KLS-7Q2'),
(2, 1, 'XI IPS 1', 'SMA', '2026/2027 · Ganjil', 'Informatika', 'KLS-9M4');

INSERT INTO siswa (id, kelas_id, nama, nis, tim_default) VALUES
(1, 1, 'Rara Anggraini', '20261001', 'A'),
(2, 1, 'Ahmad Fauzan', '20261002', 'B'),
(3, 1, 'Siti Aisyah', '20261003', 'C'),
(4, 1, 'Rizky Pratama', '20261004', 'D'),
(5, 1, 'Nabila Putri', '20261005', 'A'),
(6, 1, 'Dimas Saputra', '20261006', 'B'),
(7, 1, 'Ayu Lestari', '20261007', 'C'),
(8, 1, 'Bagas Prakoso', '20261008', 'D'),
(9, 1, 'Citra Kirana', '20261009', 'A'),
(10, 1, 'Deni Kurniawan', '20261010', 'B'),
(11, 2, 'Eka Wulandari', '20262001', 'A'),
(12, 2, 'Fajar Nugroho', '20262002', 'B'),
(13, 2, 'Gita Permata', '20262003', 'C'),
(14, 2, 'Hendra Wijaya', '20262004', 'D'),
(15, 2, 'Indah Sari', '20262005', 'A'),
(16, 2, 'Joko Susilo', '20262006', 'B'),
(17, 2, 'Kartika Dewi', '20262007', 'C'),
(18, 2, 'Lukman Hakim', '20262008', 'D'),
(19, 2, 'Maya Melati', '20262009', 'A'),
(20, 2, 'Nanda Pratama', '20262010', 'B');

INSERT INTO kuis (id, guru_id, judul, mapel, bab, kelas_sasaran, status) VALUES
(1, 1, 'Algoritma & Pemrograman Dasar', 'Informatika', 'Bab 1 - Berpikir Komputasional', '1', 'siap'),
(2, 1, 'Jaringan Komputer & Internet', 'Informatika', 'Bab 2 - Konektivitas', '1', 'siap'),
(3, 1, 'Basis Data Relasional', 'Informatika', 'Bab 3 - SQL Dasar', '1', 'draf');

INSERT INTO soal (id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES
(1, 1, 'pilihan_ganda', 'Struktur kontrol yang menjalankan blok kode berulang kali selama kondisi terpenuhi disebut...', 'C1', 'mudah', 30, 'Perulangan (looping) mengeksekusi perintah berulang selama syarat bernilai benar.'),
(2, 1, 'pilihan_ganda', 'Manakah kompleksitas waktu pencarian biner (Binary Search) pada array terurut?', 'C3', 'sedang', 45, 'Binary Search membagi ruang pencarian menjadi dua pada setiap langkah sehingga O(log n).');

INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES
(1, 'A', 'Percabangan', FALSE),
(1, 'B', 'Perulangan', TRUE),
(1, 'C', 'Variabel', FALSE),
(1, 'D', 'Konstanta', FALSE),
(2, 'A', 'O(n)', FALSE),
(2, 'B', 'O(n^2)', FALSE),
(2, 'C', 'O(log n)', TRUE),
(2, 'D', 'O(1)', FALSE);

INSERT INTO sesi (id, guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status) VALUES
(1, 1, 1, 1, 'Speed Clash Bab 1 - XI IPA 1', 'speed_clash', 'arena', '482913', 'terjadwal');

INSERT INTO jawaban (siswa_id, soal_id, opsi_id, sesi_id, benar, waktu_ms, yakin) VALUES
(1, 1, 2, 1, TRUE, 4200, 'yakin'),
(2, 1, 2, 1, TRUE, 5100, 'yakin'),
(3, 1, 1, 1, FALSE, 6300, 'ragu'),
(1, 2, 7, 1, TRUE, 8900, 'cukup'),
(2, 2, 5, 1, FALSE, 9400, 'yakin');