import pool from "../config/db.js";
import { daftarSiswaGamePerKelas } from "../models/siswa.model.js";

export function getSiswaGame(_req, res) {
  const kelasId = _req.query.kelasId;
  res.json({
    data: daftarSiswaGamePerKelas(kelasId),
    pesan: "Daftar siswa game berhasil diambil",
  });
}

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

function parseTim(value) {
  if (value === undefined || value === null || value === "") return "A";
  const teams = {
    Komering: "A",
    Ogan: "B",
    A: "A",
    B: "B",
    C: "C",
    D: "D",
  };
  return teams[value] ?? null;
}

function formatSiswa(row) {
  const teamNames = { A: "Komering", B: "Ogan" };
  return {
    id: row.id,
    kelasId: row.kelasId,
    nama: row.nama,
    nis: row.nis,
    tim: teamNames[row.tim] || row.tim,
    status: "Aktif",
  };
}

export async function getAllSiswa(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;

  const kelasId = req.query.kelasId ? parseId(req.query.kelasId) : null;
  if (req.query.kelasId && !kelasId) {
    return res.status(400).json({ data: null, pesan: "ID kelas tidak valid" });
  }

  try {
    const query = `SELECT s.id, s.kelas_id AS kelasId, s.nama, s.nis,
                          s.tim_default AS tim
                   FROM siswa s
                   INNER JOIN kelas k ON k.id = s.kelas_id
                   WHERE k.guru_id = ?${kelasId ? " AND s.kelas_id = ?" : ""}
                   ORDER BY s.id DESC`;
    const [rows] = await pool.execute(
      query,
      kelasId ? [guruId, kelasId] : [guruId]
    );
    res.json({ data: rows.map(formatSiswa), pesan: "Daftar siswa berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function getSiswaById(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID siswa tidak valid" });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT s.id, s.kelas_id AS kelasId, s.nama, s.nis,
              s.tim_default AS tim
       FROM siswa s
       INNER JOIN kelas k ON k.id = s.kelas_id
       WHERE s.id = ? AND k.guru_id = ?
       LIMIT 1`,
      [id, guruId]
    );
    if (!rows.length) {
      return res.status(404).json({ data: null, pesan: "Siswa tidak ditemukan" });
    }

    res.json({ data: formatSiswa(rows[0]), pesan: "Detail siswa berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function createSiswa(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;

  const kelasId = parseId(req.body?.kelasId ?? req.body?.kelas_id);
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const nis = typeof req.body?.nis === "string" ? req.body.nis.trim() : "";
  const tim = parseTim(req.body?.tim ?? req.body?.tim_default);

  if (!kelasId || !nama) {
    return res.status(400).json({
      data: null,
      pesan: "ID kelas dan nama siswa wajib diisi",
    });
  }
  if (nama.length > 100 || nis.length > 30) {
    return res.status(400).json({
      data: null,
      pesan: "Nama siswa atau NIS terlalu panjang",
    });
  }
  if (!tim) {
    return res.status(400).json({ data: null, pesan: "Tim siswa tidak valid" });
  }

  try {
    const [kelasRows] = await pool.execute(
      "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
      [kelasId, guruId]
    );
    if (!kelasRows.length) {
      return res.status(404).json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    if (nis) {
      const [duplicateRows] = await pool.execute(
        "SELECT id FROM siswa WHERE kelas_id = ? AND nis = ? LIMIT 1",
        [kelasId, nis]
      );
      if (duplicateRows.length) {
        return res.status(409).json({
          data: null,
          pesan: "NIS tersebut sudah terdaftar di kelas ini",
        });
      }
    }

    const [result] = await pool.execute(
      `INSERT INTO siswa (kelas_id, nama, nis, tim_default)
       VALUES (?, ?, ?, ?)`,
      [kelasId, nama, nis, tim]
    );
    const [rows] = await pool.execute(
      `SELECT id, kelas_id AS kelasId, nama, nis, tim_default AS tim
       FROM siswa
       WHERE id = ?
       LIMIT 1`,
      [result.insertId]
    );

    res.status(201).json({
      data: formatSiswa(rows[0]),
      pesan: "Siswa berhasil ditambahkan",
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSiswa(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID siswa tidak valid" });
  }

  const updates = [];
  const values = [];
  let requestedKelasId = null;
  if (Object.hasOwn(req.body ?? {}, "nama")) {
    const nama = typeof req.body.nama === "string" ? req.body.nama.trim() : "";
    if (!nama || nama.length > 100) {
      return res.status(400).json({ data: null, pesan: "Nama siswa tidak valid" });
    }
    updates.push("nama = ?");
    values.push(nama);
  }
  if (Object.hasOwn(req.body ?? {}, "nis")) {
    const nis = typeof req.body.nis === "string" ? req.body.nis.trim() : "";
    if (nis.length > 30) {
      return res.status(400).json({ data: null, pesan: "NIS terlalu panjang" });
    }
    updates.push("nis = ?");
    values.push(nis);
  }
  if (
    Object.hasOwn(req.body ?? {}, "tim") ||
    Object.hasOwn(req.body ?? {}, "tim_default")
  ) {
    const tim = parseTim(req.body.tim ?? req.body.tim_default);
    if (!tim) {
      return res.status(400).json({ data: null, pesan: "Tim siswa tidak valid" });
    }
    updates.push("tim_default = ?");
    values.push(tim);
  }
  if (
    Object.hasOwn(req.body ?? {}, "kelasId") ||
    Object.hasOwn(req.body ?? {}, "kelas_id")
  ) {
    requestedKelasId = parseId(req.body.kelasId ?? req.body.kelas_id);
    if (!requestedKelasId) {
      return res.status(400).json({ data: null, pesan: "ID kelas tidak valid" });
    }
    updates.push("kelas_id = ?");
    values.push(requestedKelasId);
  }
  if (!updates.length) {
    return res.status(400).json({
      data: null,
      pesan: "Tidak ada data siswa yang dapat diperbarui",
    });
  }

  try {
    const [studentRows] = await pool.execute(
      `SELECT s.id, s.kelas_id AS kelasId, s.nis
       FROM siswa s
       INNER JOIN kelas k ON k.id = s.kelas_id
       WHERE s.id = ? AND k.guru_id = ?
       LIMIT 1`,
      [id, guruId]
    );
    if (!studentRows.length) {
      return res.status(404).json({ data: null, pesan: "Siswa tidak ditemukan" });
    }

    if (requestedKelasId) {
      const [kelasRows] = await pool.execute(
        "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
        [requestedKelasId, guruId]
      );
      if (!kelasRows.length) {
        return res
          .status(404)
          .json({ data: null, pesan: "Kelas tidak ditemukan" });
      }
    }

    const updatedKelasId = requestedKelasId ?? studentRows[0].kelasId;
    const updatedNis =
      Object.hasOwn(req.body ?? {}, "nis")
        ? req.body.nis.trim()
        : studentRows[0].nis;
    if (updatedNis) {
      const [duplicateRows] = await pool.execute(
        `SELECT id FROM siswa
         WHERE kelas_id = ? AND nis = ? AND id <> ?
         LIMIT 1`,
        [updatedKelasId, updatedNis, id]
      );
      if (duplicateRows.length) {
        return res.status(409).json({
          data: null,
          pesan: "NIS tersebut sudah terdaftar di kelas ini",
        });
      }
    }

    const [result] = await pool.execute(
      `UPDATE siswa AS s
       INNER JOIN kelas AS k ON k.id = s.kelas_id
       SET ${updates.join(", ")}
       WHERE s.id = ? AND k.guru_id = ?`,
      [...values, id, guruId]
    );
    if (!result.affectedRows) {
      const [rows] = await pool.execute(
        `SELECT s.id
         FROM siswa s
         INNER JOIN kelas k ON k.id = s.kelas_id
         WHERE s.id = ? AND k.guru_id = ?
         LIMIT 1`,
        [id, guruId]
      );
      if (!rows.length) {
        return res.status(404).json({ data: null, pesan: "Siswa tidak ditemukan" });
      }
    }

    const [rows] = await pool.execute(
      `SELECT s.id, s.kelas_id AS kelasId, s.nama, s.nis,
              s.tim_default AS tim
       FROM siswa s
       INNER JOIN kelas k ON k.id = s.kelas_id
       WHERE s.id = ? AND k.guru_id = ?
       LIMIT 1`,
      [id, guruId]
    );
    res.json({ data: formatSiswa(rows[0]), pesan: "Siswa berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function deleteSiswa(req, res, next) {
  const guruId = getGuruId(req, res);
  if (!guruId) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID siswa tidak valid" });
  }

  try {
    const [result] = await pool.execute(
      `DELETE s FROM siswa AS s
       INNER JOIN kelas AS k ON k.id = s.kelas_id
       WHERE s.id = ? AND k.guru_id = ?`,
      [id, guruId]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ data: null, pesan: "Siswa tidak ditemukan" });
    }

    res.json({ data: { id }, pesan: "Siswa berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}