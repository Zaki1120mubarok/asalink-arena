import React from "react";

const modes = [
  {
    page: "game-pilihan-ganda",
    mode: "speed-clash",
    title: "Pilihan Ganda",
    description: "Mainkan soal pilihan ganda dalam format Speed Clash atau Territory Grid.",
  },
  {
    page: "game-esai",
    mode: "essay",
    title: "Esai",
    description: "Siswa menjawab dengan tulisan dan mendapat waktu dua menit per soal.",
  },
  {
    page: "game-tts",
    mode: "crossword",
    title: "Teka-teki silang",
    description: "Susun soal menjadi TTS yang saling bersilangan dan unduh lembar cetaknya.",
  },
  {
    page: "game-spinning",
    mode: "spinning",
    title: "Spinning soal",
    description: "Putar roda untuk memilih soal tim tanpa mengulang soal yang sudah keluar.",
  },
];

export default function GameModeMenu({ onSelectMode }) {
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
    
        <h1 className="mt-2 text-3xl font-black text-slate-900">
          Pilih mode permainan
        </h1>
        <p className="mt-2 text-slate-500">
          Setiap mode memiliki halaman pengaturan dan permainan tersendiri.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {modes.map((item) => (
          <button
            key={item.page}
            type="button"
            onClick={() => onSelectMode(item.page, item.mode)}
            className="rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md"
          >
            <h2 className="text-xl font-black text-slate-900">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {item.description}
            </p>
            <span className="mt-5 inline-block font-bold text-indigo-700">
              Buka mode →
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
