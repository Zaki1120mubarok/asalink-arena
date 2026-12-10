import db from "../config/db.js";

export async function ambilSemuaByGuru(guruId) {
  const [rows] = await db.query(
    `SELECT kl.*, COUNT(sw.id) AS jumlah_siswa
     FROM kelas kl
     LEFT JOIN siswa sw ON sw.kelas_id = kl.id
     WHERE kl.guru_id = ?
     GROUP BY kl.id
     ORDER BY kl.id DESC`,
    [guruId]
  );
  return rows;
}

export async function cariById(id, guruId) {
  const [rows] = await db.query(
    "SELECT * FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
    [id, guruId]
  );
  return rows[0] || null;
}

export async function cekKodeGabung(kodeGabung) {
  const [rows] = await db.query(
    "SELECT id FROM kelas WHERE kode_gabung = ? LIMIT 1",
    [kodeGabung]
  );
  return rows.length > 0;
}

export async function simpan({ guruId, nama, tahunAjaran, kodeGabung }) {
  const [result] = await db.query(
    "INSERT INTO kelas (guru_id, nama, tahun_ajaran, kode_gabung) VALUES (?, ?, ?, ?)",
    [guruId, nama, tahunAjaran, kodeGabung]
  );
  const [rows] = await db.query("SELECT * FROM kelas WHERE id = ?", [
    result.insertId,
  ]);
  return rows[0];
}

export async function ubah(id, guruId, { nama, tahunAjaran }) {
  const current = await cariById(id, guruId);
  if (!current) return null;

  await db.query(
    "UPDATE kelas SET nama = ?, tahun_ajaran = ? WHERE id = ? AND guru_id = ?",
    [
      nama ?? current.nama,
      tahunAjaran ?? current.tahun_ajaran,
      id,
      guruId,
    ]
  );
  return cariById(id, guruId);
}

export async function hapus(id, guruId) {
  const [result] = await db.query(
    "DELETE FROM kelas WHERE id = ? AND guru_id = ?",
    [id, guruId]
  );
  return result.affectedRows > 0;
}
