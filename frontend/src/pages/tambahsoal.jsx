import React, { useEffect, useState } from "react";
import { FileText, Loader2, Save, Sparkles, Trash2, Upload, X } from "lucide-react";
import {
  getChaptersForSubject,
  getStoredClasses,
  getSubjectsForClass,
} from "../data/kelasMapel";
import { normalizeCrosswordAnswer } from "../lib/crossword";

export default function TambahSoal({
  classes: suppliedClasses,
  subjects = [],
  questions = [],
  onAddSubject,
  onSaveQuestion,
  onSaveQuestions,
  onCancel,
  initialKelasId = "",
  initialMapel = "",
  initialBab = "",
  initialType = "Pilihan ganda",
  initialQuestion = null,
}) {
  const classes = Array.isArray(suppliedClasses)
    ? suppliedClasses
    : getStoredClasses();
  const defaultKelasId = String(
    classes.some((kelas) => String(kelas.id) === String(initialKelasId))
      ? initialKelasId
      : classes[0]?.id ?? ""
  );
  const [kelasId, setKelasId] = useState(defaultKelasId);
  const [mapelOptions, setMapelOptions] = useState(() =>
    getSubjectsForClass(defaultKelasId, classes, subjects, questions)
  );
  const [mapelBaru, setMapelBaru] = useState("");
  const [tambahMapel, setTambahMapel] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [scanDrafts, setScanDrafts] = useState([]);
  const [scanError, setScanError] = useState("");
  const [scanProgress, setScanProgress] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [formData, setFormData] = useState(() => ({
    mapel: getSubjectsForClass(
      defaultKelasId,
      classes,
      subjects,
      questions
    ).includes(initialMapel)
      ? initialMapel
      : getSubjectsForClass(
          defaultKelasId,
          classes,
          subjects,
          questions
        )[0] || "",
    bab: initialBab,
    tipe: initialType,
    bloom: "C3 - Menerapkan",
    kesulitan: "Sedang",
    durasi: 30,
    teks: "",
    opsi: {
      A: "",
      B: "",
      C: "",
      D: "",
    },
    kunci: "B",
    jawabanEsai: "",
    jawabanTts: "",
    pembahasan: "",
    ...initialQuestion,
    tipe: initialQuestion
      ? ["esai", "essay"].includes(
          String(initialQuestion.tipe ?? "").toLocaleLowerCase()
        )
        ? "Esai"
        : "Pilihan ganda"
      : initialType,
    opsi: {
      A: "",
      B: "",
      C: "",
      D: "",
      ...initialQuestion?.opsi,
    },
  }));

  useEffect(() => {
    setMapelOptions(
      getSubjectsForClass(kelasId, classes, subjects, questions)
    );
  }, [classes, kelasId, questions, subjects]);

  const handleOptionChange = (huruf, nilai) => {
    setFormData((prev) => ({
      ...prev,
      opsi: {
        ...prev.opsi,
        [huruf]: nilai,
      },
    }));
  };

  const handleChangeClass = (value) => {
    const subjectsForClass = getSubjectsForClass(
      value,
      classes,
      subjects,
      questions
    );
    setKelasId(value);
    setMapelOptions(subjectsForClass);
    setTambahMapel(false);
    setMapelBaru("");
    setFormError("");
    setFormData((prev) => ({
      ...prev,
      mapel: subjectsForClass[0] || "",
      bab: "",
    }));
  };

  const handleSaveSubject = async () => {
    const subjectName = mapelBaru.trim();
    if (!subjectName) {
      setFormError("Nama mata pelajaran wajib diisi.");
      return;
    }

    try {
      if (mapelOptions.some((subject) => subject.toLocaleLowerCase() === subjectName.toLocaleLowerCase())) {
        setFormError("Mata pelajaran tersebut sudah ada di kelas ini.");
        return;
      }
      const savedSubject = await onAddSubject({ kelasId, nama: subjectName });
      setMapelOptions(
        getSubjectsForClass(
          kelasId,
          classes,
          [...subjects, savedSubject],
          questions
        )
      );
      setFormData((prev) => ({ ...prev, mapel: subjectName, bab: "" }));
      setMapelBaru("");
      setTambahMapel(false);
      setFormError("");
    } catch (error) {
      setFormError(`Mapel tidak dapat disimpan: ${error.message}`);
    }
  };

  const handleFillSample = async () => {
    let sampleSubject = mapelOptions.includes("Matematika")
      ? "Matematika"
      : mapelOptions[0];
    if (!sampleSubject) {
      try {
        const savedSubject = await onAddSubject({
          kelasId,
          nama: "Matematika",
        });
        sampleSubject = "Matematika";
        setMapelOptions(
          getSubjectsForClass(
            kelasId,
            classes,
            [...subjects, savedSubject],
            questions
          )
        );
      } catch (error) {
        setFormError(`Mapel contoh tidak dapat disimpan: ${error.message}`);
        return;
      }
    }
    setTambahMapel(false);
    setFormData({
      mapel: sampleSubject,
      bab: "Bab 3 - Barisan dan deret",
      tipe: "Pilihan ganda",
      bloom: "C3 - Menerapkan",
      kesulitan: "Sedang",
      durasi: 30,
      teks: "Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?",
      opsi: {
        A: "100",
        B: "110",
        C: "120",
        D: "90",
      },
      kunci: "B",
      jawabanEsai: "",
      jawabanTts: "",
      pembahasan: "S10 = 10/2 × (2 × 2 + 9 × 2) = 5 × 22 = 110",
    });
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.teks.trim()) {
      setFormError("Teks soal wajib diisi terlebih dahulu.");
      return;
    }
    if (!formData.mapel.trim()) {
      setFormError("Pilih atau tambahkan mata pelajaran.");
      return;
    }
    if (!formData.bab.trim()) {
      setFormError("Bab soal wajib diisi.");
      return;
    }
    if (formData.tipe === "Esai" && !formData.jawabanEsai.trim()) {
      setFormError("Jawaban acuan esai wajib diisi.");
      return;
    }
    if (
      formData.tipe === "Esai" &&
      String(formData.jawabanTts ?? "").trim() &&
      (normalizeCrosswordAnswer(formData.jawabanTts).length < 2 ||
        normalizeCrosswordAnswer(formData.jawabanTts).length > 40)
    ) {
      setFormError("Jawaban TTS harus berisi 2–40 huruf atau angka.");
      return;
    }

    setFormError("");
    setIsSaving(true);
    try {
      await onSaveQuestion({
        ...formData,
        id: initialQuestion?.id ?? Date.now(),
        kelasId,
        mapel: formData.mapel.trim(),
        bab: formData.bab.trim(),
        durasi: Number(formData.durasi) || 30,
        reviewed: initialQuestion?.reviewed ?? true,
      });
    } catch (error) {
      setFormError(`Soal tidak dapat disimpan: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleScanPdf = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setScanError("Pilih file PDF untuk dipindai.");
      return;
    }

    setIsScanning(true);
    setScanError("");
    setScanDrafts([]);
    try {
      const { scanPdfQuestions } = await import("../lib/pdfQuestionScanner");
      const questions = await scanPdfQuestions(file, ({ message }) =>
        setScanProgress(message)
      );
      setScanDrafts(
        questions.map((question, index) => ({
          ...question,
          id: Date.now() + index,
        }))
      );
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setScanError(`PDF tidak dapat dipindai: ${detail}`);
    } finally {
      setIsScanning(false);
      setScanProgress("");
    }
  };

  const handleScannedDraftChange = (index, field, value) => {
    setScanDrafts((prev) =>
      prev.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, [field]: value } : draft
      )
    );
  };

  const handleScannedOptionChange = (index, label, value) => {
    setScanDrafts((prev) =>
      prev.map((draft, draftIndex) =>
        draftIndex === index
          ? { ...draft, opsi: { ...draft.opsi, [label]: value } }
          : draft
      )
    );
  };

  const handleSaveScannedDrafts = async () => {
    if (!kelasId || !formData.mapel.trim()) {
      setScanError("Pilih kelas dan mapel sebelum menyimpan hasil scan.");
      return;
    }
    if (
      scanDrafts.some((draft) => {
        if (draft.tipe !== "Esai" || !draft.jawabanTts?.trim()) return false;
        const answerLength = normalizeCrosswordAnswer(draft.jawabanTts).length;
        return answerLength < 2 || answerLength > 40;
      })
    ) {
      setScanError("Kata kunci TTS harus berisi 2–40 huruf atau angka.");
      return;
    }
    if (
      scanDrafts.some(
        (draft) =>
          !draft.teks.trim() ||
          (draft.tipe === "Esai"
            ? !draft.jawabanEsai.trim()
            : Object.values(draft.opsi).filter((option) => option.trim()).length < 2 ||
              (draft.kunci && !draft.opsi[draft.kunci]?.trim()))
      )
    ) {
      setScanError(
        "Periksa setiap draft: isi teks soal, jawaban acuan esai, atau minimal dua opsi pilihan ganda."
      );
      return;
    }

    setFormError("");
    setScanError("");
    const firstId = Date.now();
    const scannedQuestions = scanDrafts.map((draft, index) => ({
        ...draft,
        id: firstId + index,
        kelasId,
        mapel: formData.mapel.trim(),
        bab: formData.bab.trim(),
        jawabanTts: draft.jawabanTts?.trim() ?? "",
        tipe: draft.tipe,
        jawabanEsai: draft.jawabanEsai ?? "",
        bloom: formData.bloom,
        kesulitan: formData.kesulitan,
        durasi: Number(formData.durasi) || 30,
        reviewed: true,
      }));
    setIsSaving(true);
    try {
      await onSaveQuestions(scannedQuestions);
      setScanDrafts([]);
    } catch (error) {
      setScanError(`Soal hasil scan tidak dapat disimpan: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Navigasi Atas */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-arena-blue hover:text-arena-purple transition mb-1.5"
          >
          </button>
          <h2 className="text-2xl font-extrabold text-arena-black">
            {initialQuestion ? "Edit isi soal" : "Tambah soal"}
          </h2>
        </div>

        {!initialQuestion && (
          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-arena-purple to-arena-blue text-arena-white text-xs font-bold shadow-sm hover:opacity-95 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-arena-electric" />
            Isi Contoh Soal Otomatis
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {formError}
          </p>
        )}
        {!initialQuestion && (
          <>
            {/* Kartu 1: Identitas Soal */}
            <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-arena-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-arena-electric ring-4 ring-arena-blue/15" />
            <h3 className="font-bold text-base text-arena-black">
              Identitas soal
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="kelas-soal" className="mb-1.5 block text-xs font-bold text-slate-600">
                Kelas
              </label>
              <select
                id="kelas-soal"
                required
                value={kelasId}
                onChange={(event) => handleChangeClass(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
              >
                {classes.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mapel-soal" className="mb-1.5 block text-xs font-bold text-slate-600">
                Mapel
              </label>
              <select
                id="mapel-soal"
                required
                value={tambahMapel ? "__tambah__" : formData.mapel}
                onChange={(event) => {
                  setFormError("");
                  if (event.target.value === "__tambah__") {
                    setTambahMapel(true);
                    setFormData((prev) => ({ ...prev, mapel: "" }));
                  } else {
                    setTambahMapel(false);
                    setFormData((prev) => ({
                      ...prev,
                      mapel: event.target.value,
                      bab: "",
                    }));
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
              >
                <option value="" disabled>Pilih mapel</option>
                {mapelOptions.map((mapel) => (
                  <option key={mapel} value={mapel}>{mapel}</option>
                ))}
                <option value="__tambah__">+ Tambah mapel untuk kelas ini</option>
              </select>
              {tambahMapel && (
                <div className="mt-2 flex gap-2">
                  <input
                    autoFocus
                    maxLength={80}
                    value={mapelBaru}
                    onChange={(event) => setMapelBaru(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleSaveSubject();
                      }
                    }}
                    placeholder="Nama mata pelajaran baru"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-arena-blue"
                  />
                  <button
                    type="button"
                    onClick={handleSaveSubject}
                    className="rounded-xl bg-arena-blue px-3 py-2 text-xs font-bold text-white"
                  >
                    Simpan
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="bab-soal" className="block text-xs font-bold text-slate-600 mb-1.5">
                Bab
              </label>
              <input
                id="bab-soal"
                type="text"
                required
                maxLength={100}
                list="bab-bank-soal"
                aria-describedby="bab-soal-hint"
                value={formData.bab}
                onChange={(e) => {
                  setFormError("");
                  setFormData({ ...formData, bab: e.target.value });
                }}
                placeholder="Pilih bab untuk kelas dan mapel ini"
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
              />
              <datalist id="bab-bank-soal">
                {getChaptersForSubject(
                  kelasId,
                  formData.mapel,
                  classes,
                  questions
                ).map((bab) => (
                  <option key={bab} value={bab} />
                ))}
              </datalist>
              <p id="bab-soal-hint" className="mt-1.5 text-xs text-slate-500">
                Pilih bab yang tersedia atau ketik bab baru. Untuk hasil scan, bab
                boleh dilengkapi nanti.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Tipe soal
              </label>
              <select
                value={formData.tipe}
                onChange={(e) =>
                  setFormData({ ...formData, tipe: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
              >
                <option>Pilihan ganda</option>
                <option>Esai</option>
              </select>
            </div>
          </div>

          {/* Baris 2: Level Bloom, Kesulitan, Durasi */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Level Bloom
              </label>
              <select
                value={formData.bloom}
                onChange={(e) =>
                  setFormData({ ...formData, bloom: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-purple focus:ring-2 focus:ring-arena-purple/30 outline-none"
              >
                <option>C1 - Mengingat</option>
                <option>C2 - Memahami</option>
                <option>C3 - Menerapkan</option>
                <option>C4 - Menganalisis</option>
                <option>C5 - Mengevaluasi</option>
                <option>C6 - Mencipta</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Kesulitan
              </label>
              <select
                value={formData.kesulitan}
                onChange={(e) =>
                  setFormData({ ...formData, kesulitan: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-orange focus:ring-2 focus:ring-arena-orange/30 outline-none"
              >
                <option>Mudah</option>
                <option>Sedang</option>
                <option>Sulit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Durasi (detik)
              </label>
              <input
                type="number"
                min="5"
                max="300"
                value={formData.durasi}
                onChange={(e) =>
                  setFormData({ ...formData, durasi: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 px-3.5 py-2.5 text-sm font-medium text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
              />
            </div>
          </div>
            </div>

            <section className="space-y-4 rounded-2xl border border-dashed border-arena-blue/40 bg-arena-blue/5 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-arena-blue shadow-sm">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-bold text-arena-black">Scan soal dari PDF</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                PDF diproses di browser dan isinya tidak diunggah. OCR memerlukan
                koneksi internet untuk memuat engine bahasa pertama kali. Soal
                pilihan ganda dan esai dikenali otomatis; lengkapi jawaban acuan
                esai dan periksa semua draft sebelum disimpan.
              </p>
            </div>
          </div>

          <label
            htmlFor="pdf-soal"
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-arena-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-arena-purple ${
              isScanning || scanDrafts.length ? "pointer-events-none opacity-50" : ""
            }`}
          >
            {isScanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {isScanning ? "Memindai PDF..." : "Pilih file PDF"}
          </label>
          <input
            id="pdf-soal"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleScanPdf}
            disabled={isScanning || scanDrafts.length > 0}
            className="sr-only"
          />
          {scanDrafts.length > 0 && (
            <p className="text-xs text-slate-500">
              Simpan atau hapus semua draft sebelum memindai PDF lain.
            </p>
          )}
          {scanProgress && (
            <p role="status" aria-live="polite" className="text-xs font-medium text-arena-blue">
              {scanProgress}
            </p>
          )}
          {scanError && scanDrafts.length === 0 && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {scanError}
            </p>
          )}

          {scanDrafts.length > 0 && (
            <div className="space-y-4 border-t border-arena-blue/15 pt-4">
              <div>
                <h4 className="font-bold text-arena-black">
                  {scanDrafts.length} draft soal ditemukan
                </h4>
                <p className="mt-1 text-xs text-slate-600">
                  Periksa teks dan kunci jawaban. Semua draft memakai kelas, mapel, dan
                  bab yang dipilih di atas.
                </p>
                {scanDrafts.some(
                  (draft) => draft.tipe !== "Esai" && !draft.kunci
                ) && (
                  <p className="mt-1 text-xs text-amber-700">
                    Pilih kunci untuk setiap soal pilihan ganda agar dapat dipakai
                    dalam sesi game.
                  </p>
                )}
                {scanDrafts.some(
                  (draft) =>
                    draft.tipe === "Esai" && !draft.jawabanEsai?.trim()
                ) && (
                  <p className="mt-1 text-xs text-amber-700">
                    Jawaban acuan esai tidak ditemukan pada bagian kunci PDF.
                    Isi secara manual sebelum menyimpan.
                  </p>
                )}
              </div>

              {scanDrafts.map((draft, index) => (
                <article
                  key={draft.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h5 className="text-sm font-bold text-slate-700">
                      Soal {index + 1}
                    </h5>
                    <button
                      type="button"
                      onClick={() =>
                        setScanDrafts((prev) =>
                          prev.filter((_, draftIndex) => draftIndex !== index)
                        )
                      }
                      aria-label={`Hapus draft soal ${index + 1}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Tipe soal
                    <select
                      value={draft.tipe}
                      onChange={(event) =>
                        handleScannedDraftChange(index, "tipe", event.target.value)
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option>Pilihan ganda</option>
                      <option>Esai</option>
                    </select>
                  </label>
                  <textarea
                    rows={3}
                    value={draft.teks}
                    onChange={(event) =>
                      handleScannedDraftChange(index, "teks", event.target.value)
                    }
                    aria-label={`Teks draft soal ${index + 1}`}
                    placeholder="Teks soal hasil scan"
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
                  />
                  {draft.tipe === "Esai" ? (
                    <label className="block text-xs font-bold text-slate-600">
                      Jawaban acuan
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={draft.jawabanEsai ?? ""}
                        onChange={(event) =>
                          handleScannedDraftChange(
                            index,
                            "jawabanEsai",
                            event.target.value
                          )
                        }
                        placeholder="Isi jawaban acuan agar soal esai dapat digunakan di mode Esai atau TTS."
                        className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
                      />
                      <span className="mt-3 block">
                        Kata kunci TTS (opsional, maksimal 40 huruf/angka)
                      </span>
                      <input
                        type="text"
                        maxLength={100}
                        value={draft.jawabanTts ?? ""}
                        onChange={(event) =>
                          handleScannedDraftChange(
                            index,
                            "jawabanTts",
                            event.target.value
                          )
                        }
                        placeholder="Contoh: FOTOSINTESIS"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
                      />
                      <span className="mt-1 block font-normal text-slate-500">
                        Jika kosong, jawaban acuan dipakai bila panjangnya cocok.
                      </span>
                    </label>
                  ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-600">
                      Pilih kunci jawaban dan periksa opsi
                    </p>
                    {["A", "B", "C", "D"].map((label) => (
                      <div
                        key={label}
                        className={`flex min-w-0 items-center gap-2 rounded-xl border p-2 ${
                          draft.kunci === label
                            ? "border-arena-blue bg-arena-blue/5"
                            : "border-slate-200"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`scan-key-${draft.id}`}
                          id={`scan-key-${draft.id}-${label}`}
                          checked={draft.kunci === label}
                          onChange={() =>
                            handleScannedDraftChange(index, "kunci", label)
                          }
                          aria-label={`Pilih opsi ${label} sebagai kunci soal ${index + 1}`}
                          className="h-4 w-4 shrink-0 accent-arena-blue"
                        />
                        <label
                          htmlFor={`scan-key-${draft.id}-${label}`}
                          className="w-6 shrink-0 cursor-pointer text-xs font-bold text-slate-600"
                        >
                          {label}
                        </label>
                        <input
                          type="text"
                          value={draft.opsi[label]}
                          onChange={(event) =>
                            handleScannedOptionChange(index, label, event.target.value)
                          }
                          aria-label={`Teks opsi ${label} soal ${index + 1}`}
                          placeholder={`Opsi ${label}`}
                          className="min-w-0 flex-1 bg-transparent px-1 text-sm outline-none"
                        />
                        {draft.kunci === label && (
                          <span className="shrink-0 text-[11px] font-semibold text-arena-blue">
                            Kunci
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  )}
                </article>
              ))}
            </div>
          )}
            </section>
          </>
        )}

        {!isScanning && scanDrafts.length === 0 && (
          <>
            {/* Kartu 2: Isi Soal */}
            <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-arena-white p-4 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-arena-orange ring-4 ring-arena-orange/20" />
                <h3 className="font-bold text-base text-arena-black">Isi soal</h3>
              </div>

          {/* Teks Soal */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Teks soal
            </label>
            <textarea
              rows={3}
              value={formData.teks}
              onChange={(e) =>
                setFormData({ ...formData, teks: e.target.value })
              }
              placeholder="Tuliskan pertanyaan di sini, contoh: Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?"
              className="w-full rounded-2xl border border-slate-200 bg-arena-surface/60 p-3.5 text-sm text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
            />
          </div>

          {formData.tipe === "Esai" ? (
            <div>
              <label htmlFor="jawaban-esai" className="mb-1.5 block text-xs font-bold text-slate-600">
                Jawaban acuan
              </label>
              <textarea
                id="jawaban-esai"
                required
                maxLength={2000}
                rows={3}
                value={formData.jawabanEsai}
                onChange={(event) =>
                  setFormData({ ...formData, jawabanEsai: event.target.value })
                }
                placeholder="Tuliskan jawaban yang diharapkan. Jawaban siswa dinilai otomatis berdasarkan kemiripan."
                className="w-full rounded-2xl border border-slate-200 bg-arena-surface/60 p-3.5 text-sm text-arena-black focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40 outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Sistem membandingkan kemiripan teks (minimal 70%). Jawaban yang
                sangat berbeda dari acuan akan dinilai salah.
              </p>
              <label
                htmlFor="jawaban-tts"
                className="mb-1.5 mt-4 block text-xs font-bold text-slate-600"
              >
                Kata kunci jawaban TTS (opsional)
              </label>
              <input
                id="jawaban-tts"
                type="text"
                maxLength={100}
                value={formData.jawabanTts ?? ""}
                onChange={(event) =>
                  setFormData({ ...formData, jawabanTts: event.target.value })
                }
                placeholder="Contoh: FOTOSINTESIS (2–40 huruf/angka)"
                className="w-full rounded-xl border border-slate-200 bg-arena-surface/60 p-3.5 text-sm text-arena-black outline-none focus:border-arena-blue focus:ring-2 focus:ring-arena-electric/40"
              />
              <p className="mt-1 text-xs text-slate-500">
                Isi kata/frasa pendek untuk kotak TTS. Jika kosong, jawaban acuan
                dipakai bila terdiri dari 2–40 huruf atau angka.
              </p>
            </div>
          ) : formData.tipe === "Pilihan ganda" ? (
          /* Opsi Jawaban A - D */
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold text-slate-600">
              Pilih salah satu opsi sebagai kunci jawaban
            </legend>

            {["A", "B", "C", "D"].map((huruf) => {
              const isKunci = formData.kunci === huruf;
              return (
                <div
                  key={huruf}
                  className={`flex min-w-0 items-center gap-3 rounded-2xl border p-2.5 transition ${
                    isKunci
                      ? "bg-arena-blue/5 border-arena-blue ring-2 ring-arena-electric/40"
                      : "bg-arena-surface/50 border-slate-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="kunciJawaban"
                    id={`kunci-jawaban-${huruf}`}
                    checked={isKunci}
                    onChange={() =>
                      setFormData({ ...formData, kunci: huruf })
                    }
                    aria-label={`Pilih opsi ${huruf} sebagai kunci jawaban`}
                    className="ml-1 h-4 w-4 cursor-pointer accent-arena-blue"
                  />

                  <label
                    htmlFor={`kunci-jawaban-${huruf}`}
                    className="flex min-h-8 shrink-0 cursor-pointer items-center gap-2"
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold ${
                        isKunci
                          ? "bg-arena-black text-arena-electric shadow-sm"
                          : "border border-slate-200 bg-arena-white text-arena-black"
                      }`}
                    >
                      {huruf}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      {isKunci ? "Kunci jawaban" : "Jadikan kunci"}
                    </span>
                  </label>

                  <input
                    type="text"
                    value={formData.opsi[huruf]}
                    onChange={(e) => handleOptionChange(huruf, e.target.value)}
                    placeholder={`Masukkan teks pilihan ${huruf}...`}
                    className="min-w-0 flex-1 bg-transparent px-1 text-sm font-medium text-arena-black outline-none"
                  />

                </div>
              );
            })}
          </fieldset>
          ) : (
            <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-800">
              Mode game Esai menggunakan soal bertipe Esai. Tipe soal ini belum
              memiliki format jawaban otomatis untuk pilihan ini.
            </p>
          )}

          {/* Pembahasan */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Pembahasan (muncul setelah jawaban dibuka)
            </label>
            <textarea
              rows={2}
              value={formData.pembahasan}
              onChange={(e) =>
                setFormData({ ...formData, pembahasan: e.target.value })
              }
              placeholder="Tuliskan langkah penyelesaian soal..."
              className="w-full rounded-2xl border border-slate-200 bg-arena-surface/60 p-3.5 text-sm text-arena-black focus:border-arena-purple focus:ring-2 focus:ring-arena-purple/30 outline-none"
            />
          </div>
        </div>
          </>
        )}

        {/* Tombol Aksi Bawah */}
        {scanError && scanDrafts.length > 0 && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {scanError}
          </p>
        )}
        <div className="flex items-center justify-end gap-3 pt-2 pb-6">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-arena-white hover:bg-slate-100 text-arena-black font-bold text-sm border border-slate-300 transition"
          >
            <X className="w-4 h-4" />
            Batal
          </button>

          {isScanning ? (
            <p role="status" className="text-sm font-semibold text-arena-blue">
              PDF sedang dipindai...
            </p>
          ) : scanDrafts.length > 0 ? (
            <button
              type="button"
              onClick={handleSaveScannedDrafts}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-arena-blue via-arena-purple to-arena-blue px-6 py-2.5 text-sm font-bold text-arena-white shadow-electric transition hover:opacity-95"
            >
              <Save className="h-4 w-4 text-arena-electric" />
              {isSaving ? "Menyimpan..." : `Simpan ${scanDrafts.length} soal hasil scan`}
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-arena-blue via-arena-purple to-arena-blue px-6 py-2.5 text-sm font-bold text-arena-white shadow-electric transition hover:opacity-95"
            >
              <Save className="h-4 w-4 text-arena-electric" />
              {isSaving
                ? "Menyimpan..."
                : initialQuestion
                  ? "Simpan perubahan"
                  : "Simpan soal"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}