<<<<<<< HEAD
import React, { useEffect, useMemo, useState } from "react";
=======
import React, { useMemo, useState } from "react";
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
import {
  BookOpen,
  Check,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  School,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

const JENJANG_OPTIONS = ["SD", "SMP", "SMA", "SMK", "Lainnya"];
const TAHUN_AJARAN_OPTIONS = [
  "2026/2027 · Ganjil",
  "2026/2027 · Genap",
  "2027/2028 · Ganjil",
];
const MAPEL_OPTIONS = [
  "Umum",
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "IPA",
  "IPS",
  "Informatika",
];
const TIM_OPTIONS = ["Komering", "Ogan"];

<<<<<<< HEAD
const STORAGE_CLASSES_KEY = "asalink_arena_classes";
const STORAGE_STUDENTS_KEY = "asalink_arena_students";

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

const DEFAULT_STUDENTS = [
  {
    id: 101,
    kelasId: 1,
    nama: "Ahmad Fauzan",
    nis: "2026001",
    tim: "Komering",
    status: "Aktif",
  },
  {
    id: 102,
    kelasId: 1,
    nama: "Siti Aisyah",
    nis: "2026002",
    tim: "Ogan",
    status: "Aktif",
  },
  {
    id: 103,
    kelasId: 1,
    nama: "Rizky Pratama",
    nis: "2026003",
    tim: "Komering",
    status: "Aktif",
  },
  {
    id: 104,
    kelasId: 1,
    nama: "Nabila Putri",
    nis: "2026004",
    tim: "Ogan",
    status: "Aktif",
  },
];

=======
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
const EMPTY_CLASS_DRAFT = {
  nama: "",
  jenjang: "SMA",
  tahunAjaran: TAHUN_AJARAN_OPTIONS[0],
  mapel: "Umum",
};

const EMPTY_STUDENT_DRAFT = {
  nama: "",
  nis: "",
  tim: TIM_OPTIONS[0],
};

<<<<<<< HEAD
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

=======
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
function createClassCode(classes) {
  let code;
  do {
    code = `KLS-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (classes.some((item) => item.kode === code));
  return code;
}

function getInitials(name) {
<<<<<<< HEAD
  return (name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
=======
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    .join("")
    .toUpperCase();
}

export default function KelasSiswa({
  classes,
  students,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
  onAddStudent,
  onUpdateStudents,
  onDeleteStudent,
}) {
<<<<<<< HEAD
  const isControlled = Array.isArray(classes) && Array.isArray(students);

  const [localClasses, setLocalClasses] = useState(() =>
    loadFromStorage(STORAGE_CLASSES_KEY, DEFAULT_CLASSES)
  );
  const [localStudents, setLocalStudents] = useState(() =>
    loadFromStorage(STORAGE_STUDENTS_KEY, DEFAULT_STUDENTS)
  );

  useEffect(() => {
    if (!isControlled) {
      localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(localClasses));
    }
  }, [isControlled, localClasses]);

  useEffect(() => {
    if (!isControlled) {
      localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(localStudents));
    }
  }, [isControlled, localStudents]);

  const activeClasses = isControlled ? classes : localClasses;
  const activeStudents = isControlled ? students : localStudents;

  const [selectedClassId, setSelectedClassId] = useState(null);
  const [classFormMode, setClassFormMode] = useState(
    activeClasses.length === 0 ? "create" : null
=======
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [classFormMode, setClassFormMode] = useState(
    classes.length === 0 ? "create" : null
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
  );
  const [classDraft, setClassDraft] = useState(EMPTY_CLASS_DRAFT);
  const [classFormError, setClassFormError] = useState("");
  const [studentFormMode, setStudentFormMode] = useState(null);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentDraft, setStudentDraft] = useState(EMPTY_STUDENT_DRAFT);
  const [studentFormError, setStudentFormError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const selectedClass =
<<<<<<< HEAD
    activeClasses.find((item) => item.id === selectedClassId) ||
    activeClasses[0] ||
    null;
=======
    classes.find((item) => item.id === selectedClassId) || classes[0] || null;
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa

  const classStudents = useMemo(
    () =>
      selectedClass
<<<<<<< HEAD
        ? activeStudents.filter((student) => student.kelasId === selectedClass.id)
        : [],
    [selectedClass, activeStudents]
=======
        ? students.filter((student) => student.kelasId === selectedClass.id)
        : [],
    [selectedClass, students]
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
  );

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return classStudents;

    return classStudents.filter(
      (student) =>
<<<<<<< HEAD
        (student.nama || "").toLocaleLowerCase().includes(query) ||
        (student.nis || "").toLocaleLowerCase().includes(query)
=======
        student.nama.toLocaleLowerCase().includes(query) ||
        student.nis.toLocaleLowerCase().includes(query)
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    );
  }, [classStudents, searchQuery]);

  const openClassForm = (mode) => {
    setClassFormMode(mode);
    setClassFormError("");
    setClassDraft(
      mode === "edit" && selectedClass
        ? {
            nama: selectedClass.nama,
            jenjang: selectedClass.jenjang,
            tahunAjaran: selectedClass.tahunAjaran,
            mapel: selectedClass.mapel,
          }
        : EMPTY_CLASS_DRAFT
    );
  };

  const closeClassForm = () => {
    setClassFormMode(null);
    setClassFormError("");
  };

  const handleSaveClass = (event) => {
    event.preventDefault();
    const trimmedName = classDraft.nama.trim();
    if (!trimmedName) {
      setClassFormError("Nama kelas wajib diisi.");
      return;
    }

<<<<<<< HEAD
    const duplicate = activeClasses.some(
      (item) =>
        item.id !== (classFormMode === "edit" ? selectedClass?.id : null) &&
        (item.nama || "").toLocaleLowerCase() === trimmedName.toLocaleLowerCase()
=======
    const duplicate = classes.some(
      (item) =>
        item.id !== (classFormMode === "edit" ? selectedClass?.id : null) &&
        item.nama.toLocaleLowerCase() === trimmedName.toLocaleLowerCase()
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    );
    if (duplicate) {
      setClassFormError("Nama kelas tersebut sudah digunakan.");
      return;
    }

    if (classFormMode === "edit" && selectedClass) {
<<<<<<< HEAD
      const updatedClass = {
        ...selectedClass,
        ...classDraft,
        nama: trimmedName,
      };
      if (isControlled) {
        onUpdateClass?.(updatedClass);
      } else {
        setLocalClasses((prev) =>
          prev.map((item) => (item.id === updatedClass.id ? updatedClass : item))
        );
      }
=======
      onUpdateClass({
        ...selectedClass,
        ...classDraft,
        nama: trimmedName,
      });
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    } else {
      const newClass = {
        id: Date.now(),
        ...classDraft,
        nama: trimmedName,
<<<<<<< HEAD
        kode: createClassCode(activeClasses),
      };
      if (isControlled) {
        onAddClass?.(newClass);
      } else {
        setLocalClasses((prev) => [...prev, newClass]);
      }
=======
        kode: createClassCode(classes),
      };
      onAddClass(newClass);
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
      setSelectedClassId(newClass.id);
    }

    closeClassForm();
  };

  const openStudentForm = (mode, student = null) => {
    setStudentFormMode(mode);
    setEditingStudentId(student?.id ?? null);
    setStudentFormError("");
    setStudentDraft(
      mode === "edit" && student
<<<<<<< HEAD
        ? { nama: student.nama || "", nis: student.nis || "", tim: student.tim || TIM_OPTIONS[0] }
=======
        ? { nama: student.nama, nis: student.nis, tim: student.tim }
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
        : EMPTY_STUDENT_DRAFT
    );
  };

  const closeStudentForm = () => {
    setStudentFormMode(null);
    setEditingStudentId(null);
    setStudentFormError("");
  };

  const handleSaveStudent = (event) => {
    event.preventDefault();
    if (!selectedClass) return;

    const trimmedName = studentDraft.nama.trim();
    const trimmedNis = studentDraft.nis.trim();
    if (!trimmedName) {
      setStudentFormError("Nama siswa wajib diisi.");
      return;
    }

    const duplicateNis =
      trimmedNis &&
      classStudents.some(
        (student) =>
          student.id !== editingStudentId &&
<<<<<<< HEAD
          (student.nis || "").toLocaleLowerCase() === trimmedNis.toLocaleLowerCase()
=======
          student.nis.toLocaleLowerCase() === trimmedNis.toLocaleLowerCase()
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
      );
    if (duplicateNis) {
      setStudentFormError("NIS tersebut sudah terdaftar di kelas ini.");
      return;
    }

    const updatedStudent = {
      id: editingStudentId ?? Date.now(),
      kelasId: selectedClass.id,
      nama: trimmedName,
      nis: trimmedNis,
      tim: studentDraft.tim,
      status:
        classStudents.find((student) => student.id === editingStudentId)
          ?.status || "Aktif",
    };

    if (studentFormMode === "edit") {
<<<<<<< HEAD
      if (isControlled) {
        onUpdateStudents?.([updatedStudent]);
      } else {
        setLocalStudents((prev) =>
          prev.map((item) =>
            item.id === updatedStudent.id ? updatedStudent : item
          )
        );
      }
    } else if (isControlled) {
      onAddStudent?.(updatedStudent);
    } else {
      setLocalStudents((prev) => [...prev, updatedStudent]);
    }

=======
      onUpdateStudents([updatedStudent]);
    } else {
      onAddStudent(updatedStudent);
    }
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    closeStudentForm();
  };

  const handleDeleteClass = () => {
    if (!selectedClass) return;
    const confirmation = window.confirm(
      `Hapus ${selectedClass.nama} beserta ${classStudents.length} siswa?`
    );
    if (!confirmation) return;

<<<<<<< HEAD
    if (isControlled) {
      onDeleteClass?.(selectedClass.id);
    } else {
      setLocalClasses((prev) =>
        prev.filter((item) => item.id !== selectedClass.id)
      );
      setLocalStudents((prev) =>
        prev.filter((student) => student.kelasId !== selectedClass.id)
      );
    }

=======
    onDeleteClass(selectedClass.id);
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    setSelectedClassId(null);
    setSearchQuery("");
    closeClassForm();
    closeStudentForm();
  };

  const handleDeleteStudent = (student) => {
    if (window.confirm(`Hapus data siswa ${student.nama}?`)) {
<<<<<<< HEAD
      if (isControlled) {
        onDeleteStudent?.(student.id);
      } else {
        setLocalStudents((prev) =>
          prev.filter((item) => item.id !== student.id)
        );
      }
=======
      onDeleteStudent(student.id);
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
    }
  };

  const handleRandomizeTeams = () => {
    const shuffledStudents = [...classStudents];
    for (let index = shuffledStudents.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [shuffledStudents[index], shuffledStudents[randomIndex]] = [
        shuffledStudents[randomIndex],
        shuffledStudents[index],
      ];
    }

<<<<<<< HEAD
    const updatedStudents = shuffledStudents.map((student, index) => ({
      ...student,
      tim: TIM_OPTIONS[index % TIM_OPTIONS.length],
    }));

    if (isControlled) {
      onUpdateStudents?.(updatedStudents);
    } else {
      const updatedMap = new Map(
        updatedStudents.map((student) => [student.id, student])
      );
      setLocalStudents((prev) =>
        prev.map((student) => updatedMap.get(student.id) || student)
      );
    }
=======
    onUpdateStudents(
      shuffledStudents.map((student, index) => ({
        ...student,
        tim: TIM_OPTIONS[index % TIM_OPTIONS.length],
      }))
    );
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
  };

  return (
    <div className="mx-auto min-w-0 max-w-7xl space-y-6 text-slate-900">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">
            <GraduationCap className="h-4 w-4" />
            Manajemen sekolah
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Kelas &amp; siswa
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola kelas, data siswa, dan pembagian tim untuk sesi game.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <span className="block text-xs font-medium text-slate-500">
              Kelas
            </span>
            <span className="text-xl font-extrabold text-slate-900">
<<<<<<< HEAD
              {activeClasses.length}
=======
              {classes.length}
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
            </span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <span className="block text-xs font-medium text-slate-500">
              Siswa
            </span>
            <span className="text-xl font-extrabold text-slate-900">
<<<<<<< HEAD
              {activeStudents.length}
=======
              {students.length}
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
            </span>
          </div>
        </div>
      </header>

      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="min-w-0 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 lg:col-span-1">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Kelas saya</h2>
              <p className="mt-1 text-xs text-slate-500">
                Pilih kelas untuk mengelola siswanya.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openClassForm("create")}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-arena-blue px-3 text-sm font-bold text-white transition hover:bg-arena-purple"
            >
              <Plus className="h-4 w-4" />
              Kelas
            </button>
          </div>

          {classFormMode && (
            <form
              onSubmit={handleSaveClass}
              className="mb-4 space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {classFormMode === "edit" ? "Edit kelas" : "Tambah kelas"}
                </h3>
                <button
                  type="button"
                  aria-label="Tutup form kelas"
                  onClick={closeClassForm}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="block text-xs font-semibold text-slate-600">
                Nama kelas
                <input
                  value={classDraft.nama}
                  onChange={(event) => {
                    setClassDraft((prev) => ({
                      ...prev,
                      nama: event.target.value,
                    }));
                    setClassFormError("");
                  }}
                  placeholder="Contoh: XII IPS 1"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                  required
                  autoFocus
                />
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                Jenjang
                <select
                  value={classDraft.jenjang}
                  onChange={(event) =>
                    setClassDraft((prev) => ({
                      ...prev,
                      jenjang: event.target.value,
                    }))
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                >
                  {JENJANG_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                Tahun ajaran
                <select
                  value={classDraft.tahunAjaran}
                  onChange={(event) =>
                    setClassDraft((prev) => ({
                      ...prev,
                      tahunAjaran: event.target.value,
                    }))
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                >
                  {TAHUN_AJARAN_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                Mata pelajaran
                <select
                  value={classDraft.mapel}
                  onChange={(event) =>
                    setClassDraft((prev) => ({
                      ...prev,
                      mapel: event.target.value,
                    }))
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                >
                  {MAPEL_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              {classFormError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {classFormError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeClassForm}
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-10 rounded-xl bg-arena-blue px-4 text-sm font-bold text-white transition hover:bg-arena-purple"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

<<<<<<< HEAD
          {activeClasses.length ? (
            <div className="max-h-[34rem] space-y-2 overflow-y-auto pr-1">
              {activeClasses.map((item) => {
                const isSelected = selectedClass?.id === item.id;
                const studentCount = activeStudents.filter(
=======
          {classes.length ? (
            <div className="max-h-[34rem] space-y-2 overflow-y-auto pr-1">
              {classes.map((item) => {
                const isSelected = selectedClass?.id === item.id;
                const studentCount = students.filter(
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
                  (student) => student.kelasId === item.id
                ).length;

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedClassId(item.id);
                      setSearchQuery("");
                      closeStudentForm();
                      closeClassForm();
                    }}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="flex min-w-0 items-start gap-2.5">
                        <School className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900">
                            {item.nama}
                          </span>
                          <span className="mt-1 block truncate text-xs text-slate-500">
                            {item.tahunAjaran || item.jenjang}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-slate-600">
                        {studentCount} siswa
                      </span>
                    </span>
                    <span className="mt-2 block pl-[26px] text-xs text-slate-500">
                      Kode gabung:{" "}
                      <span className="font-bold tracking-wide text-slate-700">
                        {item.kode || "Belum tersedia"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
              <School className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Belum ada kelas
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Tambahkan kelas untuk mulai mendaftarkan siswa.
              </p>
            </div>
          )}
        </section>

        <section className="min-w-0 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6 lg:col-span-2">
          {selectedClass ? (
            <>
              <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0">
                  <h2 className="truncate text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {selectedClass.nama}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedClass.mapel || "Umum"} · {classStudents.length}{" "}
                    siswa · Kode gabung{" "}
                    <span className="font-semibold text-indigo-700">
                      {selectedClass.kode || "Belum tersedia"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {selectedClass.tahunAjaran} · {selectedClass.jenjang}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openClassForm("edit")}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit kelas
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomizeTeams}
                    disabled={classStudents.length < 2}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Shuffle className="h-4 w-4" />
                    Bagi tim acak
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openStudentForm(
                        studentFormMode === "create" ? null : "create"
                      )
                    }
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-arena-blue px-3.5 text-sm font-bold text-white transition hover:bg-arena-purple"
                  >
                    {studentFormMode === "create" ? (
                      <X className="h-4 w-4" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    {studentFormMode === "create" ? "Tutup form" : "Tambah siswa"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteClass}
                    aria-label={`Hapus kelas ${selectedClass.nama}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {studentFormMode && (
                <form
                  onSubmit={handleSaveStudent}
                  className="my-4 rounded-2xl bg-slate-50 p-4"
                >
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                    <UserPlus className="h-4 w-4 text-indigo-600" />
                    {studentFormMode === "edit" ? "Edit siswa" : "Tambah siswa"}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <label className="block text-xs font-semibold text-slate-600">
                      Nama siswa
                      <input
                        value={studentDraft.nama}
                        onChange={(event) => {
                          setStudentDraft((prev) => ({
                            ...prev,
                            nama: event.target.value,
                          }));
                          setStudentFormError("");
                        }}
                        placeholder="Nama lengkap"
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                        required
                        autoFocus
                      />
                    </label>
                    <label className="block text-xs font-semibold text-slate-600">
                      NIS
                      <input
                        value={studentDraft.nis}
                        onChange={(event) => {
                          setStudentDraft((prev) => ({
                            ...prev,
                            nis: event.target.value,
                          }));
                          setStudentFormError("");
                        }}
                        placeholder="Nomor induk (opsional)"
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-slate-600">
                      Tim default
                      <select
                        value={studentDraft.tim}
                        onChange={(event) =>
                          setStudentDraft((prev) => ({
                            ...prev,
                            tim: event.target.value,
                          }))
                        }
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                      >
                        {TIM_OPTIONS.map((team) => (
                          <option key={team} value={team}>
                            {team}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {studentFormError && (
<<<<<<< HEAD
                    <p
                      role="alert"
                      className="mt-3 text-sm font-medium text-rose-600"
                    >
=======
                    <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
                      {studentFormError}
                    </p>
                  )}
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={closeStudentForm}
                      className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-arena-blue px-4 text-sm font-bold text-white transition hover:bg-arena-purple"
                    >
                      <Check className="h-4 w-4" />
                      Simpan siswa
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Daftar siswa</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {classStudents.length} siswa terdaftar di kelas ini.
                  </p>
                </div>
                <label className="relative block w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    aria-label="Cari siswa"
                    placeholder="Cari nama atau NIS"
                    className="min-h-10 w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                  />
                </label>
              </div>

              {filteredStudents.length ? (
                <>
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500">
                          <th className="px-3 py-3 font-semibold">No.</th>
                          <th className="px-3 py-3 font-semibold">Nama siswa</th>
                          <th className="px-3 py-3 font-semibold">NIS</th>
                          <th className="px-3 py-3 font-semibold">Tim default</th>
                          <th className="px-3 py-3 font-semibold">Status</th>
                          <th className="px-3 py-3 text-right font-semibold">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map((student, index) => (
                          <tr
                            key={student.id}
                            className="border-b border-slate-100 last:border-0"
                          >
                            <td className="px-3 py-3 text-slate-500">
                              {index + 1}
                            </td>
                            <td className="px-3 py-3 font-semibold text-slate-800">
                              {student.nama}
                            </td>
                            <td className="px-3 py-3 text-slate-600">
                              {student.nis || "—"}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  student.tim === TIM_OPTIONS[0]
                                    ? "bg-orange-100 text-orange-700"
                                    : "bg-cyan-100 text-cyan-800"
                                }`}
                              >
                                {student.tim || TIM_OPTIONS[0]}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                {student.status || "Aktif"}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openStudentForm("edit", student)
                                  }
                                  aria-label={`Edit ${student.nama}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStudent(student)}
                                  aria-label={`Hapus ${student.nama}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="space-y-2 sm:hidden">
                    {filteredStudents.map((student) => (
                      <li
                        key={student.id}
                        className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                            {getInitials(student.nama)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {student.nama}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              NIS: {student.nis || "—"} ·{" "}
                              {student.tim || TIM_OPTIONS[0]}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => openStudentForm("edit", student)}
                            aria-label={`Edit ${student.nama}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(student)}
                            aria-label={`Hapus ${student.nama}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <Users className="mx-auto h-8 w-8 text-slate-400" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    {searchQuery
                      ? "Siswa tidak ditemukan"
                      : "Belum ada siswa di kelas ini"}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {searchQuery
                      ? "Coba kata kunci nama atau NIS yang berbeda."
                      : "Tambahkan siswa agar kelas siap digunakan untuk sesi game."}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <BookOpen className="h-9 w-9 text-slate-400" />
              <p className="mt-3 font-semibold text-slate-700">
                Pilih atau buat kelas
              </p>
              <p className="mt-1 max-w-xs text-sm leading-5 text-slate-500">
                Setelah kelas dibuat, detail dan daftar siswanya akan tampil di
                sini.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
