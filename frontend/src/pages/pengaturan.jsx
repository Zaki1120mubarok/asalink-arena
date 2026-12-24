import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Camera,
  CheckCircle2,
  Mail,
  School,
  BookOpen,
  User,
  Sparkles,
  RotateCcw,
  LockKeyhole,
  Settings2,
} from "lucide-react";
import { getSubjectsForClass } from "../data/kelasMapel";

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

export default function Pengaturan({
  guru,
  classes = [],
  subjects = [],
  questions = [],
  preferences = {},
  preferencesError = "",
  onSaveProfile,
  onSavePreferences,
  onChangePassword,
  onBackToBeranda,
}) {
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    namaLengkap: guru?.nama ?? "",
    email: guru?.email ?? "",
    mapelUtama: guru?.mapel ?? "Umum",
    sekolah: guru?.sekolah ?? "",
    avatarUrl: guru?.avatarUrl ?? "",
  });

  const [savedMessage, setSavedMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [preferencesForm, setPreferencesForm] = useState({
    kelasDefaultId:
      preferences.kelasDefaultId == null
        ? ""
        : String(preferences.kelasDefaultId),
    mapelDefault: preferences.mapelDefault ?? "",
    babDefault: preferences.babDefault ?? "",
    jumlahSoalDefault: preferences.jumlahSoalDefault ?? 5,
    durasiDefault: preferences.durasiDefault ?? 30,
  });
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);
  const [preferencesMessage, setPreferencesMessage] = useState("");
  const [preferencesFormError, setPreferencesFormError] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const mapelOptions = MAPEL_OPTIONS.includes(formData.mapelUtama)
    ? MAPEL_OPTIONS
    : [formData.mapelUtama, ...MAPEL_OPTIONS];
  const defaultMapelOptions = useMemo(
    () =>
      preferencesForm.kelasDefaultId
        ? getSubjectsForClass(
            preferencesForm.kelasDefaultId,
            classes,
            subjects,
            questions
          )
        : [],
    [classes, preferencesForm.kelasDefaultId, questions, subjects]
  );
  const defaultBabOptions = useMemo(
    () =>
      [
        ...new Set(
          questions
            .filter(
              (question) =>
                String(question.kelasId ?? classes[0]?.id) ===
                  String(preferencesForm.kelasDefaultId) &&
                question.mapel === preferencesForm.mapelDefault
            )
            .map((question) => question.bab)
            .filter(Boolean)
        ),
      ].sort((first, second) => first.localeCompare(second, "id")),
    [preferencesForm.kelasDefaultId, preferencesForm.mapelDefault, questions]
  );

  useEffect(() => {
    setPreferencesForm({
      kelasDefaultId:
        preferences.kelasDefaultId == null
          ? ""
          : String(preferences.kelasDefaultId),
      mapelDefault: preferences.mapelDefault ?? "",
      babDefault: preferences.babDefault ?? "",
      jumlahSoalDefault: preferences.jumlahSoalDefault ?? 5,
      durasiDefault: preferences.durasiDefault ?? 30,
    });
  }, [preferences]);

  useEffect(() => {
    return () => {
      if (formData.avatarUrl && formData.avatarUrl.startsWith("blob:")) {
        URL.revokeObjectURL(formData.avatarUrl);
      }
    };
  }, [formData.avatarUrl]);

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

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setProfileError("Foto harus berformat PNG, JPG, atau WEBP.");
      return;
    }
    if (file.size > 1_800_000) {
      setProfileError("Ukuran foto maksimal 1,8 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setProfileError("Foto tidak dapat dibaca.");
        return;
      }
      setFormData((prev) => ({ ...prev, avatarUrl: reader.result }));
      setProfileError("");
      setSavedMessage("");
    };
    reader.onerror = () => setProfileError("Foto tidak dapat dibaca.");
    reader.readAsDataURL(file);
    setSavedMessage("");
  };

  const handleReset = () => {
    if (formData.avatarUrl && formData.avatarUrl.startsWith("blob:")) {
      URL.revokeObjectURL(formData.avatarUrl);
    }
    setFormData({
      namaLengkap: guru?.nama ?? "",
      email: guru?.email ?? "",
      mapelUtama: guru?.mapel ?? "Umum",
      sekolah: guru?.sekolah ?? "",
      avatarUrl: guru?.avatarUrl ?? "",
    });
    setSavedMessage("");
    setProfileError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setProfileError("");
    try {
      await onSaveProfile(formData);
      setSavedMessage("Perubahan profil guru berhasil disimpan.");
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePreferences = async (event) => {
    event.preventDefault();
    setIsSavingPreferences(true);
    setPreferencesMessage("");
    setPreferencesFormError("");
    try {
      await onSavePreferences({
        ...preferencesForm,
        kelasDefaultId: preferencesForm.kelasDefaultId
          ? Number(preferencesForm.kelasDefaultId)
          : null,
        jumlahSoalDefault: Number(preferencesForm.jumlahSoalDefault),
        durasiDefault: Number(preferencesForm.durasiDefault),
      });
      setPreferencesMessage("Pengaturan default berhasil disimpan.");
    } catch (error) {
      setPreferencesFormError(error.message);
    } finally {
      setIsSavingPreferences(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    setIsChangingPassword(true);
    try {
      await onChangePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordMessage("Kata sandi berhasil diganti.");
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-slate-900 sm:space-y-8">
      {/* Header Halaman */}
      <header className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-900 px-6 py-7 text-white shadow-xl shadow-indigo-950/10 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-1/3 h-48 w-48 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Preferensi akun host
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Pengaturan
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/80 sm:text-base">
              Kelola identitas profil guru dan informasi smartboard arena kelas.
            </p>
          </div>

          {onBackToBeranda && (
            <button
              type="button"
              onClick={onBackToBeranda}
              className="inline-flex items-center justify-center self-start rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:self-auto"
            >
              Kembali ke Beranda
            </button>
          )}
        </div>
      </header>

      {/* Kartu Profil Guru */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Profil guru</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Data ini akan tampil pada sesi host dan ringkasan kelas.
              </p>
            </div>
          </div>

          <div className="inline-flex max-w-full items-center gap-2 self-start rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-600 sm:self-auto">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-500/10" />
            <span>{formData.mapelUtama}</span>
            <span className="text-slate-300">/</span>
            <span className="truncate">{formData.sekolah.trim() || "Sekolah belum diatur"}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Avatar & Aksi Foto */}
          <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-slate-50/80 p-4 border border-slate-200/60">
            {formData.avatarUrl ? (
              <img
                src={formData.avatarUrl}
                alt="Foto profil guru"
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-indigo-500/30 shadow-sm"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-xl font-extrabold text-white shadow-sm select-none">
                {getInitials(formData.namaLengkap)}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-sm font-semibold text-slate-800">
                {formData.namaLengkap.trim() || "[Nama Guru]"}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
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
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer"
                >
                  <Camera className="h-4 w-4 text-indigo-600" />
                  Ganti foto
                </button>
                <span className="text-xs text-slate-400">
                  PNG, JPG, atau WEBP
                </span>
              </div>
            </div>
          </div>

          {/* Grid Input */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="namaLengkap"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
              >
                <User className="h-4 w-4 text-slate-400" />
                Nama lengkap
              </label>
              <input
                id="namaLengkap"
                name="namaLengkap"
                type="text"
                value={formData.namaLengkap}
                onChange={handleChange}
                placeholder="[Nama Guru]"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
              >
                <Mail className="h-4 w-4 text-slate-400" />
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="mryansyifaul@gmail.com"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
              />
            </div>

            <div>
              <label
                htmlFor="mapelUtama"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
              >
                <BookOpen className="h-4 w-4 text-slate-400" />
                Mapel utama
              </label>
              <select
                id="mapelUtama"
                name="mapelUtama"
                value={formData.mapelUtama}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
              >
                {mapelOptions.map((mapel) => (
                  <option key={mapel} value={mapel}>
                    {mapel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sekolah"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
              >
                <School className="h-4 w-4 text-slate-400" />
                Sekolah
              </label>
              <input
                id="sekolah"
                name="sekolah"
                type="text"
                value={formData.sekolah}
                onChange={handleChange}
                placeholder="SMA [Nama Sekolah]"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
              />
            </div>
          </div>

          {/* Footer Aksi */}
          <div className="flex flex-col-reverse gap-3 pt-3 border-t border-slate-100 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-[24px] flex items-center">
              {profileError ? (
                <span role="alert" className="text-sm font-medium text-rose-600">
                  {profileError}
                </span>
              ) : savedMessage ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {savedMessage}
                </span>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 active:scale-[0.99] transition cursor-pointer"
              >
                {isSaving ? "Menyimpan..." : "Simpan profil"}
              </button>
            </div>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <Settings2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pengaturan default sesi
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Nilai ini akan otomatis dipilih saat membuat sesi game baru.
            </p>
          </div>
        </div>
        {(preferencesError || preferencesFormError) && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {preferencesFormError || preferencesError}
          </p>
        )}
        <form onSubmit={handleSavePreferences} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Kelas default
              <select
                value={preferencesForm.kelasDefaultId}
                onChange={(event) =>
                  setPreferencesForm((current) => ({
                    ...current,
                    kelasDefaultId: event.target.value,
                    mapelDefault: "",
                    babDefault: "",
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
              >
                <option value="">Pilih kelas saat membuat sesi</option>
                {classes.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Mata pelajaran default
              <select
                value={preferencesForm.mapelDefault}
                onChange={(event) =>
                  setPreferencesForm((current) => ({
                    ...current,
                    mapelDefault: event.target.value,
                    babDefault: "",
                  }))
                }
                disabled={!preferencesForm.kelasDefaultId}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 disabled:bg-slate-100"
              >
                <option value="">Pilih mata pelajaran</option>
                {preferencesForm.mapelDefault &&
                  !defaultMapelOptions.includes(preferencesForm.mapelDefault) && (
                    <option value={preferencesForm.mapelDefault}>
                      {preferencesForm.mapelDefault}
                    </option>
                  )}
                {defaultMapelOptions.map((mapel) => (
                  <option key={mapel} value={mapel}>{mapel}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Bab default
              <select
                value={preferencesForm.babDefault}
                onChange={(event) =>
                  setPreferencesForm((current) => ({
                    ...current,
                    babDefault: event.target.value,
                  }))
                }
                disabled={!preferencesForm.mapelDefault}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 disabled:bg-slate-100"
              >
                <option value="">Pilih bab</option>
                {preferencesForm.babDefault &&
                  !defaultBabOptions.includes(preferencesForm.babDefault) && (
                    <option value={preferencesForm.babDefault}>
                      {preferencesForm.babDefault}
                    </option>
                  )}
                {defaultBabOptions.map((bab) => (
                  <option key={bab} value={bab}>{bab}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Jumlah soal default
              <select
                value={preferencesForm.jumlahSoalDefault}
                onChange={(event) =>
                  setPreferencesForm((current) => ({
                    ...current,
                    jumlahSoalDefault: Number(event.target.value),
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
              >
                {[5, 10, 15, 20].map((jumlah) => (
                  <option key={jumlah} value={jumlah}>{jumlah} soal</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Durasi default per soal
              <select
                value={preferencesForm.durasiDefault}
                onChange={(event) =>
                  setPreferencesForm((current) => ({
                    ...current,
                    durasiDefault: Number(event.target.value),
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
              >
                {[15, 30, 45, 60].map((durasi) => (
                  <option key={durasi} value={durasi}>{durasi} detik</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {preferencesMessage ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {preferencesMessage}
              </span>
            ) : <span />}
            <button
              type="submit"
              disabled={isSavingPreferences}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSavingPreferences ? "Menyimpan..." : "Simpan pengaturan default"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ganti kata sandi</h2>
            <p className="mt-1 text-sm text-slate-500">
              Perubahan kata sandi diverifikasi dan disimpan dengan aman di database.
            </p>
          </div>
        </div>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["currentPassword", "Kata sandi saat ini", "current-password"],
              ["newPassword", "Kata sandi baru", "new-password"],
              ["confirmPassword", "Ulangi kata sandi baru", "new-password"],
            ].map(([name, label, autocomplete]) => (
              <label key={name} className="text-sm font-semibold text-slate-700">
                {label}
                <input
                  type="password"
                  autoComplete={autocomplete}
                  minLength={name === "currentPassword" ? undefined : 8}
                  maxLength={128}
                  required
                  value={passwordForm[name]}
                  onChange={(event) => {
                    setPasswordForm((current) => ({
                      ...current,
                      [name]: event.target.value,
                    }));
                    setPasswordError("");
                    setPasswordMessage("");
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal text-slate-900"
                />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {passwordError ? (
              <span role="alert" className="text-sm font-medium text-rose-600">
                {passwordError}
              </span>
            ) : passwordMessage ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {passwordMessage}
              </span>
            ) : <span />}
            <button
              type="submit"
              disabled={isChangingPassword}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {isChangingPassword ? "Mengubah..." : "Ganti kata sandi"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}