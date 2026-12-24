import pool from "../config/db.js";

export async function cariByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT id, nama, email, password_hash, mapel, sekolah,
            avatar_url AS avatarUrl
     FROM guru
     WHERE email = ?
     LIMIT 1`,
    [email]
  );
  return rows[0] ?? null;
}

export async function cariById(id) {
  const [rows] = await pool.execute(
    `SELECT id, nama, email, mapel, sekolah, avatar_url AS avatarUrl
     FROM guru
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function perbaruiProfil(id, profil) {
  await pool.execute(
    `UPDATE guru
     SET nama = ?, email = ?, mapel = ?, sekolah = ?, avatar_url = ?
     WHERE id = ?`,
    [
      profil.nama,
      profil.email,
      profil.mapel,
      profil.sekolah,
      profil.avatarUrl,
      id,
    ]
  );
  return cariById(id);
}

export async function cariPasswordHashById(id) {
  const [rows] = await pool.execute(
    "SELECT password_hash AS passwordHash FROM guru WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0]?.passwordHash ?? null;
}

export async function perbaruiPassword(id, passwordHash) {
  await pool.execute("UPDATE guru SET password_hash = ? WHERE id = ?", [
    passwordHash,
    id,
  ]);
}