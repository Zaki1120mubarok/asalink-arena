import React, { useState } from "react";
import Sidebar from "./components/sidebar";
import Beranda from "./pages/beranda";
import TambahSoal from "./pages/tambahsoal";
import Pengaturan from "./pages/pengaturan";
import SesiGame from "./pages/SesiGame";
<<<<<<< HEAD
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/Pengaturan";
import KelasSiswa from "./pages/KelasSiswa";
=======
import KelasSiswa from "./pages/kelassiswa";
import Laporan from "./pages/Laporan";

>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
import {
  initialQuestions,
  initialNotifications,
  initialInvitations,
} from "./data/initialData";

export default function App() {
  const [activePage, setActivePage] = useState("beranda");

  const [questions, setQuestions] = useState(initialQuestions);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);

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

  // Simpan perubahan profil guru dari halaman Pengaturan
  const handleSaveProfile = (profileData) => {
    setNotifications((prev) => [
      {
        id: Date.now(),
        judul: "Profil guru diperbarui",
        detail: profileData.namaLengkap
          ? `${profileData.namaLengkap} • ${profileData.mapelUtama}`
          : `Mapel utama: ${profileData.mapelUtama}`,
        tipe: "success",
      },
      ...prev,
    ]);
  };

  const handleAddClass = (newClass) => {
    setClasses((prev) => [...prev, newClass]);
  };

  const handleUpdateClass = (updatedClass) => {
    setClasses((prev) =>
      prev.map((item) => (item.id === updatedClass.id ? updatedClass : item))
    );
  };

  const handleDeleteClass = (classId) => {
    setClasses((prev) => prev.filter((item) => item.id !== classId));
    setStudents((prev) => prev.filter((student) => student.kelasId !== classId));
  };

  const handleAddStudent = (newStudent) => {
    setStudents((prev) => [...prev, newStudent]);
  };

  const handleUpdateStudents = (updatedStudents) => {
    const updatesById = new Map(
      updatedStudents.map((student) => [student.id, student])
    );
    setStudents((prev) =>
      prev.map((student) => updatesById.get(student.id) || student)
    );
  };

  const handleDeleteStudent = (studentId) => {
    setStudents((prev) => prev.filter((student) => student.id !== studentId));
  };

  return (
    <div className="flex min-h-dvh flex-col bg-arena-surface lg:h-dvh lg:flex-row lg:overflow-hidden">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

<<<<<<< HEAD
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {/* HALAMAN BERANDA */}
=======
      <main className="min-w-0 flex-1 overflow-x-clip p-3 sm:p-5 lg:min-h-0 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain lg:p-7 2xl:p-10">
>>>>>>> d02cc1e73b383dc9b413a31745cab84a1d1627aa
        {activePage === "beranda" && (
          <Beranda
            questions={questions}
            notifications={notifications}
            invitations={invitations}
            onAcceptInvite={handleAcceptInvite}
            onNavigateTambah={() => setActivePage("tambah-soal")}
          />
        )}

        {activePage === "tambah-soal" && (
          <TambahSoal
            onSaveQuestion={handleSaveQuestion}
            onCancel={() => setActivePage("beranda")}
          />
        )}

        {activePage === "pengaturan" && (
          <Pengaturan onSaveProfile={handleSaveProfile} />
        )}

        {activePage === "kelas" && (
          <KelasSiswa
            classes={classes}
            students={students}
            onAddClass={handleAddClass}
            onUpdateClass={handleUpdateClass}
            onDeleteClass={handleDeleteClass}
            onAddStudent={handleAddStudent}
            onUpdateStudents={handleUpdateStudents}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {activePage === "laporan" && (
          <Laporan
            questions={questions}
            classes={classes}
            students={students}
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