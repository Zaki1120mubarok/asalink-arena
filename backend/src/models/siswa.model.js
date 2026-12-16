import db from "../config/db.js";

export async function ambilByKelas(kelasId) {
  const [rows] = await db.query(
    "SELECT * FROM siswa WHERE kelas_id = ? ORDER BY nama ASC",
    [kelasId]
  );
  return rows;
}

export async function simpan({ kelasId, nama, nis, timDefault = "A" }) {
  const [result] = await db.query(
    "INSERT INTO siswa (kelas_id, nama, nis, tim_default) VALUES (?, ?, ?, ?)",
    [kelasId, nama, nis, timDefault]
  );
  const [rows] = await db.query("SELECT * FROM siswa WHERE id = ?", [
    result.insertId,
  ]);
  return rows[0];
}

export async function ubah(id, guruId, { nama, nis, timDefault }) {
  const [existingRows] = await db.query(
    `SELECT sw.* FROM siswa sw
     JOIN kelas kl ON kl.id = sw.kelas_id
     WHERE sw.id = ? AND kl.guru_id = ? LIMIT 1`,
    [id, guruId]
  );
  if (!existingRows.length) return null;

  const current = existingRows[0];
  await db.query(
    "UPDATE siswa SET nama = ?, nis = ?, tim_default = ? WHERE id = ?",
    [
      nama ?? current.nama,
      nis ?? current.nis,
      timDefault ?? current.tim_default,
      id,
    ]
  );
  const [rows] = await db.query("SELECT * FROM siswa WHERE id = ?", [id]);
  return rows[0];
}

export async function hapus(id, guruId) {
  const [result] = await db.query(
    `DELETE sw FROM siswa sw
     JOIN kelas kl ON kl.id = sw.kelas_id
     WHERE sw.id = ? AND kl.guru_id = ?`,
    [id, guruId]
  );
  return result.affectedRows > 0;
}
