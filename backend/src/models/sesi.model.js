import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import pool from "../config/db.js";

const sesiAktif = new Map();

function buatKode() {
  let kode;
  do {
    kode = randomBytes(4).readUInt32BE(0).toString().slice(-6).padStart(6, "0");
  } while (sesiAktif.has(kode));
  return kode;
}

function ringkasSoal(soal, mode) {
  return {
    teks: soal.teks,
    mapel: soal.mapel,
    bab: soal.bab,
    opsi: mode === "crossword" ? undefined : soal.opsi,
    tipe: soal.jawabanEsai ? "essay" : "choice",
    pembahasan: soal.pembahasan,
  };
}

export function buatSesi(data) {
  const kode = buatKode();
  const hostToken = randomBytes(32).toString("hex");
  const sesi = {
    kode,
    hostToken,
    guruId: data.guruId,
    nama: data.nama,
    kelasId: data.kelasId,
    kelasNama: data.kelasNama,
    mode: data.mode,
    durasi: data.durasi,
    soal: data.soal,
    crossword: data.crossword ?? null,
    status: "menunggu",
    mulaiPada: null,
    peserta: new Map(),
    dibuatPada: Date.now(),
  };
  sesiAktif.set(kode, sesi);
  return sesi;
}

export function cariSesi(kode) {
  return sesiAktif.get(kode);
}

export async function pulihkanSesiRuntime(kode) {
  const active = sesiAktif.get(kode);
  if (active) return active;

  const [rows] = await pool.execute(
    "SELECT snapshot FROM game_sesi_runtime WHERE kode = ? LIMIT 1",
    [kode]
  );
  if (!rows.length) return null;

  const snapshot =
    typeof rows[0].snapshot === "string"
      ? JSON.parse(rows[0].snapshot)
      : rows[0].snapshot;
  const sesi = {
    ...snapshot,
    peserta: new Map(snapshot.peserta.map((peserta) => [peserta.id, peserta])),
  };
  sesiAktif.set(kode, sesi);
  return sesi;
}

export async function simpanSesiRuntime(sesi) {
  const snapshot = {
    ...sesi,
    peserta: [...sesi.peserta.values()],
  };
  await pool.execute(
    `INSERT INTO game_sesi_runtime (kode, guru_id, snapshot, dibuat_pada)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE snapshot = VALUES(snapshot)`,
    [sesi.kode, sesi.guruId, JSON.stringify(snapshot), new Date(sesi.dibuatPada)]
  );
}

export function daftarPeserta(sesi) {
  return [...sesi.peserta.values()].map(({ id, nama, nis, skor, selesai }) => ({
    id,
    nama,
    nis,
    skor,
    selesai,
  }));
}

export function gabungPeserta(sesi, nama, nis) {
  const normalizedNama = nama.trim().toLocaleLowerCase("id");
  const normalizedNis = nis.trim().toLocaleLowerCase("id");
  const exactExisting = [...sesi.peserta.values()].find(
    (peserta) =>
      peserta.nis.trim().toLocaleLowerCase("id") === normalizedNis &&
      peserta.nama.trim().toLocaleLowerCase("id") === normalizedNama
  );
  if (exactExisting) return { peserta: exactExisting, reused: true };

  const existingNis = [...sesi.peserta.values()].find(
    (peserta) =>
      peserta.nis.trim().toLocaleLowerCase("id") === normalizedNis
  );
  if (existingNis) return { error: "NIS tersebut sudah masuk ke sesi ini" };
  if (sesi.status !== "menunggu") {
    return { error: "Sesi sudah dimulai dan tidak menerima peserta baru" };
  }

  const peserta = {
    id: randomUUID(),
    token: randomBytes(32).toString("hex"),
    nama,
    nis,
    skor: 0,
    jawaban: [],
    selesai: false,
  };
  sesi.peserta.set(peserta.id, peserta);
  return peserta;
}

export function cariPeserta(sesi, pesertaId, token) {
  const peserta = sesi.peserta.get(pesertaId);
  if (!peserta || typeof token !== "string" || token.length !== peserta.token.length) {
    return null;
  }
  return timingSafeEqual(Buffer.from(token), Buffer.from(peserta.token))
    ? peserta
    : null;
}

export function mulaiSesi(sesi) {
  if (sesi.status !== "menunggu") return false;
  if (sesi.peserta.size === 0 && sesi.mode !== "spinning") return false;
  sesi.mulaiPada = Date.now() + 5000;
  sesi.status = "hitung-mundur";
  return true;
}

export function statusSesi(sesi) {
  if (sesi.status === "hitung-mundur" && Date.now() >= sesi.mulaiPada) {
    sesi.status = "berlangsung";
  }
  return sesi.status;
}

export function statePeserta(sesi, peserta) {
  const status = statusSesi(sesi);
  const sedangBermain = status === "berlangsung" || status === "selesai";
  return {
    sesi: {
      nama: sesi.nama,
      kelasNama: sesi.kelasNama,
      mode: sesi.mode,
      durasi: sesi.durasi,
      crossword: sesi.crossword,
      status,
      mulaiPada: sesi.mulaiPada,
      jumlahSoal: sesi.soal.length,
      jumlahPeserta: sesi.peserta.size,
    },
    peserta: {
      id: peserta.id,
      nama: peserta.nama,
      skor: peserta.skor,
      selesai: peserta.selesai,
      nomorSoalBerikutnya: peserta.jawaban.length,
      jumlahBenar: peserta.jawaban.filter((jawaban) => jawaban.benar).length,
    },
    soal:
      sedangBermain && !peserta.selesai
        ? sesi.soal.map((soal) => ringkasSoal(soal, sesi.mode))
        : [],
  };
}

export function jawabSoal(sesi, peserta, nomorSoal, pilihan, waktuMs) {
  const status = statusSesi(sesi);
  if (status !== "berlangsung") {
    return { error: "Permainan belum dimulai atau sudah selesai", status: 409 };
  }
  if (peserta.selesai || nomorSoal !== peserta.jawaban.length) {
    return { error: "Urutan soal tidak valid", status: 409 };
  }

  const soal = sesi.soal[nomorSoal];
  const isTextAnswer = sesi.mode === "essay" || sesi.mode === "crossword";
  if (
    !soal ||
    (isTextAnswer
      ? typeof pilihan !== "string" || pilihan.length > 2000
      : pilihan !== "" && !Object.hasOwn(soal.opsi, pilihan))
  ) {
    return { error: "Pilihan jawaban tidak valid", status: 400 };
  }
  if (!Number.isInteger(waktuMs) || waktuMs < 0 || waktuMs > sesi.durasi * 1000) {
    return { error: "Waktu jawaban tidak valid", status: 400 };
  }

  const jawabanNormal = (value) =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const expected = sesi.mode === "essay" ? soal.jawabanEsai : soal.kunci;
  const submitted = pilihan;
  const expectedNormalized = jawabanNormal(expected);
  const submittedNormalized = jawabanNormal(submitted);
  const levenshteinDistance = (left, right) => {
    let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
      const current = [leftIndex];
      for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
        current[rightIndex] = Math.min(
          current[rightIndex - 1] + 1,
          previous[rightIndex] + 1,
          previous[rightIndex - 1] +
            (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1)
        );
      }
      previous = current;
    }
    return previous[right.length];
  };
  const similarity =
    expectedNormalized && submittedNormalized
      ? 1 -
        levenshteinDistance(expectedNormalized, submittedNormalized) /
          Math.max(expectedNormalized.length, submittedNormalized.length)
      : 0;
  const benar = isTextAnswer
    ? Boolean(
        expectedNormalized &&
          submittedNormalized &&
          (expectedNormalized === submittedNormalized ||
            similarity >= 0.7)
      )
    : pilihan === soal.kunci;
  const sisaDetik = Math.max(0, sesi.durasi - Math.floor(waktuMs / 1000));
  const poin = benar ? 100 + sisaDetik * 10 : 0;
  peserta.skor += poin;
  peserta.jawaban.push({ benar, pilihan, waktuMs, poin });
  peserta.selesai = peserta.jawaban.length === sesi.soal.length;

  if (
    [...sesi.peserta.values()].every((item) => item.selesai)
  ) {
    sesi.status = "selesai";
  }

  return {
    benar,
    kunci: expected,
    pembahasan: soal.pembahasan,
    poin,
    skor: peserta.skor,
    selesai: peserta.selesai,
  };
}

export async function hapusSesiLama() {
  const batasWaktu = Date.now() - 24 * 60 * 60 * 1000;
  for (const [kode, sesi] of sesiAktif) {
    if (sesi.dibuatPada < batasWaktu) sesiAktif.delete(kode);
  }
  await pool.execute(
    "DELETE FROM game_sesi_runtime WHERE dibuat_pada < UTC_TIMESTAMP() - INTERVAL 1 DAY"
  );
}

export async function daftarSesiGuru(guruId) {
  const [rows] = await pool.execute(
    `SELECT kode, snapshot
     FROM game_sesi_runtime
     WHERE guru_id = ?
     ORDER BY dibuat_pada DESC`,
    [guruId]
  );
  return rows.map((row) => {
    const snapshot =
      typeof row.snapshot === "string"
        ? JSON.parse(row.snapshot)
        : row.snapshot;
    return {
      kode: row.kode,
      nama: snapshot.nama,
      kelasId: snapshot.kelasId,
      kelasNama: snapshot.kelasNama,
      mode: snapshot.mode,
      durasi: snapshot.durasi,
      status: snapshot.status,
      jumlahSoal: Array.isArray(snapshot.soal) ? snapshot.soal.length : 0,
      jumlahPeserta: Array.isArray(snapshot.peserta)
        ? snapshot.peserta.length
        : snapshot.peserta && typeof snapshot.peserta.size === "number"
          ? snapshot.peserta.size
          : 0,
      mapel: snapshot.soal?.[0]?.mapel ?? "",
      bab: snapshot.soal?.[0]?.bab ?? "",
      dibuatPada: snapshot.dibuatPada,
      mulaiPada: snapshot.mulaiPada,
    };
  });
}

export async function ambilSnapshotSesiGuru(guruId, kode) {
  const [rows] = await pool.execute(
    "SELECT snapshot FROM game_sesi_runtime WHERE kode = ? AND guru_id = ? LIMIT 1",
    [kode, guruId]
  );
  if (!rows.length) return null;
  return typeof rows[0].snapshot === "string"
    ? JSON.parse(rows[0].snapshot)
    : rows[0].snapshot;
}

export async function perbaruiSesiGuru(guruId, kode, updates) {
  const snapshot = await ambilSnapshotSesiGuru(guruId, kode);
  if (!snapshot) {
    const error = new Error("Sesi game tidak ditemukan");
    error.status = 404;
    throw error;
  }
  if (!["menunggu", "selesai"].includes(snapshot.status)) {
    const error = new Error(
      snapshot.status === "hitung-mundur"
        ? "Sesi yang sudah akan dimulai tidak dapat diedit"
        : "Sesi yang sedang berlangsung tidak dapat diedit"
    );
    error.status = 409;
    throw error;
  }

  const sesi = cariSesi(kode);
  if (sesi) {
    sesi.nama = updates.nama;
    sesi.kelasId = updates.kelasId;
    sesi.kelasNama = updates.kelasNama;
    sesi.durasi = updates.durasi;
    if (updates.mode) sesi.mode = updates.mode;
    if (updates.soal) sesi.soal = updates.soal;
    if (updates.crossword !== undefined) sesi.crossword = updates.crossword;
    if (updates.resetForReplay) {
      sesi.status = "menunggu";
      sesi.mulaiPada = null;
      sesi.peserta = new Map();
    }
  }

  const updated = {
    ...snapshot,
    nama: updates.nama,
    kelasId: updates.kelasId,
    kelasNama: updates.kelasNama,
    durasi: updates.durasi,
    mode: updates.mode ?? snapshot.mode,
    soal: updates.soal ?? snapshot.soal,
    crossword: updates.crossword ?? snapshot.crossword,
  };
  if (updates.resetForReplay) {
    updated.status = "menunggu";
    updated.mulaiPada = null;
    updated.peserta = [];
  }
  await pool.execute(
    `UPDATE game_sesi_runtime
     SET snapshot = ?, diperbarui_pada = CURRENT_TIMESTAMP
     WHERE kode = ? AND guru_id = ?`,
    [JSON.stringify(updated), kode, guruId]
  );
  if (sesi) await simpanSesiRuntime(sesi);
  return {
    kode,
    nama: updated.nama,
    kelasId: updated.kelasId,
    kelasNama: updated.kelasNama,
    durasi: updated.durasi,
    status: updated.status,
    mode: updated.mode,
    jumlahSoal: updated.soal?.length ?? 0,
  };
}

export async function hapusSesiGuru(guruId, kode) {
  const snapshot = await ambilSnapshotSesiGuru(guruId, kode);
  if (!snapshot) {
    const error = new Error("Sesi game tidak ditemukan");
    error.status = 404;
    throw error;
  }
  if (!["menunggu", "selesai"].includes(snapshot.status)) {
    const error = new Error("Sesi yang sedang berlangsung tidak dapat dihapus");
    error.status = 409;
    throw error;
  }
  await pool.execute(
    "DELETE FROM game_sesi_runtime WHERE kode = ? AND guru_id = ?",
    [kode, guruId]
  );
  sesiAktif.delete(kode);
}