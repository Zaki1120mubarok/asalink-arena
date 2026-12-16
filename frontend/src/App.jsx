import React, { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/sidebar";
import Beranda from "./pages/beranda";
import TambahSoal from "./pages/tambahsoal";
import SesiGame from "./pages/SesiGame";
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/pengaturan";
import KelasSiswa from "./pages/kelassiswa";

import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  ambilDaftarSesi,
  ambilDetailKuis,
  ambilLaporanKelas,
  buatKuis,
  buatSesi,
  hapusSesi,
  loginGuru,
  simpanSoal,
  ubahSesi,
} from "./services/api";
import {
  initialQuestions,
  initialNotifications,
  initialInvitations,
} from "./data/initialdata";

function formatOpsiUntukBackend(newQuestion) {
  if (Array.isArray(newQuestion.opsi) && newQuestion.opsi.length > 0) {
    return newQuestion.opsi;
  }

  const huruf = ["A", "B", "C", "D"];
  const rawPilihan = Array.isArray(newQuestion.pilihan)
    ? newQuestion.pilihan
    : [
        newQuestion.opsiA,
        newQuestion.opsiB,
        newQuestion.opsiC,
        newQuestion.opsiD,
      ].filter(Boolean);

  if (rawPilihan.length > 0) {
    return rawPilihan.map((teks, idx) => {
      const label = huruf[idx] || "A";
      const isKunci =
        newQuestion.kunci === label ||
        newQuestion.kunci === idx ||
        newQuestion.jawabanBenar === label ||
        newQuestion.jawaban === teks;
      return { huruf: label, teks: String(teks), is_kunci: Boolean(isKunci) };
    });
  }

  return [
    { huruf: "A", teks: "Pilihan A", is_kunci: true },
    { huruf: "B", teks: "Pilihan B", is_kunci: false },
    { huruf: "C", teks: "Pilihan C", is_kunci: false },
    { huruf: "D", teks: "Pilihan D", is_kunci: false },
  ];
}

export default function App() {
  const [activePage, setActivePage] = useState("beranda");
  const [apiConnected, setApiConnected] = useState(false);
  const [apiStatusText, setApiStatusText] = useState("Menghubungkan ke server...");

  const [questions, setQuestions] = useState(initialQuestions);
  const [classes, setClasses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [invitations, setInvitations] = useState(initialInvitations);

  const muatSemuaDataBackend = useCallback(async () => {
    try {
      if (!localStorage.getItem("dolan_token")) {
        await loginGuru("guru@dolan.id", "secret");
      }

      const [daftarKuis, daftarKelas, daftarSesi] = await Promise.all([
        ambilDaftarKuis(),
        ambilDaftarKelas(),
        ambilDaftarSesi(),
      ]);

      if (Array.isArray(daftarKuis) && daftarKuis.length > 0) {
        const detailPertama = await ambilDetailKuis(daftarKuis[0].id).catch(
          () => null
        );
        const soalDatabase =
          detailPertama?.soal?.map((s) => ({
            id: s.id,
            kuisId: s.kuis_id,
            mapel: detailPertama.mapel,
            bab: detailPertama.bab || detailPertama.judul,
            pertanyaan: s.teks,
            teks: s.teks,
            bloom: s.bloom,
            kesulitan: s.kesulitan,
            durasi: s.durasi_detik,
            pembahasan: s.pembahasan,
            opsi: s.opsi || [],
            pilihan: (s.opsi || []).map((o) => o.teks),
            kunci: (s.opsi || []).find((o) => o.is_kunci)?.huruf || "A",
          })) || [];

        if (soalDatabase.length > 0) {
          setQuestions(soalDatabase);
        }
      }

      if (Array.isArray(daftarKelas)) {
        setClasses(daftarKelas);
      }

      if (Array.isArray(daftarSesi)) {
        setSessions(daftarSesi);
      }

      setApiConnected(true);
      setApiStatusText("Terhubung ke MySQL API (localhost:3000)");
    } catch (err) {
      setApiConnected(false);
      setApiStatusText(`Mode offline (${err.message})`);
    }
  }, []);

  useEffect(() => {
    muatSemuaDataBackend();
  }, [muatSemuaDataBackend]);

  // Menyimpan soal baru ke tabel kuis + soal + opsi di MySQL
  const handleSaveQuestion = async (newQuestion) => {
    try {
      let targetKuisId = newQuestion.kuisId;

      if (!targetKuisId) {
        const daftarKuis = await ambilDaftarKuis();
        const kuisCocok = daftarKuis.find(
          (k) =>
            k.mapel?.toLowerCase() ===
            (newQuestion.mapel || "Informatika").toLowerCase()
        );

        if (kuisCocok) {
          targetKuisId = kuisCocok.id;
        } else {
          const kuisBaru = await buatKuis({
            judul: newQuestion.bab || newQuestion.mapel || "Bank Soal Baru",
            mapel: newQuestion.mapel || "Umum",
            bab: newQuestion.bab || "",
            status: "siap",
          });
          targetKuisId = kuisBaru.id;
        }
      }

      const opsiFormatted = formatOpsiUntukBackend(newQuestion);
      if (!opsiFormatted.some((o) => o.is_kunci)) {
        opsiFormatted[0].is_kunci = true;
      }

      const tersimpan = await simpanSoal({
        kuisId: targetKuisId,
        tipe: newQuestion.tipe || "pilihan_ganda",
        teks: newQuestion.pertanyaan || newQuestion.teks || "Soal baru",
        bloom: newQuestion.bloom || "C1",
        kesulitan: (newQuestion.kesulitan || "sedang").toLowerCase(),
        durasiDetik: Number(newQuestion.durasi || 30),
        pembahasan: newQuestion.pembahasan || "",
        opsi: opsiFormatted,
      });

      const soalUntukUI = {
        ...newQuestion,
        id: tersimpan.id,
        kuisId: tersimpan.kuis_id,
        pertanyaan: tersimpan.teks,
        teks: tersimpan.teks,
        opsi: tersimpan.opsi,
      };

      setQuestions((prev) => [soalUntukUI, ...prev]);
    } catch (err) {
      console.warn("Simpan soal ke server gagal, disimpan lokal:", err.message);
      setQuestions((prev) => [newQuestion, ...prev]);
    }

    setNotifications((prev) => [
      {
        id: Date.now(),
        judul: "Soal baru ditambahkan",
        detail: `${newQuestion.mapel || "Umum"} • ${newQuestion.bab || "Bank Soal"}`,
        tipe: "success",
      },
      ...prev,
    ]);

    setActivePage("beranda");
  };

  // Handler sesi game untuk terhubung ke /api/sesi
  const handleCreateSession = async (payload) => {
    const baru = await buatSesi(payload);
    setSessions((prev) => [baru, ...prev]);
    return baru;
  };

  const handleUpdateSession = async (id, payload) => {
    const diperbarui = await ubahSesi(id, payload);
    setSessions((prev) => prev.map((s) => (s.id === id ? diperbarui : s)));
    return diperbarui;
  };

  const handleDeleteSession = async (id) => {
    await hapusSesi(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAcceptInvite = (id) => {
    setInvitations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, diterima: true } : item
      )
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-arena-surface">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

<<<<<<< HEAD
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {/* INDIKATOR STATUS KONEKSI BACKEND */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs shadow-sm">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                apiConnected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className="font-semibold text-slate-700">{apiStatusText}</span>
          </div>
          {!apiConnected && (
            <button
              type="button"
              onClick={muatSemuaDataBackend}
              className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Hubungkan ulang
            </button>
          )}
        </div>

=======
      <main className="min-w-0 flex-1 overflow-x-clip p-3 sm:p-5 lg:min-h-0 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain lg:p-7 2xl:p-10">
>>>>>>> d5d268783e59242ed381eac7ecda447cc75934b5
        {/* HALAMAN BERANDA */}
        {activePage === "beranda" && (
          <Beranda
            questions={questions}
            classes={classes}
            sessions={sessions}
            notifications={notifications}
            invitations={invitations}
            onAcceptInvite={handleAcceptInvite}
            onNavigateTambah={() => setActivePage("tambah-soal")}
          />
        )}

        {/* HALAMAN TAMBAH SOAL */}
        {activePage === "tambah-soal" && (
          <TambahSoal
            onSaveQuestion={handleSaveQuestion}
            onCancel={() => setActivePage("beranda")}
          />
        )}

        {/* HALAMAN SESI GAME */}
        {activePage === "sesi-game" && (
          <SesiGame
            questions={questions}
            classes={classes}
            sessions={sessions}
            onCreateSession={handleCreateSession}
            onUpdateSession={handleUpdateSession}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {/* HALAMAN KELAS & SISWA */}
        {["kelas-siswa", "kelas", "kelas-dan-siswa", "kelasSiswa"].includes(
          activePage
        ) && <KelasSiswa onClassesChange={setClasses} />}

        {/* HALAMAN LAPORAN */}
        {activePage === "laporan" && (
          <Laporan
            classes={classes}
            onLoadLaporanKelas={ambilLaporanKelas}
          />
        )}

        {/* HALAMAN PENGATURAN */}
        {activePage === "pengaturan" && (
          <Pengaturan onBack={() => setActivePage("beranda")} />
        )}
      </main>
    </div>
  );
}
import React, { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/sidebar";
import Beranda from "./pages/beranda";
import TambahSoal from "./pages/tambahsoal";
import SesiGame from "./pages/SesiGame";
import Laporan from "./pages/laporan";
import Pengaturan from "./pages/pengaturan";
import KelasSiswa from "./pages/kelassiswa";
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  ambilDaftarSesi,
  ambilDetailKuis,
  ambilLaporanKelas,
  buatKuis,
  buatSesi,
  hapusSesi,
  loginGuru,
  simpanSoal,
  ubahSesi,
} from "./services/api";
import {
  initialQuestions,
  initialNotifications,
  initialInvitations,
} from "./data/initialdata";

function formatOpsiUntukBackend(newQuestion) {
  if (Array.isArray(newQuestion.opsi) && newQuestion.opsi.length > 0) {
    return newQuestion.opsi;
  }

  const huruf = ["A", "B", "C", "D"];
  const rawPilihan = Array.isArray(newQuestion.pilihan)
    ? newQuestion.pilihan
    : [
        newQuestion.opsiA,
        newQuestion.opsiB,
        newQuestion.opsiC,
        newQuestion.opsiD,
      ].filter(Boolean);

  if (rawPilihan.length > 0) {
    return rawPilihan.map((teks, idx) => {
      const label = huruf[idx] || "A";
      const isKunci =
        newQuestion.kunci === label ||
        newQuestion.kunci === idx ||
        newQuestion.jawabanBenar === label ||
        newQuestion.jawaban === teks;
      return { huruf: label, teks: String(teks), is_kunci: Boolean(isKunci) };
    });
  }

  return [
    { huruf: "A", teks: "Pilihan A", is_kunci: true },
    { huruf: "B", teks: "Pilihan B", is_kunci: false },
    { huruf: "C", teks: "Pilihan C", is_kunci: false },
    { huruf: "D", teks: "Pilihan D", is_kunci: false },
  ];
}

export default function App() {
  const [activePage, setActivePage] = useState("beranda");
  const [apiConnected, setApiConnected] = useState(false);
  const [apiStatusText, setApiStatusText] = useState(
    "Menghubungkan ke server..."
  );

  const [questions, setQuestions] = useState(initialQuestions);
  const [classes, setClasses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [invitations, setInvitations] = useState(initialInvitations);

  const muatSemuaDataBackend = useCallback(async () => {
    try {
      if (!localStorage.getItem("dolan_token")) {
        await loginGuru("guru@dolan.id", "secret");
      }

      const [daftarKuis, daftarKelas, daftarSesi] = await Promise.all([
        ambilDaftarKuis(),
        ambilDaftarKelas(),
        ambilDaftarSesi(),
      ]);

      if (Array.isArray(daftarKuis) && daftarKuis.length > 0) {
        const detailPertama = await ambilDetailKuis(daftarKuis[0].id).catch(
          () => null
        );
        const soalDatabase =
          detailPertama?.soal?.map((s) => ({
            id: s.id,
            kuisId: s.kuis_id,
            mapel: detailPertama.mapel,
            bab: detailPertama.bab || detailPertama.judul,
            pertanyaan: s.teks,
            teks: s.teks,
            bloom: s.bloom,
            kesulitan: s.kesulitan,
            durasi: s.durasi_detik,
            pembahasan: s.pembahasan,
            opsi: s.opsi || [],
            pilihan: (s.opsi || []).map((o) => o.teks),
            kunci: (s.opsi || []).find((o) => o.is_kunci)?.huruf || "A",
          })) || [];

        if (soalDatabase.length > 0) {
          setQuestions(soalDatabase);
        }
      }

      if (Array.isArray(daftarKelas)) {
        setClasses(daftarKelas);
      }

      if (Array.isArray(daftarSesi)) {
        setSessions(daftarSesi);
      }

      setApiConnected(true);
      setApiStatusText("Terhubung ke MySQL API (localhost:3000)");
    } catch (err) {
      setApiConnected(false);
      setApiStatusText(`Mode offline (${err.message})`);
    }
  }, []);

  useEffect(() => {
    muatSemuaDataBackend();
  }, [muatSemuaDataBackend]);

  // Menyimpan soal baru ke tabel kuis + soal + opsi di MySQL
  const handleSaveQuestion = async (newQuestion) => {
    try {
      let targetKuisId = newQuestion.kuisId;

      if (!targetKuisId) {
        const daftarKuis = await ambilDaftarKuis();
        const kuisCocok = daftarKuis.find(
          (k) =>
            k.mapel?.toLowerCase() ===
            (newQuestion.mapel || "Informatika").toLowerCase()
        );

        if (kuisCocok) {
          targetKuisId = kuisCocok.id;
        } else {
          const kuisBaru = await buatKuis({
            judul: newQuestion.bab || newQuestion.mapel || "Bank Soal Baru",
            mapel: newQuestion.mapel || "Umum",
            bab: newQuestion.bab || "",
            status: "siap",
          });
          targetKuisId = kuisBaru.id;
        }
      }

      const opsiFormatted = formatOpsiUntukBackend(newQuestion);
      if (!opsiFormatted.some((o) => o.is_kunci)) {
        opsiFormatted[0].is_kunci = true;
      }

      const tersimpan = await simpanSoal({
        kuisId: targetKuisId,
        tipe: newQuestion.tipe || "pilihan_ganda",
        teks: newQuestion.pertanyaan || newQuestion.teks || "Soal baru",
        bloom: newQuestion.bloom || "C1",
        kesulitan: (newQuestion.kesulitan || "sedang").toLowerCase(),
        durasiDetik: Number(newQuestion.durasi || 30),
        pembahasan: newQuestion.pembahasan || "",
        opsi: opsiFormatted,
      });

      const soalUntukUI = {
        ...newQuestion,
        id: tersimpan.id,
        kuisId: tersimpan.kuis_id,
        pertanyaan: tersimpan.teks,
        teks: tersimpan.teks,
        opsi: tersimpan.opsi,
      };

      setQuestions((prev) => [soalUntukUI, ...prev]);
    } catch (err) {
      console.warn("Simpan soal ke server gagal, disimpan lokal:", err.message);
      setQuestions((prev) => [newQuestion, ...prev]);
    }

    setNotifications((prev) => [
      {
        id: Date.now(),
        judul: "Soal baru ditambahkan",
        detail: `${newQuestion.mapel || "Umum"} • ${
          newQuestion.bab || "Bank Soal"
        }`,
        tipe: "success",
      },
      ...prev,
    ]);

    setActivePage("beranda");
  };

  // Handler sesi game untuk terhubung ke /api/sesi
  const handleCreateSession = async (payload) => {
    const baru = await buatSesi(payload);
    setSessions((prev) => [baru, ...prev]);
    return baru;
  };

  const handleUpdateSession = async (id, payload) => {
    const diperbarui = await ubahSesi(id, payload);
    setSessions((prev) => prev.map((s) => (s.id === id ? diperbarui : s)));
    return diperbarui;
  };

  const handleDeleteSession = async (id) => {
    await hapusSesi(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAcceptInvite = (id) => {
    setInvitations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, diterima: true } : item
      )
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-arena-surface">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {/* INDIKATOR STATUS KONEKSI BACKEND */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs shadow-sm">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                apiConnected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className="font-semibold text-slate-700">
              {apiStatusText}
            </span>
          </div>
          {!apiConnected && (
            <button
              type="button"
              onClick={muatSemuaDataBackend}
              className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Hubungkan ulang
            </button>
          )}
        </div>

        {/* HALAMAN BERANDA */}
        {activePage === "beranda" && (
          <Beranda
            questions={questions}
            classes={classes}
            sessions={sessions}
            notifications={notifications}
            invitations={invitations}
            onAcceptInvite={handleAcceptInvite}
            onNavigateTambah={() => setActivePage("tambah-soal")}
          />
        )}

        {/* HALAMAN TAMBAH SOAL */}
        {activePage === "tambah-soal" && (
          <TambahSoal
            onSaveQuestion={handleSaveQuestion}
            onCancel={() => setActivePage("beranda")}
          />
        )}

        {/* HALAMAN SESI GAME */}
        {activePage === "sesi-game" && (
          <SesiGame
            questions={questions}
            classes={classes}
            sessions={sessions}
            onCreateSession={handleCreateSession}
            onUpdateSession={handleUpdateSession}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {/* HALAMAN KELAS & SISWA */}
        {["kelas-siswa", "kelas", "kelas-dan-siswa", "kelasSiswa"].includes(
          activePage
        ) && <KelasSiswa onClassesChange={setClasses} />}

        {/* HALAMAN LAPORAN */}
        {activePage === "laporan" && (
          <Laporan
            classes={classes}
            onLoadLaporanKelas={ambilLaporanKelas}
          />
        )}

        {/* HALAMAN PENGATURAN */}
        {activePage === "pengaturan" && (
          <Pengaturan onBack={() => setActivePage("beranda")} />
        )}
      </main>
    </div>
  );
}
