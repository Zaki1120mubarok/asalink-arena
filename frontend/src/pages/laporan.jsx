import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Download,
  GraduationCap,
  Pencil,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { gameApi } from "../lib/gameApi";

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
  const [daftarSesi, setDaftarSesi] = useState([]);
  const [editDraft, setEditDraft] = useState(null);
  const [laporanActionError, setLaporanActionError] = useState("");

  useEffect(() => {
    let active = true;
    const muatLaporan = async () => {
      try {
        const [data, sessions] = await Promise.all([
          gameApi("/laporan"),
          gameApi("/sesi/game"),
        ]);
        if (active) {
          setLaporanGame(data);
          setDaftarSesi(sessions);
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

  const activeQuestions = questions;
  const activeClasses = classes;
  const activeStudents = students;
  const reviewedQuestions = activeQuestions.filter(
    (question) => question.reviewed
  );
  const classRows = activeClasses.map((item) => ({
    ...item,
    studentCount: activeStudents.filter((student) => student.kelasId === item.id)
      .length,
  }));
  const groupedResults = useMemo(() => {
    const grouped = classRows.map((kelas) => ({
      ...kelas,
      results: laporanGame.hasil.filter(
        (item) => String(item.kelasId) === String(kelas.id)
      ),
      pendingSessions: daftarSesi.filter(
        (item) =>
          String(item.kelasId) === String(kelas.id) &&
          item.status === "menunggu"
      ),
    }));
    const assignedClassIds = new Set(grouped.map((kelas) => String(kelas.id)));
    const otherResults = laporanGame.hasil.filter(
      (item) => !item.kelasId || !assignedClassIds.has(String(item.kelasId))
    );
    const otherSessions = daftarSesi.filter(
      (item) => !item.kelasId || !assignedClassIds.has(String(item.kelasId))
    );
    if (otherResults.length || otherSessions.length) {
      grouped.push({
        id: "lainnya",
        nama: "Kelas lain",
        jenjang: "",
        tahunAjaran: "",
        studentCount: 0,
        results: otherResults,
        pendingSessions: otherSessions.filter(
          (item) => item.status === "menunggu"
        ),
      });
    }
    return grouped;
  }, [classRows, daftarSesi, laporanGame.hasil]);

  const muatLaporan = async () => {
    try {
      const [data, sessions] = await Promise.all([
        gameApi("/laporan"),
        gameApi("/sesi/game"),
      ]);
      setLaporanGame(data);
      setDaftarSesi(sessions);
      setLaporanError("");
    } catch (error) {
      setLaporanError(error.message);
    }
  };

  const openReportEdit = (item) => {
    setLaporanActionError("");
    setEditDraft({
      id: item.id,
      namaPeserta: item.namaPeserta,
      nis: item.nis || "",
      skor: String(item.skor),
      jumlahBenar: String(item.jumlahBenar),
      jumlahSalah: String(item.jumlahSalah),
    });
  };

  const saveReportEdit = async (event) => {
    event.preventDefault();
    if (!editDraft) return;
    setLaporanActionError("");
    try {
      await gameApi(`/laporan/${encodeURIComponent(editDraft.id)}`, {
        method: "PUT",
        body: {
          namaPeserta: editDraft.namaPeserta,
          nis: editDraft.nis,
          skor: Number(editDraft.skor),
          jumlahBenar: Number(editDraft.jumlahBenar),
          jumlahSalah: Number(editDraft.jumlahSalah),
        },
      });
      setEditDraft(null);
      await muatLaporan();
    } catch (error) {
      setLaporanActionError(error.message);
    }
  };

  const deleteReport = async (item) => {
    if (!window.confirm(`Hapus hasil permainan ${item.namaPeserta}?`)) return;
    setLaporanActionError("");
    try {
      await gameApi(`/laporan/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      setEditDraft((current) => (current?.id === item.id ? null : current));
      await muatLaporan();
    } catch (error) {
      setLaporanActionError(error.message);
    }
  };

  const downloadClassReport = async (kelas) => {
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();
      const margin = 16;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const contentWidth = pageWidth - margin * 2;
      let y = margin;
      const addText = (value, { size = 10, bold = false, gap = 2 } = {}) => {
        pdf.setFont("helvetica", bold ? "bold" : "normal");
        pdf.setFontSize(size);
        const lines = pdf.splitTextToSize(String(value ?? ""), contentWidth);
        const lineHeight = size * 0.48;
        if (y + lines.length * lineHeight > pageHeight - margin) {
          pdf.addPage();
          y = margin;
        }
        pdf.text(lines, margin, y);
        y += lines.length * lineHeight + gap;
      };

      const roster = activeStudents.filter(
        (student) => String(student.kelasId) === String(kelas.id)
      );
      addText("LAPORAN KELAS", { size: 18, bold: true, gap: 5 });
      addText(kelas.nama, { size: 14, bold: true });
      addText(
        `${kelas.jenjang || "-"} | ${kelas.tahunAjaran || "-"} | Dibuat ${new Date().toLocaleDateString("id-ID")}`,
        { gap: 6 }
      );
      addText(`Jumlah siswa terdaftar: ${roster.length}`, { bold: true });

      addText("HASIL GAME", { size: 13, bold: true, gap: 4 });
      if (kelas.results.length) {
        kelas.results.forEach((result, index) => {
          addText(
            `${index + 1}. ${result.namaPeserta} | NIS ${result.nis || "-"} | ${result.namaSesi} | Benar ${result.jumlahBenar} | Salah ${result.jumlahSalah} | Poin ${result.skor}`
          );
        });
      } else {
        addText("Belum ada hasil game yang selesai.");
      }

      addText("SESI BELUM DIMAINKAN", { size: 13, bold: true, gap: 4 });
      if (kelas.pendingSessions.length) {
        kelas.pendingSessions.forEach((session, index) => {
          addText(
            `${index + 1}. ${session.nama} | ${session.mode} | Kode ${session.kode} | ${session.jumlahSoal} soal`
          );
        });
      } else {
        addText("Tidak ada sesi yang menunggu untuk kelas ini.");
      }

      addText("DAFTAR SISWA", { size: 13, bold: true, gap: 4 });
      if (roster.length) {
        roster.forEach((student, index) => {
          addText(
            `${index + 1}. ${student.nama} | NIS ${student.nis || "-"}`
          );
        });
      } else {
        addText("Belum ada siswa terdaftar di kelas ini.");
      }

      pdf.save(
        `laporan-${kelas.nama.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`
      );
    } catch (error) {
      setLaporanActionError(error.message);
    }
  };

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

        {groupedResults.length ? (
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-amber-900">
              <Trophy className="h-5 w-5" />
              Hasil permainan per kelas
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Nama, NIS, skor, jawaban benar, dan jawaban salah siswa.
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700">
              {laporanGame.totalSesi} sesi
            </span>
            <span className="rounded-full bg-amber-50 px-3 py-1.5 font-bold text-amber-700">
              {daftarSesi.filter((item) => item.status === "menunggu").length} belum dimainkan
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
        ) : laporanActionError ? (
          <p role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
            {laporanActionError}
          </p>
        ) : null}

        {classRows.length ? (
          groupedResults.map((kelas) => (
            <section
              key={kelas.id}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{kelas.nama}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {kelas.jenjang || "Jenjang belum ditentukan"}
                    {kelas.tahunAjaran ? ` • ${kelas.tahunAjaran}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                    {kelas.results.length} hasil selesai
                  </span>
                  <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
                    {kelas.pendingSessions.length} sesi belum dimainkan
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadClassReport(kelas)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh laporan
                  </button>
                </div>
              </div>

              {kelas.results.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="px-3 py-3 font-semibold">Nama siswa</th>
                        <th className="px-3 py-3 font-semibold">NIS</th>
                        <th className="px-3 py-3 font-semibold">Sesi</th>
                        <th className="px-3 py-3 text-center font-semibold">Benar</th>
                        <th className="px-3 py-3 text-center font-semibold">Salah</th>
                        <th className="px-3 py-3 text-right font-semibold">Poin</th>
                        <th className="px-3 py-3 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kelas.results.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="px-3 py-3 font-semibold text-slate-800">
                            {item.namaPeserta}
                          </td>
                          <td className="px-3 py-3 text-slate-600">{item.nis || "—"}</td>
                          <td className="px-3 py-3 text-slate-600">
                            {item.namaSesi}
                            <span className="block text-xs text-slate-400">
                              {item.kodeSesi}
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
                          <td className="px-3 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openReportEdit(item)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteReport(item)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-500">
                  Belum ada siswa yang menyelesaikan game di kelas ini.
                </p>
              )}

              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                <h4 className="font-bold text-amber-900">
                  Sesi belum dimainkan
                </h4>
                {kelas.pendingSessions.length ? (
                  <ul className="mt-2 divide-y divide-amber-100">
                    {kelas.pendingSessions.map((session) => (
                      <li
                        key={session.kode}
                        className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                      >
                        <span className="font-semibold text-slate-800">
                          {session.nama}
                        </span>
                        <span className="text-xs text-slate-600">
                          {session.mode} • {session.jumlahSoal} soal • Kode {session.kode}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-slate-600">
                    Tidak ada sesi yang menunggu di kelas ini.
                  </p>
                )}
              </div>

              {editDraft && kelas.results.some((item) => item.id === editDraft.id) && (
                <form
                  onSubmit={saveReportEdit}
                  className="mt-4 grid gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 md:grid-cols-6"
                >
                  <label className="text-xs font-semibold text-slate-600 md:col-span-2">
                    Nama siswa
                    <input
                      value={editDraft.namaPeserta}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          namaPeserta: event.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                      required
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    NIS
                    <input
                      value={editDraft.nis}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          nis: event.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    Poin
                    <input
                      type="number"
                      min="0"
                      value={editDraft.skor}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          skor: event.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    Benar
                    <input
                      type="number"
                      min="0"
                      value={editDraft.jumlahBenar}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          jumlahBenar: event.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    Salah
                    <input
                      type="number"
                      min="0"
                      value={editDraft.jumlahSalah}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          jumlahSalah: event.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                    />
                  </label>
                  <div className="flex items-end justify-end gap-2 md:col-span-6">
                    <button
                      type="button"
                      onClick={() => setEditDraft(null)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600"
                    >
                      <X className="h-4 w-4" />
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-bold text-white"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              )}
            </section>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Belum ada kelas untuk direkap.
          </p>
        )}

      </section>
    </div>
  );
}
