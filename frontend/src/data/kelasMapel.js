export function getStoredClasses() {
  return [];
}

export function getSubjectsForClass(
  kelasId,
  classes = getStoredClasses(),
  persistedSubjects = [],
  questions = []
) {
  const saved = persistedSubjects.filter(
    (subject) => String(subject.kelasId) === String(kelasId)
  );
  const primarySubject = classes.find(
    (kelas) => String(kelas.id) === String(kelasId)
  )?.mapel;
  const subjects = saved.map((subject) => subject.nama);
  const questionSubjects = questions
    .filter((question) => String(question.kelasId ?? classes[0]?.id) === String(kelasId))
    .map((question) => question.mapel);
  subjects.push(...questionSubjects);
  if (primarySubject && primarySubject !== "Umum") subjects.push(primarySubject);
  return [...new Set(subjects)].sort((a, b) => a.localeCompare(b, "id"));
}

export function getChaptersForSubject(
  kelasId,
  mapel,
  classes = getStoredClasses(),
  persistedQuestions = []
) {
  const chapters = persistedQuestions
    .filter(
      (question) =>
        String(question.kelasId ?? classes[0]?.id) === String(kelasId) &&
        question.mapel === mapel &&
        typeof question.bab === "string" &&
        question.bab.trim()
    )
    .map((question) => question.bab.trim());
  return [...new Set(chapters)].sort((a, b) => a.localeCompare(b, "id"));
}
