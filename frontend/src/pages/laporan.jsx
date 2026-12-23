import React, { useEffect, useState } from "react";
import { BarChart3, BookOpen, GraduationCap, Users, Trophy } from "lucide-react";
import { gameApi } from "../lib/gameApi";

const STORAGE_CLASSES_KEY = "asalink_arena_classes";
const STORAGE_STUDENTS_KEY = "asalink_arena_students";
const STORAGE_QUESTION_KEY = "asalink_arena_question_bank";

function loadArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export default function Laporan({
  questions = [],
  classes = [],
  students = [],
}) {
  const [laporanGame, setLaporanGame] = useState({
    totalSesi: 0,
    totalPeserta: 0,
    totalSoalTerlaksana: 0,
    hasil: [],
  });
  const [laporanError, setLaporanError] = useState("");

  useEffect(() => {
    let active = true;
    const muatLaporan = async () => {
      try {
        const data = await gameApi("/laporan");
        if (active) {
          setLaporanGame(data);
          setLaporanError("");
        }
      } catch (error) {
        if (active) setLaporanError(error.message);
      }
    };
    muatLaporan();
    const timer = window.setInterval(muatLaporan, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const activeQuestions =
    questions.length ? questions : loadArray(STORAGE_QUESTION_KEY);
  const activeClasses = classes.length ? classes : loadArray(STORAGE_CLASSES_KEY);
  const activeStudents =
    students.length ? students : loadArray(STORAGE_STUDENTS_KEY);
  const reviewedQuestions = activeQuestions.filter(
    (question) => question.reviewed
  );
  const classRows = activeClasses.map((item) => ({
    ...item,
    studentCount: activeStudents.filter((student) => student.kelasId === item.id)
      .length,
  }));

  const summaries = [
    {
      label: "Total kelas",
      value: activeClasses.length,
      icon: GraduationCap,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Total siswa",
      value: activeStudents.length,
      icon: Users,
      color: "text-cyan-700 bg-cyan-50",
    },
    {
      label: "Total soal",
      value: activeQuestions.length,
      icon: BookOpen,
      color: "text-violet-600 bg-violet-50",
    },
    {
      label: "Soal tervalidasi",
      value: reviewedQuestions.length,
      icon: BarChart3,
      color: "text-emerald-700 bg-emerald-50",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 text-slate-900">
      <header>
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">
          <BarChart3 className="h-4 w-4" />
          Ringkasan data
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Laporan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Ringkasan kelas, siswa, dan bank soal yang tersedia saat ini.
        </p>
      </header>

      <section
        aria-label="Ringkasan jumlah data"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaries.map(({ label, value, icon: Icon, color }) => (
          <article
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}
              >
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold">{value}</p>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="font-bold">Rekap siswa per kelas</h2>
          <p className="mt-1 text-sm text-slate-500">
            Jumlah siswa yang terdaftar pada setiap kelas.
          </p>
        </div>

        {classRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="px-3 py-3 font-semibold">Nama kelas</th>
                  <th className="px-3 py-3 font-semibold">Jenjang</th>
                  <th className="px-3 py-3 font-semibold">Tahun ajaran</th>
                  <th className="px-3 py-3 text-right font-semibold">Siswa</th>
                </tr>
              </thead>
              <tbody>
                {classRows.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-3 py-3 font-semibold text-slate-800">
                      {item.nama}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {item.jenjang || "—"}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {item.tahunAjaran || "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-700">
                      {item.studentCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Belum ada kelas untuk direkap. Tambahkan kelas di menu Kelas &amp;
            siswa.
          </p>
        )}
      </section>

      <section className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-amber-900">
              <Trophy className="h-5 w-5" />
              Hasil permainan
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Nilai otomatis diperbarui setelah siswa menyelesaikan seluruh soal.
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700">
              {laporanGame.totalSesi} sesi
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700">
              {laporanGame.totalPeserta} peserta selesai
            </span>
          </div>
        </div>

        {laporanError ? (
          <p role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
            {laporanError}
          </p>
        ) : laporanGame.hasil.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="px-3 py-3 font-semibold">Nama siswa</th>
                  <th className="px-3 py-3 font-semibold">NIS</th>
                  <th className="px-3 py-3 font-semibold">Kelas / sesi</th>
                  <th className="px-3 py-3 text-center font-semibold">Benar</th>
                  <th className="px-3 py-3 text-center font-semibold">Salah</th>
                  <th className="px-3 py-3 text-right font-semibold">Skor</th>
                </tr>
              </thead>
              <tbody>
                {laporanGame.hasil.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-3 py-3 font-semibold text-slate-800">
                      {item.namaPeserta}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{item.nis}</td>
                    <td className="px-3 py-3 text-slate-600">
                      {item.kelasNama || "—"}
                      <span className="block text-xs text-slate-400">
                        {item.namaSesi} • {item.kodeSesi}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-emerald-700">
                      {item.jumlahBenar}
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-rose-600">
                      {item.jumlahSalah}
                    </td>
                    <td className="px-3 py-3 text-right text-lg font-black text-indigo-700">
                      {item.skor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Belum ada hasil permainan. Hasil akan muncul otomatis setelah siswa
            menyelesaikan soal.
          </p>
        )}
      </section>
    </div>
  );
}
