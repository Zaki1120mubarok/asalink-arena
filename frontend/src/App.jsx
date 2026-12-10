import React, { useState } from "react";
import Sidebar from "./components/sidebar";
import Beranda from "./pages/beranda";
import TambahSoal from "./pages/tambahsoal";
import SesiGame from "./pages/SesiGame";
<<<<<<< HEAD
<<<<<<< HEAD
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/Pengaturan";
import KelasSiswa from "./pages/KelasSiswa";
=======
import KelasSiswa from "./pages/kelassiswa";
import Laporan from "./pages/Laporan";

>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
=======
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/pengaturan";
import KelasSiswa from "./pages/kelassiswa";
>>>>>>> 7a6001575794db42f7626fe0d338791f6db93720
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

<<<<<<< HEAD
<<<<<<< HEAD
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {/* HALAMAN BERANDA */}
=======
      <main className="min-w-0 flex-1 overflow-x-clip p-3 sm:p-5 lg:min-h-0 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain lg:p-7 2xl:p-10">
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
=======
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {/* HALAMAN BERANDA */}
>>>>>>> 7a6001575794db42f7626fe0d338791f6db93720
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