import { timingSafeEqual } from "node:crypto";
import {
  buatSesi,
  cariPeserta,
  cariSesi,
  daftarPeserta,
  gabungPeserta,
  jawabSoal,
  mulaiSesi,
  statePeserta,
  statusSesi,
} from "../models/sesi.model.js";
import { tambahAtauPerbaruiSiswaGame } from "../models/siswa.model.js";

function ambilSesi(kode, res) {
  const sesi = cariSesi(kode);
  if (!sesi) {
    res.status(404).json({ data: null, pesan: "Sesi game tidak ditemukan" });
    return null;
  }
  return sesi;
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

function createGameSession(req, res, expectedMode) {
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const kelasNama =
    typeof req.body?.kelasNama === "string" ? req.body.kelasNama.trim() : "";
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

  if (!nama || nama.length > 120 || !kelasNama || kelasNama.length > 100) {
    return res.status(400).json({
      data: null,
      pesan: "Nama sesi dan kelas wajib diisi dengan benar",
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

  const sesi = buatSesi({
    nama,
    kelasId: String(req.body.kelasId ?? ""),
    kelasNama,
    mode,
    durasi,
    soal: questions,
    crossword,
  });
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

export function buatSesiGame(req, res) {
  return createGameSession(req, res);
}

export function buatSesiPilihanGanda(req, res) {
  return createGameSession(req, res, "pilihan-ganda");
}

export function buatSesiEsai(req, res) {
  return createGameSession(req, res, "essay");
}

export function buatSesiTts(req, res) {
  return createGameSession(req, res, "crossword");
}

export function buatSesiSpinning(req, res) {
  return createGameSession(req, res, "spinning");
}

export function getStatusSesi(req, res) {
  const sesi = ambilSesi(req.params.kode, res);
  if (!sesi) return;
  res.json({
    data: {
      kode: sesi.kode,
      nama: sesi.nama,
      kelasId: sesi.kelasId,
      kelasNama: sesi.kelasNama,
      status: statusSesi(sesi),
      mulaiPada: sesi.mulaiPada,
      durasi: sesi.durasi,
      mode: sesi.mode,
      jumlahSoal: sesi.soal.length,
      jumlahPeserta: sesi.peserta.size,
    },
    pesan: "Status sesi berhasil diambil",
  });
}

export function getPesertaSesi(req, res) {
  const sesi = ambilSesi(req.params.kode, res);
  if (!sesi || !validasiHost(req, res, sesi)) return;
  res.json({ data: daftarPeserta(sesi), pesan: "Daftar peserta berhasil diambil" });
}

export function gabungSesi(req, res) {
  const sesi = ambilSesi(req.params.kode, res);
  if (!sesi) return;
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const nis = typeof req.body?.nis === "string" ? req.body.nis.trim() : "";
  if (!nama || nama.length > 100 || !nis || nis.length > 30) {
    return res.status(400).json({
      data: null,
      pesan: "Nama dan NIS wajib diisi dengan benar",
    });
  }

  const peserta = gabungPeserta(sesi, nama, nis);
  if (peserta.error) {
    return res.status(sesi.status === "menunggu" ? 409 : 423).json({
      data: null,
      pesan: peserta.error,
    });
  }
  tambahAtauPerbaruiSiswaGame({
    kelasId: sesi.kelasId,
    nama: peserta.nama,
    nis: peserta.nis,
  });
  res.status(201).json({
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

export function mulaiSesiGame(req, res) {
  const sesi = ambilSesi(req.params.kode, res);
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
  res.json({
    data: { status: sesi.status, mulaiPada: sesi.mulaiPada },
    pesan: "Game dimulai dalam 5 detik",
  });
}

export function getStatePeserta(req, res) {
  const sesi = ambilSesi(req.params.kode, res);
  if (!sesi) return;
  const peserta = validasiPeserta(req, res, sesi);
  if (!peserta) return;
  res.json({
    data: statePeserta(sesi, peserta),
    pesan: "Status permainan berhasil diambil",
  });
}

export function kirimJawaban(req, res) {
  const sesi = ambilSesi(req.params.kode, res);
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
  res.json({ data: result, pesan: "Jawaban berhasil dikirim" });
}