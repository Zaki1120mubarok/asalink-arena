export function normalizeCrosswordAnswer(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function getQuestionAnswer(question) {
  const answerOption = Object.entries(question.opsi ?? {}).find(
    ([key]) => key.toUpperCase() === String(question.kunci ?? "").toUpperCase()
  )?.[1];
  const tipe = String(question.tipe ?? "").trim().toLocaleLowerCase();
  return normalizeCrosswordAnswer(
    ["esai", "essay"].includes(tipe)
      ? String(question.jawabanTts ?? "").trim() || question.jawabanEsai
      : answerOption
  );
}

function canPlace(word, row, column, direction, cells) {
  if (cells.has(`${row},${column}`)) return 0;
  let intersections = 0;
  const deltaRow = direction === "down" ? 1 : 0;
  const deltaColumn = direction === "across" ? 1 : 0;
  const before = `${row - deltaRow},${column - deltaColumn}`;
  const after = `${row + deltaRow * word.length},${column + deltaColumn * word.length}`;
  if (cells.has(before) || cells.has(after)) return 0;

  for (let index = 0; index < word.length; index += 1) {
    const currentRow = row + deltaRow * index;
    const currentColumn = column + deltaColumn * index;
    const key = `${currentRow},${currentColumn}`;
    const existing = cells.get(key);
    if (existing) {
      if (
        existing.letter !== word[index] ||
        existing.directions.includes(direction)
      ) {
        return 0;
      }
      intersections += 1;
      continue;
    }

    const sideCells =
      direction === "across"
        ? [`${currentRow - 1},${currentColumn}`, `${currentRow + 1},${currentColumn}`]
        : [`${currentRow},${currentColumn - 1}`, `${currentRow},${currentColumn + 1}`];
    if (sideCells.some((side) => cells.has(side))) return 0;
  }
  return intersections;
}

export function buildCrossword(questions) {
  const entries = questions.map((question, questionIndex) => ({
    questionIndex,
    nomor: questionIndex + 1,
    clue: question.teks,
    answer: getQuestionAnswer(question),
  }));
  const placeableEntries = entries.filter(
    (entry) => entry.answer.length >= 2 && entry.answer.length <= 40
  );
  const cells = new Map();
  const placed = [];
  let maxRow = 0;

  [...placeableEntries]
    .sort((first, second) => second.answer.length - first.answer.length)
    .forEach((entry) => {
      let best = null;
      if (placed.length) {
        for (const existing of cells.values()) {
          for (let index = 1; index < entry.answer.length; index += 1) {
            if (entry.answer[index] !== existing.letter) continue;
            const candidates = [
              {
                direction: "across",
                row: existing.row,
                column: existing.column - index,
              },
              {
                direction: "down",
                row: existing.row - index,
                column: existing.column,
              },
            ];
            for (const candidate of candidates) {
              const intersections = canPlace(
                entry.answer,
                candidate.row,
                candidate.column,
                candidate.direction,
                cells
              );
              if (intersections && (!best || intersections > best.intersections)) {
                best = { ...candidate, intersections };
              }
            }
          }
        }
      }

      if (placed.length && !best) return;
      const placement = best ?? { row: 0, column: 0, direction: "across" };
      const deltaRow = placement.direction === "down" ? 1 : 0;
      const deltaColumn = placement.direction === "across" ? 1 : 0;
      for (let index = 0; index < entry.answer.length; index += 1) {
        const row = placement.row + deltaRow * index;
        const column = placement.column + deltaColumn * index;
        const key = `${row},${column}`;
        const current = cells.get(key);
        cells.set(key, {
          row,
          column,
          letter: entry.answer[index],
          number: index === 0 ? entry.nomor : current?.number,
          directions: [...(current?.directions ?? []), placement.direction],
        });
        maxRow = Math.max(maxRow, row);
      }
      placed.push({
        ...entry,
        ...placement,
      });
    });

  if (!cells.size) {
    return {
      entries: [],
      rows: 0,
      columns: 0,
      cells: [],
      unplaced: questions.map((_, index) => index),
    };
  }
  const orderedEntries = placed.sort(
    (first, second) => first.questionIndex - second.questionIndex
  );
  const numberMap = new Map(
    orderedEntries.map((entry, index) => [entry.nomor, index + 1])
  );
  const minRow = Math.min(...[...cells.values()].map((cell) => cell.row));
  const minColumn = Math.min(...[...cells.values()].map((cell) => cell.column));
  const maxColumn = Math.max(...[...cells.values()].map((cell) => cell.column));
  const normalizedEntries = orderedEntries.map((entry, index) => ({
    ...entry,
    nomor: index + 1,
    row: entry.row - minRow,
    column: entry.column - minColumn,
  }));
  const normalizedCells = [...cells.values()].map((cell) => ({
    ...cell,
    number: cell.number ? numberMap.get(cell.number) : null,
    row: cell.row - minRow,
    column: cell.column - minColumn,
  }));

  return {
    entries: normalizedEntries,
    rows: maxRow - minRow + 1,
    columns: maxColumn - minColumn + 1,
    cells: normalizedCells,
    unplaced: entries
      .filter((entry) => !placed.some((placedEntry) => placedEntry.questionIndex === entry.questionIndex))
      .map((entry) => entry.questionIndex),
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

export function createCrosswordWorksheet(crossword, title) {
  const cellMap = new Map(
    crossword.cells.map((cell) => [`${cell.row},${cell.column}`, cell])
  );
  const grid = Array.from({ length: crossword.rows }, (_, row) =>
    `<tr>${Array.from({ length: crossword.columns }, (_, column) => {
      const cell = cellMap.get(`${row},${column}`);
      return `<td class="${cell ? "filled" : "blocked"}">${cell?.number ?? ""}</td>`;
    }).join("")}</tr>`
  ).join("");
  const clues = crossword.entries
    .map((entry) => {
      const direction = entry.direction === "across" ? "Mendatar" : "Menurun";
      return `<li><strong>${entry.nomor} (${direction}):</strong> ${escapeHtml(entry.clue)}</li>`;
    })
    .join("");

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
body{font:16px Arial,sans-serif;margin:32px;color:#111}h1{font-size:24px}
table{border-collapse:collapse;margin:24px 0}td{width:32px;height:32px;border:1px solid #222;position:relative;font-size:9px;vertical-align:top;padding:2px}
td:not(.filled){border-color:transparent}.filled{background:#fff}.blocked{background:#111;border-color:#111}
ol{padding-left:24px}li{margin:10px 0;line-height:1.5}
@media print{body{margin:12mm}.print{display:none}}
</style>
</head>
<body>
<button class="print" onclick="window.print()">Cetak / Simpan sebagai PDF</button>
<h1>${escapeHtml(title)}</h1>
<p>Isi kotak berdasarkan petunjuk mendatar dan menurun.</p>
<table aria-label="Kotak teka-teki silang">${grid}</table>
<h2>Petunjuk</h2><ol>${clues}</ol>
</body>
</html>`;
}
