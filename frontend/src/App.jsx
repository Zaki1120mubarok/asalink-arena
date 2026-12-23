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
import {
  initialQuestions,
  initialNotifications,
  initialInvitations,
} from "./data/initialdata";

const QUESTION_BANK_KEY = "asalink_arena_question_bank";
const GAME_MODE_BY_PAGE = {
  "game-pilihan-ganda": "speed-clash",
  "game-esai": "essay",
  "game-tts": "crossword",
  "game-spinning": "spinning",
};

function getQuestionBank() {
  try {
    const stored = localStorage.getItem(QUESTION_BANK_KEY);
    if (stored) {
      const questions = JSON.parse(stored);
      if (Array.isArray(questions)) return questions;
    }
  } catch {
    return initialQuestions;
  }
  return initialQuestions;
}

function DashboardApp() {
  const [activePage, setActivePage] = useState("beranda");
  const [gameMode, setGameMode] = useState("speed-clash");
  const [questionFormReturnPage, setQuestionFormReturnPage] = useState("beranda");
  const [questionFormDefaults, setQuestionFormDefaults] = useState({});
  const [questionBankReturnFilters, setQuestionBankReturnFilters] = useState({});
  const [editingQuestion, setEditingQuestion] = useState(null);

  const [questions, setQuestions] = useState(getQuestionBank);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(QUESTION_BANK_KEY, JSON.stringify(questions));
      setStorageError("");
    } catch (error) {
      setStorageError(`Bank soal tidak dapat disimpan: ${error.message}`);
    }
  }, [questions]);

  // Menyimpan soal baru
  const handleSaveQuestion = (newQuestion) => {
    if (editingQuestion) {
      setQuestions((prev) =>
        prev.map((question) =>
          question.id === editingQuestion.id
            ? { ...question, ...newQuestion, id: editingQuestion.id }
            : question
        )
      );
    } else {
      setQuestions((prev) => [newQuestion, ...prev]);
      setQuestionBankReturnFilters({
        kelasId: String(newQuestion.kelasId ?? ""),
        mapel: newQuestion.mapel,
        bab: newQuestion.bab,
      });
    }

    setNotifications((prev) => [
      {
        id: Date.now(),
        judul: editingQuestion ? "Soal diperbarui" : "Soal baru ditambahkan",
        detail: `${newQuestion.mapel} • ${newQuestion.bab}`,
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

  const handleSaveQuestions = (newQuestions) => {
    setQuestions((prev) => [...newQuestions, ...prev]);
    setNotifications((prev) => [
      ...newQuestions.map((question, index) => ({
        id: Date.now() + index,
        judul: "Soal hasil scan ditambahkan",
        detail: `${question.mapel} • ${question.bab}`,
        tipe: "success",
      })),
      ...prev,
    ]);

    if (newQuestions.length > 0) {
      const firstQuestion = newQuestions[0];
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-arena-surface">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {storageError && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
            {storageError}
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
          />
        )}

        {activePage === "sesi-game" && (
          <GameModeMenu
            onSelectMode={(page, mode) => {
              setGameMode(mode);
              setActivePage(page);
            }}
          />
        )}

        {Object.hasOwn(GAME_MODE_BY_PAGE, activePage) && (
          <SesiGame
            questions={questions}
            initialMode={
              activePage === "game-pilihan-ganda" &&
              ["speed-clash", "territory-grid"].includes(gameMode)
                ? gameMode
                : GAME_MODE_BY_PAGE[activePage]
            }
            initialKelasId={questionFormDefaults.kelasId}
            initialMapel={questionFormDefaults.mapel}
            initialBab={questionFormDefaults.bab}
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
        ) && <KelasSiswa />}

        {/* HALAMAN LAPORAN */}
        {activePage === "laporan" && <Laporan />}

        {/* HALAMAN PENGATURAN */}
        {activePage === "pengaturan" && (
          <Pengaturan
            onBack={() => setActivePage("beranda")}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  const match = window.location.pathname.match(/^\/join\/(\d{6})\/?$/);
  if (match) return <GameSiswa kode={match[1]} />;
  return <DashboardApp />;
}