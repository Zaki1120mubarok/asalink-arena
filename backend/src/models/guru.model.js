import db from "../config/db.js";

export async function cariByEmail(email) {
  const [rows] = await db.query("SELECT * FROM guru WHERE email = ? LIMIT 1", [
    email,
  ]);
  return rows[0] || null;
}

export async function cariById(id) {
  const [rows] = await db.query(
    "SELECT id, nama, email, mapel, sekolah, created_at FROM guru WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
}
