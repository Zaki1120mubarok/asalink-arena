import React, { useState } from "react";
import {
  BarChart3,
  Trophy,
  Users,
  CheckCircle2,
  Download,
  Calendar,
  Filter,
} from "lucide-react";

export default function Laporan() {
  const [filterKelas, setFilterKelas] = useState("Semua Kelas");

  // Data ringkasan statistik atas
  const statistik = [
    {
      label: "Total Sesi Game",
      nilai: "12",
      keterangan: "+3 sesi minggu ini",
      icon: BarChart3,
      warna: "bg-indigo-100 text-indigo-600",
    },
    {
      label: "Total Siswa Berpartisipasi",
      nilai: "31",
      keterangan: "Aktif di 3 kelas",
      icon: Users,
      warna: "bg-cyan-100 text-cyan-600",
    },
    {
      label: "Rata-rata Skor Kelas",
      nilai: "84.5",
      keterangan: "Kategori Baik",
      icon: Trophy,
      warna: "bg-amber-100 text-amber-600",
    },
    {
      label: "Tingkat Ketuntasan",
      nilai: "88%",
      keterangan: "Melampaui KKM (75)",
      icon: CheckCircle2,
      warna: "bg-emerald-100 text-emerald-600",
    },
  ];

  // Data grafik batang rata-rata nilai per bab/sesi
  const dataGrafik = [
    { label: "Bab 1 · Eksponen", nilai: 78, warna: "bg-indigo-500" },
    { label: "Bab 2 · Logaritma", nilai: 85, warna: "bg-blue-500" },
    { label: "Bab 3 · Barisan & Deret", nilai: 92, warna: "bg-orange-400" },
    { label: "Bab 4 · Trigonometri", nilai: 74, warna: "bg-indigo-500" },
    { label: "Bab 5 · Statistika", nilai: 89, warna: "bg-blue-500" },
  ];

  // Data tabel riwayat sesi game
  const riwayatSesi = [
    {
      id: 1,
      tanggal: "02 Des 2026",
      judul: "Kuis Barisan dan Deret",
      kelas: "XI IPA 1",
      peserta: 31,
      rataRata: 92,
      juara1: "Ahmad Fauzi",
    },
    {
      id: 2,
      tanggal: "28 Nov 2026",
      judul: "Evaluasi Logaritma Dasar",
      kelas: "XI IPA 2",
      peserta: 29,
      rataRata: 85,
      juara1: "Siti Rahmawati",
    },
    {
      id: 3,
      tanggal: "24 Nov 2026",
      judul: "Latihan Eksponen & Bentuk Akar",
      kelas: "XI IPA 1",
      peserta: 30,
      rataRata: 78,
      juara1: "Budi Santoso",
    },
    {
      id: 4,
      tanggal: "19 Nov 2026",
      judul: "Tantangan Cepat Trigonometri",
      kelas: "XI IPS 2",
      peserta: 28,
      rataRata: 74,
      juara1: "Nadia Putri",
    },
  ];

  const dataTersaring =
    filterKelas === "Semua Kelas"
      ? riwayatSesi
      : riwayatSesi.filter((item) => item.kelas === filterKelas);

  const handleExportCSV = () => {
    const header = "Tanggal,Judul Sesi,Kelas,Jumlah Peserta,Rata-rata Nilai,Juara 1\n";
    const rows = dataTersaring
      .map(
        (r) =>
          `"${r.tanggal}","${r.judul}","${r.kelas}",${r.peserta},${r.rataRata},"${r.juara1}"`
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "laporan-asalink-arena.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan & Analisis</h1>
          <p className="text-sm text-slate-500 mt-1">
            Rekap hasil evaluasi sesi game Smartboard dan perkembangan nilai siswa
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Filter Kelas */}
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="bg-transparent focus:outline-none text-slate-700 font-medium cursor-pointer"
            >
              <option value="Semua Kelas">Semua Kelas</option>
              <option value="XI IPA 1">XI IPA 1</option>
              <option value="XI IPA 2">XI IPA 2</option>
              <option value="XI IPS 2">XI IPS 2</option>
            </select>
          </div>

          {/* Tombol Unduh CSV */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh Rekap
          </button>
        </div>
      </div>

      {/* 4 Kartu Ringkasan Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statistik.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
                  {item.nilai}
                </h3>
                <span className="inline-block text-[11px] text-slate-400 mt-1">
                  {item.keterangan}
                </span>
              </div>
              <div className={`p-2.5 rounded-xl ${item.warna}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grafik Batang Rata-rata Nilai per Bab */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
            <h2 className="text-lg font-semibold text-slate-800">
              Rata-rata Nilai per Materi / Bab
            </h2>
          </div>
          <span className="text-xs text-slate-400">Skala 0 – 100</span>
        </div>

        <div className="grid grid-cols-5 gap-3 sm:gap-6 items-end h-52 pt-6 px-2 border-b border-slate-200">
          {dataGrafik.map((bar, index) => (
            <div key={index} className="flex flex-col items-center h-full justify-end">
              <span className="text-xs font-bold text-slate-700 mb-2">
                {bar.nilai}
              </span>
              <div
                style={{ height: `${bar.nilai}%` }}
                className={`w-full max-w-[48px] rounded-t-xl ${bar.warna} transition-all duration-500 hover:opacity-85`}
              ></div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-3 sm:gap-6 pt-3 px-2 text-center">
          {dataGrafik.map((bar, index) => (
            <p
              key={index}
              className="text-[11px] sm:text-xs font-medium text-slate-600 leading-tight"
            >
              {bar.label}
            </p>
          ))}
        </div>
      </div>

      {/* Tabel Riwayat Sesi Game */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-400"></span>
          <h2 className="text-lg font-semibold text-slate-800">
            Riwayat Sesi Game Selesai
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-6 font-semibold">Tanggal</th>
                <th className="py-3.5 px-6 font-semibold">Judul Sesi</th>
                <th className="py-3.5 px-6 font-semibold">Kelas</th>
                <th className="py-3.5 px-6 font-semibold">Peserta</th>
                <th className="py-3.5 px-6 font-semibold">Rata-rata</th>
                <th className="py-3.5 px-6 font-semibold">Peringkat 1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {dataTersaring.map((sesi) => (
                <tr key={sesi.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {sesi.tanggal}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-semibold text-slate-800">
                    {sesi.judul}
                  </td>
                  <td className="py-4 px-6">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                      {sesi.kelas}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-slate-600">{sesi.peserta} siswa</td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        sesi.rataRata >= 80
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {sesi.rataRata}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-slate-700">
                    🏆 {sesi.juara1}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}