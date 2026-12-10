import db from "../config/db.js";

export async function hubungkan({ guruId, nama, kodePairing }) {
  const [existing] = await db.query(
    "SELECT * FROM smartboard WHERE kode_pairing = ? LIMIT 1",
    [kodePairing]
  );

  if (existing.length > 0) {
    await db.query(
      "UPDATE smartboard SET guru_id = ?, nama = ?, terakhir_aktif = NOW() WHERE id = ?",
      [guruId, nama || existing[0].nama, existing[0].id]
    );
    const [updated] = await db.query("SELECT * FROM smartboard WHERE id = ?", [
      existing[0].id,
    ]);
    return updated[0];
  }

  const [result] = await db.query(
    "INSERT INTO smartboard (guru_id, nama, kode_pairing, terakhir_aktif) VALUES (?, ?, ?, NOW())",
    [guruId, nama || "Smartboard Kelas", kodePairing]
  );
  const [inserted] = await db.query("SELECT * FROM smartboard WHERE id = ?", [
    result.insertId,
  ]);
  return inserted[0];
}
