import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const fileLaporan = fileURLToPath(
  new URL("../../data/laporan.json", import.meta.url)
);

function muatLaporan() {
  try {
    const hasil = JSON.parse(readFileSync(fileLaporan, "utf8"));
    return Array.isArray(hasil) ? hasil : [];
  } catch {
    return [];
  }
}

function simpanLaporan() {
  mkdirSync(dirname(fileLaporan), { recursive: true });
  writeFileSync(
    fileLaporan,
    JSON.stringify([...hasilGame.values()], null, 2),
    "utf8"
  );
}

const hasilGame = new Map(muatLaporan().map((item) => [item.id, item]));

export function simpanHasilPeserta(sesi, peserta) {
  if (!peserta.selesai) return null;

  const jumlahBenar = peserta.jawaban.filter((jawaban) => jawaban.benar).length;
  const hasil = {
    id: `${sesi.kode}-${peserta.id}`,
    kodeSesi: sesi.kode,
    namaSesi: sesi.nama,
    kelasId: sesi.kelasId,
    kelasNama: sesi.kelasNama,
    mode: sesi.mode,
    jumlahSoal: sesi.soal.length,
    pesertaId: peserta.id,
    namaPeserta: peserta.nama,
    nis: peserta.nis,
    skor: peserta.skor,
    jumlahBenar,
    jumlahSalah: sesi.soal.length - jumlahBenar,
    selesaiPada: new Date().toISOString(),
  };
  hasilGame.set(hasil.id, hasil);
  simpanLaporan();
  return hasil;
}

export function daftarHasilGame() {
  return [...hasilGame.values()].sort(
    (first, second) =>
      new Date(second.selesaiPada).getTime() -
      new Date(first.selesaiPada).getTime()
  );
}