import { randomBytes } from "node:crypto";
import pool from "../config/db.js";

function getGuruId(req, res) {
  const guruId = Number(req.guru?.id);
  if (!Number.isInteger(guruId) || guruId <= 0) {
    res.status(401).json({ data: null, pesan: "Autentikasi guru diperlukan" });
    return null;
  }
  return guruId;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function formatKelas(row) {
  return {
    id: row.id,
    nama: row.nama,
    tahunAjaran: row.tahunAjaran,
    kode: row.kode,
  };
}

function buatKodeGabung() {
  return `KLS-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function getAllKelas(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;

  try {
    const [rows] = await pool.execute(
      `SELECT id, nama, tahun_ajaran AS tahunAjaran, kode_gabung AS kode
       FROM kelas
       WHERE guru_id = ?
       ORDER BY id DESC`,
      [guruId]
    );

    res.json({ data: rows.map(formatKelas), pesan: "Daftar kelas berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function getKelasById(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID kelas tidak valid" });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT id, nama, tahun_ajaran AS tahunAjaran, kode_gabung AS kode
       FROM kelas
       WHERE id = ? AND guru_id = ?
       LIMIT 1`,
      [id, guruId]
    );
    if (!rows.length) {
      return res.status(404).json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    res.json({ data: formatKelas(rows[0]), pesan: "Detail kelas berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function createKelas(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;

  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const tahunAjaran =
    typeof req.body?.tahunAjaran === "string"
      ? req.body.tahunAjaran.trim()
      : typeof req.body?.tahun_ajaran === "string"
        ? req.body.tahun_ajaran.trim()
        : "";

  if (!nama || !tahunAjaran) {
    return res.status(400).json({
      data: null,
      pesan: "Nama kelas dan tahun ajaran wajib diisi",
    });
  }
  if (nama.length > 100 || tahunAjaran.length > 50) {
    return res.status(400).json({
      data: null,
      pesan: "Nama kelas atau tahun ajaran terlalu panjang",
    });
  }

  try {
    let insertId;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const [result] = await pool.execute(
          `INSERT INTO kelas (guru_id, nama, tahun_ajaran, kode_gabung)
           VALUES (?, ?, ?, ?)`,
          [guruId, nama, tahunAjaran, buatKodeGabung()]
        );
        insertId = result.insertId;
        break;
      } catch (err) {
        if (err.code !== "ER_DUP_ENTRY" || attempt === 2) throw err;
      }
    }

    const [rows] = await pool.execute(
      `SELECT id, nama, tahun_ajaran AS tahunAjaran, kode_gabung AS kode
       FROM kelas
       WHERE id = ? AND guru_id = ?
       LIMIT 1`,
      [insertId, guruId]
    );
    res.status(201).json({
      data: formatKelas(rows[0]),
      pesan: "Kelas berhasil ditambahkan",
    });
  } catch (err) {
    next(err);
  }
}

export async function updateKelas(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID kelas tidak valid" });
  }

  const updates = [];
  const values = [];
  if (Object.hasOwn(req.body ?? {}, "nama")) {
    const nama = typeof req.body.nama === "string" ? req.body.nama.trim() : "";
    if (!nama || nama.length > 100) {
      return res.status(400).json({ data: null, pesan: "Nama kelas tidak valid" });
    }
    updates.push("nama = ?");
    values.push(nama);
  }
  if (
    Object.hasOwn(req.body ?? {}, "tahunAjaran") ||
    Object.hasOwn(req.body ?? {}, "tahun_ajaran")
  ) {
    const input = req.body.tahunAjaran ?? req.body.tahun_ajaran;
    const tahunAjaran = typeof input === "string" ? input.trim() : "";
    if (!tahunAjaran || tahunAjaran.length > 50) {
      return res
        .status(400)
        .json({ data: null, pesan: "Tahun ajaran tidak valid" });
    }
    updates.push("tahun_ajaran = ?");
    values.push(tahunAjaran);
  }
  if (!updates.length) {
    return res.status(400).json({
      data: null,
      pesan: "Tidak ada data kelas yang dapat diperbarui",
    });
  }

  try {
    const [result] = await pool.execute(
      `UPDATE kelas
       SET ${updates.join(", ")}
       WHERE id = ? AND guru_id = ?`,
      [...values, id, guruId]
    );
    if (!result.affectedRows) {
      const [rows] = await pool.execute(
        "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
        [id, guruId]
      );
      if (!rows.length) {
        return res.status(404).json({ data: null, pesan: "Kelas tidak ditemukan" });
      }
    }

    const [rows] = await pool.execute(
      `SELECT id, nama, tahun_ajaran AS tahunAjaran, kode_gabung AS kode
       FROM kelas
       WHERE id = ? AND guru_id = ?
       LIMIT 1`,
      [id, guruId]
    );
    res.json({ data: formatKelas(rows[0]), pesan: "Kelas berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function deleteKelas(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID kelas tidak valid" });
  }

  try {
    const [result] = await pool.execute(
      "DELETE FROM kelas WHERE id = ? AND guru_id = ?",
      [id, guruId]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    res.json({ data: { id }, pesan: "Kelas dan data siswanya berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}