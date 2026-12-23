const STORAGE_STUDENTS_KEY = "asalink_arena_students";

function loadStudents() {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_STUDENTS_KEY) ?? "[]"
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudentFromGame({ kelasId, nama, nis, tim = "Komering" }) {
  if (!kelasId || !nama?.trim() || !nis?.trim()) return null;

  const students = loadStudents();
  const normalizedNis = nis.trim();
  const existingIndex = students.findIndex(
    (student) =>
      String(student.kelasId) === String(kelasId) &&
      String(student.nis ?? "").toLocaleLowerCase() ===
        normalizedNis.toLocaleLowerCase()
  );

  if (existingIndex >= 0) {
    students[existingIndex] = {
      ...students[existingIndex],
      nama: nama.trim(),
      nis: normalizedNis,
      status: "Aktif",
    };
  } else {
    students.push({
      id: `game-${Date.now()}`,
      kelasId,
      nama: nama.trim(),
      nis: normalizedNis,
      tim,
      status: "Aktif",
    });
  }

  localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(students));
  return existingIndex >= 0 ? students[existingIndex] : students.at(-1);
}

export function mergeServerStudents(serverStudents) {
  if (!Array.isArray(serverStudents)) return;
  const students = loadStudents();
  serverStudents.forEach((serverStudent) => {
    const existingIndex = students.findIndex(
      (student) =>
        String(student.kelasId) === String(serverStudent.kelasId) &&
        String(student.nis ?? "").toLocaleLowerCase() ===
          String(serverStudent.nis ?? "").toLocaleLowerCase()
    );
    if (existingIndex >= 0) {
      students[existingIndex] = {
        ...students[existingIndex],
        ...serverStudent,
        kelasId:
          students[existingIndex].kelasId ?? serverStudent.kelasId,
      };
    } else {
      students.push(serverStudent);
    }
  });
  localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(students));
}
