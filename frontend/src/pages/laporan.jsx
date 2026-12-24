import React from "react";
import { BarChart3, BookOpen, GraduationCap, Users } from "lucide-react";

export default function Laporan({
  questions = [],
  classes = [],
  students = [],
}) {
  const reviewedQuestions = questions.filter((question) => question.reviewed);
  const classRows = classes.map((item) => ({
    ...item,
    studentCount: students.filter((student) => student.kelasId === item.id)
      .length,
  }));

  const summaries = [
    {
      label: "Total kelas",
      value: classes.length,
      icon: GraduationCap,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Total siswa",
      value: students.length,
      icon: Users,
      color: "text-cyan-700 bg-cyan-50",
    },
    {
      label: "Total soal",
      value: questions.length,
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

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
        <h2 className="font-bold text-amber-900">Hasil permainan</h2>
        <p className="mt-1 text-sm leading-6 text-amber-800">
          Hasil dan skor permainan belum tersedia karena aplikasi saat ini belum
          menyimpan riwayat sesi atau nilai pemain.
        </p>
      </section>
    </div>
  );
}
