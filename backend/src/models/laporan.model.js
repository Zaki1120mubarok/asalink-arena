import pool from "../config/db.js";

export async function simpanHasilPeserta(sesi, peserta) {
  if (!peserta.selesai) return null;

  const jumlahBenar = peserta.jawaban.filter((jawaban) => jawaban.benar).length;
  const hasil = {
    id: `${sesi.kode}-${peserta.id}`,
    kodeSesi: sesi.kode,
    namaSesi: sesi.nama,
    kelasId: sesi.kelasId,
    kelasNama: sesi.kelasNama,
    mode: sesi.mode,
    jumlahSoal: sesi.soal.length,
    pesertaId: peserta.id,
    namaPeserta: peserta.nama,
    nis: peserta.nis,
    skor: peserta.skor,
    jumlahBenar,
    jumlahSalah: sesi.soal.length - jumlahBenar,
    selesaiPada: new Date(),
  };

  await pool.execute(
    `INSERT INTO hasil_permainan
       (id, guru_id, kode_sesi, nama_sesi, kelas_id, kelas_nama, mode,
        jumlah_soal, peserta_id, nama_peserta, nis, skor, jumlah_benar,
        jumlah_salah, selesai_pada)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       nama_sesi = VALUES(nama_sesi),
       skor = VALUES(skor),
       jumlah_benar = VALUES(jumlah_benar),
       jumlah_salah = VALUES(jumlah_salah),
       selesai_pada = VALUES(selesai_pada)`,
    [
      hasil.id,
      sesi.guruId,
      hasil.kodeSesi,
      hasil.namaSesi,
      String(hasil.kelasId ?? ""),
      hasil.kelasNama,
      hasil.mode,
      hasil.jumlahSoal,
      hasil.pesertaId,
      hasil.namaPeserta,
      hasil.nis,
      hasil.skor,
      hasil.jumlahBenar,
      hasil.jumlahSalah,
      hasil.selesaiPada,
    ]
  );
  return hasil;
}

export async function daftarHasilGame(guruId) {
  const [rows] = await pool.execute(
    `SELECT id, kode_sesi AS kodeSesi, nama_sesi AS namaSesi,
            kelas_id AS kelasId, kelas_nama AS kelasNama, mode,
            jumlah_soal AS jumlahSoal, peserta_id AS pesertaId,
            nama_peserta AS namaPeserta, nis, skor,
            jumlah_benar AS jumlahBenar, jumlah_salah AS jumlahSalah,
            selesai_pada AS selesaiPada
     FROM hasil_permainan
     WHERE guru_id = ?
     ORDER BY selesai_pada DESC`,
    [guruId]
  );
  return rows;
}

export async function perbaruiHasilGame(guruId, id, data) {
  const namaPeserta =
    typeof data.namaPeserta === "string" ? data.namaPeserta.trim() : "";
  const nis = typeof data.nis === "string" ? data.nis.trim() : "";
  const skor = Number(data.skor);
  const jumlahBenar = Number(data.jumlahBenar);
  const jumlahSalah = Number(data.jumlahSalah);

  if (
    !namaPeserta ||
    namaPeserta.length > 100 ||
    nis.length > 30 ||
    !Number.isInteger(skor) ||
    skor < 0 ||
    !Number.isInteger(jumlahBenar) ||
    jumlahBenar < 0 ||
    !Number.isInteger(jumlahSalah) ||
    jumlahSalah < 0
  ) {
    const error = new Error("Data hasil permainan tidak valid");
    error.status = 400;
    throw error;
  }

  const [result] = await pool.execute(
    `UPDATE hasil_permainan
     SET nama_peserta = ?, nis = ?, skor = ?, jumlah_benar = ?, jumlah_salah = ?
     WHERE id = ? AND guru_id = ?`,
    [namaPeserta, nis, skor, jumlahBenar, jumlahSalah, id, guruId]
  );
  if (!result.affectedRows) {
    const error = new Error("Hasil permainan tidak ditemukan");
    error.status = 404;
    throw error;
  }
  return { id, namaPeserta, nis, skor, jumlahBenar, jumlahSalah };
}

export async function hapusHasilGame(guruId, id) {
  const [result] = await pool.execute(
    "DELETE FROM hasil_permainan WHERE id = ? AND guru_id = ?",
    [id, guruId]
  );
  if (!result.affectedRows) {
    const error = new Error("Hasil permainan tidak ditemukan");
    error.status = 404;
    throw error;
  }
}
