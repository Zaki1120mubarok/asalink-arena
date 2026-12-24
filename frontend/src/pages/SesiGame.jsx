import React, { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { gameApi } from "../lib/gameApi";
import {
  getStoredClasses,
  getSubjectsForClass,
} from "../data/kelasMapel";
import {
  buildCrossword,
  createCrosswordWorksheet,
  normalizeCrosswordAnswer,
} from "../lib/crossword";

function getPlayableQuestions(questions) {
  return questions.filter((question) => {
    const options = Object.entries(question.opsi ?? {}).filter(
      ([, text]) => typeof text === "string" && text.trim()
    );
    const answerKey = String(question.kunci ?? "").toUpperCase();
    return (
      typeof question.teks === "string" &&
      question.teks.trim() &&
      options.length >= 2 &&
      options.some(([key]) => key.toUpperCase() === answerKey)
    );
  });
}

function isEssayQuestion(question) {
  const type = String(question.tipe ?? "").trim().toLocaleLowerCase();
  return ["esai", "essay"].includes(type);
}

function hasEssayAnswer(question) {
  return (
    typeof question.jawabanEsai === "string" &&
    Boolean(question.jawabanEsai.trim())
  );
}

function hasUsableCrosswordAnswer(question) {
  const length = normalizeCrosswordAnswer(
    String(question.jawabanTts ?? "").trim() || question.jawabanEsai
  ).length;
  return length >= 2 && length <= 40;
}

export default function SesiGame({
  questions = [],
  classes: suppliedClasses,
  subjects = [],
  initialMode = "speed-clash",
  initialKelasId = "",
  initialMapel = "",
  initialBab = "",
  initialJumlahSoal = 5,
  initialDurasi = 30,
  onBackToModes,
  onAddQuestion,
  replayCode = "",
  replayHostToken = "",
}) {
  const classes = Array.isArray(suppliedClasses)
    ? suppliedClasses
    : getStoredClasses();
  const essayOnlyMode = ["essay", "crossword", "spinning"].includes(initialMode);
  const essayQuestionPool = questions.filter(
    (question) => isEssayQuestion(question) && hasEssayAnswer(question)
  );
  const availableClasses = essayOnlyMode
    ? classes.filter((kelas) =>
        essayQuestionPool.some(
          (question) =>
            String(question.kelasId ?? classes[0]?.id) === String(kelas.id)
        )
      )
    : classes;
  const defaultKelasId = String(
    availableClasses.some((kelas) => String(kelas.id) === String(initialKelasId))
      ? initialKelasId
      : availableClasses[0]?.id ?? ""
  );
  const getMapelOptions = (classId) =>
    essayOnlyMode
      ? [
          ...new Set(
            essayQuestionPool
              .filter(
                (question) =>
                  String(question.kelasId ?? classes[0]?.id) === String(classId)
              )
              .map((question) => question.mapel)
              .filter(Boolean)
          ),
        ].sort((first, second) => first.localeCompare(second, "id"))
      : getSubjectsForClass(classId, classes, subjects, questions);
  const [namaSesi, setNamaSesi] = useState("");
  const [kelasId, setKelasId] = useState(defaultKelasId);
  const [mapel, setMapel] = useState(
    () => {
      const subjects = getMapelOptions(defaultKelasId);
      return subjects.includes(initialMapel) ? initialMapel : subjects[0] ?? "";
    }
  );
  const [bab, setBab] = useState(initialBab);
  const [mode, setMode] = useState(initialMode);
  const [selectedSpinnerQuestion, setSelectedSpinnerQuestion] = useState(null);
  const [usedSpinnerQuestionIndexes, setUsedSpinnerQuestionIndexes] = useState([]);
  const [spinAngle, setSpinAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showSpinnerAnswer, setShowSpinnerAnswer] = useState(false);
  const [teamScores, setTeamScores] = useState({ A: 0, B: 0 });
  const mapelOptions = getMapelOptions(kelasId);
  const questionsForClass = questions.filter(
    (question) =>
      String(question.kelasId ?? classes[0]?.id) === String(kelasId)
  );
  const questionsForMapel = questionsForClass.filter(
    (question) => question.mapel === mapel
  );
  const babOptions = [
    ...new Set(questionsForMapel.map((question) => question.bab).filter(Boolean)),
  ].sort((first, second) => first.localeCompare(second, "id"));
  useEffect(() => {
    if (
      classes.length &&
      !classes.some((kelas) => String(kelas.id) === String(kelasId))
    ) {
      setKelasId(defaultKelasId);
    }
  }, [classes, defaultKelasId, kelasId]);
  useEffect(() => {
    if (!mapelOptions.length) return;
    if (!mapelOptions.includes(mapel)) {
      setMapel(
        mapelOptions.includes(initialMapel) ? initialMapel : mapelOptions[0]
      );
    }
  }, [initialMapel, mapel, mapelOptions]);
  useEffect(() => {
    if (
      initialBab &&
      babOptions.includes(initialBab) &&
      !babOptions.includes(bab)
    ) {
      setBab(initialBab);
    } else if (bab && babOptions.length && !babOptions.includes(bab)) {
      setBab("");
    }
  }, [bab, babOptions, initialBab]);
  const questionsForBab = questionsForMapel.filter(
    (question) => question.bab === bab
  );
  const choiceQuestions = getPlayableQuestions(
    questionsForBab.filter(
      (question) =>
        !isEssayQuestion(question) &&
        (!question.tipe ||
          String(question.tipe).trim().toLocaleLowerCase() === "pilihan ganda")
    )
  );
  const essayQuestions = questionsForBab.filter(
    (question) => isEssayQuestion(question) && hasEssayAnswer(question)
  );
  const playableQuestions = essayOnlyMode ? essayQuestions : choiceQuestions;
  const [jumlahSoal, setJumlahSoal] = useState(initialJumlahSoal);
  const candidateQuestions = playableQuestions.slice(0, jumlahSoal);
  const crosswordCandidates = useMemo(
    () =>
      mode === "crossword"
        ? questions
            .filter(
              (question) =>
                String(question.kelasId ?? classes[0]?.id) === String(kelasId) &&
                question.mapel === mapel &&
                question.bab === bab &&
                isEssayQuestion(question) &&
                hasEssayAnswer(question)
            )
            .slice(0, jumlahSoal)
        : [],
    [bab, classes, jumlahSoal, kelasId, mapel, mode, questions]
  );
  const crosswordPuzzle = useMemo(
    () => (mode === "crossword" ? buildCrossword(crosswordCandidates) : null),
    [crosswordCandidates, mode]
  );
  const selectedQuestions = crosswordPuzzle
    ? crosswordPuzzle.entries.map(
        (entry) => candidateQuestions[entry.questionIndex]
      )
    : candidateQuestions;
  const crosswordUsableQuestionCount = candidateQuestions.filter(
    hasUsableCrosswordAnswer
  ).length;
  const spinnerQuestions = selectedQuestions;
  const remainingSpinnerIndexes = spinnerQuestions
    .map((_, index) => index)
    .filter((index) => !usedSpinnerQuestionIndexes.includes(index));
  const [durasi, setDurasi] = useState(initialDurasi);
  const crosswordValid =
    !crosswordPuzzle ||
    (candidateQuestions.length >= 2 &&
      selectedQuestions.length === candidateQuestions.length &&
      crosswordPuzzle.unplaced.length === 0 &&
      crosswordPuzzle.cells.length <= 400 &&
      crosswordPuzzle.rows <= 40 &&
      crosswordPuzzle.columns <= 40);
  const [sesi, setSesi] = useState(null);
  const [statusSesi, setStatusSesi] = useState(null);
  const [peserta, setPeserta] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!replayCode || !replayHostToken) return;
    let active = true;
    gameApi(`/sesi/game/${replayCode}/detail`)
      .then((detail) => {
        if (!active) return;
        setNamaSesi(detail.nama);
        setKelasId(String(detail.kelasId));
        setMapel(detail.soal?.[0]?.mapel ?? "");
        setBab(detail.soal?.[0]?.bab ?? "");
        setMode(detail.mode);
        setDurasi(detail.durasi);
        setSesi({
          kode: replayCode,
          hostToken: replayHostToken,
          nama: detail.nama,
          kelasId: detail.kelasId,
          kelasNama: detail.kelasNama,
          mode: detail.mode,
          durasi: detail.durasi,
          jumlahSoal: detail.soal?.length ?? 0,
          crossword: detail.crossword,
        });
        setStatusSesi(detail);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [replayCode, replayHostToken]);

  const daftarJumlahSoal = [5, 10, 15, 20].filter(
    (jumlah) => jumlah <= playableQuestions.length
  );
  if (
    playableQuestions.length > 0 &&
    !daftarJumlahSoal.includes(Math.min(playableQuestions.length, 20))
  ) {
    daftarJumlahSoal.push(Math.min(playableQuestions.length, 20));
  }
  const selectedClass = classes.find((item) => String(item.id) === kelasId);
  const namaMode = {
    "speed-clash": "Pilihan Ganda • Speed Clash",
    "territory-grid": "Pilihan Ganda • Territory Grid",
    essay: "Esai",
    crossword: "Teka-teki silang",
    spinning: "Spinning soal",
  }[mode];
  const joinUrl = sesi
    ? `${window.location.origin}/join/${sesi.kode}`
    : "";
  const countdown = statusSesi?.mulaiPada
    ? Math.max(0, Math.ceil((statusSesi.mulaiPada - now) / 1000))
    : 0;

  useEffect(() => {
    if (!sesi) return;
    const kode = sesi.kode;
    const hostToken = sesi.hostToken;
    let active = true;

    const refresh = async () => {
      try {
        const [status, players] = await Promise.all([
          gameApi(`/sesi/game/${kode}`),
          gameApi(`/sesi/game/${kode}/peserta`, {
            headers: { "X-Host-Token": hostToken },
          }),
        ]);
        if (!active) return;
        setStatusSesi(status);
        setPeserta(players);
        setError("");
      } catch (requestError) {
        if (active) setError(requestError.message);
      }
    };

    refresh();
    const poll = window.setInterval(refresh, 1500);
    const clock = window.setInterval(() => setNow(Date.now()), 250);
    return () => {
      active = false;
      window.clearInterval(poll);
      window.clearInterval(clock);
    };
  }, [sesi]);

  const buatSesi = async (event) => {
    event.preventDefault();
    if (!selectedClass || selectedQuestions.length === 0 || !crosswordValid) return;
    setIsLoading(true);
    setError("");
    try {
      const endpointMode = ["speed-clash", "territory-grid"].includes(mode)
        ? "pilihan-ganda"
        : mode;
      const newSession = await gameApi(`/sesi/game/mode/${endpointMode}`, {
        method: "POST",
        body: {
          nama: namaSesi.trim() || `Kuis ${mapel} - ${bab}`,
          kelasId: selectedClass.id,
          kelasNama: selectedClass.nama,
          mode,
          durasi: mode === "essay" ? 120 : mode === "spinning" ? 30 : durasi,
          questions: selectedQuestions,
          crossword: crosswordPuzzle
            ? {
                rows: crosswordPuzzle.rows,
                columns: crosswordPuzzle.columns,
                entries: crosswordPuzzle.entries.map((entry) => ({
                  nomor: entry.nomor,
                  row: entry.row,
                  column: entry.column,
                  direction: entry.direction,
                  answerLength: entry.answer.length,
                })),
                cells: crosswordPuzzle.cells.map(({ row, column, number }) => ({
                  row,
                  column,
                  number,
                })),
              }
            : undefined,
        },
      });
      setSesi(newSession);
      setStatusSesi(newSession);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const mulaiGame = async () => {
    if (!sesi) return;
    setIsStarting(true);
    setError("");
    try {
      const result = await gameApi(`/sesi/game/${sesi.kode}/mulai`, {
        method: "POST",
        headers: { "X-Host-Token": sesi.hostToken },
      });
      setStatusSesi((current) => ({ ...current, ...result }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsStarting(false);
    }
  };

  const salinTautan = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
    } catch (clipboardError) {
      setError(`Tidak dapat menyalin tautan: ${clipboardError.message}`);
    }
  };

  const unduhTekaTekiSilang = () => {
    const worksheet = createCrosswordWorksheet(
      crosswordPuzzle,
      `${mapel} - ${bab} - Teka-Teki Silang`
    );
    const file = new Blob([worksheet], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tts-${bab.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const tambahkanSoalTts = () => {
    onAddQuestion?.({ kelasId, mapel, bab });
  };

  const putarSoal = () => {
    if (isSpinning || !remainingSpinnerIndexes.length) return;
    const selectedIndex =
      remainingSpinnerIndexes[
        Math.floor(Math.random() * remainingSpinnerIndexes.length)
      ];
    const segmentAngle = 360 / spinnerQuestions.length;
    const selectedCenter = selectedIndex * segmentAngle + segmentAngle / 2;
    setIsSpinning(true);
    setShowSpinnerAnswer(false);
    setSelectedSpinnerQuestion(null);
    setSpinAngle((angle) => {
      const desiredRotation = (360 - selectedCenter) % 360;
      const alignment = (desiredRotation - (angle % 360) + 360) % 360;
      return angle + 6 * 360 + alignment;
    });
    window.setTimeout(() => {
      setSelectedSpinnerQuestion(spinnerQuestions[selectedIndex]);
      setUsedSpinnerQuestionIndexes((indexes) => [...indexes, selectedIndex]);
      setIsSpinning(false);
    }, 4700);
  };

  const nilaiTim = (team) => {
    setTeamScores((current) => ({ ...current, [team]: current[team] + 1 }));
    setShowSpinnerAnswer(false);
    setSelectedSpinnerQuestion(null);
  };
  const spinnerAnswer = selectedSpinnerQuestion
    ? isEssayQuestion(selectedSpinnerQuestion)
      ? selectedSpinnerQuestion.jawabanEsai
      : selectedSpinnerQuestion.opsi?.[selectedSpinnerQuestion.kunci]
    : "";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {onBackToModes && (
            <button
              type="button"
              onClick={onBackToModes}
              className="mb-2 text-sm font-bold text-indigo-600 hover:text-indigo-800"
            >
              ← Pilih mode game lain
            </button>
          )}
          <p className="text-sm font-bold uppercase tracking-wider text-purple-600">
            WEB II • SESI GAME
          </p>
          <h1 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
            {namaMode}
          </h1>
          <p className="mt-2 text-slate-500">
            {mode === "spinning"
              ? "Guru memutar soal esai dan memandu permainan untuk setiap tim."
              : essayOnlyMode
                ? "Bagikan QR kepada siswa. Pilihan kelas, mapel, dan bab hanya menampilkan yang memiliki soal esai."
                : "Bagikan QR kepada siswa, lalu mulai permainan untuk semua peserta."}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900 px-5 py-3 text-white">
          <p className="text-xs text-cyan-300">SOAL SIAP DIMAINKAN</p>
          <p className="text-2xl font-black">
            {mode === "crossword" ? selectedQuestions.length : playableQuestions.length} soal
          </p>
        </div>
      </header>


      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!sesi ? (
        <form
          onSubmit={buatSesi}
          className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
        >
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Pengaturan {namaMode}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === "spinning"
                ? "Pilih kelas, mapel, dan bab yang memiliki soal esai. Guru akan memandu permainan untuk setiap tim."
                : mode === "crossword"
                  ? "Hanya kelas, mapel, dan bab dengan soal esai yang tersedia. Kata-kata yang tidak bisa saling bersilangan tidak dimasukkan."
                  : mode === "essay"
                    ? "Pilih kelas, mapel, dan bab yang memiliki soal esai dengan jawaban acuan."
                  : "Pilih kelas, mapel, dan bab. Siswa yang memindai QR akan otomatis masuk ke ruang kelas ini."}
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="nama-sesi" className="text-sm font-semibold text-slate-700">
              Nama sesi
            </label>
            <input
              id="nama-sesi"
              value={namaSesi}
              onChange={(event) => setNamaSesi(event.target.value)}
              placeholder="Contoh: Kuis Matematika Bab 2"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="kelas-game" className="text-sm font-semibold text-slate-700">
              Kelas
            </label>
            <select
              id="kelas-game"
              required
              value={kelasId}
              onChange={(event) => {
                const nextKelasId = event.target.value;
                const nextMapelOptions = getMapelOptions(nextKelasId);
                setKelasId(nextKelasId);
                setMapel(nextMapelOptions[0] ?? "");
                setBab("");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              {availableClasses.map((kelas) => (
                <option key={kelas.id} value={kelas.id}>
                  {kelas.nama}
                </option>
              ))}
            </select>
            {selectedClass?.tahunAjaran && (
              <p className="text-xs text-slate-500">{selectedClass.tahunAjaran}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="mapel-game" className="text-sm font-semibold text-slate-700">
                Mata pelajaran
              </label>
              <select
                id="mapel-game"
                required
                value={mapel}
                onChange={(event) => {
                  setMapel(event.target.value);
                  setBab("");
                }}
                disabled={!mapelOptions.length}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:bg-slate-100"
              >
                <option value="" disabled>Pilih mapel</option>
                {mapelOptions.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label htmlFor="bab-game" className="text-sm font-semibold text-slate-700">
                Bab
              </label>
              <select
                id="bab-game"
                required
                value={bab}
                onChange={(event) => setBab(event.target.value)}
                disabled={!babOptions.length}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:bg-slate-100"
              >
                <option value="" disabled>
                  {mapel ? "Pilih bab" : "Pilih mapel terlebih dahulu"}
                </option>
                {babOptions.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
          </div>

          {["speed-clash", "territory-grid"].includes(mode) && (
            <div className="space-y-2">
              <label htmlFor="varian-pilihan-ganda" className="text-sm font-semibold text-slate-700">
                Gaya permainan pilihan ganda
              </label>
              <select
                id="varian-pilihan-ganda"
                value={mode}
                onChange={(event) => setMode(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <option value="speed-clash">Speed Clash</option>
                <option value="territory-grid">Territory Grid</option>
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="jumlah-soal" className="text-sm font-semibold text-slate-700">
                Jumlah soal
              </label>
              <select
                id="jumlah-soal"
                value={Math.min(jumlahSoal, playableQuestions.length)}
                onChange={(event) => setJumlahSoal(Number(event.target.value))}
                disabled={!daftarJumlahSoal.length}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:bg-slate-100"
              >
                {daftarJumlahSoal.map((jumlah) => (
                  <option key={jumlah} value={jumlah}>{jumlah} soal</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label htmlFor="durasi-soal" className="text-sm font-semibold text-slate-700">
                Waktu per soal
              </label>
              <select
                id="durasi-soal"
                value={durasi}
                onChange={(event) => setDurasi(Number(event.target.value))}
                disabled={["essay", "spinning"].includes(mode)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:bg-slate-100"
              >
                {[15, 30, 45, 60].map((waktu) => (
                  <option key={waktu} value={waktu}>{waktu} detik</option>
                ))}
              </select>
              {mode === "essay" && (
                <p className="text-xs text-slate-500">Timer otomatis 2 menit per soal.</p>
              )}
              {mode === "spinning" && (
                <p className="text-xs text-slate-500">Guru memandu jawaban tim secara langsung.</p>
              )}
            </div>
          </div>

          {mode === "crossword" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={tambahkanSoalTts}
                className="w-full rounded-xl border border-slate-200 bg-white px-5 py-3 font-bold text-indigo-700 hover:bg-indigo-50"
              >
                Scan PDF atau tambahkan soal untuk TTS
              </button>
              {crosswordValid && selectedQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={unduhTekaTekiSilang}
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3 font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  Unduh lembar TTS (HTML, siap dicetak)
                </button>
              )}
              {!crosswordValid && bab && candidateQuestions.length > 0 && (
                <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  {candidateQuestions.length < 2
                    ? "Pilih minimal dua soal esai agar jawaban dapat saling bersilangan."
                    : crosswordUsableQuestionCount !== candidateQuestions.length
                      ? "Ada jawaban esai yang terlalu panjang untuk TTS. Isi Jawaban TTS berupa kata kunci 2–40 huruf/angka pada soal."
                      : selectedQuestions.length !== candidateQuestions.length
                        ? `${selectedQuestions.length} dari ${candidateQuestions.length} kata kunci dapat disambungkan. Pilih jumlah soal yang dapat saling bersilangan atau perbaiki kata kuncinya.`
                      : "Ukuran TTS melebihi batas 40 × 40. Pilih jumlah soal lebih sedikit atau perpendek jawaban acuan."}
                </p>
              )}
            </div>
          )}

          {playableQuestions.length === 0 && (
            <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              {!availableClasses.length && essayOnlyMode
                ? "Belum ada kelas dengan soal esai yang memiliki jawaban acuan."
                : !mapelOptions.length
                  ? "Belum ada mapel untuk kelas ini."
                  : !mapel
                    ? "Pilih mapel untuk melihat daftar bab."
                    : !babOptions.length
                      ? "Belum ada bab untuk mapel ini."
                      : !bab
                        ? "Pilih bab untuk melihat soal yang siap dimainkan."
                          : mode === "crossword"
                            ? "Belum ada soal esai dengan jawaban acuan pada bab ini."
                            : essayOnlyMode
                          ? "Belum ada soal esai dengan jawaban acuan pada mapel dan bab ini."
                          : "Belum ada soal pilihan ganda yang siap dimainkan untuk mapel dan bab ini."}
            </p>
          )}
          <button
            type="submit"
            disabled={
              isLoading ||
              !crosswordValid ||
              selectedQuestions.length === 0 ||
              !selectedClass ||
              !mapel ||
              !bab
            }
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-4 font-bold text-white shadow-lg shadow-indigo-200 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading
              ? "Membuat sesi..."
              : mode === "spinning"
                ? "Buat Sesi Spinning Soal"
                : "Buat QR & Ruang Tunggu"}
          </button>
          <p className="text-center text-xs text-slate-500">
            {mode === "spinning"
              ? "Server game harus aktif. Guru menjalankan putaran dan menilai tim pada layar ini."
              : "Server game harus aktif agar siswa dari perangkat lain bisa bergabung."}
          </p>
        </form>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          {sesi.mode === "spinning" ? (
            <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-7">
              <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
                Spinning soal • {remainingSpinnerIndexes.length} soal belum terpilih
              </p>
              <div className="grid grid-cols-2 gap-3">
                {["A", "B"].map((team) => (
                  <div key={team} className="rounded-2xl bg-indigo-50 p-4">
                    <p className="text-sm font-semibold text-indigo-700">Tim {team}</p>
                    <p className="text-3xl font-black text-indigo-900">{teamScores[team]}</p>
                  </div>
                ))}
              </div>
              <div className="relative mx-auto size-72 max-w-full">
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-0 z-10 h-0 w-0 -translate-x-1/2 border-x-[12px] border-t-[22px] border-x-transparent border-t-rose-600 drop-shadow"
                />
                <button
                  type="button"
                  onClick={putarSoal}
                  disabled={
                    statusSesi?.status !== "berlangsung" ||
                    isSpinning ||
                    !remainingSpinnerIndexes.length
                  }
                  aria-label="Putar roda soal"
                  className="relative size-full overflow-hidden rounded-full border-4 border-white shadow-xl transition-transform duration-[4500ms] ease-out disabled:cursor-not-allowed disabled:opacity-90"
                  style={{
                    backgroundImage: `conic-gradient(${spinnerQuestions
                      .map((question, index) => {
                        const start = (index / spinnerQuestions.length) * 360;
                        const end = ((index + 1) / spinnerQuestions.length) * 360;
                        const color = usedSpinnerQuestionIndexes.includes(index)
                          ? "#64748b"
                          : ["#4f46e5", "#7c3aed", "#0891b2", "#db2777", "#ea580c"][
                              index % 5
                            ];
                        return `${color} ${start}deg ${end}deg`;
                      })
                      .join(", ")})`,
                    transform: `rotate(${spinAngle}deg)`,
                  }}
                >
                  {spinnerQuestions.map((question, index) => {
                    const angle =
                      ((index + 0.5) / spinnerQuestions.length) * 360;
                    return (
                      <span
                        key={question.id ?? index}
                        className="absolute left-1/2 top-1/2 w-[43%] origin-left"
                        style={{ transform: `rotate(${angle}deg)` }}
                      >
                        <span className="block -translate-y-1/2 overflow-hidden text-ellipsis whitespace-nowrap px-1 text-left text-[8px] font-bold text-white sm:text-[9px]">
                          {index + 1}. {question.teks}
                        </span>
                      </span>
                    );
                  })}
                  <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-slate-900 text-center text-[10px] font-black uppercase text-white shadow">
                    {isSpinning ? "Putar" : "Soal"}
                  </span>
                </button>
              </div>
              {remainingSpinnerIndexes.length > 0 &&
                statusSesi?.status === "berlangsung" && (
                  <p className="text-sm text-slate-500">
                    Klik roda untuk memilih soal. Setiap soal hanya keluar satu kali.
                  </p>
                )}
              {remainingSpinnerIndexes.length === 0 && (
                <p role="status" className="rounded-xl bg-emerald-50 p-3 font-semibold text-emerald-800">
                  Semua soal sudah terpilih.
                </p>
              )}
              {selectedSpinnerQuestion && (
                <div className="rounded-2xl bg-indigo-50 p-5 text-left">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Soal terpilih
                  </p>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">
                    {selectedSpinnerQuestion.teks}
                  </h2>
                  {showSpinnerAnswer && (
                    <p className="mt-3 rounded-xl bg-white p-3 font-semibold text-emerald-800">
                      {isEssayQuestion(selectedSpinnerQuestion)
                        ? "Jawaban acuan:"
                        : "Kunci:"}{" "}
                      {spinnerAnswer}
                    </p>
                  )}
                </div>
              )}
              {statusSesi?.status === "menunggu" && (
                <p className="text-sm text-slate-500">Mulai sesi untuk mengaktifkan roda soal.</p>
              )}
              {statusSesi?.status === "berlangsung" && (
                <>
                  {selectedSpinnerQuestion && !isSpinning && (
                    showSpinnerAnswer ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => nilaiTim("A")}
                          className="rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white hover:bg-emerald-700"
                        >
                          Tim A benar (+1)
                        </button>
                        <button
                          type="button"
                          onClick={() => nilaiTim("B")}
                          className="rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white hover:bg-emerald-700"
                        >
                          Tim B benar (+1)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowSpinnerAnswer(false);
                            setSelectedSpinnerQuestion(null);
                          }}
                          className="rounded-xl border border-slate-300 px-4 py-3 font-bold text-slate-700 hover:bg-slate-50 sm:col-span-2"
                        >
                          Tidak ada tim yang benar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowSpinnerAnswer(true)}
                        className="w-full rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3 font-bold text-indigo-800 hover:bg-indigo-100"
                      >
                        Buka kunci jawaban
                      </button>
                    )
                  )}
                </>
              )}
              {isSpinning && (
                <p role="status" className="font-bold text-indigo-700">
                  Roda sedang berputar...
                </p>
              )}
            </section>
          ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-7">
            <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
              QR untuk siswa
            </p>
            <div className="mx-auto my-5 inline-block rounded-2xl border border-slate-200 bg-white p-3">
              <QRCodeSVG value={joinUrl} size={220} level="M" includeMargin />
            </div>
            <p className="text-sm text-slate-600">
              Pindai QR atau buka tautan berikut:
            </p>
            <a
              href={joinUrl}
              className="mt-2 block break-all font-semibold text-indigo-700 underline"
            >
              {joinUrl}
            </a>
            <button
              type="button"
              onClick={salinTautan}
              className="mt-3 rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Salin tautan
            </button>
            <div className="mt-5 rounded-2xl bg-indigo-50 p-4">
              <p className="text-xs font-semibold text-indigo-600">KODE GAME</p>
              <p className="mt-1 text-3xl font-black tracking-[0.2em] text-indigo-700">
                {sesi.kode}
              </p>
            </div>
            {(window.location.hostname === "localhost" ||
              window.location.hostname === "127.0.0.1") && (
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-left text-xs leading-5 text-amber-800">
                QR ini memakai alamat localhost. Agar bisa dibuka dari ponsel,
                buka aplikasi melalui alamat IP komputer pada jaringan Wi-Fi
                yang sama, lalu bagikan QR yang baru.
              </p>
            )}
          </section>
          )}

          <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
                {sesi.kelasNama ?? selectedClass?.nama}
              </p>
              <h2 className="mt-1 text-2xl font-black text-slate-900">{sesi.nama}</h2>
              <p className="mt-2 text-sm text-slate-500">
                {mapel} • {bab} • {sesi.jumlahSoal} soal •{" "}
                {sesi.mode === "essay"
                  ? "2 menit per soal"
                  : sesi.mode === "spinning"
                    ? "kelompok"
                    : `${sesi.durasi} detik per soal`} •{" "}
                {namaMode}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Siswa yang bergabung</h3>
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-black text-indigo-700">
                  {peserta.length}
                </span>
              </div>
              {peserta.length ? (
                <ul className="mt-3 divide-y divide-slate-200">
                  {peserta.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <span className="font-semibold text-slate-800">{item.nama}</span>
                      <span className="text-right text-sm text-slate-500">
                        NIS {item.nis} • {item.skor} poin
                        {item.selesai && (
                          <span className="ml-2 font-semibold text-emerald-700">
                            Selesai
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Belum ada siswa. Minta siswa memindai QR untuk bergabung.
                </p>
              )}
            </div>

            {statusSesi?.status === "menunggu" &&
              sesi.mode !== "spinning" &&
              !peserta.length && (
                <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  Minta siswa membuka tautan atau memindai QR dan masuk terlebih
                  dahulu. Sesi Esai dan TTS dimainkan dari perangkat siswa.
                </p>
              )}

            {statusSesi?.status === "menunggu" && (
              <button
                type="button"
                onClick={mulaiGame}
                disabled={(sesi.mode !== "spinning" && !peserta.length) || isStarting}
                className="w-full rounded-xl bg-emerald-600 px-5 py-4 font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isStarting
                  ? "Menyiapkan permainan..."
                  : sesi.mode === "spinning"
                    ? "Mulai Spinning Soal"
                    : "Mulai Game untuk Semua Siswa"}
              </button>
            )}
            {statusSesi?.status === "hitung-mundur" && (
              <div role="status" className="rounded-2xl bg-emerald-50 p-5 text-center">
                <p className="font-bold text-emerald-800">Game dimulai bersama dalam</p>
                <p className="mt-2 text-5xl font-black text-emerald-700">
                  {countdown > 0 ? countdown : "Siap!"}
                </p>
              </div>
            )}
            {statusSesi?.status === "berlangsung" && (
              <div role="status" className="rounded-2xl bg-emerald-50 p-4 font-semibold text-emerald-800">
                {sesi.mode === "spinning"
                  ? "Sesi aktif. Guru dapat memutar soal untuk tim."
                  : "Game sedang berlangsung. Semua siswa sudah dapat mengerjakan soal."}
              </div>
            )}
            {statusSesi?.status === "selesai" && (
              <div role="status" className="rounded-2xl bg-indigo-50 p-4 font-semibold text-indigo-800">
                Semua siswa telah menyelesaikan permainan.
              </div>
            )}
            {sesi.mode !== "spinning" && (
              <p className="text-xs leading-5 text-slate-500">
                Siswa akan mengisi nama dan NIS sebelum masuk. Mereka belum dapat
                membuka soal sampai host menekan tombol mulai.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
