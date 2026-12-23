function findAnswerKeyHeading(text) {
  return (
    /bagian\s+(?:ii|2|dua)\s*[:.)-]\s*(?:kunci(?:\s+jawaban)?|daftar\s+jawaban)\b/i.exec(
      text
    ) ||
    /^\s*(?:kunci(?:\s+jawaban)?|daftar\s+jawaban|jawaban\s+esai)(?:\s*(?:&|dan)\s*pembahasan)?\s*:?\s*$/im.exec(
      text
    )
  );
}

function getAnswerKeyMap(text, heading) {
  if (!heading) return new Map();

  const answerKeyText = text
    .slice(heading.index + heading[0].length)
    .replace(
      /^\s*(?:page\s*)?\d{1,3}\s*(?:of|dari|\/)\s*\d{1,3}\s*$/gim,
      ""
    );
  const answers = new Map();
  const markers = [
    ...answerKeyText.matchAll(
      /(^|\s)(?:soal\s*)?(\d{1,3})(?:\s*[.):\-–—]\s*|[ \t]+)/gim
    ),
  ];
  for (let index = 0; index < markers.length; index += 1) {
    const match = markers[index];
    const number = Number(match[2]);
    const answerStart = match.index + match[0].length;
    const answerEnd = markers[index + 1]?.index ?? answerKeyText.length;
    const answer = answerKeyText
      .slice(answerStart, answerEnd)
      .trim()
      .replace(/^(?:jawaban|kunci)\s*[:\-]\s*/i, "");
    if (/^(?:of|dari)\s+\d{1,3}\b/i.test(answer)) continue;
    const choiceKey = /^([A-D])(?:\b|[.)])/i.exec(answer)?.[1];
    if (answer && !answers.has(number)) {
      answers.set(number, choiceKey ? choiceKey.toUpperCase() : answer);
    }
  }
  return answers;
}

function findQuestionMarkers(text) {
  const labeledMarkers = [
    ...text.matchAll(/^\s*soal\s*:\s*/gim),
  ].map((marker, index) => ({
    number: index + 1,
    index: marker.index,
    text: marker[0],
  }));

  const lineMarkers = [
    ...text.matchAll(
      /^\s*(?:(?:soal|nomor)\s*)?(?:ke[- ]?)?(\d{1,3})\s*(?:[.):]|\s*[–—-])\s*/gim
    ),
  ].map((marker) => ({
    number: Number(marker[1]),
    index: marker.index,
    text: marker[0],
  }));
  lineMarkers.push(
    ...[...text.matchAll(/^\s*(\d{1,3})\s*$/gim)].map((marker) => ({
      number: Number(marker[1]),
      index: marker.index,
      text: marker[0],
    }))
  );
  lineMarkers.sort((first, second) => first.index - second.index);
  if (lineMarkers.length > 1) return lineMarkers;
  if (labeledMarkers.length > 1) return labeledMarkers;

  const inlineMarkers = [
    ...text.matchAll(
      /(^|\s)(?:(?:soal|nomor)\s*)?(?:ke[- ]?)?(\d{1,3})\s*(?:[.):]|\s*[–—-])\s*/gim
    ),
  ].map((marker) => ({
    number: Number(marker[2]),
    index: marker.index + marker[1].length,
    text: marker[0].slice(marker[1].length),
  }));
  const firstQuestionIndex = inlineMarkers.findIndex(
    (marker) => marker.number === 1
  );
  if (firstQuestionIndex < 0) return lineMarkers;

  const sequentialMarkers = [inlineMarkers[firstQuestionIndex]];
  let nextNumber = 2;
  for (const marker of inlineMarkers.slice(firstQuestionIndex + 1)) {
    if (marker.number === nextNumber) {
      sequentialMarkers.push(marker);
      nextNumber += 1;
    }
  }
  if (sequentialMarkers.length > 1) return sequentialMarkers;
  return labeledMarkers.length ? labeledMarkers : lineMarkers;
}

export function parseQuestionText(text) {
  const answerKeyHeading = findAnswerKeyHeading(text);
  const answerKeys = getAnswerKeyMap(text, answerKeyHeading);
  const questionText = answerKeyHeading
    ? text.slice(0, answerKeyHeading.index)
    : text;
  const markers = findQuestionMarkers(questionText);
  const blocks = markers.length
    ? markers.map((marker, index) => ({
        number: marker.number,
        text: questionText.slice(
          marker.index + marker.text.length,
          markers[index + 1]?.index ?? questionText.length
        ),
      }))
    : [{ number: 1, text: questionText }];

  return blocks
    .map(({ number, text: block }) => {
      const questionBlock = block
        .replace(/^\s*.*\bPage\s+\d{1,3}\s+of\s+\d{1,3}\s*$/gim, "")
        .replace(
          /^\s*(?:Page\s*)?\d{1,3}\s*(?:of|dari|\/)\s*\d{1,3}\s*$/gim,
          ""
        );
      const inlineAnswerMarker =
        /\b(?:kunci(?:\s+jawaban)?|jawaban\s+acuan)\s*:\s*/i.exec(
          questionBlock
        );
      const questionContent = inlineAnswerMarker
        ? questionBlock.slice(0, inlineAnswerMarker.index)
        : questionBlock;
      const inlineAnswer = inlineAnswerMarker
        ? questionBlock.slice(
            inlineAnswerMarker.index + inlineAnswerMarker[0].length
          ).trim()
        : "";
      const optionMarkers = [
        ...questionContent.matchAll(/(^|[\s])([A-D])[.)]\s*/gim),
      ];
      const opsi = { A: "", B: "", C: "", D: "" };
      for (let index = 0; index < optionMarkers.length; index += 1) {
        const marker = optionMarkers[index];
        const optionStart = marker.index + marker[0].length;
        const optionEnd = optionMarkers[index + 1]?.index ?? questionContent.length;
        opsi[marker[2].toUpperCase()] = questionContent
          .slice(optionStart, optionEnd)
          .trim();
      }

      const questionLead = /(?:^|\n)\s*soal\s*:\s*/im.exec(questionContent);
      const questionStart = questionLead
        ? questionLead.index + questionLead[0].length
        : 0;
      const questionEnd = optionMarkers[0]?.index ?? questionContent.length;
      const teks = questionContent.slice(questionStart, questionEnd).trim();
      const tipe = optionMarkers.length ? "Pilihan ganda" : "Esai";
      const answer = inlineAnswer || answerKeys.get(number) || "";
      const choiceKey = /^([A-D])(?:\b|[.)])/i.exec(answer)?.[1];

      return {
        teks,
        tipe,
        opsi,
        kunci: tipe === "Pilihan ganda" ? choiceKey?.toUpperCase() ?? "" : "",
        jawabanEsai: tipe === "Esai" ? answer : "",
      };
    })
    .filter((question) => question.teks || Object.values(question.opsi).some(Boolean));
}
