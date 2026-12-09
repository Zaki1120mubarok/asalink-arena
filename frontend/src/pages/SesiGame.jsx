
import React, { useState } from "react";

export default function SesiGame({ questions = [] }) {
  const [namaSesi, setNamaSesi] = useState("");
  const [kelas, setKelas] = useState("");
  const [mode, setMode] = useState("speed-clash");
  const [jumlahSoal, setJumlahSoal] = useState(5);
  const [durasi, setDurasi] = useState(30);
  const [sesi, setSesi] = useState(null);

  const buatKodeGame = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const handleBuatSesi = (e) => {
    e.preventDefault();

    if (questions.length === 0) {
      alert("Tambahkan soal terlebih dahulu di Bank Soal.");
      return;
    }

    const sesiBaru = {
      id: Date.now(),
      nama: namaSesi || "Sesi Game Kelas",
      kelas: kelas || "Kelas belum ditentukan",
      mode,
      jumlahSoal: Math.min(jumlahSoal, questions.length),
      durasi,
      kode: buatKodeGame(),
      status: "Menunggu pemain",
    };

    setSesi(sesiBaru);
  };

  const modeGame = [
    {
      id: "speed-clash",
      nama: "Speed Clash",
      singkatan: "SC",
      deskripsi: "Jawab soal secepat mungkin untuk mendapatkan skor tertinggi.",
      warna: "from-orange-500 to-amber-400",
    },
    {
      id: "territory-grid",
      nama: "Territory Grid",
      singkatan: "TG",
      deskripsi: "Kuasai petak arena dengan menjawab soal secara benar.",
      warna: "from-indigo-600 to-purple-600",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-purple-600">
            WEB II • SESI GAME
          </p>
          <h1 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
            Sesi Game Arena
          </h1>
          <p className="mt-2 text-slate-500">
            Buat permainan interaktif untuk kelas kamu.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 px-5 py-3 text-white">
          <p className="text-xs text-cyan-300">BANK SOAL TERSEDIA</p>
          <p className="text-2xl font-black">{questions.length} soal</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <form
          onSubmit={handleBuatSesi}
          className="min-w-0 space-y-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Pengaturan Permainan
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Tentukan detail sesi sebelum memulai.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">
              Nama Sesi
            </label>
            <input
              value={namaSesi}
              onChange={(e) => setNamaSesi(e.target.value)}
              placeholder="Contoh: Arena Matematika Bab 2"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">
              Kelas
            </label>
            <input
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              placeholder="Contoh: VIII A"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-3 block text-sm font-semibold text-slate-700">
              Pilih Mode Permainan
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              {modeGame.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    mode === item.id
                      ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100"
                      : "border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div
                    className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${item.warna} font-black text-white`}
                  >
                    {item.singkatan}
                  </div>

                  <h3 className="font-bold text-slate-900">{item.nama}</h3>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    {item.deskripsi}
                  </p>

                  <p className="mt-3 text-xs font-bold text-indigo-600">
                    {mode === item.id ? "✓ Dipilih" : "Pilih mode"}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Jumlah Soal
              </label>
              <select
                value={jumlahSoal}
                onChange={(e) => setJumlahSoal(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                {[5, 10, 15, 20].map((jumlah) => (
                  <option
                    key={jumlah}
                    value={jumlah}
                    disabled={jumlah > questions.length}
                  >
                    {jumlah} soal
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Waktu per Soal
              </label>
              <select
                value={durasi}
                onChange={(e) => setDurasi(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <option value={15}>15 detik</option>
                <option value={30}>30 detik</option>
                <option value={45}>45 detik</option>
                <option value={60}>60 detik</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-4 font-bold text-white shadow-lg shadow-indigo-200 transition hover:opacity-90"
          >
            + Buat Sesi Game
          </button>
        </form>

        <div className="space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-900 to-purple-700 p-4 text-white shadow-lg sm:p-6">
            <p className="text-sm font-bold text-cyan-300">
              ARENA SMARTBOARD
            </p>
            <h2 className="mt-3 text-2xl font-black">
              Siap bertanding?
            </h2>
            <p className="mt-2 text-sm leading-6 text-indigo-100">
              Buat sesi permainan dan ajak siswa bergabung ke arena kelas.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2">
              {["A", "★", "B", "C", "★", "D"].map((item, index) => (
                <div
                  key={index}
                  className={`flex aspect-square items-center justify-center rounded-xl text-xl font-black ${
                    item === "★"
                      ? "bg-cyan-400 text-slate-950"
                      : "bg-white/10 text-white"
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-bold text-slate-900">Ringkasan Sesi</h2>

            {sesi ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl bg-indigo-50 p-4 text-center">
                  <p className="text-xs font-semibold text-indigo-600">
                    KODE GAME
                  </p>
                  <p className="my-2 text-3xl font-black tracking-[0.15em] text-indigo-700 sm:text-4xl sm:tracking-[0.2em]">
                    {sesi.kode}
                  </p>
                  <p className="text-sm text-slate-500">
                    Bagikan kode ini kepada siswa.
                  </p>
                </div>

                <div className="space-y-2 text-sm">
                  <p><strong>Nama:</strong> {sesi.nama}</p>
                  <p><strong>Kelas:</strong> {sesi.kelas}</p>
                  <p>
                    <strong>Mode:</strong>{" "}
                    {modeGame.find((item) => item.id === sesi.mode)?.nama}
                  </p>
                  <p><strong>Jumlah soal:</strong> {sesi.jumlahSoal}</p>
                  <p><strong>Durasi:</strong> {sesi.durasi} detik per soal</p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-700">
                  ● {sesi.status}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-slate-50 p-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-2xl">
                  🎮
                </div>
                <p className="mt-3 font-semibold text-slate-700">
                  Belum ada sesi game
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Isi pengaturan dan buat sesi permainan pertama kamu.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
