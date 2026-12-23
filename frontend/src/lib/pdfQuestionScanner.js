import * as pdfjs from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createWorker } from "tesseract.js";
import { parseQuestionText } from "./questionTextParser";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function getPageText(items) {
  let text = "";
  let previousY;
  let previousHasEOL = false;

  for (const item of items) {
    if (typeof item.str !== "string") continue;
    const y = item.transform?.[5];
    const startsNewLine =
      previousHasEOL ||
      (typeof y === "number" &&
        typeof previousY === "number" &&
        Math.abs(y - previousY) > 2);

    if (text) text += startsNewLine ? "\n" : " ";
    text += item.str;
    previousY = typeof y === "number" ? y : previousY;
    previousHasEOL = Boolean(item.hasEOL);
  }

  return text.trim();
}

function needsOcr(text) {
  const hasQuestionMarker = /^\s*\d{1,3}[.)]\s+/m.test(text);
  const optionLabels = new Set(
    [...text.matchAll(/(^|\s)([A-D])[.)]\s+/gim)].map((match) =>
      match[2].toUpperCase()
    )
  );
  return !hasQuestionMarker && optionLabels.size < 2;
}

async function recognizePage(page, ocrWorker) {
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Browser tidak dapat membuat kanvas untuk OCR.");

  await page.render({ canvas, canvasContext: context, viewport }).promise;
  const result = await ocrWorker.recognize(canvas);
  return result.data.text.trim();
}

export async function scanPdfQuestions(file, onProgress = () => {}) {
  let loadingTask;
  let pdfDocument;
  let ocrWorker;

  try {
    loadingTask = pdfjs.getDocument({
      data: await file.arrayBuffer(),
    });
    pdfDocument = await loadingTask.promise;

    const pageTexts = [];
    const ocrPageTexts = Array(pdfDocument.numPages).fill("");
    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();
      let text = getPageText(content.items);

      if (needsOcr(text)) {
        if (!ocrWorker) {
          ocrWorker = await createWorker("ind+eng", 1, {
            logger: ({ status, progress }) => {
              onProgress({
                message: `OCR: ${status}`,
                progress: progress ?? 0,
              });
            },
          });
        }

        const ocrText = await recognizePage(page, ocrWorker);
        ocrPageTexts[pageNumber - 1] = ocrText;
        if (ocrText.length > text.length) text = ocrText;
      }

      pageTexts.push(text);
      onProgress({
        message: `Membaca halaman ${pageNumber} dari ${pdfDocument.numPages}`,
        progress: pageNumber / pdfDocument.numPages,
      });
    }

    let questions = parseQuestionText(pageTexts.join("\n"));
    if (questions.length < 2) {
      try {
        onProgress({ message: "Memeriksa ulang PDF dengan OCR", progress: 0 });
        if (!ocrWorker) {
          ocrWorker = await createWorker("ind+eng", 1, {
            logger: ({ status, progress }) => {
              onProgress({
                message: `OCR: ${status}`,
                progress: progress ?? 0,
              });
            },
          });
        }

        for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
          if (!ocrPageTexts[pageNumber - 1]) {
            const page = await pdfDocument.getPage(pageNumber);
            ocrPageTexts[pageNumber - 1] = await recognizePage(page, ocrWorker);
          }
          onProgress({
            message: `Memeriksa ulang halaman ${pageNumber} dari ${pdfDocument.numPages}`,
            progress: pageNumber / pdfDocument.numPages,
          });
        }

        const ocrQuestions = parseQuestionText(ocrPageTexts.join("\n"));
        if (ocrQuestions.length > questions.length) questions = ocrQuestions;
      } catch (error) {
        if (!questions.length) throw error;
        const detail = error instanceof Error ? error.message : String(error);
        onProgress({
          message: `OCR tambahan gagal; hasil teks PDF tetap digunakan. ${detail}`,
          progress: 1,
        });
      }
    }

    if (!questions.length) {
      throw new Error(
        "Soal tidak ditemukan. Pastikan PDF berisi teks atau hasil scan yang terbaca."
      );
    }
    return questions;
  } finally {
    try {
      if (ocrWorker) await ocrWorker.terminate();
    } finally {
      if (loadingTask) await loadingTask.destroy();
    }
  }
}
