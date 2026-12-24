USE dolan;

ALTER TABLE guru
  ADD COLUMN avatar_url MEDIUMTEXT NULL;

CREATE TABLE IF NOT EXISTS mapel_kelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kelas_id INT NOT NULL,
  nama VARCHAR(80) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_mapel_kelas_nama (kelas_id, nama),
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS game_sesi_runtime (
  kode CHAR(6) PRIMARY KEY,
  guru_id INT NOT NULL,
  snapshot JSON NOT NULL,
  dibuat_pada DATETIME NOT NULL,
  diperbarui_pada DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hasil_permainan (
  id VARCHAR(100) PRIMARY KEY,
  guru_id INT NOT NULL,
  kode_sesi CHAR(6) NOT NULL,
  nama_sesi VARCHAR(120) NOT NULL,
  kelas_id VARCHAR(50) DEFAULT '',
  kelas_nama VARCHAR(100) NOT NULL,
  mode VARCHAR(30) NOT NULL,
  jumlah_soal INT NOT NULL,
  peserta_id VARCHAR(64) NOT NULL,
  nama_peserta VARCHAR(100) NOT NULL,
  nis VARCHAR(30) NOT NULL,
  skor INT NOT NULL DEFAULT 0,
  jumlah_benar INT NOT NULL DEFAULT 0,
  jumlah_salah INT NOT NULL DEFAULT 0,
  selesai_pada DATETIME NOT NULL,
  UNIQUE KEY uq_hasil_sesi_peserta (kode_sesi, peserta_id),
  INDEX idx_hasil_guru_selesai (guru_id, selesai_pada),
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);
