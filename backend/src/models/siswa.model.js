import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const fileSiswa = fileURLToPath(
  new URL("../../data/siswa.json", import.meta.url)
);

function muatSiswa() {
  try {
    const siswa = JSON.parse(readFileSync(fileSiswa, "utf8"));
    return Array.isArray(siswa) ? siswa : [];
  } catch {
    return [];
  }
}

let daftarSiswaGame = muatSiswa();

function simpanSiswa() {
  mkdirSync(dirname(fileSiswa), { recursive: true });
  writeFileSync(fileSiswa, JSON.stringify(daftarSiswaGame, null, 2), "utf8");
}

export function daftarSiswaGamePerKelas(kelasId) {
  if (kelasId !== undefined && kelasId !== null && kelasId !== "") {
    return daftarSiswaGame.filter(
      (item) => String(item.kelasId) === String(kelasId)
    );
  }
  return [...daftarSiswaGame];
}

export function tambahAtauPerbaruiSiswaGame({ kelasId, nama, nis }) {
  const normalizedNis = String(nis ?? "").trim();
  const normalizedName = String(nama ?? "").trim();
  if (!normalizedName || !normalizedNis) return null;

  const existingIndex = daftarSiswaGame.findIndex(
    (item) =>
      String(item.kelasId) === String(kelasId) &&
      String(item.nis).toLocaleLowerCase() ===
        normalizedNis.toLocaleLowerCase()
  );

  if (existingIndex >= 0) {
    daftarSiswaGame[existingIndex] = {
      ...daftarSiswaGame[existingIndex],
      nama: normalizedName,
      nis: normalizedNis,
      status: "Aktif",
    };
  } else {
    daftarSiswaGame.push({
      id: `game-${Date.now()}-${daftarSiswaGame.length + 1}`,
      kelasId: String(kelasId),
      nama: normalizedName,
      nis: normalizedNis,
      tim: "Komering",
      status: "Aktif",
    });
  }

  simpanSiswa();
  return daftarSiswaGame[
    existingIndex >= 0
      ? existingIndex
      : daftarSiswaGame.length - 1
  ];
}