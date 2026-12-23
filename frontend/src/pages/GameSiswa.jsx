import React, { useCallback, useEffect, useRef, useState } from "react";
import { gameApi } from "../lib/gameApi";
import { saveStudentFromGame } from "../lib/studentRegistry";

function getEntryCellKeys(entry) {
  return Array.from({ length: entry.answerLength }, (_, index) =>
    entry.direction === "across"
      ? `${entry.row},${entry.column + index}`
      : `${entry.row + index},${entry.column}`
  );
}

export default function GameSiswa({ kode }) {
  const [room, setRoom] = useState(null);
  const [player, setPlayer] = useState(null);
  const [playerState, setPlayerState] = useState(null);
  const [nama, setNama] = useState("");
  const [nis, setNis] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [deadline, setDeadline] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [crosswordAnswers, setCrosswordAnswers] = useState({});
  const [crosswordLetters, setCrosswordLetters] = useState({});
  const [answerResult, setAnswerResult] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const hasStarted = useRef(false);
  const answerSent = useRef(false);
  const crosswordInputRefs = useRef(new Map());

  useEffect(() => {
    let active = true;
    gameApi(`/sesi/game/${kode}`)
      .then((data) => {
        if (active) setRoom(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kode]);

  useEffect(() => {
    if (!player) return;
    let active = true;

    const refresh = async () => {
      try {
        const data = await gameApi(
          `/sesi/game/${kode}/peserta/${player.id}`,
          { headers: { "X-Player-Token": player.token } }
        );
        if (!active) return;
        setPlayerState(data);
        if (data.peserta.selesai) setShowResults(true);
        setRoom((current) => ({
          ...current,
          nama: data.sesi.nama,
          kelasNama: data.sesi.kelasNama,
          mode: data.sesi.mode,
          jumlahPeserta: data.sesi.jumlahPeserta,
          status: data.sesi.status,
          mulaiPada: data.sesi.mulaiPada,
        }));
        setError("");

        if (data.sesi.status === "berlangsung" && !hasStarted.current) {
          hasStarted.current = true;
          setQuestionIndex(data.peserta.nomorSoalBerikutnya);
          setDeadline(data.sesi.mulaiPada + data.sesi.durasi * 1000);
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      }
    };

    refresh();
    const timer =
      playerState?.sesi.status === "berlangsung" ||
      playerState?.peserta.selesai
        ? null
        : window.setInterval(refresh, 1200);
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
    };
  }, [kode, player, playerState?.sesi.status, playerState?.peserta.selesai]);

  useEffect(() => {
    if (!player) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [player]);

  const joinGame = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const participant = await gameApi(`/sesi/game/${kode}/peserta`, {
        method: "POST",
        body: { nama, nis },
      });
      saveStudentFromGame({
        kelasId: participant.kelasId ?? room?.kelasId,
        nama: participant.nama,
        nis: participant.nis,
      });
      setPlayer(participant);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const durasiSoal = playerState?.sesi.durasi ?? 0;
  const submitAnswer = useCallback(async (choice) => {
    if (!player || answerSent.current || !deadline) return;
    answerSent.current = true;
    setSelectedAnswer(choice);
    setIsSending(true);
    setError("");
    try {
      const result = await gameApi(
        `/sesi/game/${kode}/peserta/${player.id}/jawaban`,
        {
          method: "POST",
          headers: { "X-Player-Token": player.token },
          body: {
            nomorSoal: questionIndex,
            pilihan: choice,
            waktuMs: Math.min(
              durasiSoal * 1000,
              Math.max(0, Date.now() - (deadline - durasiSoal * 1000))
            ),
          },
        }
      );
      setAnswerResult(result);
      setPlayerState((current) => ({
        ...current,
        peserta: {
          ...current.peserta,
          skor: result.skor,
          selesai: result.selesai,
          jumlahBenar:
            current.peserta.jumlahBenar + (result.benar ? 1 : 0),
        },
      }));
    } catch (requestError) {
      answerSent.current = false;
      setError(requestError.message);
    } finally {
      setIsSending(false);
    }
  }, [deadline, durasiSoal, kode, player, questionIndex]);

  const nextQuestion = () => {
    if (playerState.sesi.mode === "crossword") {
      setCrosswordAnswers((current) => ({
        ...current,
        [questionIndex + 1]: selectedAnswer ?? "",
      }));
    }
    if (answerResult?.selesai) {
      setShowResults(true);
      return;
    }
    setQuestionIndex((index) => index + 1);
    setDeadline(Date.now() + playerState.sesi.durasi * 1000);
    setSelectedAnswer(null);
    setTextAnswer("");
    setAnswerResult(null);
    answerSent.current = false;
    setNow(Date.now());
  };

  const updateCrosswordLetter = (cellKey, position, entry, value) => {
    const letter = value.toLocaleUpperCase().replace(/[^A-Z0-9]/g, "").slice(-1);
    setCrosswordLetters((current) => ({ ...current, [cellKey]: letter }));
    if (letter) {
      const nextCell = getEntryCellKeys(entry)[position + 1];
      if (nextCell) crosswordInputRefs.current.get(nextCell)?.focus();
    }
  };

  const currentQuestion = playerState?.soal?.[questionIndex];
  const crossword = playerState?.sesi.crossword;
  const crosswordEntry = crossword?.entries?.find(
    (entry) => entry.nomor === questionIndex + 1
  );
  const activeCrosswordCellKeys = crosswordEntry
    ? getEntryCellKeys(crosswordEntry)
    : [];
  const crosswordAnswer = activeCrosswordCellKeys
    .map((cellKey) => crosswordLetters[cellKey] ?? "")
    .join("");
  const crosswordAnswerComplete =
    Boolean(crosswordEntry) &&
    activeCrosswordCellKeys.every((cellKey) => Boolean(crosswordLetters[cellKey]));
  const crosswordCellMap = new Map(
    (crossword?.cells ?? []).map((cell) => [`${cell.row},${cell.column}`, cell])
  );
  const secondsLeft = deadline
    ? Math.max(0, Math.ceil((deadline - now) / 1000))
    : 0;
  const countdown = room?.mulaiPada
    ? Math.max(0, Math.ceil((room.mulaiPada - now) / 1000))
    : 0;
  const isPlaying =
    playerState?.sesi.status === "berlangsung" &&
    !playerState?.peserta.selesai &&
    currentQuestion;
  const isFinished = showResults;

  useEffect(() => {
    if (
      isPlaying &&
      secondsLeft === 0 &&
      !answerResult &&
      !isSending &&
      !answerSent.current
    ) {
      submitAnswer("");
    }
  }, [isPlaying, secondsLeft, answerResult, isSending, submitAnswer]);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-900 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 text-center text-white">
          <p className="text-sm font-bold uppercase tracking-widest text-cyan-300">
            ASALink Arena
          </p>
          <h1 className="mt-2 text-3xl font-black">Masuk Game Kuis</h1>
          <p className="mt-2 text-slate-300">Kode sesi: {kode}</p>
        </div>

        {error && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-100 p-4 text-sm text-rose-800">
            {error}
            {isPlaying && !answerResult && (
              <button
                type="button"
                onClick={() => submitAnswer(selectedAnswer ?? "")}
                className="ml-2 font-bold underline"
              >
                Kirim ulang jawaban
              </button>
            )}
          </p>
        )}

        {isLoading ? (
          <div className="rounded-3xl bg-white p-8 text-center">Memuat sesi...</div>
        ) : !room ? (
          <div className="rounded-3xl bg-white p-8 text-center">
            Sesi tidak dapat dimuat. Periksa kode game atau koneksi server.
          </div>
        ) : !player ? (
          <form onSubmit={joinGame} className="space-y-5 rounded-3xl bg-white p-6 shadow-xl sm:p-8">
            <div className="rounded-2xl bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">{room.kelasNama}</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">{room.nama}</h2>
              <p className="mt-2 text-sm text-slate-600">
                Isi nama dan NIS untuk masuk ke ruang kelas. Kamu belum bisa
                mengerjakan sebelum guru memulai permainan.
              </p>
            </div>
            <div>
              <label htmlFor="nama-siswa" className="mb-1 block text-sm font-semibold">
                Nama lengkap
              </label>
              <input
                id="nama-siswa"
                required
                maxLength={100}
                autoComplete="name"
                value={nama}
                onChange={(event) => setNama(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label htmlFor="nis-siswa" className="mb-1 block text-sm font-semibold">
                NIS
              </label>
              <input
                id="nis-siswa"
                required
                maxLength={30}
                autoComplete="off"
                value={nis}
                onChange={(event) => setNis(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <button
              type="submit"
              disabled={room.status !== "menunggu"}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {room.status === "menunggu" ? "Masuk ke Kelas" : "Sesi sudah dimulai"}
            </button>
          </form>
        ) : isFinished ? (
          <section className="rounded-3xl bg-white p-8 text-center shadow-xl">
            <p className="text-5xl" aria-hidden="true">🏆</p>
            <h2 className="mt-4 text-2xl font-black">Kuis selesai, {player.nama}!</h2>
            <p className="mt-4 text-5xl font-black text-indigo-700">
              {playerState.peserta.skor}
            </p>
            <p className="mt-1 text-slate-500">total poin</p>
            <p className="mt-4 font-semibold text-slate-700">
              Jawaban benar {playerState.peserta.jumlahBenar} dari {room.jumlahSoal} soal
            </p>
          </section>
        ) : isPlaying ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow">
              <div>
                <p className="text-sm text-slate-500">{room.nama}</p>
                <p className="font-bold">
                  Soal {questionIndex + 1} dari {playerState.sesi.jumlahSoal}
                </p>
              </div>
              <p className={`text-xl font-black ${secondsLeft <= 5 ? "text-rose-600" : "text-indigo-700"}`}>
                {secondsLeft} dtk
              </p>
            </div>
            {playerState.sesi.mode === "territory-grid" && (
              <div
                className="grid grid-cols-5 gap-2"
                aria-label="Petak yang berhasil dikuasai"
              >
                {Array.from(
                  { length: Math.max(10, playerState.sesi.jumlahSoal) },
                  (_, index) => (
                    <div
                      key={index}
                      className={`flex aspect-square items-center justify-center rounded-xl text-sm font-black ${
                        index < playerState.peserta.jumlahBenar
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-200 bg-white text-slate-300"
                      }`}
                    >
                      {index < playerState.peserta.jumlahBenar ? "★" : index + 1}
                    </div>
                  )
                )}
              </div>
            )}
            <div className="rounded-3xl bg-white p-6 shadow-xl sm:p-8">
              <p className="text-sm font-semibold text-indigo-600">{currentQuestion.mapel}</p>
              {playerState.sesi.mode !== "crossword" && (
                <h2 className="mt-3 text-xl font-bold leading-relaxed sm:text-2xl">
                  {currentQuestion.teks}
                </h2>
              )}
              {playerState.sesi.mode === "crossword" && crossword && (
                <div className="mt-6 space-y-6">
                  <div className="overflow-x-auto rounded-2xl bg-slate-100 p-3 sm:p-5">
                    <div
                      className="mx-auto grid w-fit gap-0.5"
                      style={{
                        gridTemplateColumns: `repeat(${crossword.columns}, 2.25rem)`,
                      }}
                      aria-label="Kotak teka-teki silang"
                    >
                      {Array.from(
                        { length: crossword.rows * crossword.columns },
                        (_, index) => {
                          const row = Math.floor(index / crossword.columns);
                          const column = index % crossword.columns;
                          const cellKey = `${row},${column}`;
                          const cell = crosswordCellMap.get(cellKey);
                          if (!cell) {
                            return (
                              <span
                                key={cellKey}
                                className="h-9 w-9 rounded-sm bg-slate-800"
                                aria-hidden="true"
                              />
                            );
                          }

                          const activePosition = activeCrosswordCellKeys.indexOf(cellKey);
                          const isActiveCell = activePosition >= 0;
                          return (
                            <label
                              key={cellKey}
                              className={`relative block h-9 w-9 rounded-sm border ${
                                isActiveCell
                                  ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-300"
                                  : "border-slate-400 bg-white"
                              }`}
                            >
                              {cell.number && (
                                <span className="pointer-events-none absolute left-0.5 top-0 z-10 text-[8px] font-semibold leading-none text-slate-600">
                                  {cell.number}
                                </span>
                              )}
                              <input
                                ref={(element) => {
                                  if (element) crosswordInputRefs.current.set(cellKey, element);
                                  else crosswordInputRefs.current.delete(cellKey);
                                }}
                                aria-label={`Kotak ${row + 1}, ${column + 1}`}
                                autoComplete="off"
                                autoCapitalize="characters"
                                inputMode="text"
                                maxLength={1}
                                value={crosswordLetters[cellKey] ?? ""}
                                disabled={
                                  !isActiveCell ||
                                  Boolean(answerResult) ||
                                  isSending ||
                                  secondsLeft === 0
                                }
                                onChange={(event) =>
                                  updateCrosswordLetter(
                                    cellKey,
                                    activePosition,
                                    crosswordEntry,
                                    event.target.value
                                  )
                                }
                                onKeyDown={(event) => {
                                  if (
                                    event.key === "Backspace" &&
                                    !crosswordLetters[cellKey] &&
                                    activePosition > 0
                                  ) {
                                    crosswordInputRefs.current
                                      .get(activeCrosswordCellKeys[activePosition - 1])
                                      ?.focus();
                                  }
                                }}
                                className="h-full w-full rounded-sm bg-transparent pt-1 text-center text-base font-black uppercase text-slate-900 outline-none disabled:cursor-default"
                              />
                            </label>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {["across", "down"].map((direction) => {
                      const entries = crossword.entries.filter(
                        (entry) => entry.direction === direction
                      );
                      return (
                        <section key={direction}>
                          <h3 className="mb-2 font-black text-slate-800">
                            {direction === "across" ? "Mendatar" : "Menurun"}
                          </h3>
                          <ol className="space-y-2">
                            {entries.map((entry) => {
                              const clueQuestion =
                                playerState.soal[entry.nomor - 1];
                              const isActive =
                                entry.nomor === questionIndex + 1;
                              const isAnswered = Boolean(
                                Object.hasOwn(crosswordAnswers, entry.nomor)
                              );
                              return (
                                <li
                                  key={entry.nomor}
                                  className={`rounded-xl border p-3 text-sm leading-5 ${
                                    isActive
                                      ? "border-indigo-300 bg-indigo-50 text-indigo-950"
                                      : isAnswered
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                        : "border-slate-200 bg-white text-slate-700"
                                  }`}
                                >
                                  <span className="mr-2 font-black">
                                    {entry.nomor}.
                                  </span>
                                  {clueQuestion?.teks}
                                  <span className="mt-1 block text-xs text-slate-500">
                                    {entry.answerLength} kotak
                                    {isActive && " • Sedang dikerjakan"}
                                    {isAnswered && " • Selesai"}
                                  </span>
                                </li>
                              );
                            })}
                          </ol>
                        </section>
                      );
                    })}
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-slate-700">
                      Petunjuk {crosswordEntry?.nomor} •{" "}
                      {crosswordEntry?.direction === "across" ? "Mendatar" : "Menurun"}
                      {" • "}
                      {crosswordEntry?.answerLength} kotak
                    </p>
                    <button
                      type="button"
                      disabled={
                        !crosswordAnswerComplete ||
                        Boolean(answerResult) ||
                        isSending ||
                        secondsLeft === 0
                      }
                      onClick={() => submitAnswer(crosswordAnswer)}
                      className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Periksa jawaban
                    </button>
                    {!crosswordAnswerComplete && secondsLeft > 0 && (
                      <p className="text-center text-xs text-slate-500">
                        Isi semua kotak pada petunjuk aktif untuk memeriksa jawaban.
                      </p>
                    )}
                  </div>
                </div>
              )}
              {playerState.sesi.mode === "essay" && (
                <div className="mt-6 space-y-3">
                  <label htmlFor="jawaban-teks" className="block text-sm font-semibold text-slate-700">
                    Jawaban kamu
                  </label>
                  <textarea
                    id="jawaban-teks"
                    rows={4}
                    maxLength={2000}
                    value={textAnswer}
                    onChange={(event) => setTextAnswer(event.target.value)}
                    disabled={Boolean(answerResult) || isSending || secondsLeft === 0}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                    placeholder="Tuliskan jawaban esai..."
                  />
                  <button
                    type="button"
                    disabled={Boolean(answerResult) || isSending || secondsLeft === 0}
                    onClick={() => submitAnswer(textAnswer.trim())}
                    className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    Kirim jawaban
                  </button>
                </div>
              )}
              {playerState.sesi.mode !== "essay" &&
                playerState.sesi.mode !== "crossword" && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {Object.entries(currentQuestion.opsi ?? {}).map(([key, text]) => (
                    <button
                      key={key}
                      type="button"
                      disabled={Boolean(answerResult) || isSending || secondsLeft === 0}
                      onClick={() => submitAnswer(key)}
                      className={`rounded-2xl border p-4 text-left font-medium transition disabled:cursor-default ${
                        selectedAnswer === key
                          ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                          : "border-slate-200 hover:border-indigo-400 hover:bg-indigo-50"
                      }`}
                    >
                      <span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 font-black">
                        {key}
                      </span>
                      {text}
                    </button>
                  ))}
                </div>
              )}

              {answerResult && (
                <div
                  role="status"
                  className={`mt-5 rounded-2xl p-4 ${
                    answerResult.benar
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  <p className="font-bold">
                    {selectedAnswer === ""
                      ? "Waktu habis!"
                      : answerResult.benar
                        ? "Jawaban benar!"
                        : "Jawaban belum tepat."}
                    {playerState.sesi.mode === "essay"
                      ? ` Jawaban acuan: ${answerResult.kunci}.`
                      : playerState.sesi.mode === "crossword"
                        ? ` Jawaban: ${answerResult.kunci}.`
                        : ` Kunci: ${answerResult.kunci}.`}
                  </p>
                  {answerResult.pembahasan && (
                    <p className="mt-1 text-sm">{answerResult.pembahasan}</p>
                  )}
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="mt-4 w-full rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white hover:bg-indigo-700"
                  >
                    {answerResult.selesai ? "Lihat Hasil" : "Soal Berikutnya"}
                  </button>
                </div>
              )}
              {isSending && (
                <p className="mt-4 text-center text-sm text-slate-500">Menyimpan jawaban...</p>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-white p-8 text-center shadow-xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-3xl">
              ⏳
            </div>
            <h2 className="mt-5 text-2xl font-black">Kamu sudah masuk kelas!</h2>
            <p className="mt-2 text-slate-600">
              Halo, {player.nama}. Tunggu guru memulai game. Semua siswa akan
              mulai bersama.
            </p>
            {room.status === "hitung-mundur" && (
              <p className="mt-6 text-5xl font-black text-indigo-700">
                {countdown > 0 ? countdown : "Siap!"}
              </p>
            )}
            <p className="mt-4 text-sm text-slate-500">
              {playerState?.sesi.jumlahPeserta ?? room.jumlahPeserta ?? 1} siswa di ruang
              {" • "}{room.kelasNama}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
