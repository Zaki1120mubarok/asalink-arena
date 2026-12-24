import pool from "../config/db.js";

export async function tambahAtauPerbaruiSiswaGame({
  guruId,
  kelasId,
  nama,
  nis,
}) {
  const parsedKelasId = Number(kelasId);
  const normalizedNama = String(nama ?? "").trim();
  const normalizedNis = String(nis ?? "").trim();
  if (
    !Number.isInteger(parsedKelasId) ||
    parsedKelasId <= 0 ||
    !normalizedNama ||
    !normalizedNis
  ) {
    throw new Error("Data siswa untuk disimpan tidak valid");
  }

  const [classes] = await pool.execute(
    "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
    [parsedKelasId, guruId]
  );
  if (!classes.length) {
    throw new Error("Kelas siswa tidak ditemukan");
  }

  const [exactExisting] = await pool.execute(
    `SELECT id FROM siswa
     WHERE kelas_id = ? AND LOWER(nama) = LOWER(?) AND LOWER(nis) = LOWER(?)
     LIMIT 1`,
    [parsedKelasId, normalizedNama, normalizedNis]
  );
  if (exactExisting.length) return exactExisting[0].id;

  const [existingNis] = await pool.execute(
    "SELECT id FROM siswa WHERE kelas_id = ? AND LOWER(nis) = LOWER(?) LIMIT 1",
    [parsedKelasId, normalizedNis]
  );
  if (existingNis.length) {
    await pool.execute(
      "UPDATE siswa SET nama = ? WHERE id = ?",
      [normalizedNama, existingNis[0].id]
    );
    return existingNis[0].id;
  }

  const [result] = await pool.execute(
    "INSERT INTO siswa (kelas_id, nama, nis, tim_default) VALUES (?, ?, ?, 'A')",
    [parsedKelasId, normalizedNama, normalizedNis]
  );
  return result.insertId;
}
