import db from "../config/db.js";

export async function ambilSemuaByGuru(guruId, status) {
  let sql = `
    SELECT s.*, k.judul AS judul_kuis, kl.nama AS nama_kelas
    FROM sesi s
    JOIN kuis k ON k.id = s.kuis_id
    JOIN kelas kl ON kl.id = s.kelas_id
    WHERE s.guru_id = ?
  `;
  const params = [guruId];

  if (status) {
    sql += " AND s.status = ?";
    params.push(status);
  }

  sql += " ORDER BY s.id DESC";
  const [rows] = await db.query(sql, params);
  return rows;
}

export async function cekKodeRoom(kodeRoom) {
  const [rows] = await db.query(
    "SELECT id FROM sesi WHERE kode_room = ? LIMIT 1",
    [kodeRoom]
  );
  return rows.length > 0;
}

export async function simpan({
  guruId,
  kuisId,
  kelasId,
  nama,
  template = "speed_clash",
  mode = "arena",
  kodeRoom,
  status = "terjadwal",
  jadwal = null,
}) {
  const [result] = await db.query(
    `INSERT INTO sesi (guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status, jadwal)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [guruId, kuisId, kelasId, nama, template, mode, kodeRoom, status, jadwal]
  );
  const [rows] = await db.query("SELECT * FROM sesi WHERE id = ?", [
    result.insertId,
  ]);
  return rows[0];
}

export async function ubah(
  id,
  guruId,
  { nama, template, mode, status, jadwal }
) {
  const [existingRows] = await db.query(
    "SELECT * FROM sesi WHERE id = ? AND guru_id = ? LIMIT 1",
    [id, guruId]
  );
  if (!existingRows.length) return null;

  const current = existingRows[0];
  await db.query(
    "UPDATE sesi SET nama = ?, template = ?, mode = ?, status = ?, jadwal = ? WHERE id = ? AND guru_id = ?",
    [
      nama ?? current.nama,
      template ?? current.template,
      mode ?? current.mode,
      status ?? current.status,
      jadwal ?? current.jadwal,
      id,
      guruId,
    ]
  );
  const [rows] = await db.query("SELECT * FROM sesi WHERE id = ?", [id]);
  return rows[0];
}

export async function hapus(id, guruId) {
  const [result] = await db.query(
    "DELETE FROM sesi WHERE id = ? AND guru_id = ?",
    [id, guruId]
  );
  return result.affectedRows > 0;
}
