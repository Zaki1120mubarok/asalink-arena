import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { simpanHasilPeserta } from "./laporan.model.js";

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
  const existing = [...sesi.peserta.values()].find(
    (peserta) => peserta.nis.toLocaleLowerCase() === nis.toLocaleLowerCase()
  );
  if (existing) return { error: "NIS tersebut sudah masuk ke sesi ini" };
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

  if (peserta.selesai) {
    simpanHasilPeserta(sesi, peserta);
  }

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

export function hapusSesiLama() {
  const batasWaktu = Date.now() - 24 * 60 * 60 * 1000;
  for (const [kode, sesi] of sesiAktif) {
    if (sesi.dibuatPada < batasWaktu) sesiAktif.delete(kode);
  }
}