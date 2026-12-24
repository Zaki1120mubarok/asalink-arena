import pool from "../config/db.js";

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function normalizeSoal(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw createHttpError(400, "Data soal tidak valid");
  }

  const kelasId = parseId(input.kelasId ?? input.kelas_id);
  const teks = typeof input.teks === "string" ? input.teks.trim() : "";
  const mapel = typeof input.mapel === "string" ? input.mapel.trim() : "";
  const bab = typeof input.bab === "string" ? input.bab.trim() : "";
  const rawType = String(input.tipe ?? "").trim().toLocaleLowerCase();
  const isEssay = ["esai", "essay", "isian"].includes(rawType);
  const tipe = isEssay
    ? "isian"
    : ["benar_salah", "benar-salah"].includes(rawType)
      ? "benar_salah"
      : "pilihan_ganda";
  const bloomMatch = String(input.bloom ?? "").match(/C([1-6])/i);
  const bloom = bloomMatch ? `C${bloomMatch[1]}` : "C1";
  const kesulitan = String(input.kesulitan ?? "sedang")
    .trim()
    .toLocaleLowerCase();
  const durasi = Number(input.durasi ?? input.durasi_detik ?? 30);
  const pembahasan =
    typeof input.pembahasan === "string" ? input.pembahasan.trim() : "";
  const jawabanEsai =
    typeof input.jawabanEsai === "string" ? input.jawabanEsai.trim() : "";
  const jawabanTts =
    typeof input.jawabanTts === "string" ? input.jawabanTts.trim() : "";
  const options =
    input.opsi && typeof input.opsi === "object" && !Array.isArray(input.opsi)
      ? Object.entries(input.opsi)
          .map(([huruf, teksOpsi]) => [
            huruf.trim().toUpperCase(),
            typeof teksOpsi === "string" ? teksOpsi.trim() : "",
          ])
          .filter(([, teksOpsi]) => teksOpsi)
      : [];
  const kunci =
    typeof input.kunci === "string" ? input.kunci.trim().toUpperCase() : "";

  if (!kelasId || !teks || !mapel || !bab) {
    throw createHttpError(400, "Kelas, teks soal, mapel, dan bab wajib diisi");
  }
  if (mapel.length > 80 || bab.length > 100) {
    throw createHttpError(400, "Mapel atau bab terlalu panjang");
  }
  if (!["mudah", "sedang", "sulit"].includes(kesulitan)) {
    throw createHttpError(400, "Tingkat kesulitan soal tidak valid");
  }
  if (!Number.isInteger(durasi) || durasi < 1 || durasi > 3600) {
    throw createHttpError(400, "Durasi soal harus antara 1 dan 3600 detik");
  }
  if (jawabanTts.length > 255) {
    throw createHttpError(400, "Kata kunci TTS terlalu panjang");
  }

  if (isEssay) {
    if (!jawabanEsai) {
      throw createHttpError(400, "Jawaban acuan esai wajib diisi");
    }
  } else {
    if (options.length < 2) {
      throw createHttpError(
        400,
        "Soal pilihan ganda harus memiliki minimal dua opsi"
      );
    }
    if (options.some(([huruf]) => huruf.length !== 1)) {
      throw createHttpError(400, "Label opsi soal tidak valid");
    }
    if (!options.some(([huruf]) => huruf === kunci)) {
      throw createHttpError(400, "Kunci jawaban harus merujuk ke opsi yang diisi");
    }
    if (options.some(([, teksOpsi]) => teksOpsi.length > 255)) {
      throw createHttpError(400, "Teks opsi terlalu panjang");
    }
  }

  return {
    kelasId,
    mapel,
    bab,
    teks,
    tipe,
    bloom,
    kesulitan,
    durasi,
    pembahasan,
    jawabanEsai,
    jawabanTts,
    options: isEssay ? [] : options,
    kunci,
  };
}

async function ensureKelasOwner(connection, guruId, kelasId) {
  const [rows] = await connection.execute(
    "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
    [kelasId, guruId]
  );
  if (!rows.length) {
    throw createHttpError(404, "Kelas tidak ditemukan");
  }
}

async function insertOptions(connection, soalId, question) {
  for (const [huruf, teks] of question.options) {
    await connection.execute(
      "INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)",
      [soalId, huruf, teks, huruf === question.kunci]
    );
  }
}

async function insertSoal(connection, guruId, question) {
  await ensureKelasOwner(connection, guruId, question.kelasId);
  const [quizResult] = await connection.execute(
    `INSERT INTO kuis (guru_id, judul, mapel, bab, kelas_sasaran, status)
     VALUES (?, ?, ?, ?, ?, 'siap')`,
    [
      guruId,
      question.teks.slice(0, 150),
      question.mapel,
      question.bab,
      String(question.kelasId),
    ]
  );
  const [soalResult] = await connection.execute(
    `INSERT INTO soal
       (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan,
        jawaban_acuan, kata_kunci_tts)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      quizResult.insertId,
      question.tipe,
      question.teks,
      question.bloom,
      question.kesulitan,
      question.durasi,
      question.pembahasan || null,
      question.jawabanEsai || null,
      question.jawabanTts || null,
    ]
  );
  await insertOptions(connection, soalResult.insertId, question);
  return soalResult.insertId;
}

function formatQuestions(rows) {
  const questions = new Map();
  for (const row of rows) {
    let question = questions.get(row.id);
    if (!question) {
      question = {
        id: row.id,
        kelasId: parseId(row.kelasId) ?? row.kelasId,
        mapel: row.mapel,
        bab: row.bab,
        tipe: row.tipe === "isian" ? "Esai" : "Pilihan ganda",
        bloom: row.bloom,
        kesulitan: String(row.kesulitan ?? "sedang")
          .charAt(0)
          .toUpperCase() + String(row.kesulitan ?? "sedang").slice(1),
        durasi: row.durasi,
        teks: row.teks,
        opsi: {},
        kunci: "",
        jawabanEsai: row.jawabanEsai ?? "",
        jawabanTts: row.jawabanTts ?? "",
        pembahasan: row.pembahasan ?? "",
        reviewed: true,
      };
      questions.set(row.id, question);
    }
    if (row.huruf) {
      question.opsi[row.huruf] = row.teksOpsi;
      if (row.isKunci) question.kunci = row.huruf;
    }
  }
  return [...questions.values()];
}

async function getQuestionRows(guruId, soalId = null, connection = pool) {
  return connection.execute(
    `SELECT s.id,
            COALESCE(
              (SELECT k.id
               FROM kelas k
               WHERE k.guru_id = q.guru_id
                 AND k.id = CAST(q.kelas_sasaran AS UNSIGNED)
               LIMIT 1),
              (SELECT k.id
               FROM kelas k
               WHERE k.guru_id = q.guru_id
                 AND k.nama = q.kelas_sasaran
               LIMIT 1),
              (SELECT k.id
               FROM kelas k
               WHERE k.guru_id = q.guru_id
                 AND q.kelas_sasaran LIKE CONCAT('%', k.nama, '%')
               ORDER BY k.id
               LIMIT 1),
              (SELECT k.id
               FROM kelas k
               WHERE k.guru_id = q.guru_id
               ORDER BY k.id
               LIMIT 1)
            ) AS kelasId,
            q.mapel, q.bab,
            s.tipe, s.bloom, s.kesulitan, s.durasi_detik AS durasi,
            s.teks, s.pembahasan, s.jawaban_acuan AS jawabanEsai,
            s.kata_kunci_tts AS jawabanTts,
            o.huruf, o.teks AS teksOpsi, o.is_kunci AS isKunci
     FROM soal s
     INNER JOIN kuis q ON q.id = s.kuis_id
     LEFT JOIN opsi o ON o.soal_id = s.id
     WHERE q.guru_id = ?${soalId ? " AND s.id = ?" : ""}
     ORDER BY s.id DESC, o.huruf`,
    soalId ? [guruId, soalId] : [guruId]
  );
}

export async function getAllSoal(req, res, next) {
  try {
    const guruId = req.guru.id;
    const [rows] = await getQuestionRows(guruId);
    res.json({
      data: formatQuestions(rows),
      pesan: "Bank soal berhasil diambil",
    });
  } catch (error) {
    next(error);
  }
}

export async function createSoal(req, res, next) {
  let connection;
  let transactionStarted = false;
  try {
    const question = normalizeSoal(req.body);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const id = await insertSoal(connection, req.guru.id, question);
    await connection.commit();
    transactionStarted = false;
    const [rows] = await getQuestionRows(req.guru.id, id);
    res.status(201).json({
      data: formatQuestions(rows)[0],
      pesan: "Soal berhasil disimpan ke database",
    });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    next(error);
  } finally {
    connection?.release();
  }
}

export async function createMultipleSoal(req, res, next) {
  const input = req.body?.questions;
  if (!Array.isArray(input) || input.length === 0 || input.length > 100) {
    return res.status(400).json({
      data: null,
      pesan: "Kirim 1 sampai 100 soal untuk disimpan",
    });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const ids = [];
    for (const item of input) {
      try {
        const question = normalizeSoal(item);
        ids.push(await insertSoal(connection, req.guru.id, question));
      } catch (error) {
        if (!error.status || error.status >= 500) throw error;
      }
    }
    await connection.commit();
    transactionStarted = false;

    const savedQuestions = [];
    for (const id of ids) {
      const [rows] = await getQuestionRows(req.guru.id, id);
      savedQuestions.push(...formatQuestions(rows));
    }
    res.status(201).json({
      data: savedQuestions,
      pesan: "Semua soal berhasil disimpan ke database",
    });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    next(error);
  } finally {
    connection?.release();
  }
}

export async function updateSoal(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID soal tidak valid" });
  }

  let connection;
  let transactionStarted = false;
  try {
    const question = normalizeSoal(req.body);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [existingRows] = await connection.execute(
      `SELECT s.kuis_id AS kuisId
       FROM soal s
       INNER JOIN kuis q ON q.id = s.kuis_id
       WHERE s.id = ? AND q.guru_id = ?
       LIMIT 1 FOR UPDATE`,
      [id, req.guru.id]
    );
    if (!existingRows.length) {
      throw createHttpError(404, "Soal tidak ditemukan");
    }

    await ensureKelasOwner(connection, req.guru.id, question.kelasId);
    const quizId = existingRows[0].kuisId;
    await connection.execute(
      `UPDATE kuis
       SET judul = ?, mapel = ?, bab = ?, kelas_sasaran = ?
       WHERE id = ? AND guru_id = ?`,
      [
        question.teks.slice(0, 150),
        question.mapel,
        question.bab,
        String(question.kelasId),
        quizId,
        req.guru.id,
      ]
    );
    await connection.execute(
      `UPDATE soal
       SET tipe = ?, teks = ?, bloom = ?, kesulitan = ?, durasi_detik = ?,
           pembahasan = ?, jawaban_acuan = ?, kata_kunci_tts = ?
       WHERE id = ?`,
      [
        question.tipe,
        question.teks,
        question.bloom,
        question.kesulitan,
        question.durasi,
        question.pembahasan || null,
        question.jawabanEsai || null,
        question.jawabanTts || null,
        id,
      ]
    );
    await connection.execute("DELETE FROM opsi WHERE soal_id = ?", [id]);
    await insertOptions(connection, id, question);
    await connection.commit();
    transactionStarted = false;

    const [rows] = await getQuestionRows(req.guru.id, id);
    res.json({
      data: formatQuestions(rows)[0],
      pesan: "Soal berhasil diperbarui",
    });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    next(error);
  } finally {
    connection?.release();
  }
}

export async function deleteSoal(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ data: null, pesan: "ID soal tidak valid" });
  }

  try {
    const [result] = await pool.execute(
      `DELETE q FROM kuis q
       INNER JOIN soal s ON s.kuis_id = q.id
       WHERE s.id = ? AND q.guru_id = ?`,
      [id, req.guru.id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ data: null, pesan: "Soal tidak ditemukan" });
    }

    res.json({ data: { id }, pesan: "Soal berhasil dihapus" });
  } catch (error) {
    next(error);
  }
}