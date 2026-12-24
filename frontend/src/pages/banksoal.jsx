import React, { useMemo, useState } from "react";
import { BookOpen, Pencil, Plus, Search } from "lucide-react";
import { getStoredClasses, getSubjectsForClass } from "../data/kelasMapel";

function getQuestionType(question) {
  const type = String(question.tipe ?? "").trim().toLocaleLowerCase();
  return ["esai", "essay"].includes(type) ? "esai" : "pilihan-ganda";
}

export default function BankSoal({
  questions,
  classes: suppliedClasses,
  subjects = [],
  isLoading = false,
  onNavigateTambah,
  onNavigateEdit,
  initialFilters = {},
}) {
  const [search, setSearch] = useState("");
  const [selectedKelasId, setSelectedKelasId] = useState(initialFilters.kelasId ?? "");
  const [selectedMapel, setSelectedMapel] = useState(initialFilters.mapel ?? "");
  const [selectedBab, setSelectedBab] = useState(initialFilters.bab ?? "");
  const [selectedType, setSelectedType] = useState("semua");
  const classes = Array.isArray(suppliedClasses)
    ? suppliedClasses
    : getStoredClasses();

  const mapelOptions = useMemo(
    () => {
      const classSubjects = selectedKelasId
        ? getSubjectsForClass(selectedKelasId, classes, subjects, questions)
        : classes.flatMap((kelas) =>
            getSubjectsForClass(kelas.id, classes, subjects, questions)
          );
      const questionSubjects = questions
        .filter(
          (question) =>
            !selectedKelasId ||
            String(question.kelasId ?? classes[0]?.id) === String(selectedKelasId)
        )
        .map((question) => question.mapel);
      return [...new Set([...classSubjects, ...questionSubjects].filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "id"));
    },
    [classes, questions, selectedKelasId, subjects]
  );

  const babOptions = useMemo(
    () =>
      [
        ...new Set(
          questions
            .filter(
              (question) =>
                (!selectedKelasId ||
                  String(question.kelasId ?? classes[0]?.id) ===
                    String(selectedKelasId)) &&
                (!selectedMapel || question.mapel === selectedMapel)
            )
            .map((question) => question.bab)
            .filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b, "id")),
    [classes, questions, selectedKelasId, selectedMapel]
  );

  const filteredQuestions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("id");
    return questions.filter((question) => {
      const matchesKelas =
        !selectedKelasId ||
        String(question.kelasId ?? classes[0]?.id) === String(selectedKelasId);
      const matchesMapel = !selectedMapel || question.mapel === selectedMapel;
      const matchesBab = !selectedBab || question.bab === selectedBab;
      const searchableText = [
        question.teks,
        question.mapel,
        question.bab,
        question.bloom,
        classes.find((kelas) => String(kelas.id) === String(question.kelasId))?.nama,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("id");
      return (
        matchesKelas &&
        matchesMapel &&
        matchesBab &&
        searchableText.includes(normalizedSearch)
      );
    });
  }, [classes, questions, search, selectedBab, selectedKelasId, selectedMapel]);
  const visibleQuestions = useMemo(
    () =>
      selectedType === "semua"
        ? filteredQuestions
        : filteredQuestions.filter(
            (question) => getQuestionType(question) === selectedType
          ),
    [filteredQuestions, selectedType]
  );
  const questionCounts = useMemo(
    () => ({
      semua: filteredQuestions.length,
      "pilihan-ganda": filteredQuestions.filter(
        (question) => getQuestionType(question) === "pilihan-ganda"
      ).length,
      esai: filteredQuestions.filter(
        (question) => getQuestionType(question) === "esai"
      ).length,
    }),
    [filteredQuestions]
  );

  const handleNavigateTambah = () => {
    onNavigateTambah({
      kelasId: selectedKelasId,
      mapel: selectedMapel,
      tipe: selectedType === "esai" ? "Esai" : "Pilihan ganda",
    });
  };

  const handleNavigateEdit = (question) => {
    onNavigateEdit(question, {
      kelasId: selectedKelasId,
      mapel: selectedMapel,
      bab: selectedBab,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-arena-blue">
            <BookOpen className="h-4 w-4" />
            Kumpulan seluruh soal
          </div>
          <h1 className="text-2xl font-extrabold text-arena-black sm:text-3xl">
            Bank Soal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Semua soal yang ditambahkan guru tersimpan dan terkumpul di sini.
          </p>
        </div>
        <button
          type="button"
          onClick={handleNavigateTambah}
          className="inline-flex items-center gap-2 rounded-xl bg-arena-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-arena-purple"
        >
          <Plus className="h-4 w-4" />
          Tambah soal
        </button>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-700">
            Menampilkan {visibleQuestions.length} dari {filteredQuestions.length} soal
          </p>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <label className="relative min-w-0 flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari soal, bab, atau kelas"
                aria-label="Cari soal"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
              />
            </label>
            <select
              value={selectedKelasId}
              onChange={(event) => {
                setSelectedKelasId(event.target.value);
                setSelectedMapel("");
                setSelectedBab("");
              }}
              aria-label="Filter kelas"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
            >
              <option value="">Semua kelas</option>
              {classes.map((kelas) => (
                <option key={kelas.id} value={kelas.id}>
                  {kelas.nama}
                </option>
              ))}
            </select>
            <select
              value={selectedMapel}
              onChange={(event) => {
                setSelectedMapel(event.target.value);
                setSelectedBab("");
              }}
              aria-label="Filter mata pelajaran"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
            >
              <option value="">Semua mata pelajaran</option>
              {mapelOptions.map((mapel) => (
                <option key={mapel} value={mapel}>
                  {mapel}
                </option>
              ))}
            </select>
            <select
              value={selectedBab}
              onChange={(event) => setSelectedBab(event.target.value)}
              aria-label="Filter bab"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
            >
              <option value="">Semua bab</option>
              {babOptions.map((bab) => (
                <option key={bab} value={bab}>
                  {bab}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Jenis soal">
          {[
            ["semua", "Semua"],
            ["pilihan-ganda", "Pilihan ganda"],
            ["esai", "Esai"],
          ].map(([type, label]) => (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={selectedType === type}
              onClick={() => setSelectedType(type)}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                selectedType === type
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50"
              }`}
            >
              {label} ({questionCounts[type]})
            </button>
          ))}
        </div>

        {isLoading ? (
          <p role="status" className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Memuat bank soal dari database...
          </p>
        ) : visibleQuestions.length ? (
          <div className="space-y-3">
            {visibleQuestions.map((question) => {
              const namaKelas = classes.find(
                (kelas) => String(kelas.id) === String(question.kelasId)
              )?.nama;
              return (
                <article
                  key={question.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-arena-black px-2.5 py-1 text-xs font-bold text-arena-electric">
                        {question.mapel || "Tanpa mapel"}
                      </span>
                      <span className="rounded-md bg-arena-purple/10 px-2.5 py-1 text-xs font-semibold text-arena-purple">
                        {namaKelas || "Kelas umum"}
                      </span>
                      {question.bab && (
                        <span className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                          {question.bab}
                        </span>
                      )}
                      {question.bloom && (
                        <span className="rounded-md bg-arena-orange/10 px-2.5 py-1 text-xs font-semibold text-arena-orange">
                          {question.bloom}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigateEdit(question)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-arena-blue/20 bg-white px-3 py-2 text-xs font-semibold text-arena-blue transition hover:bg-arena-blue hover:text-white"
                      aria-label={`Edit soal ${question.teks}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit soal
                    </button>
                  </div>
                  <h2 className="font-semibold leading-relaxed text-arena-black">
                    {question.teks}
                  </h2>
                  {getQuestionType(question) === "esai" &&
                    question.jawabanEsai && (
                      <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                        <span className="font-semibold">Jawaban acuan: </span>
                        {question.jawabanEsai}
                      </p>
                    )}
                  {getQuestionType(question) === "esai" &&
                    question.jawabanTts && (
                      <p className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
                        <span className="font-semibold">Kata kunci TTS: </span>
                        {question.jawabanTts}
                      </p>
                    )}
                  {getQuestionType(question) === "pilihan-ganda" && question.opsi && (
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {Object.entries(question.opsi).map(([label, answer]) => (
                        <li
                          key={label}
                          className={`rounded-lg border px-3 py-2 text-sm ${
                            question.kunci === label
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          <span className="mr-2 font-bold">{label}.</span>
                          {answer || "—"}
                          {question.kunci === label && (
                            <span className="ml-2 text-xs font-semibold">Kunci</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    {question.tipe && <span>{question.tipe}</span>}
                    {question.kesulitan && <span>{question.kesulitan}</span>}
                    {question.durasi && <span>{question.durasi} detik</span>}
                  </div>
                  {question.pembahasan && (
                    <p className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-600">
                      <span className="font-semibold text-slate-700">Pembahasan: </span>
                      {question.pembahasan}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 font-semibold text-slate-700">
              {questions.length
                ? "Soal tidak ditemukan untuk pilihan ini"
                : "Bank soal masih kosong"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {questions.length
                ? "Coba ubah pencarian, kelas, atau mata pelajaran."
                : "Soal yang ditambahkan akan terkumpul di halaman ini."}
            </p>
            {(!questions.length || selectedKelasId) && (
              <button
                type="button"
                onClick={handleNavigateTambah}
                className="mt-4 rounded-xl bg-arena-blue px-4 py-2 text-sm font-semibold text-white transition hover:bg-arena-purple"
              >
                {questions.length ? "Tambah soal untuk pilihan ini" : "Tambahkan soal pertama"}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
