import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCrossword,
  createCrosswordWorksheet,
  normalizeCrosswordAnswer,
} from "./crossword.js";

test("builds a numbered crossword grid from selected question answers", () => {
  const crossword = buildCrossword([
    {
      teks: "Ibu kota Indonesia?",
      kunci: "A",
      opsi: { A: "Jakarta" },
      jawabanEsai: "",
    },
    { teks: "Raja kecil?", kunci: "B", opsi: { B: "Raja" } },
  ]);

  assert.equal(crossword.entries.length, 2);
  assert.equal(crossword.entries[0].answer, "JAKARTA");
  assert.notEqual(crossword.entries[0].direction, crossword.entries[1].direction);
  assert.equal(crossword.rows > 0, true);
  assert.equal(crossword.columns > 0, true);
  assert.equal(crossword.cells.length > 0, true);
});

test("creates a printable worksheet and escapes question text", () => {
  const crossword = buildCrossword([
    { teks: "Simbol <unsur>?", kunci: "A", opsi: { A: "Emas" } },
  ]);
  const worksheet = createCrosswordWorksheet(crossword, "TTS & Kuis");

  assert.match(worksheet, /TTS &amp; Kuis/);
  assert.match(worksheet, /Simbol &lt;unsur&gt;/);
  assert.match(worksheet, /Cetak \/ Simpan sebagai PDF/);
});

test("uses essay answer references and omits answers that cannot connect", () => {
  const crossword = buildCrossword([
    {
      teks: "Jelaskan prosesnya",
      tipe: "Esai",
      jawabanEsai: "Dua Kata",
    },
    {
      teks: "Nama kota?",
      tipe: "Pilihan ganda",
      kunci: "A",
      opsi: { A: "Kota" },
    },
    {
      teks: "Jawaban terpisah?",
      tipe: "Esai",
      jawabanEsai: "ZZZZ",
    },
  ]);

  assert.equal(crossword.entries[0].answer, "DUAKATA");
  assert.equal(crossword.entries.length, 2);
  assert.deepEqual(crossword.unplaced, [2]);
});

test("uses short TTS keywords and skips overlong answer references", () => {
  const crossword = buildCrossword([
    {
      teks: "Jelaskan prosesnya",
      tipe: "Esai",
      jawabanEsai: "Jawaban acuan yang cukup panjang untuk penilaian esai",
      jawabanTts: "Kata",
    },
    {
      teks: "Jawaban panjang",
      tipe: "Esai",
      jawabanEsai: "a".repeat(2000),
    },
    {
      teks: "Kota?",
      tipe: "Esai",
      jawabanEsai: "Tali",
      jawabanTts: " ",
    },
  ]);

  assert.equal(normalizeCrosswordAnswer("Kata kunci-1"), "KATAKUNCI1");
  assert.equal(crossword.entries[0].answer, "KATA");
  assert.equal(crossword.unplaced.includes(1), true);
});

test("places every crossword answer so it intersects the shared grid", () => {
  const crossword = buildCrossword([
    { teks: "Clue one", tipe: "Esai", jawabanEsai: "KATA" },
    { teks: "Clue two", tipe: "Esai", jawabanEsai: "TALI" },
    { teks: "Clue three", tipe: "Esai", jawabanEsai: "LIMA" },
  ]);
  const entryCells = crossword.entries.map((entry) => {
    const cells = [];
    for (let index = 0; index < entry.answer.length; index += 1) {
      cells.push(
        entry.direction === "across"
          ? `${entry.row},${entry.column + index}`
          : `${entry.row + index},${entry.column}`
      );
    }
    return new Set(cells);
  });

  assert.equal(crossword.entries.length, 3);
  assert.equal(
    entryCells.slice(1).every((cells) =>
      entryCells[0].size &&
      [...cells].some((cell) => entryCells[0].has(cell))
    ),
    true
  );
});
