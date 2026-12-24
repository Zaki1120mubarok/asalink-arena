import pool from "../config/db.js";

const DEFAULT_PREFERENCES = {
  kelasDefaultId: null,
  mapelDefault: "",
  babDefault: "",
  jumlahSoalDefault: 5,
  durasiDefault: 30,
};

function formatPreferences(row) {
  return {
    kelasDefaultId: row.kelasDefaultId,
    mapelDefault: row.mapelDefault,
    babDefault: row.babDefault,
    jumlahSoalDefault: row.jumlahSoalDefault,
    durasiDefault: row.durasiDefault,
  };
}

export async function getPengaturanGuru(guruId) {
  await pool.execute(
    `INSERT IGNORE INTO pengaturan_guru
       (guru_id, kelas_default_id, mapel_default, bab_default,
        jumlah_soal_default, durasi_default)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      guruId,
      DEFAULT_PREFERENCES.kelasDefaultId,
      DEFAULT_PREFERENCES.mapelDefault,
      DEFAULT_PREFERENCES.babDefault,
      DEFAULT_PREFERENCES.jumlahSoalDefault,
      DEFAULT_PREFERENCES.durasiDefault,
    ]
  );
  const [rows] = await pool.execute(
    `SELECT kelas_default_id AS kelasDefaultId,
            mapel_default AS mapelDefault,
            bab_default AS babDefault,
            jumlah_soal_default AS jumlahSoalDefault,
            durasi_default AS durasiDefault
     FROM pengaturan_guru
     WHERE guru_id = ?
     LIMIT 1`,
    [guruId]
  );
  return formatPreferences(rows[0]);
}

export async function simpanPengaturanGuru(guruId, preferences) {
  await pool.execute(
    `INSERT INTO pengaturan_guru
       (guru_id, kelas_default_id, mapel_default, bab_default,
        jumlah_soal_default, durasi_default)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       kelas_default_id = VALUES(kelas_default_id),
       mapel_default = VALUES(mapel_default),
       bab_default = VALUES(bab_default),
       jumlah_soal_default = VALUES(jumlah_soal_default),
       durasi_default = VALUES(durasi_default)`,
    [
      guruId,
      preferences.kelasDefaultId,
      preferences.mapelDefault,
      preferences.babDefault,
      preferences.jumlahSoalDefault,
      preferences.durasiDefault,
    ]
  );
  return getPengaturanGuru(guruId);
}
