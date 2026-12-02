import { useState, useRef } from "react";

const MENU_ITEMS = [
  { id: "beranda", label: "Beranda", path: "/" },
  { id: "bank-soal", label: "Bank soal", path: "/bank-soal" },
  { id: "sesi-game", label: "Sesi game", path: "/sesi-game" },
  { id: "kelas-siswa", label: "Kelas & siswa", path: "/kelas-siswa" },
  { id: "laporan", label: "Laporan", path: "/laporan" },
  { id: "pengaturan", label: "Pengaturan", path: "/pengaturan" },
];

const MAPEL_OPTIONS = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Fisika",
  "Kimia",
  "Biologi",
  "Informatika",
];

function getInitials(name) {
  const cleaned = (name || "").trim();
  if (!cleaned) return "RZ";
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Pengaturan({ onNavigate }) {
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    namaLengkap: "",
    email: "guru@sekolah.sch.id",
    mapelUtama: "Matematika",
    sekolah: "",
    avatarUrl: "",
  });

  const [savedMessage, setSavedMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSavedMessage("");
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePhotoButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setSavedMessage("");
    setFormData((prev) => ({
      ...prev,
      avatarUrl: objectUrl,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Jika sudah ada endpoint backend, kirim data formData ke API di sini
    setSavedMessage("Perubahan profil guru berhasil disimpan.");
  };

  const handleNavClick = (e, item) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(item.path, item.id);
    }
  };

  return (
    <div className="min-h-screen bg-[#eef2fb] p-2 sm:p-5 text-slate-800">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-6xl overflow-hidden rounded-2xl bg-[#f5f7fc] shadow-sm border border-slate-200/70">
        {/* Sidebar Kiri */}
        <aside className="hidden w-60 shrink-0 flex-col justify-between bg-white px-4 py-6 border-r border-slate-100 md:flex">
          <div>
            <div className="mb-8 flex items-center gap-2.5 px-3">
              <div className="grid h-8 w-8 grid-cols-2 gap-0.5 rounded-lg bg-[#2563eb] p-1.5">
                <span className="rounded-[2px] bg-white" />
                <span className="rounded-[2px] bg-white/80" />
                <span className="rounded-[2px] bg-white/80" />
                <span className="rounded-[2px] bg-white" />
              </div>
              <span className="text-lg font-bold tracking-wide text-slate-900">
                DOLAN
              </span>
            </div>

            <nav className="space-y-1.5" aria-label="Navigasi utama">
              {MENU_ITEMS.map((item) => {
                const isActive = item.id === "pengaturan";
                return (
                  <a
                    key={item.id}
                    href={item.path}
                    onClick={(e) => handleNavClick(e, item)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-[#eef4ff] text-[#2563eb] font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Konten Utama */}
        <main className="flex-1 px-5 py-6 sm:px-9 sm:py-8">
          <h1 className="text-2xl font-bold text-slate-900">Pengaturan</h1>

          <section className="mt-6 rounded-2xl bg-white p-5 sm:p-7 shadow-xs border border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">
              Profil guru
            </h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-6">
              {/* Avatar & Tombol Ganti Foto */}
              <div className="flex items-center gap-4">
                {formData.avatarUrl ? (
                  <img
                    src={formData.avatarUrl}
                    alt="Foto profil guru"
                    className="h-16 w-16 rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14b8a6] text-xl font-bold text-white select-none">
                    {getInitials(formData.namaLengkap)}
                  </div>
                )}

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={handlePhotoButtonClick}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 active:scale-[0.99] transition cursor-pointer"
                  >
                    Ganti foto
                  </button>
                </div>
              </div>

              {/* Input Grid */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="namaLengkap"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Nama lengkap
                  </label>
                  <input
                    id="namaLengkap"
                    name="namaLengkap"
                    type="text"
                    value={formData.namaLengkap}
                    onChange={handleChange}
                    placeholder="[Nama Guru]"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="guru@sekolah.sch.id"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="mapelUtama"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Mapel utama
                  </label>
                  <select
                    id="mapelUtama"
                    name="mapelUtama"
                    value={formData.mapelUtama}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/15"
                  >
                    {MAPEL_OPTIONS.map((mapel) => (
                      <option key={mapel} value={mapel}>
                        {mapel}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sekolah"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Sekolah
                  </label>
                  <input
                    id="sekolah"
                    name="sekolah"
                    type="text"
                    value={formData.sekolah}
                    onChange={handleChange}
                    placeholder="SMA [Nama Sekolah]"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/15"
                  />
                </div>
              </div>

              {/* Footer Aksi */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-sm text-emerald-600 font-medium">
                  {savedMessage}
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#1d4ed8] active:scale-[0.99] transition cursor-pointer"
                >
                  Simpan profil
                </button>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}