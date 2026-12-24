import React, { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Beranda from "./pages/beranda";
import BankSoal from "./pages/banksoal";
import TambahSoal from "./pages/tambahsoal";
import SesiGame from "./pages/SesiGame";
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/pengaturan";
import KelasSiswa from "./pages/kelassiswa";
import GameSiswa from "./pages/GameSiswa";
import GameModeMenu from "./pages/GameModeMenu";
import Login from "./pages/Login";
import { gameApi } from "./lib/gameApi";
import {
  initialNotifications,
  initialInvitations,
} from "./data/initialdata";

const QUESTION_BANK_KEY = "asalink_arena_question_bank";
const QUESTION_BANK_MIGRATED_KEY = "asalink_arena_question_bank_migrated";
const SUBJECTS_KEY = "asalink_arena_subjects";
const SUBJECTS_MIGRATED_KEY = "asalink_arena_subjects_migrated";
const AUTH_SESSION_KEY = "asalink_arena_auth";
const ACTIVE_PAGE_KEY = "asalink_arena_active_page";
const GAME_MODE_KEY = "asalink_arena_game_mode";
const QUESTION_FORM_DEFAULTS_KEY = "asalink_arena_question_form_defaults";
const DEFAULT_GAME_PREFERENCES = {
  kelasDefaultId: null,
  mapelDefault: "",
  babDefault: "",
  jumlahSoalDefault: 5,
  durasiDefault: 30,
};
const GAME_MODE_BY_PAGE = {
  "game-pilihan-ganda": "speed-clash",
  "game-esai": "essay",
  "game-tts": "crossword",
  "game-spinning": "spinning",
};
const DASHBOARD_PAGES = new Set([
  "beranda",
  "bank-soal",
  "tambah-soal",
  "sesi-game",
  "game-pilihan-ganda",
  "game-esai",
  "game-tts",
  "game-spinning",
  "kelas",
  "laporan",
  "pengaturan",
]);

function getStoredTeacher() {
  try {
    const stored = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!stored) return null;

    const auth = JSON.parse(stored);
    return auth?.token && auth?.guru ? auth.guru : null;
  } catch {
    return null;
  }
}

function getStoredActivePage() {
  try {
    const page = sessionStorage.getItem(ACTIVE_PAGE_KEY);
    return DASHBOARD_PAGES.has(page) ? page : "beranda";
  } catch {
    return "beranda";
  }
}

function getStoredJson(key, fallback) {
  try {
    const value = sessionStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function DashboardApp({ guru, onLogout, onProfileChange }) {
  const [activePage, setActivePage] = useState(getStoredActivePage);
  const [gameMode, setGameMode] = useState(() =>
    getStoredJson(GAME_MODE_KEY, "speed-clash")
  );
  const [questionFormReturnPage, setQuestionFormReturnPage] = useState("beranda");
  const [questionFormDefaults, setQuestionFormDefaults] = useState(() =>
    getStoredJson(QUESTION_FORM_DEFAULTS_KEY, {})
  );
  const [questionBankReturnFilters, setQuestionBankReturnFilters] = useState({});
  const [editingQuestion, setEditingQuestion] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isSchoolDataLoading, setIsSchoolDataLoading] = useState(true);
  const [schoolDataError, setSchoolDataError] = useState("");
  const [subjectsError, setSubjectsError] = useState("");
  const [isQuestionBankLoading, setIsQuestionBankLoading] = useState(true);
  const [questionBankError, setQuestionBankError] = useState("");
  const [gamePreferences, setGamePreferences] = useState(
    DEFAULT_GAME_PREFERENCES
  );
  const [preferencesError, setPreferencesError] = useState("");

  useEffect(() => {
    sessionStorage.setItem(ACTIVE_PAGE_KEY, activePage);
  }, [activePage]);

  useEffect(() => {
    sessionStorage.setItem(GAME_MODE_KEY, JSON.stringify(gameMode));
  }, [gameMode]);

  useEffect(() => {
    sessionStorage.setItem(
      QUESTION_FORM_DEFAULTS_KEY,
      JSON.stringify(questionFormDefaults)
    );
  }, [questionFormDefaults]);

  useEffect(() => {
    let active = true;
    gameApi("/auth/preferences")
      .then((preferences) => {
        if (active) {
          setGamePreferences(preferences);
          setPreferencesError("");
        }
      })
      .catch((error) => {
        if (active) setPreferencesError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([gameApi("/kelas"), gameApi("/siswa")])
      .then(([loadedClasses, loadedStudents]) => {
        if (!active) return;
        setClasses(loadedClasses);
        setStudents(loadedStudents);
        setSchoolDataError("");
      })
      .catch((error) => {
        if (active) setSchoolDataError(error.message);
      })
      .finally(() => {
        if (active) setIsSchoolDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadQuestionBank() {
      try {
        let loadedQuestions = await gameApi("/soal");
        if (active) setQuestions(loadedQuestions);
        const migrationComplete =
          localStorage.getItem(QUESTION_BANK_MIGRATED_KEY) === "true";
        const legacyData = localStorage.getItem(QUESTION_BANK_KEY);

        if (!migrationComplete) {
          if (legacyData) {
            const legacyQuestions = JSON.parse(legacyData);
            if (!Array.isArray(legacyQuestions)) {
              throw new Error("Data bank soal lokal tidak valid.");
            }
            const loadedClasses = await gameApi("/kelas");

            const signature = (question) =>
              JSON.stringify([
                String(question.kelasId ?? ""),
                String(question.mapel ?? "").trim(),
                String(question.bab ?? "").trim(),
                String(question.teks ?? "").trim(),
              ]);
            const existing = new Set(loadedQuestions.map(signature));
            const toImport = legacyQuestions
              .map((question) => {
                const matchedClass = loadedClasses.find(
                  (kelas) =>
                    String(kelas.id) === String(question.kelasId) ||
                    kelas.nama === question.kelasNama ||
                    kelas.nama === question.kelas
                );
                if (!matchedClass) return null;
                return { ...question, kelasId: matchedClass.id };
              })
              .filter((question) => {
                if (!question) return false;
                const key = signature(question);
                if (existing.has(key)) return false;
                existing.add(key);
                return true;
              });

            if (toImport.length) {
              for (let index = 0; index < toImport.length; index += 100) {
                await gameApi("/soal/bulk", {
                  method: "POST",
                  body: { questions: toImport.slice(index, index + 100) },
                });
              }
              loadedQuestions = await gameApi("/soal");
            }
          }
          localStorage.setItem(QUESTION_BANK_MIGRATED_KEY, "true");
        }

        if (active) {
          setQuestions(loadedQuestions);
          setQuestionBankError("");
        }
      } catch (error) {
        if (active) setQuestionBankError(error.message);
      } finally {
        if (active) setIsQuestionBankLoading(false);
      }
    }

    loadQuestionBank();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isSchoolDataLoading) return;
    let active = true;

    async function loadSubjects() {
      try {
        let loadedSubjects = await gameApi("/mapel");
        if (active) setSubjects(loadedSubjects);
        if (localStorage.getItem(SUBJECTS_MIGRATED_KEY) !== "true") {
          const legacyData = localStorage.getItem(SUBJECTS_KEY);
          if (legacyData) {
            const legacySubjects = JSON.parse(legacyData);
            if (!Array.isArray(legacySubjects)) {
              throw new Error("Data mapel lokal tidak valid.");
            }

            for (const subject of legacySubjects) {
              const kelasId = Number(subject.kelasId);
              const nama = typeof subject.nama === "string" ? subject.nama.trim() : "";
              if (
                !classes.some((item) => item.id === kelasId) ||
                !nama ||
                loadedSubjects.some(
                  (item) =>
                    item.kelasId === kelasId &&
                    item.nama.toLocaleLowerCase() === nama.toLocaleLowerCase()
                )
              ) {
                continue;
              }
              const savedSubject = await gameApi("/mapel", {
                method: "POST",
                body: { kelasId, nama },
              });
              loadedSubjects = [...loadedSubjects, savedSubject];
            }
          }
          localStorage.setItem(SUBJECTS_MIGRATED_KEY, "true");
        }

        if (active) {
          setSubjects(loadedSubjects);
          setSubjectsError("");
        }
      } catch (error) {
        if (active) setSubjectsError(error.message);
      }
    }

    loadSubjects();
    return () => {
      active = false;
    };
  }, [isSchoolDataLoading, classes]);

  const handleAddClass = async (newClass) => {
    const savedClass = await gameApi("/kelas", {
      method: "POST",
      body: newClass,
    });
    setClasses((previous) => [savedClass, ...previous]);
    return savedClass;
  };

  const handleUpdateClass = async (updatedClass) => {
    const savedClass = await gameApi(`/kelas/${updatedClass.id}`, {
      method: "PUT",
      body: updatedClass,
    });
    setClasses((previous) =>
      previous.map((item) => (item.id === savedClass.id ? savedClass : item))
    );
    return savedClass;
  };

  const handleDeleteClass = async (id) => {
    await gameApi(`/kelas/${id}`, { method: "DELETE" });
    setClasses((previous) => previous.filter((item) => item.id !== id));
    setStudents((previous) => previous.filter((item) => item.kelasId !== id));
    setSubjects((previous) => previous.filter((item) => item.kelasId !== id));
    setGamePreferences((previous) =>
      String(previous.kelasDefaultId) === String(id)
        ? { ...previous, kelasDefaultId: null, mapelDefault: "", babDefault: "" }
        : previous
    );
  };

  const handleAddSubject = async ({ kelasId, nama }) => {
    const savedSubject = await gameApi("/mapel", {
      method: "POST",
      body: { kelasId, nama },
    });
    setSubjects((previous) => [...previous, savedSubject]);
    setSubjectsError("");
    return savedSubject;
  };

  const handleAddStudent = async (newStudent) => {
    const savedStudent = await gameApi("/siswa", {
      method: "POST",
      body: newStudent,
    });
    setStudents((previous) => [savedStudent, ...previous]);
    return savedStudent;
  };

  const handleUpdateStudents = async (updatedStudents) => {
    const savedStudents = await Promise.all(
      updatedStudents.map((student) =>
        gameApi(`/siswa/${student.id}`, {
          method: "PUT",
          body: student,
        })
      )
    );
    const savedById = new Map(savedStudents.map((student) => [student.id, student]));
    setStudents((previous) =>
      previous.map((student) => savedById.get(student.id) ?? student)
    );
    return savedStudents;
  };

  const handleDeleteStudent = async (id) => {
    await gameApi(`/siswa/${id}`, { method: "DELETE" });
    setStudents((previous) => previous.filter((student) => student.id !== id));
  };

  const handleSaveProfile = async (profile) => {
    const savedProfile = await gameApi("/auth/profile", {
      method: "PUT",
      body: {
        nama: profile.namaLengkap,
        email: profile.email,
        mapel: profile.mapelUtama,
        sekolah: profile.sekolah,
        avatarUrl: profile.avatarUrl,
      },
    });
    const storedAuth = JSON.parse(
      sessionStorage.getItem(AUTH_SESSION_KEY) ?? "null"
    );
    if (storedAuth?.token) {
      sessionStorage.setItem(
        AUTH_SESSION_KEY,
        JSON.stringify({ ...storedAuth, guru: savedProfile })
      );
    }
    onProfileChange(savedProfile);
    return savedProfile;
  };

  const handleSavePreferences = async (preferences) => {
    const savedPreferences = await gameApi("/auth/preferences", {
      method: "PUT",
      body: preferences,
    });
    setGamePreferences(savedPreferences);
    setPreferencesError("");
    return savedPreferences;
  };

  const handleChangePassword = async (passwords) =>
    gameApi("/auth/password", {
      method: "PUT",
      body: passwords,
    });

  const handleSaveQuestion = async (newQuestion) => {
    const savedQuestion = editingQuestion
      ? await gameApi(`/soal/${editingQuestion.id}`, {
          method: "PUT",
          body: newQuestion,
        })
      : await gameApi("/soal", {
          method: "POST",
          body: newQuestion,
        });

    if (editingQuestion) {
      setQuestions((prev) =>
        prev.map((question) =>
          question.id === savedQuestion.id
            ? savedQuestion
            : question
        )
      );
    } else {
      setQuestions((prev) => [savedQuestion, ...prev]);
      setQuestionBankReturnFilters({
        kelasId: String(savedQuestion.kelasId ?? ""),
        mapel: savedQuestion.mapel,
        bab: savedQuestion.bab,
      });
    }
    setQuestionBankError("");

    setNotifications((prev) => [
      {
        id: Date.now(),
        judul: editingQuestion ? "Soal diperbarui" : "Soal baru ditambahkan",
        detail: `${savedQuestion.mapel} • ${savedQuestion.bab}`,
        tipe: "success",
      },
      ...prev,
    ]);

    setEditingQuestion(null);
    setActivePage(
      questionFormReturnPage.startsWith("game-")
        ? questionFormReturnPage
        : "bank-soal"
    );
  };

  const handleSaveQuestions = async (newQuestions) => {
    const savedQuestions = await gameApi("/soal/bulk", {
      method: "POST",
      body: { questions: newQuestions },
    });
    setQuestions((prev) => [...savedQuestions, ...prev]);
    setQuestionBankError("");
    setNotifications((prev) => [
      ...savedQuestions.map((question, index) => ({
        id: Date.now() + index,
        judul: "Soal hasil scan ditambahkan",
        detail: `${question.mapel} • ${question.bab}`,
        tipe: "success",
      })),
      ...prev,
    ]);

    if (savedQuestions.length > 0) {
      const firstQuestion = savedQuestions[0];
      setQuestionBankReturnFilters({
        kelasId: String(firstQuestion.kelasId ?? ""),
        mapel: firstQuestion.mapel,
        bab: firstQuestion.bab,
      });
    }
    setActivePage(
      questionFormReturnPage.startsWith("game-")
        ? questionFormReturnPage
        : "bank-soal"
    );
  };

  // Menerima ajakan berbagi soal
  const handleAcceptInvite = (id) => {
    setInvitations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, diterima: true } : item
      )
    );
  };

  return (
    <div className="min-h-dvh w-full flex flex-col overflow-x-hidden bg-arena-surface lg:h-dvh lg:flex-row lg:overflow-hidden">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        guru={guru}
        onLogout={onLogout}
      />

      <main className="min-w-0 flex-1 p-3 sm:p-5 lg:h-dvh lg:p-8 lg:overflow-y-auto">
        {questionBankError && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
            Bank soal: {questionBankError}
          </p>
        )}
        {subjectsError && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
            Mapel: {subjectsError}
          </p>
        )}
        {/* HALAMAN BERANDA */}
        {activePage === "beranda" && (
          <Beranda
            questions={questions}
            notifications={notifications}
            invitations={invitations}
            onAcceptInvite={handleAcceptInvite}
            onNavigateGame={() => setActivePage("sesi-game")}
            onNavigateTambah={() => {
              setQuestionFormReturnPage("beranda");
              setQuestionFormDefaults({});
              setEditingQuestion(null);
              setActivePage("tambah-soal")
            }}
          />
        )}

        {activePage === "bank-soal" && (
          <BankSoal
            questions={questions}
            classes={classes}
            subjects={subjects}
            isLoading={isQuestionBankLoading}
            onNavigateTambah={({ kelasId, mapel, tipe }) => {
              setQuestionFormReturnPage("bank-soal");
              setQuestionFormDefaults({ kelasId, mapel, tipe });
              setEditingQuestion(null);
              setActivePage("tambah-soal");
            }}
            onNavigateEdit={(question, filters) => {
              setQuestionFormReturnPage("bank-soal");
              setQuestionFormDefaults({
                kelasId: question.kelasId,
                mapel: question.mapel,
              });
              setQuestionBankReturnFilters(filters);
              setEditingQuestion(question);
              setActivePage("tambah-soal");
            }}
            initialFilters={questionBankReturnFilters}
          />
        )}

        {/* HALAMAN TAMBAH SOAL */}
        {activePage === "tambah-soal" && (
          <TambahSoal
            onSaveQuestion={handleSaveQuestion}
            onSaveQuestions={handleSaveQuestions}
            onCancel={() => {
              setEditingQuestion(null);
              setActivePage(questionFormReturnPage);
            }}
            initialKelasId={questionFormDefaults.kelasId}
            initialMapel={questionFormDefaults.mapel}
            initialBab={questionFormDefaults.bab}
            initialType={questionFormDefaults.tipe}
            initialQuestion={editingQuestion}
            classes={classes}
            subjects={subjects}
            questions={questions}
            onAddSubject={handleAddSubject}
          />
        )}

        {activePage === "sesi-game" && (
          <GameModeMenu
            questions={questions}
            classes={classes}
            subjects={subjects}
            gamePreferences={gamePreferences}
            onSelectMode={(page, mode) => {
              setGameMode(mode);
              setQuestionFormDefaults({
                kelasId: gamePreferences.kelasDefaultId
                  ? String(gamePreferences.kelasDefaultId)
                  : "",
                mapel: gamePreferences.mapelDefault,
                bab: gamePreferences.babDefault,
                jumlahSoal: gamePreferences.jumlahSoalDefault,
                durasi: gamePreferences.durasiDefault,
              });
              setActivePage(page);
            }}
            onOpenSession={(session) => {
              setGameMode(session.mode);
              setQuestionFormDefaults({
                replayCode: session.replayCode,
                replayHostToken: session.replayHostToken,
              });
              setActivePage(session.page);
            }}
          />
        )}

        {Object.hasOwn(GAME_MODE_BY_PAGE, activePage) && (
          <SesiGame
            questions={questions}
            classes={classes}
            subjects={subjects}
            initialMode={
              activePage === "game-pilihan-ganda" &&
              ["speed-clash", "territory-grid"].includes(gameMode)
                ? gameMode
                : GAME_MODE_BY_PAGE[activePage]
            }
            initialKelasId={questionFormDefaults.kelasId}
            initialMapel={questionFormDefaults.mapel}
            initialBab={questionFormDefaults.bab}
            initialJumlahSoal={questionFormDefaults.jumlahSoal}
            initialDurasi={questionFormDefaults.durasi}
            replayCode={questionFormDefaults.replayCode}
            replayHostToken={questionFormDefaults.replayHostToken}
            onBackToModes={() => setActivePage("sesi-game")}
            onAddQuestion={({ kelasId, mapel, bab }) => {
              setQuestionFormReturnPage(activePage);
              setQuestionFormDefaults({
                kelasId,
                mapel,
                bab,
                tipe: "Esai",
              });
              setEditingQuestion(null);
              setActivePage("tambah-soal");
            }}
          />
        )}

        {/* HALAMAN KELAS & SISWA */}
        {["kelas-siswa", "kelas", "kelas-dan-siswa", "kelasSiswa"].includes(
          activePage
        ) && (
          <KelasSiswa
            classes={classes}
            students={students}
            isLoading={isSchoolDataLoading}
            dataError={schoolDataError}
            onAddClass={handleAddClass}
            onUpdateClass={handleUpdateClass}
            onDeleteClass={handleDeleteClass}
            onAddStudent={handleAddStudent}
            onUpdateStudents={handleUpdateStudents}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {/* HALAMAN LAPORAN */}
        {activePage === "laporan" && (
          <Laporan questions={questions} classes={classes} students={students} />
        )}

        {/* HALAMAN PENGATURAN */}
        {activePage === "pengaturan" && (
          <Pengaturan
            guru={guru}
            classes={classes}
            subjects={subjects}
            questions={questions}
            preferences={gamePreferences}
            preferencesError={preferencesError}
            onSaveProfile={handleSaveProfile}
            onSavePreferences={handleSavePreferences}
            onChangePassword={handleChangePassword}
            onBackToBeranda={() => setActivePage("beranda")}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [guru, setGuru] = useState(getStoredTeacher);
  const match = window.location.pathname.match(/^\/join\/(\d{6})\/?$/);
  if (match) return <GameSiswa kode={match[1]} />;

  const handleLogin = (auth) => {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(auth));
    setGuru(auth.guru);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    sessionStorage.removeItem(ACTIVE_PAGE_KEY);
    sessionStorage.removeItem(GAME_MODE_KEY);
    sessionStorage.removeItem(QUESTION_FORM_DEFAULTS_KEY);
    setGuru(null);
  };

  const handleProfileChange = (updatedGuru) => {
    const storedAuth = JSON.parse(
      sessionStorage.getItem(AUTH_SESSION_KEY) ?? "null"
    );
    if (storedAuth?.token) {
      sessionStorage.setItem(
        AUTH_SESSION_KEY,
        JSON.stringify({ ...storedAuth, guru: updatedGuru })
      );
    }
    setGuru(updatedGuru);
  };

  return guru ? (
    <DashboardApp
      guru={guru}
      onLogout={handleLogout}
      onProfileChange={handleProfileChange}
    />
  ) : (
    <Login onLogin={handleLogin} />
  );
}
