import React, { useEffect, useMemo, useState } from "react";
import { DoorOpen, Download, Pencil, Play, Trash2, X } from "lucide-react";
import { gameApi } from "../lib/gameApi";
import { buildCrossword } from "../lib/crossword";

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

function getModeLabel(mode) {
  if (mode === "essay") return "Esai";
  if (mode === "crossword") return "Teka-teki silang (TTS)";
  if (mode === "spinning") return "Spinning soal";
  if (mode === "territory-grid") return "Pilihan ganda • Territory Grid";
  return "Pilihan ganda • Speed Clash";
}

export default function GameModeMenu({
  onSelectMode,
  onOpenSession,
  questions = [],
  classes = [],
  subjects = [],
}) {
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState("");
  const [editSession, setEditSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSessions = async () => {
    try {
      const data = await gameApi("/sesi/game");
      setSessions(data);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await gameApi("/sesi/game");
        if (active) setSessions(data);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const timer = window.setInterval(load, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const belumDimainkan = sessions.filter(
    (item) => item.status === "menunggu"
  ).length;
  const sudahDimainkan = sessions.filter(
    (item) => item.status === "selesai"
  ).length;

  const openEdit = async (item) => {
    try {
      setError("");
      const detail = await gameApi(`/sesi/game/${item.kode}/detail`);
      const sourceQuestions = Array.isArray(detail.soal) ? detail.soal : [];
      const originalMapel = sourceQuestions[0]?.mapel ?? item.mapel ?? "";
      const originalBab = sourceQuestions[0]?.bab ?? item.bab ?? "";
      const originalKelasId = String(detail.kelasId ?? item.kelasId);
      setEditSession({
        kode: item.kode,
        nama: detail.nama ?? item.nama,
        status: item.status,
        kelasId: originalKelasId,
        originalKelasId,
        mapel: originalMapel,
        originalMapel,
        bab: originalBab,
        originalBab,
        sourceQuestions,
        durasi: String(detail.durasi ?? item.durasi),
        mode: detail.mode ?? item.mode,
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const editMapelOptions = useMemo(
    () =>
      editSession
        ? [
            ...new Set(
              [
                ...questions
                  .filter(
                    (question) =>
                      String(question.kelasId) === String(editSession.kelasId)
                  )
                  .map((question) => question.mapel),
                ...subjects
                  .filter(
                    (subject) =>
                      String(subject.kelasId) === String(editSession.kelasId)
                  )
                  .map((subject) => subject.nama),
                ...(String(editSession.kelasId) === editSession.originalKelasId
                  ? editSession.sourceQuestions.map((question) => question.mapel)
                  : []),
                classes.find(
                  (kelas) =>
                    String(kelas.id) === String(editSession.kelasId)
                )?.mapel,
                editSession.mapel,
              ].filter((subject) => subject && subject !== "Umum")
            ),
          ].sort((a, b) => a.localeCompare(b, "id"))
        : [],
    [classes, editSession, questions, subjects]
  );

  const editBabOptions = useMemo(
    () =>
      editSession
        ? [
            ...new Set(
              questions
                .filter(
                  (question) =>
                    String(question.kelasId) === String(editSession.kelasId) &&
                    question.mapel === editSession.mapel
                )
                .map((question) => question.bab)
                .concat(
                  String(editSession.kelasId) === editSession.originalKelasId &&
                    editSession.mapel === editSession.originalMapel
                    ? editSession.sourceQuestions.map((question) => question.bab)
                    : [],
                  editSession.bab || []
                )
                .filter(Boolean)
            ),
          ].sort((a, b) => a.localeCompare(b, "id"))
        : [],
    [editSession, questions]
  );

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editSession) return;
    if (!editSession.mapel || !editSession.bab) {
      setError("Pilih mata pelajaran dan bab sebelum menyimpan sesi.");
      return;
    }
    try {
      let selectedQuestions = questions
        .filter(
          (question) =>
            String(question.kelasId) === String(editSession.kelasId) &&
            question.mapel === editSession.mapel &&
            question.bab === editSession.bab &&
            (["essay", "crossword", "spinning"].includes(editSession.mode)
              ? ["esai", "essay"].includes(
                  String(question.tipe ?? "").toLocaleLowerCase()
                )
              : !["esai", "essay"].includes(
                  String(question.tipe ?? "").toLocaleLowerCase()
                ))
        )
        .slice(0, 20);
      if (
        !selectedQuestions.length &&
        String(editSession.kelasId) === editSession.originalKelasId &&
        editSession.mapel === editSession.originalMapel &&
        editSession.bab === editSession.originalBab
      ) {
        selectedQuestions = editSession.sourceQuestions;
      }
      if (!selectedQuestions.length) {
        throw new Error(
          "Tidak ada soal yang sesuai dengan kelas, mata pelajaran, bab, dan mode sesi."
        );
      }
      const isEssayMode = ["essay", "crossword", "spinning"].includes(
        editSession.mode
      );
      const sessionQuestions = selectedQuestions.map((question) => ({
        teks: question.teks,
        mapel: question.mapel,
        bab: question.bab,
        opsi: question.opsi,
        tipe: isEssayMode ? "essay" : "choice",
        jawabanEsai: question.jawabanEsai,
        jawabanTts: question.jawabanTts,
        kunci: question.kunci,
        pembahasan: question.pembahasan,
      }));
      const crossword = editSession.mode === "crossword"
        ? buildCrossword(
            selectedQuestions.map((question) => ({
              ...question,
              tipe: "essay",
            }))
          )
        : null;
      if (crossword && crossword.unplaced.length) {
        throw new Error(
          "Soal dari bab ini tidak semuanya dapat disusun menjadi teka-teki silang."
        );
      }
      await gameApi(`/sesi/game/${editSession.kode}`, {
        method: "PUT",
        body: {
          nama: editSession.nama,
          kelasId: Number(editSession.kelasId),
          durasi: Number(editSession.durasi),
          mode: editSession.mode,
          soal: sessionQuestions,
          crossword: crossword
            ? {
                rows: crossword.rows,
                columns: crossword.columns,
                entries: crossword.entries.map((entry) => ({
                  nomor: entry.nomor,
                  row: entry.row,
                  column: entry.column,
                  direction: entry.direction,
                  answerLength: entry.answer.length,
                })),
                cells: crossword.cells.map(({ row, column, number }) => ({
                  row,
                  column,
                  number,
                })),
              }
            : null,
          resetForReplay: editSession.status === "selesai",
        },
      });
      setEditSession(null);
      setError("");
      await loadSessions();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const downloadSession = async (item) => {
    try {
      const detail = await gameApi(`/sesi/game/${item.kode}/detail`);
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

      addText("LAPORAN SESI GAME", { size: 18, bold: true, gap: 5 });
      addText(`Nama sesi: ${detail.nama}`, { size: 12, bold: true });
      addText(`Kode: ${detail.kode}  |  Status: ${detail.status}`);
      addText(`Kelas: ${detail.kelasNama}`);
      addText(`Mode: ${detail.mode}  |  Durasi: ${detail.durasi} detik per soal`);
      addText(`Jumlah soal: ${detail.soal?.length ?? 0}`);
      addText(
        `Mata pelajaran: ${detail.soal?.[0]?.mapel || "-"}  |  Bab: ${
          detail.soal?.[0]?.bab || "-"
        }`,
        { gap: 6 }
      );
      addText("DAFTAR SOAL", { size: 13, bold: true, gap: 4 });
      (detail.soal ?? []).forEach((question, index) => {
        addText(`${index + 1}. ${question.teks}`, { bold: true });
        Object.entries(question.opsi ?? {}).forEach(([key, option]) => {
          addText(`   ${key}. ${option}`);
        });
        if (question.jawabanEsai) {
          addText(`Jawaban acuan: ${question.jawabanEsai}`);
        } else if (question.kunci) {
          addText(
            `Kunci jawaban: ${
              question.opsi?.[question.kunci] ?? question.kunci
            }`
          );
        }
        if (question.pembahasan) {
          addText(`Pembahasan: ${question.pembahasan}`);
        }
        y += 2;
      });

      const players = Array.isArray(detail.peserta) ? detail.peserta : [];
      addText("HASIL PESERTA", { size: 13, bold: true, gap: 4 });
      if (!players.length) {
        addText("Belum ada peserta pada sesi ini.");
      } else {
        players.forEach((player, index) => {
          const correct = (player.jawaban ?? []).filter(
            (answer) => answer.benar
          ).length;
          addText(
            `${index + 1}. ${player.nama} | NIS ${player.nis} | Poin ${
              player.skor
            } | Benar ${correct} | Salah ${
              (player.jawaban ?? []).length - correct
            }`
          );
        });
      }

      pdf.save(
        `sesi-${item.kode}-${item.nama
          .toLocaleLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}.pdf`
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const replaySession = async (item) => {
    try {
      const replay = await gameApi(`/sesi/game/${item.kode}/restart`, { method: "POST" });
      await loadSessions();
      const modePage =
        item.mode === "essay"
          ? "game-esai"
          : item.mode === "crossword"
            ? "game-tts"
            : item.mode === "spinning"
              ? "game-spinning"
              : "game-pilihan-ganda";
      onOpenSession?.({
        page: modePage,
        mode: item.mode === "pilihan-ganda"
          ? "speed-clash"
          : item.mode,
        replayCode: replay.kode,
        replayHostToken: replay.hostToken,
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const enterSession = async (item) => {
    try {
      const host = await gameApi(`/sesi/game/${item.kode}/host`);
      const modePage =
        item.mode === "essay"
          ? "game-esai"
          : item.mode === "crossword"
            ? "game-tts"
            : item.mode === "spinning"
              ? "game-spinning"
              : "game-pilihan-ganda";
      onOpenSession?.({
        page: modePage,
        mode: item.mode,
        replayCode: item.kode,
        replayHostToken: host.hostToken,
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deleteSession = async (item) => {
    if (!window.confirm(`Hapus sesi game "${item.nama}"?`)) return;
    try {
      await gameApi(`/sesi/game/${item.kode}`, { method: "DELETE" });
      await loadSessions();
    } catch (requestError) {
      setError(requestError.message);
    }
  };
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

      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Daftar sesi game</h2>
            <p className="mt-1 text-sm text-slate-500">
              Sesi yang sudah dimulai dan sesi yang belum dimainkan.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
              {belumDimainkan} belum dimulai
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
              {sudahDimainkan} sudah dimainkan
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
            Memuat daftar sesi...
          </p>
        ) : sessions.length ? (
          <div className="space-y-3">
            {sessions.map((item) => {
              const canManage =
                item.status === "menunggu" || item.status === "selesai";
              return (
                <article
                  key={item.kode}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">{item.nama}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.kelasNama} • Kode {item.kode} • {item.jumlahSoal} soal • {item.jumlahPeserta} peserta
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                      <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800">
                        {getModeLabel(item.mode)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          item.status === "selesai"
                            ? "bg-emerald-100 text-emerald-700"
                            : item.status === "berlangsung"
                              ? "bg-indigo-100 text-indigo-700"
                              : item.status === "hitung-mundur"
                                ? "bg-sky-100 text-sky-700"
                                : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.status === "selesai"
                          ? "Sudah dimainkan"
                          : item.status === "berlangsung"
                            ? "Sedang dimainkan"
                            : item.status === "hitung-mundur"
                              ? "Hitung mundur"
                              : "Belum dimulai"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    {item.status !== "selesai" && (
                      <button
                        type="button"
                        onClick={() => enterSession(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <DoorOpen className="h-3.5 w-3.5" />
                        {item.status === "menunggu" ? "Masuk sesi" : "Buka sesi"}
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadSession(item)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                    Unduh PDF
                    </button>
                    {item.status === "selesai" && (
                      <button
                        type="button"
                        onClick={() => replaySession(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Mainkan lagi
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => deleteSession(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Belum ada sesi game yang dibuat.
          </p>
        )}

        {editSession && (
          <form
            onSubmit={saveEdit}
            className="grid gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 md:grid-cols-2"
          >
            <label className="text-xs font-semibold text-slate-600">
              Nama sesi
              <input
                value={editSession.nama}
                onChange={(event) =>
                  setEditSession((current) => ({ ...current, nama: event.target.value }))
                }
                maxLength={120}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                required
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Kelas
              <select
                value={editSession.kelasId}
                onChange={(event) =>
                  setEditSession((current) => ({
                    ...current,
                    kelasId: event.target.value,
                    mapel: "",
                    bab: "",
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                {classes.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>
                    {kelas.nama}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Mata pelajaran
              <select
                value={editSession.mapel}
                disabled={!editMapelOptions.length}
                onChange={(event) =>
                  setEditSession((current) => ({
                    ...current,
                    mapel: event.target.value,
                    bab: "",
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="">Pilih mata pelajaran</option>
                {editMapelOptions.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Bab
              <select
                value={editSession.bab}
                disabled={!editBabOptions.length}
                onChange={(event) =>
                  setEditSession((current) => ({ ...current, bab: event.target.value }))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="">Pilih bab</option>
                {editBabOptions.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Durasi soal
              <input
                type="number"
                min="1"
                max="3600"
                value={editSession.durasi}
                onChange={(event) =>
                  setEditSession((current) => ({ ...current, durasi: event.target.value }))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              />
            </label>
            <div className="flex items-end justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditSession(null)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600"
              >
                <X className="h-4 w-4" />
                Batal
              </button>
              <button
                type="submit"
                className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-bold text-white"
              >
                Simpan &amp; siapkan
              </button>
            </div>
          </form>
        )}
      </section>
    </section>
  );
}
