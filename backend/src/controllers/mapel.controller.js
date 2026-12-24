import pool from "../config/db.js";

function getGuruId(req, res) {
  const guruId = Number(req.guru?.id);
  if (!Number.isInteger(guruId) || guruId <= 0) {
    res.status(401).json({ data: null, pesan: "Autentikasi guru diperlukan" });
    return null;
  }
  return guruId;
}

export async function getAllMapel(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;

  try {
    const [rows] = await pool.execute(
      `SELECT m.id, m.kelas_id AS kelasId, m.nama
       FROM mapel_kelas m
       INNER JOIN kelas k ON k.id = m.kelas_id
       WHERE k.guru_id = ?
       ORDER BY m.nama`,
      [guruId]
    );
    res.json({ data: rows, pesan: "Daftar mapel berhasil diambil" });
  } catch (error) {
    next(error);
  }
}

export async function createMapel(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;

  const kelasId = Number(req.body?.kelasId ?? req.body?.kelas_id);
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  if (!Number.isInteger(kelasId) || kelasId <= 0 || !nama) {
    return res.status(400).json({
      data: null,
      pesan: "Kelas dan nama mata pelajaran wajib diisi",
    });
  }
  if (nama.length > 80) {
    return res.status(400).json({
      data: null,
      pesan: "Nama mata pelajaran maksimal 80 karakter",
    });
  }

  try {
    const [classes] = await pool.execute(
      "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
      [kelasId, guruId]
    );
    if (!classes.length) {
      return res.status(404).json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    const [existing] = await pool.execute(
      "SELECT id FROM mapel_kelas WHERE kelas_id = ? AND LOWER(nama) = LOWER(?) LIMIT 1",
      [kelasId, nama]
    );
    if (existing.length) {
      return res.status(409).json({
        data: null,
        pesan: "Mata pelajaran tersebut sudah ada di kelas ini",
      });
    }

    const [result] = await pool.execute(
      "INSERT INTO mapel_kelas (kelas_id, nama) VALUES (?, ?)",
      [kelasId, nama]
    );
    res.status(201).json({
      data: { id: result.insertId, kelasId, nama },
      pesan: "Mata pelajaran berhasil disimpan",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        data: null,
        pesan: "Mata pelajaran tersebut sudah ada di kelas ini",
      });
    }
    next(error);
  }
}

export async function deleteMapel(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ data: null, pesan: "ID mapel tidak valid" });
  }

  try {
    const [result] = await pool.execute(
      `DELETE m FROM mapel_kelas m
       INNER JOIN kelas k ON k.id = m.kelas_id
       WHERE m.id = ? AND k.guru_id = ?`,
      [id, guruId]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ data: null, pesan: "Mapel tidak ditemukan" });
    }
    res.json({ data: { id }, pesan: "Mapel berhasil dihapus" });
  } catch (error) {
    next(error);
  }
}
