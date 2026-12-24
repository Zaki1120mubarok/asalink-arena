import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import pool from "../src/config/db.js";

const reportFile = fileURLToPath(new URL("../data/laporan.json", import.meta.url));

try {
  const [teachers] = await pool.execute("SELECT id FROM guru ORDER BY id");
  const requestedGuruId = Number(process.env.GURU_ID);
  const guruId =
    Number.isInteger(requestedGuruId) && requestedGuruId > 0
      ? requestedGuruId
      : teachers.length === 1
        ? teachers[0].id
        : null;
  if (!guruId || !teachers.some((teacher) => teacher.id === guruId)) {
    throw new Error(
      "Atur GURU_ID ke ID guru pemilik laporan lama sebelum migrasi."
    );
  }

  const results = JSON.parse(await readFile(reportFile, "utf8"));
  if (!Array.isArray(results)) {
    throw new Error("Format backend/data/laporan.json tidak valid.");
  }

  let imported = 0;
  for (const result of results) {
    const [insertResult] = await pool.execute(
      `INSERT IGNORE INTO hasil_permainan
         (id, guru_id, kode_sesi, nama_sesi, kelas_id, kelas_nama, mode,
          jumlah_soal, peserta_id, nama_peserta, nis, skor, jumlah_benar,
          jumlah_salah, selesai_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(result.id),
        guruId,
        String(result.kodeSesi),
        String(result.namaSesi || "Sesi sebelumnya").slice(0, 120),
        String(result.kelasId ?? ""),
        String(result.kelasNama || "Kelas").slice(0, 100),
        String(result.mode || "unknown").slice(0, 30),
        Number(result.jumlahSoal) || 0,
        String(result.pesertaId),
        String(result.namaPeserta || "Siswa").slice(0, 100),
        String(result.nis || "").slice(0, 30),
        Number(result.skor) || 0,
        Number(result.jumlahBenar) || 0,
        Number(result.jumlahSalah) || 0,
        new Date(result.selesaiPada),
      ]
    );
    imported += insertResult.affectedRows;
  }
  console.log(`Migrated ${imported} legacy game reports to MySQL.`);
} finally {
  await pool.end();
}
