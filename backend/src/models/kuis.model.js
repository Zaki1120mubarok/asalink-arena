import db from "../config/db.js";

export async function ambilSemuaByGuru(guruId) {
  const [rows] = await db.query(
    `SELECT k.*, COUNT(s.id) AS jumlah_soal
     FROM kuis k
     LEFT JOIN soal s ON s.kuis_id = k.id
     WHERE k.guru_id = ?
     GROUP BY k.id
     ORDER BY k.id DESC`,
    [guruId]
  );
  return rows;
}

export async function ambilDetailById(id, guruId) {
  const [kuisRows] = await db.query(
    "SELECT * FROM kuis WHERE id = ? AND guru_id = ? LIMIT 1",
    [id, guruId]
  );
  if (!kuisRows.length) return null;

  const kuis = kuisRows[0];
  const [soalRows] = await db.query(
    "SELECT * FROM soal WHERE kuis_id = ? ORDER BY id ASC",
    [kuis.id]
  );

  if (soalRows.length > 0) {
    const soalIds = soalRows.map((s) => s.id);
    const [opsiRows] = await db.query(
      "SELECT * FROM opsi WHERE soal_id IN (?) ORDER BY huruf ASC",
      [soalIds]
    );

    kuis.soal = soalRows.map((soal) => ({
      ...soal,
      opsi: opsiRows
        .filter((o) => o.soal_id === soal.id)
        .map((o) => ({ ...o, is_kunci: Boolean(o.is_kunci) })),
    }));
  } else {
    kuis.soal = [];
  }

  return kuis;
}

export async function simpan({
  guruId,
  judul,
  mapel,
  bab = "",
  kelasSasaran = "",
  status = "draf",
}) {
  const [result] = await db.query(
    "INSERT INTO kuis (guru_id, judul, mapel, bab, kelas_sasaran, status) VALUES (?, ?, ?, ?, ?, ?)",
    [guruId, judul, mapel, bab, kelasSasaran, status]
  );
  const [rows] = await db.query("SELECT * FROM kuis WHERE id = ?", [
    result.insertId,
  ]);
  return rows[0];
}

export async function ubah(
  id,
  guruId,
  { judul, mapel, bab, kelasSasaran, status }
) {
  const [existing] = await db.query(
    "SELECT * FROM kuis WHERE id = ? AND guru_id = ? LIMIT 1",
    [id, guruId]
  );
  if (!existing.length) return null;

  const current = existing[0];
  await db.query(
    "UPDATE kuis SET judul = ?, mapel = ?, bab = ?, kelas_sasaran = ?, status = ? WHERE id = ? AND guru_id = ?",
    [
      judul ?? current.judul,
      mapel ?? current.mapel,
      bab ?? current.bab,
      kelasSasaran ?? current.kelas_sasaran,
      status ?? current.status,
      id,
      guruId,
    ]
  );
  const [rows] = await db.query("SELECT * FROM kuis WHERE id = ?", [id]);
  return rows[0];
}

export async function hapus(id, guruId) {
  const [result] = await db.query(
    "DELETE FROM kuis WHERE id = ? AND guru_id = ?",
    [id, guruId]
  );
  return result.affectedRows > 0;
}
