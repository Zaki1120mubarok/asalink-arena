const STORAGE_CLASSES_KEY = "asalink_arena_classes";
const STORAGE_SUBJECTS_KEY = "asalink_arena_subjects";
const STORAGE_QUESTIONS_KEY = "asalink_arena_question_bank";

const DEFAULT_CLASSES = [
  {
    id: 1,
    nama: "XII IPA 1",
    jenjang: "SMA",
    tahunAjaran: "2026/2027 · Ganjil",
    mapel: "Informatika",
    kode: "KLS-4821",
  },
];

function readArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getStoredClasses() {
  try {
    const raw = localStorage.getItem(STORAGE_CLASSES_KEY);
    if (!raw) return DEFAULT_CLASSES;
    const classes = JSON.parse(raw);
    return Array.isArray(classes) ? classes : DEFAULT_CLASSES;
  } catch {
    return DEFAULT_CLASSES;
  }
}

export function getSubjectsForClass(kelasId, classes = getStoredClasses()) {
  const saved = readArray(STORAGE_SUBJECTS_KEY).filter(
    (subject) => String(subject.kelasId) === String(kelasId)
  );
  const primarySubject = classes.find(
    (kelas) => String(kelas.id) === String(kelasId)
  )?.mapel;
  const subjects = saved.map((subject) => subject.nama);
  const questionSubjects = readArray(STORAGE_QUESTIONS_KEY)
    .filter((question) => String(question.kelasId ?? classes[0]?.id) === String(kelasId))
    .map((question) => question.mapel);
  subjects.push(...questionSubjects);
  if (primarySubject && primarySubject !== "Umum") subjects.push(primarySubject);
  return [...new Set(subjects)].sort((a, b) => a.localeCompare(b, "id"));
}

export function addSubjectForClass(kelasId, nama) {
  const subjects = readArray(STORAGE_SUBJECTS_KEY);
  const normalized = nama.trim().toLocaleLowerCase();
  const duplicate = getSubjectsForClass(kelasId).some(
    (subject) => subject.toLocaleLowerCase() === normalized
  );
  if (duplicate) return { added: false, subjects: getSubjectsForClass(kelasId) };

  subjects.push({
    id: Date.now(),
    kelasId: String(kelasId),
    nama: nama.trim(),
  });
  localStorage.setItem(STORAGE_SUBJECTS_KEY, JSON.stringify(subjects));
  return { added: true, subjects: getSubjectsForClass(kelasId) };
}

export function getChaptersForSubject(kelasId, mapel, classes = getStoredClasses()) {
  const chapters = readArray(STORAGE_QUESTIONS_KEY)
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
