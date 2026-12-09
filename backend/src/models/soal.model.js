import db from "../config/db.js";

export async function simpan({
  guruId,
  kuisId,
  tipe = "pilihan_ganda",
  teks,
  bloom = "C1",
  kesulitan = "sedang",
  durasiDetik = 30,
  pembahasan = "",
  opsi = [],
}) {
  const [kuisRows] = await db.query(
    "SELECT id FROM kuis WHERE id = ? AND guru_id = ? LIMIT 1",
    [kuisId, guruId]
  );
  if (!kuisRows.length) return null;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [soalResult] = await conn.query(
      "INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [kuisId, tipe, teks, bloom, kesulitan, durasiDetik, pembahasan]
    );
    const soalId = soalResult.insertId;

    const hurufDefault = ["A", "B", "C", "D"];
    for (let i = 0; i < opsi.length; i += 1) {
      const item = opsi[i];
      await conn.query(
        "INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)",
        [
          soalId,
          item.huruf || hurufDefault[i] || "A",
          item.teks,
          Boolean(item.is_kunci ?? item.kunci),
        ]
      );
    }

    await conn.commit();

    const [soalRows] = await db.query("SELECT * FROM soal WHERE id = ?", [
      soalId,
    ]);
    const [opsiRows] = await db.query(
      "SELECT * FROM opsi WHERE soal_id = ? ORDER BY huruf ASC",
      [soalId]
    );

    return {
      ...soalRows[0],
      opsi: opsiRows.map((o) => ({ ...o, is_kunci: Boolean(o.is_kunci) })),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function ubah(
  id,
  guruId,
  { tipe, teks, bloom, kesulitan, durasiDetik, pembahasan, opsi }
) {
  const [existingRows] = await db.query(
    `SELECT s.* FROM soal s
     JOIN kuis k ON k.id = s.kuis_id
     WHERE s.id = ? AND k.guru_id = ? LIMIT 1`,
    [id, guruId]
  );
  if (!existingRows.length) return null;

  const current = existingRows[0];
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      "UPDATE soal SET tipe = ?, teks = ?, bloom = ?, kesulitan = ?, durasi_detik = ?, pembahasan = ? WHERE id = ?",
      [
        tipe ?? current.tipe,
        teks ?? current.teks,
        bloom ?? current.bloom,
        kesulitan ?? current.kesulitan,
        durasiDetik ?? current.durasi_detik,
        pembahasan ?? current.pembahasan,
        id,
      ]
    );

    if (Array.isArray(opsi)) {
      await conn.query("DELETE FROM opsi WHERE soal_id = ?", [id]);
      const hurufDefault = ["A", "B", "C", "D"];
      for (let i = 0; i < opsi.length; i += 1) {
        const item = opsi[i];
        await conn.query(
          "INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)",
          [
            id,
            item.huruf || hurufDefault[i] || "A",
            item.teks,
            Boolean(item.is_kunci ?? item.kunci),
          ]
        );
      }
    }

    await conn.commit();

    const [soalRows] = await db.query("SELECT * FROM soal WHERE id = ?", [id]);
    const [opsiRows] = await db.query(
      "SELECT * FROM opsi WHERE soal_id = ? ORDER BY huruf ASC",
      [id]
    );

    return {
      ...soalRows[0],
      opsi: opsiRows.map((o) => ({ ...o, is_kunci: Boolean(o.is_kunci) })),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function hapus(id, guruId) {
  const [result] = await db.query(
    `DELETE s FROM soal s
     JOIN kuis k ON k.id = s.kuis_id
     WHERE s.id = ? AND k.guru_id = ?`,
    [id, guruId]
  );
  return result.affectedRows > 0;
}
