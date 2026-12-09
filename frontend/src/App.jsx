import React, { useState } from "react";
import Sidebar from "./components/Sidebar";
import Beranda from "./pages/beranda";
import TambahSoal from "./pages/tambahsoal";
import SesiGame from "./pages/SesiGame";
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/pengaturan";
import KelasSiswa from "./pages/kelassiswa";
import {
  initialQuestions,
  initialNotifications,
  initialInvitations,
} from "./data/initialdata";

export default function App() {
  const [activePage, setActivePage] = useState("beranda");

  const [questions, setQuestions] = useState(initialQuestions);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [invitations, setInvitations] = useState(initialInvitations);

  // Menyimpan soal baru
  const handleSaveQuestion = (newQuestion) => {
    setQuestions((prev) => [newQuestion, ...prev]);

    setNotifications((prev) => [
      {
        id: Date.now(),
        judul: "Soal baru ditambahkan",
        detail: `${newQuestion.mapel} • ${newQuestion.bab}`,
        tipe: "success",
      },
      ...prev,
    ]);

    setActivePage("beranda");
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
        {/* HALAMAN BERANDA */}
        {activePage === "beranda" && (
          <Beranda
            questions={questions}
            notifications={notifications}
            invitations={invitations}
            onAcceptInvite={handleAcceptInvite}
            onNavigateTambah={() =>
              setActivePage("tambah-soal")
            }
          />
        )}

        {/* HALAMAN TAMBAH SOAL */}
        {activePage === "tambah-soal" && (
          <TambahSoal
            onSaveQuestion={handleSaveQuestion}
            onCancel={() =>
              setActivePage("beranda")
            }
          />
        )}

        {/* HALAMAN SESI GAME */}
        {activePage === "sesi-game" && (
          <SesiGame
            questions={questions}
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