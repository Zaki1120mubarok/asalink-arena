import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuestionText } from "./questionTextParser.js";

test("extracts numbered questions, options, and answer keys", () => {
  const questions = parseQuestionText(
    [
      "1. Berapakah 2 + 2?",
      "A. 3",
      "B. 4",
      "C. 5",
      "D. 6",
      "2. Ibu kota Indonesia adalah?",
      "A. Bandung",
      "B. Surabaya",
      "C. Jakarta",
      "D. Medan",
      "Kunci Jawaban",
      "1. B",
      "2. C",
    ].join("\n")
  );

  assert.deepEqual(questions, [
    {
      teks: "Berapakah 2 + 2?",
      tipe: "Pilihan ganda",
      opsi: { A: "3", B: "4", C: "5", D: "6" },
      kunci: "B",
      jawabanEsai: "",
    },
    {
      teks: "Ibu kota Indonesia adalah?",
      tipe: "Pilihan ganda",
      opsi: { A: "Bandung", B: "Surabaya", C: "Jakarta", D: "Medan" },
      kunci: "C",
      jawabanEsai: "",
    },
  ]);
});

test("leaves an undetected answer key blank for teacher review", () => {
  const [question] = parseQuestionText("Pertanyaan singkat?\nA. Satu\nB. Dua");

  assert.equal(question.kunci, "");
  assert.equal(question.teks, "Pertanyaan singkat?");
  assert.equal(question.opsi.A, "Satu");
  assert.equal(question.opsi.B, "Dua");
});

test("keeps a sectioned answer key out of the last option", () => {
  const [question] = parseQuestionText(
    [
      "1. Berapakah x jika x - y = 3?",
      "A. 2",
      "B. 3",
      "C. 4",
      "D. 5Bagian II: Kunci Jawaban & Pembahasan No Jawaban Pembahasan Lengkap 1 C Dari x - y = 3",
    ].join("\n")
  );

  assert.equal(question.opsi.D, "5");
  assert.equal(question.kunci, "C");
});

test("extracts more than five questions when PDF text is flattened onto one line", () => {
  const documentText = Array.from({ length: 12 }, (_, index) => {
    const number = index + 1;
    return `${number}. Pertanyaan ${number}? A. Alpha B. Beta C. Gamma D. Delta`;
  }).join(" ");

  const questions = parseQuestionText(documentText);

  assert.equal(questions.length, 12);
  assert.equal(questions[11].teks, "Pertanyaan 12?");
  assert.equal(questions[11].opsi.D, "Delta");
});

test("extracts compactly spaced questions and options recognized by OCR", () => {
  const documentText = Array.from({ length: 5 }, (_, index) => {
    const number = index + 1;
    return `${number}.Pertanyaan ${number}? A.Alpha B.Beta C.Gamma D.Delta`;
  }).join(" ");

  const questions = parseQuestionText(documentText);

  assert.equal(questions.length, 5);
  assert.equal(questions[4].teks, "Pertanyaan 5?");
  assert.equal(questions[4].opsi.D, "Delta");
});

test("extracts questions labeled with 'Soal N —' and their answer keys", () => {
  const documentText = [
    "LEMBAR LATIHAN SOAL",
    "Bagian I: Soal Pilihan Ganda",
    "Soal 1 — Sistem Persamaan Linear Jika 2x + 3y = 16 dan x - y = 3, maka nilai 3x + 2y adalah…",
    "A. 17",
    "B. 18",
    "C. 19",
    "D. 20",
    "Soal 2 — Persamaan Kuadrat Akar-akar persamaan kuadrat x2 - 5x + 6 = 0 adalah x1 dan x2. Nilai x1 kuadrat + x2 kuadrat adalah…",
    "A. 11",
    "B. 13",
    "C. 17",
    "D. 25",
    "Soal 3 — Fungsi Komposisi Diketahui fungsi f(x) = 3x - 4 dan g(x) = x2 + 1. Nilai dari (f o g)(2) adalah…",
    "A. 11",
    "B. 14",
    "C. 15",
    "D. 20",
    "Soal 4 — Barisan Aritmetika Suku ke-3 adalah 11 dan suku ke-7 adalah 23. Jumlah 10 suku pertama adalah…",
    "A. 165",
    "B. 170",
    "C. 185",
    "D. 200\n\nLatihan Soal Matematika Pilihan Ganda Page 1 of 2",
    "Soal 5 — Logaritma Nilai dari 2 log 8 + 2 log 12 - 2 log 6 adalah…",
    "A. 2",
    "B. 3",
    "C. 4",
    "D. 5",
    "Bagian II: Kunci Jawaban & Pembahasan",
    "No Jawaban Pembahasan Lengkap",
    "1 C Dari penyelesaian persamaan maka nilai 19.",
    "2 B Diketahui akar-akar persamaan maka nilai 13.",
    "3 A Hitung fungsi komposisi maka hasilnya 11.",
    "4 C Selisih suku: U7 - U3 = 4b = 12, maka jumlahnya 185.",
    "5 C Gunakan sifat logaritma maka hasilnya 4.",
  ].join("\n");

  const questions = parseQuestionText(documentText);

  assert.equal(questions.length, 5);
  assert.equal(questions[0].teks.startsWith("Sistem Persamaan Linear"), true);
  assert.equal(questions[0].opsi.C, "19");
  assert.equal(questions[0].kunci, "C");
  assert.equal(questions[4].teks.startsWith("Logaritma"), true);
  assert.equal(questions[4].opsi.D, "5");
  assert.equal(questions[4].kunci, "C");
  assert.equal(questions[3].opsi.D, "200");
  assert.equal(questions[3].kunci, "C");
});

test("recognizes essay questions in the same scan as multiple-choice questions", () => {
  const questions = parseQuestionText(
    "1. Hasil 2 + 2?\nA. 3\nB. 4\n2. Jelaskan alasan jawaban nomor satu."
  );

  assert.equal(questions.length, 2);
  assert.equal(questions[0].tipe, "Pilihan ganda");
  assert.equal(questions[1].tipe, "Esai");
  assert.equal(questions[1].teks, "Jelaskan alasan jawaban nomor satu.");
});

test("removes a PDF heading before an essay question labeled Soal", () => {
  const [question] = parseQuestionText(
    "Perbedaan Game Mode dan Mode Ujian\nSoal: Jelaskan mengapa mode permainan perlu dipisahkan."
  );

  assert.equal(question.tipe, "Esai");
  assert.equal(
    question.teks,
    "Jelaskan mengapa mode permainan perlu dipisahkan."
  );
});

test("splits multiple unnumbered essay questions labeled Soal", () => {
  const questions = parseQuestionText(
    "Latihan Esai\nSoal: Jelaskan perubahan wujud benda.\nSoal: Uraikan proses fotosintesis."
  );

  assert.equal(questions.length, 2);
  assert.equal(questions[0].teks, "Jelaskan perubahan wujud benda.");
  assert.equal(questions[1].teks, "Uraikan proses fotosintesis.");
});

test("reads numbered essay answer keys and colon-separated question markers", () => {
  const questions = parseQuestionText(
    [
      "Soal 1: Berapakah hasil 2 + 2?",
      "A. 3",
      "B. 4",
      "Soal 2: Jelaskan proses tumbuhan membuat makanan.",
      "Kunci Jawaban:",
      "1: B",
      "2: Fotosintesis mengubah air dan karbon dioksida menjadi glukosa.",
    ].join("\n")
  );

  assert.equal(questions.length, 2);
  assert.equal(questions[0].tipe, "Pilihan ganda");
  assert.equal(questions[0].kunci, "B");
  assert.equal(questions[1].tipe, "Esai");
  assert.equal(
    questions[1].jawabanEsai,
    "Fotosintesis mengubah air dan karbon dioksida menjadi glukosa."
  );
});

test("does not mistake a PDF page counter for an essay answer", () => {
  const [question] = parseQuestionText(
    "Soal: Jelaskan proses fotosintesis.\nKunci Jawaban:\n1 of 2"
  );

  assert.equal(question.tipe, "Esai");
  assert.equal(question.jawabanEsai, "");
});

test("splits numbered essays with inline keys across multiple PDF pages", () => {
  const questions = parseQuestionText(
    [
      "Latihan Soal Esai",
      "1. Judul soal pertama",
      "Soal: Pertanyaan pertama?",
      "Kunci Jawaban: Jawaban lengkap pertama.",
      "2. Judul soal kedua",
      "Soal: Pertanyaan kedua?",
      "Kunci Jawaban: Jawaban lengkap kedua.",
      "3. Judul soal ketiga",
      "Soal: Pertanyaan ketiga?",
      "Kunci Jawaban: Jawaban lengkap ketiga.",
      "4. Judul soal keempat",
      "Soal: Pertanyaan keempat?",
      "Kunci Jawaban: Jawaban lengkap keempat.",
      "Latihan Soal Esai Page 1 of 2",
      "5. Judul soal kelima",
      "Soal: Pertanyaan kelima?",
      "Kunci Jawaban: Jawaban lengkap kelima.",
      "Latihan Soal Esai Page 2 of 2",
    ].join("\n")
  );

  assert.equal(questions.length, 5);
  assert.equal(questions[0].teks, "Pertanyaan pertama?");
  assert.equal(questions[0].jawabanEsai, "Jawaban lengkap pertama.");
  assert.equal(questions[4].teks, "Pertanyaan kelima?");
  assert.equal(questions[4].jawabanEsai, "Jawaban lengkap kelima.");
});
