import { timingSafeEqual } from "node:crypto";
import {
  buatSesi,
  cariPeserta,
  cariSesi,
  daftarPeserta,
  gabungPeserta,
  jawabSoal,
  mulaiSesi,
  pulihkanSesiRuntime,
  simpanSesiRuntime,
  statePeserta,
  statusSesi,
  daftarSesiGuru,
  perbaruiSesiGuru,
  hapusSesiGuru,
  ambilSnapshotSesiGuru,
} from "../models/sesi.model.js";
import { tambahAtauPerbaruiSiswaGame } from "../models/siswa.model.js";
import { simpanHasilPeserta } from "../models/laporan.model.js";
import pool from "../config/db.js";

async function ambilSesi(kode, res, next) {
  try {
    const sesi = cariSesi(kode) ?? (await pulihkanSesiRuntime(kode));
    if (!sesi) {
      res.status(404).json({ data: null, pesan: "Sesi game tidak ditemukan" });
      return null;
    }
    return sesi;
  } catch (error) {
    next(error);
    return null;
  }
}

function tokenCocok(actual, expected) {
  if (typeof actual !== "string" || actual.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}

function validasiHost(req, res, sesi) {
  if (!tokenCocok(req.get("x-host-token"), sesi.hostToken)) {
    res.status(401).json({ data: null, pesan: "Akses host tidak valid" });
    return false;
  }
  return true;
}

function validasiPeserta(req, res, sesi) {
  const peserta = cariPeserta(
    sesi,
    req.params.pesertaId,
    req.get("x-player-token")
  );
  if (!peserta) {
    res.status(401).json({ data: null, pesan: "Akses peserta tidak valid" });
    return null;
  }
  return peserta;
}

function normalisasiJawabanTts(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function validasiPertanyaan(input, mode) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 20) return null;

  const questions = [];
  for (const item of input) {
    const teks = typeof item?.teks === "string" ? item.teks.trim() : "";
    const tipeSoal = String(item?.tipe ?? "").trim().toLocaleLowerCase();
    const essayQuestion = ["esai", "essay"].includes(tipeSoal);
    if (["essay", "crossword", "spinning"].includes(mode)) {
      const jawabanEsai =
        typeof item?.jawabanEsai === "string" ? item.jawabanEsai.trim() : "";
      const jawabanTts =
        typeof item?.jawabanTts === "string" ? item.jawabanTts.trim() : "";
      const jawabanTtsEfektif = jawabanTts || jawabanEsai;
      const jawabanTtsNormal = normalisasiJawabanTts(jawabanTtsEfektif);
      if (
        !essayQuestion ||
        !teks ||
        teks.length > 4000 ||
        !jawabanEsai ||
        jawabanEsai.length > 2000 ||
        jawabanTts.length > 100 ||
        (mode === "crossword" &&
          (jawabanTtsNormal.length < 2 || jawabanTtsNormal.length > 40))
      ) {
        return null;
      }
      questions.push({
        teks,
        mapel: typeof item.mapel === "string" ? item.mapel.slice(0, 80) : "",
        bab: typeof item.bab === "string" ? item.bab.slice(0, 100) : "",
        jawabanEsai,
        jawabanTts: jawabanTts || "",
        kunci: mode === "crossword" ? jawabanTtsEfektif : jawabanEsai,
        pembahasan:
          typeof item.pembahasan === "string" ? item.pembahasan.slice(0, 2000) : "",
      });
      continue;
    }

    if (essayQuestion) return null;

    const opsiInput = item?.opsi;
    if (!teks || teks.length > 4000 || !opsiInput || typeof opsiInput !== "object") {
      return null;
    }

    const opsi = {};
    for (const [key, value] of Object.entries(opsiInput)) {
      const huruf = key.toUpperCase();
      const label = typeof value === "string" ? value.trim() : "";
      if (/^[A-D]$/.test(huruf) && label && label.length <= 255) {
        opsi[huruf] = label;
      }
    }
    const kunci = typeof item.kunci === "string" ? item.kunci.toUpperCase() : "";
    if (Object.keys(opsi).length < 2 || !Object.hasOwn(opsi, kunci)) return null;

    questions.push({
      teks,
      mapel: typeof item.mapel === "string" ? item.mapel.slice(0, 80) : "",
      bab: typeof item.bab === "string" ? item.bab.slice(0, 100) : "",
      opsi,
      kunci: mode === "crossword"
        ? opsi[kunci]
        : kunci,
      pembahasan:
        typeof item.pembahasan === "string" ? item.pembahasan.slice(0, 2000) : "",
    });
  }
  return questions;
}

function validasiTataLetakTts(input, questions) {
  if (!input || !Array.isArray(input.entries) || !Array.isArray(input.cells)) {
    return null;
  }
  const rows = Number(input.rows);
  const columns = Number(input.columns);
  const entries = input.entries.map((entry) => ({
    nomor: Number(entry.nomor),
    row: Number(entry.row),
    column: Number(entry.column),
    direction: entry.direction,
    answerLength: Number(entry.answerLength),
  }));
  const cells = input.cells.map((cell) => ({
    row: Number(cell.row),
    column: Number(cell.column),
    number: Number(cell.number) || null,
  }));
  if (
    entries.length < 2 ||
    entries.length > 20 ||
    entries.some(
      (entry) =>
        !Number.isInteger(entry.nomor) ||
        !Number.isInteger(entry.row) ||
        !Number.isInteger(entry.column) ||
        !Number.isInteger(entry.answerLength) ||
        entry.row < 0 ||
        entry.column < 0 ||
        entry.answerLength < 1 ||
        (entry.direction === "across" &&
          entry.column + entry.answerLength > columns) ||
        (entry.direction === "down" &&
          entry.row + entry.answerLength > rows) ||
        !["across", "down"].includes(entry.direction)
    ) ||
    entries.some(
      (entry, index) =>
        !questions[index] ||
        entry.answerLength !== normalisasiJawabanTts(questions[index].kunci).length
    ) ||
    cells.length > 400 ||
    cells.some(
      (cell) =>
        !Number.isInteger(cell.row) ||
        !Number.isInteger(cell.column) ||
        cell.row < 0 ||
        cell.column < 0 ||
        cell.row >= rows ||
        cell.column >= columns
    ) ||
    !Number.isInteger(rows) ||
    !Number.isInteger(columns) ||
    rows < 1 ||
    columns < 1 ||
    rows > 40 ||
    columns > 40
  ) {
    return null;
  }

  const crosswordCellKeys = new Set(
    cells.map((cell) => `${cell.row},${cell.column}`)
  );
  const entryCellKeys = entries.map((entry) =>
    Array.from({ length: entry.answerLength }, (_, index) =>
      entry.direction === "across"
        ? `${entry.row},${entry.column + index}`
        : `${entry.row + index},${entry.column}`
    )
  );
  if (
    entryCellKeys.some((keys) => keys.some((key) => !crosswordCellKeys.has(key)))
  ) {
    return null;
  }

  const connectedEntries = new Set([0]);
  let grew = true;
  while (grew) {
    grew = false;
    for (let index = 0; index < entryCellKeys.length; index += 1) {
      if (connectedEntries.has(index)) continue;
      const intersectsConnectedEntry = [...connectedEntries].some((connectedIndex) =>
        entryCellKeys[index].some((key) =>
          entryCellKeys[connectedIndex].includes(key)
        )
      );
      if (intersectsConnectedEntry) {
        connectedEntries.add(index);
        grew = true;
      }
    }
  }
  if (connectedEntries.size !== entries.length) return null;

  return { entries, cells, rows, columns };
}

function createGameSession(req, res, next, expectedMode) {
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const requestedMode = req.body?.mode;
  const mode =
    expectedMode === "pilihan-ganda" ? requestedMode : expectedMode ?? requestedMode;
  const allowedModes =
    expectedMode === "pilihan-ganda"
      ? ["speed-clash", "territory-grid"]
      : expectedMode
        ? [expectedMode]
        : ["speed-clash", "territory-grid", "essay", "crossword", "spinning"];
  if (!allowedModes.includes(mode) || (expectedMode && requestedMode !== mode)) {
    return res.status(400).json({ data: null, pesan: "Mode game tidak valid" });
  }
  const questions = validasiPertanyaan(req.body?.questions, mode);
  const crossword = mode === "crossword"
    ? validasiTataLetakTts(req.body?.crossword, questions ?? [])
    : null;
  const durasi = Number(req.body?.durasi);

  const kelasId = Number(req.body?.kelasId);
  const isAuthenticatedTeacher = Number.isInteger(req.guru?.id);
  const kelasNama =
    typeof req.body?.kelasNama === "string" ? req.body.kelasNama.trim() : "";
  if (!nama || nama.length > 120) {
    return res.status(400).json({
      data: null,
      pesan: "Nama sesi wajib diisi dengan benar",
    });
  }
  if (
    isAuthenticatedTeacher &&
    (!Number.isInteger(kelasId) || kelasId <= 0)
  ) {
    return res.status(400).json({
      data: null,
      pesan: "ID kelas wajib diisi dengan benar",
    });
  }
  if (!isAuthenticatedTeacher && (!kelasNama || kelasNama.length > 100)) {
    return res.status(400).json({
      data: null,
      pesan: "Nama kelas wajib diisi dengan benar",
    });
  }
  if (
    mode === "essay"
      ? durasi !== 120
      : mode === "spinning"
        ? durasi !== 30
        : ![15, 30, 45, 60, 120].includes(durasi)
  ) {
    return res.status(400).json({ data: null, pesan: "Durasi soal tidak valid" });
  }
  if (!questions) {
    return res.status(400).json({
      data: null,
      pesan: "Format soal tidak valid atau jumlahnya lebih dari 20",
    });
  }

  if (
    mode === "crossword" &&
    (!crossword || crossword.entries.length !== questions.length)
  ) {
    return res.status(400).json({
      data: null,
      pesan: "Tata letak teka-teki silang tidak valid",
    });
  }

  if (!isAuthenticatedTeacher) {
    const sesi = buatSesi({
      nama,
      kelasId: String(req.body.kelasId ?? ""),
      kelasNama,
      mode,
      durasi,
      soal: questions,
      crossword,
    });
    return kirimSesiDibuat(res, sesi);
  }
  return simpanSesiBaru(req, res, next, {
    nama,
    kelasId,
    mode,
    durasi,
    questions,
    crossword,
  });
}

function kirimSesiDibuat(res, sesi) {
  res.status(201).json({
    data: {
      kode: sesi.kode,
      hostToken: sesi.hostToken,
      nama: sesi.nama,
      kelasId: sesi.kelasId,
      kelasNama: sesi.kelasNama,
      mode: sesi.mode,
      durasi: sesi.durasi,
      jumlahSoal: sesi.soal.length,
      crossword: sesi.crossword,
      status: sesi.status,
    },
    pesan: "Sesi berhasil dibuat",
  });
}

async function simpanSesiBaru(req, res, next, data) {
  try {
    const [classes] = await pool.execute(
      "SELECT id, nama FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
      [data.kelasId, req.guru.id]
    );
    if (!classes.length) {
      return res.status(404).json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    const sesi = buatSesi({
      guruId: req.guru.id,
      nama: data.nama,
      kelasId: String(data.kelasId),
      kelasNama: classes[0].nama,
      mode: data.mode,
      durasi: data.durasi,
      soal: data.questions,
      crossword: data.crossword,
    });
    await simpanSesiRuntime(sesi);
    kirimSesiDibuat(res, sesi);
  } catch (error) {
    next(error);
  }
}

export function buatSesiGame(req, res, next) {
  return createGameSession(req, res, next);
}

export function buatSesiPilihanGanda(req, res, next) {
  return createGameSession(req, res, next, "pilihan-ganda");
}

export function buatSesiEsai(req, res, next) {
  return createGameSession(req, res, next, "essay");
}

export function buatSesiTts(req, res, next) {
  return createGameSession(req, res, next, "crossword");
}

export function buatSesiSpinning(req, res, next) {
  return createGameSession(req, res, next, "spinning");
}

export async function getStatusSesi(req, res, next) {
  const sesi = await ambilSesi(req.params.kode, res, next);
  if (!sesi) return;
  const statusSebelumnya = sesi.status;
  const status = statusSesi(sesi);
  if (status !== statusSebelumnya) {
    try {
      await simpanSesiRuntime(sesi);
    } catch (error) {
      return next(error);
    }
  }
  res.json({
    data: {
      kode: sesi.kode,
      nama: sesi.nama,
      kelasId: sesi.kelasId,
      kelasNama: sesi.kelasNama,
      status,
      mulaiPada: sesi.mulaiPada,
      durasi: sesi.durasi,
      mode: sesi.mode,
      jumlahSoal: sesi.soal.length,
      jumlahPeserta: sesi.peserta.size,
    },
    pesan: "Status sesi berhasil diambil",
  });
}

export async function getPesertaSesi(req, res, next) {
  const sesi = await ambilSesi(req.params.kode, res, next);
  if (!sesi || !validasiHost(req, res, sesi)) return;
  res.json({ data: daftarPeserta(sesi), pesan: "Daftar peserta berhasil diambil" });
}

export async function gabungSesi(req, res, next) {
  const sesi = await ambilSesi(req.params.kode, res, next);
  if (!sesi) return;
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const nis = typeof req.body?.nis === "string" ? req.body.nis.trim() : "";
  if (!nama || nama.length > 100 || !nis || nis.length > 30) {
    return res.status(400).json({
      data: null,
      pesan: "Nama dan NIS wajib diisi dengan benar",
    });
  }

  const joinResult = gabungPeserta(sesi, nama, nis);
  if (joinResult.error) {
    return res.status(sesi.status === "menunggu" ? 409 : 423).json({
      data: null,
      pesan: joinResult.error,
    });
  }
  const peserta = joinResult.peserta ?? joinResult;
  try {
    await tambahAtauPerbaruiSiswaGame({
      guruId: sesi.guruId,
      kelasId: sesi.kelasId,
      nama: peserta.nama,
      nis: peserta.nis,
    });
    await simpanSesiRuntime(sesi);
  } catch (error) {
    if (!joinResult.reused) sesi.peserta.delete(peserta.id);
    return next(error);
  }
  res.status(joinResult.reused ? 200 : 201).json({
    data: {
      id: peserta.id,
      token: peserta.token,
      nama: peserta.nama,
      nis: peserta.nis,
      kelasId: sesi.kelasId,
      kelasNama: sesi.kelasNama,
    },
    pesan: "Berhasil bergabung ke sesi",
  });
}

export async function mulaiSesiGame(req, res, next) {
  const sesi = await ambilSesi(req.params.kode, res, next);
  if (!sesi || !validasiHost(req, res, sesi)) return;
  if (!mulaiSesi(sesi)) {
    return res.status(409).json({
      data: null,
      pesan:
        sesi.peserta.size === 0
          ? "Tunggu setidaknya satu siswa bergabung sebelum memulai"
          : "Sesi sudah dimulai",
    });
  }
  try {
    await simpanSesiRuntime(sesi);
  } catch (error) {
    return next(error);
  }
  res.json({
    data: { status: sesi.status, mulaiPada: sesi.mulaiPada },
    pesan: "Game dimulai dalam 5 detik",
  });
}

export async function getStatePeserta(req, res, next) {
  const sesi = await ambilSesi(req.params.kode, res, next);
  if (!sesi) return;
  const peserta = validasiPeserta(req, res, sesi);
  if (!peserta) return;
  const statusSebelumnya = sesi.status;
  statusSesi(sesi);
  if (statusSebelumnya !== sesi.status) {
    try {
      await simpanSesiRuntime(sesi);
    } catch (error) {
      return next(error);
    }
  }
  res.json({
    data: statePeserta(sesi, peserta),
    pesan: "Status permainan berhasil diambil",
  });
}

export async function kirimJawaban(req, res, next) {
  const sesi = await ambilSesi(req.params.kode, res, next);
  if (!sesi) return;
  const peserta = validasiPeserta(req, res, sesi);
  if (!peserta) return;

  const result = jawabSoal(
    sesi,
    peserta,
    Number(req.body?.nomorSoal),
    typeof req.body?.pilihan === "string" ? req.body.pilihan.toUpperCase() : "",
    Number(req.body?.waktuMs)
  );
  if (result.error) {
    return res.status(result.status).json({ data: null, pesan: result.error });
  }
  try {
    if (peserta.selesai) await simpanHasilPeserta(sesi, peserta);
    await simpanSesiRuntime(sesi);
  } catch (error) {
    return next(error);
  }
  res.json({ data: result, pesan: "Jawaban berhasil dikirim" });
}

export async function getDaftarSesi(req, res, next) {
  try {
    const daftar = await daftarSesiGuru(req.guru.id);
    res.json({
      data: daftar,
      pesan: "Daftar sesi game berhasil diambil",
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSesi(req, res, next) {
  try {
    const kode = String(req.params.kode ?? "");
    if (!/^\d{6}$/.test(kode)) {
      return res.status(400).json({
        data: null,
        pesan: "Kode sesi tidak valid",
      });
    }
    const nama =
      typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
    const kelasId = Number(req.body?.kelasId);
    const durasi = Number(req.body?.durasi);
    const mode =
      typeof req.body?.mode === "string" ? req.body.mode : undefined;
    const soal = Array.isArray(req.body?.soal)
      ? req.body.soal
      : undefined;
    const crossword =
      req.body?.crossword === null ||
      (req.body?.crossword && typeof req.body.crossword === "object")
        ? req.body.crossword
        : undefined;
    const resetForReplay = req.body?.resetForReplay === true;
    const existing = await ambilSnapshotSesiGuru(req.guru.id, kode);
    if (!existing) {
      return res.status(404).json({
        data: null,
        pesan: "Sesi game tidak ditemukan",
      });
    }
    const nextMode = mode ?? existing.mode;
    if (
      !["speed-clash", "territory-grid", "essay", "crossword", "spinning"].includes(
        nextMode
      )
    ) {
      return res.status(400).json({
        data: null,
        pesan: "Mode sesi tidak valid",
      });
    }
    if (!nama || nama.length > 120) {
      return res.status(400).json({
        data: null,
        pesan: "Nama sesi tidak valid",
      });
    }
    if (!Number.isInteger(kelasId) || kelasId <= 0) {
      return res.status(400).json({
        data: null,
        pesan: "Kelas sesi tidak valid",
      });
    }
    const [kelas] = await pool.execute(
      "SELECT id, nama FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
      [kelasId, req.guru.id]
    );
    if (!kelas.length) {
      return res.status(404).json({
        data: null,
        pesan: "Kelas tidak ditemukan",
      });
    }
    if (!Number.isInteger(durasi) || durasi <= 0 || durasi > 3600) {
      return res.status(400).json({
        data: null,
        pesan: "Durasi soal tidak valid",
      });
    }
    const normalizedQuestions =
      soal === undefined ? undefined : validasiPertanyaan(soal, nextMode);
    if (soal !== undefined && !normalizedQuestions) {
      return res.status(400).json({
        data: null,
        pesan: "Daftar soal tidak sesuai dengan mode sesi",
      });
    }
    const normalizedCrossword =
      nextMode === "crossword" && normalizedQuestions
        ? validasiTataLetakTts(crossword, normalizedQuestions)
        : null;
    if (
      nextMode === "crossword" &&
      normalizedQuestions &&
      (!normalizedCrossword ||
        normalizedCrossword.entries.length !== normalizedQuestions.length)
    ) {
      return res.status(400).json({
        data: null,
        pesan: "Tata letak teka-teki silang tidak valid",
      });
    }
    const updated = await perbaruiSesiGuru(req.guru.id, kode, {
      nama,
      kelasId: String(kelasId),
      kelasNama: kelas[0].nama,
      durasi,
      mode: nextMode,
      soal: normalizedQuestions ?? soal,
      crossword:
        nextMode !== "crossword"
          ? null
          : normalizedCrossword ??
            (normalizedQuestions ? crossword : undefined),
      resetForReplay,
    });
    res.json({
      data: updated,
      pesan: "Sesi game berhasil diperbarui",
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteSesi(req, res, next) {
  try {
    const kode = String(req.params.kode ?? "");
    if (!/^\d{6}$/.test(kode)) {
      return res.status(400).json({
        data: null,
        pesan: "Kode sesi tidak valid",
      });
    }
    await hapusSesiGuru(req.guru.id, kode);
    res.json({
      data: { kode },
      pesan: "Sesi game berhasil dihapus",
    });
  } catch (error) {
    next(error);
  }
}

export async function getDetailSesi(req, res, next) {
  try {
    const kode = String(req.params.kode ?? "");
    if (!/^\d{6}$/.test(kode)) {
      return res.status(400).json({
        data: null,
        pesan: "Kode sesi tidak valid",
      });
    }
    const snapshot = await ambilSnapshotSesiGuru(req.guru.id, kode);
    if (!snapshot) {
      return res.status(404).json({
        data: null,
        pesan: "Sesi game tidak ditemukan",
      });
    }
    res.json({
      data: {
        kode: snapshot.kode,
        nama: snapshot.nama,
        kelasId: snapshot.kelasId,
        kelasNama: snapshot.kelasNama,
        mode: snapshot.mode,
        durasi: snapshot.durasi,
        status: snapshot.status,
        dibuatPada: snapshot.dibuatPada,
        mulaiPada: snapshot.mulaiPada,
        crossword: snapshot.crossword,
        soal: snapshot.soal,
        peserta: (snapshot.peserta ?? []).map((peserta) => ({
          id: peserta.id,
          nama: peserta.nama,
          nis: peserta.nis,
          skor: peserta.skor,
          selesai: peserta.selesai,
          jawaban: peserta.jawaban,
        })),
      },
      pesan: "Detail sesi game berhasil diambil",
    });
  } catch (error) {
    next(error);
  }
}

export async function getHostSesi(req, res, next) {
  try {
    const kode = String(req.params.kode ?? "");
    if (!/^\d{6}$/.test(kode)) {
      return res.status(400).json({
        data: null,
        pesan: "Kode sesi tidak valid",
      });
    }
    const snapshot = await ambilSnapshotSesiGuru(req.guru.id, kode);
    if (!snapshot) {
      return res.status(404).json({
        data: null,
        pesan: "Sesi game tidak ditemukan",
      });
    }
    res.json({
      data: {
        kode: snapshot.kode,
        hostToken: snapshot.hostToken,
        status: snapshot.status,
      },
      pesan: "Akses host sesi berhasil diambil",
    });
  } catch (error) {
    next(error);
  }
}

export async function restartSesi(req, res, next) {
  try {
    const kode = String(req.params.kode ?? "");
    if (!/^\d{6}$/.test(kode)) {
      return res.status(400).json({
        data: null,
        pesan: "Kode sesi tidak valid",
      });
    }
    const snapshot = await ambilSnapshotSesiGuru(req.guru.id, kode);
    if (!snapshot) {
      return res.status(404).json({
        data: null,
        pesan: "Sesi game tidak ditemukan",
      });
    }
    if (snapshot.status !== "selesai") {
      return res.status(409).json({
        data: null,
        pesan: "Hanya sesi yang sudah selesai yang dapat dimainkan lagi",
      });
    }
    const updated = await perbaruiSesiGuru(req.guru.id, kode, {
      nama: snapshot.nama,
      kelasId: String(snapshot.kelasId),
      kelasNama: snapshot.kelasNama,
      durasi: snapshot.durasi,
      resetForReplay: true,
    });
    res.json({
      data: { ...updated, hostToken: snapshot.hostToken },
      pesan: "Sesi siap dimainkan kembali",
    });
  } catch (error) {
    next(error);
  }
}