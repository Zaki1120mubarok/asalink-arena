import assert from "node:assert/strict";
import test from "node:test";
import {
  buatSesi,
  cariSesi,
  gabungPeserta,
  jawabSoal,
  mulaiSesi,
} from "./sesi.model.js";
import {
  buatSesiEsai,
  buatSesiGame,
  buatSesiSpinning,
  buatSesiTts,
} from "../controllers/sesi.controller.js";

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function createEssayGame(answer) {
  const session = buatSesi({
    nama: "Tes esai",
    kelasNama: "Kelas",
    mode: "essay",
    durasi: 120,
    soal: [{ teks: "Pertanyaan?", jawabanEsai: answer }],
  });
  const player = gabungPeserta(session, "Siswa", session.kode);
  session.status = "berlangsung";
  return { session, player };
}

test("accepts a close essay answer and rejects a substantially different one", () => {
  const closeAnswer = createEssayGame("Fotosintesis menghasilkan glukosa");
  const closeResult = jawabSoal(
    closeAnswer.session,
    closeAnswer.player,
    0,
    "Fotosintesis menghaslkan glukosa",
    30_000
  );
  assert.equal(closeResult.benar, true);

  const differentAnswer = createEssayGame("Fotosintesis menghasilkan glukosa");
  const differentResult = jawabSoal(
    differentAnswer.session,
    differentAnswer.player,
    0,
    "Proses pernapasan manusia",
    30_000
  );
  assert.equal(differentResult.benar, false);
});

test("accepts a crossword answer matching its essay answer reference", () => {
  const session = buatSesi({
    nama: "Tes teka-teki silang",
    kelasNama: "Kelas",
    mode: "crossword",
    durasi: 30,
    soal: [{
      teks: "Jarak tempuh?",
      tipe: "Esai",
      jawabanEsai: "120 m",
      kunci: "120 m",
    }],
  });
  const player = gabungPeserta(session, "Siswa", session.kode);
  session.status = "berlangsung";

  const result = jawabSoal(session, player, 0, "120m", 5_000);

  assert.equal(result.benar, true);
});

test("accepts essay questions as crossword sources", () => {
  const response = createResponse();
  const crossword = {
    rows: 4,
    columns: 4,
    entries: [
      { nomor: 1, row: 1, column: 0, direction: "across", answerLength: 4 },
      { nomor: 2, row: 0, column: 1, direction: "down", answerLength: 4 },
    ],
    cells: [
      { row: 1, column: 0, number: 1 },
      { row: 1, column: 1, number: null },
      { row: 1, column: 2, number: null },
      { row: 1, column: 3, number: null },
      { row: 0, column: 1, number: 2 },
      { row: 2, column: 1, number: null },
      { row: 3, column: 1, number: null },
    ],
  };

  buatSesiGame({
    body: {
      nama: "TTS esai",
      kelasNama: "Kelas",
      kelasId: "kelas-1",
      mode: "crossword",
      durasi: 30,
      questions: [
        {
          teks: "Satuan huruf dari istilah A?",
          tipe: "Esai",
          jawabanEsai: "Jawaban acuan panjang yang dipakai untuk mode esai",
          jawabanTts: "KATA",
        },
        {
          teks: "Benda untuk mengikat?",
          tipe: "Esai",
          jawabanEsai: "TALI",
        },
      ],
      crossword,
    },
  }, response);

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.data.jumlahSoal, 2);
  assert.equal(cariSesi(response.body.data.kode).soal[0].kunci, "KATA");
});

test("rejects crossword answers without a valid short keyword", () => {
  const response = createResponse();
  buatSesiTts(
    {
      body: {
        nama: "TTS tanpa kata kunci",
        kelasNama: "Kelas",
        mode: "crossword",
        durasi: 30,
        questions: [
          { teks: "Pertanyaan satu?", tipe: "Esai", jawabanEsai: "J".repeat(41) },
          { teks: "Pertanyaan dua?", tipe: "Esai", jawabanEsai: "TALI" },
        ],
        crossword: {
          rows: 4,
          columns: 4,
          entries: [
            { nomor: 1, row: 1, column: 0, direction: "across", answerLength: 4 },
            { nomor: 2, row: 0, column: 1, direction: "down", answerLength: 4 },
          ],
          cells: [
            { row: 1, column: 0, number: 1 },
            { row: 1, column: 1, number: null },
            { row: 1, column: 2, number: null },
            { row: 1, column: 3, number: null },
            { row: 0, column: 1, number: 2 },
            { row: 2, column: 1, number: null },
            { row: 3, column: 1, number: null },
          ],
        },
      },
    },
    response
  );

  assert.equal(response.statusCode, 400);
});

test("accepts essay questions in the teacher-led spinning backend", () => {
  const response = createResponse();
  buatSesiSpinning({
    body: {
      nama: "Spinning esai",
      kelasNama: "Kelas",
      kelasId: "kelas-1",
      mode: "spinning",
      durasi: 30,
      questions: [{
        teks: "Jelaskan fotosintesis",
        tipe: "Esai",
        jawabanEsai: "Proses tumbuhan membuat makanan",
      }],
    },
  }, response);

  assert.equal(response.statusCode, 201);
  assert.equal(
    cariSesi(response.body.data.kode).soal[0].jawabanEsai,
    "Proses tumbuhan membuat makanan"
  );
});

test("rejects multiple-choice questions in TTS and spinning backends", () => {
  for (const [mode, createModeSession] of [
    ["crossword", buatSesiTts],
    ["spinning", buatSesiSpinning],
  ]) {
    const response = createResponse();
    createModeSession({
      body: {
        nama: `${mode} pilihan ganda`,
        kelasNama: "Kelas",
        mode,
        durasi: 30,
        questions: [{
          teks: "Hasil 2 + 2?",
          tipe: "Pilihan ganda",
          opsi: { A: "3", B: "4" },
          kunci: "B",
        }],
      },
    }, response);

    assert.equal(response.statusCode, 400);
  }
});

test("mode-specific essay endpoint rejects requests for a different mode", () => {
  const response = createResponse();
  buatSesiEsai({
    body: {
      nama: "Mode salah",
      kelasNama: "Kelas",
      mode: "spinning",
      durasi: 30,
      questions: [],
    },
  }, response);

  assert.equal(response.statusCode, 400);
});

test("allows a teacher-led spinning session without student accounts", () => {
  const session = buatSesi({
    nama: "Putar soal",
    kelasNama: "Kelas",
    mode: "spinning",
    durasi: 30,
    soal: [
      {
        teks: "Pertanyaan?",
        opsi: { A: "Benar", B: "Salah" },
        kunci: "A",
      },
    ],
  });

  assert.equal(mulaiSesi(session), true);
  assert.equal(session.status, "hitung-mundur");
});
