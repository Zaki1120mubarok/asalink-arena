import React, { useState } from "react";
import {
  LayoutGrid,
  PlusCircle,
  BookOpen,
  Gamepad2,
  Users,
  BarChart3,
  Menu,
  Settings,
  Zap,
  X,
  LogOut,
} from "lucide-react";

const SUPPORTED_PAGES = new Set([
  "beranda",
  "bank-soal",
  "tambah-soal",
  "sesi-game",
  "kelas",
  "laporan",
  "pengaturan",
]);

export default function Sidebar({ activePage, setActivePage, guru, onLogout }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menus = [
    { id: "beranda", label: "Beranda", icon: LayoutGrid },
    { id: "bank-soal", label: "Bank Soal", icon: BookOpen },
    { id: "tambah-soal", label: "Tambah soal", icon: PlusCircle },
    {
      id: "sesi-game",
      label: "Sesi game",
      icon: Gamepad2,
      badge: "Live",
    },
    { id: "kelas", label: "Kelas & siswa", icon: Users },
    { id: "laporan", label: "Laporan", icon: BarChart3 },
    { id: "pengaturan", label: "Pengaturan", icon: Settings },
  ];

  return (
    <aside className="sticky top-0 z-40 flex max-h-dvh w-full shrink-0 flex-col border-b border-slate-800 bg-arena-black px-3 py-3 text-arena-white lg:h-dvh lg:w-64 lg:border-b-0 lg:border-r lg:p-5">
      <div className="min-w-0">
        {/* Brand Header */}
        <div className="mb-2 flex items-center justify-between gap-3 px-1 lg:mb-8 lg:justify-start">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-arena-blue via-arena-purple to-arena-electric shadow-electric">
              <LayoutGrid className="h-5 w-5 font-bold text-arena-black" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold leading-none tracking-tight text-arena-white">
                ASALink <span className="text-arena-electric">Arena</span>
              </h1>

              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                Smartboard Host
              </span>
            </div>
          </div>

          <button
            type="button"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-electric lg:hidden"
            aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-controls="primary-navigation"
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          id="primary-navigation"
          aria-label="Navigasi utama"
          className={`-mx-3 max-h-[calc(100dvh-5rem)] flex-col gap-1 overflow-y-auto border-t border-slate-800 px-3 pt-3 ${
            isMobileMenuOpen ? "flex" : "hidden"
          } lg:mx-0 lg:mt-0 lg:flex lg:max-h-none lg:gap-1.5 lg:overflow-visible lg:border-0 lg:px-0 lg:pt-0`}
        >
          {menus.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const isAvailable = SUPPORTED_PAGES.has(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (isAvailable) {
                    setActivePage(item.id);
                    setIsMobileMenuOpen(false);
                  }
                }}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all duration-200 lg:px-3.5 ${
                  isActive
                    ? "bg-gradient-to-r from-arena-blue to-arena-purple text-arena-white shadow-electric border border-arena-electric/40"
                    : "text-slate-400 hover:text-arena-white hover:bg-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive
                        ? "text-arena-electric"
                        : "text-slate-400"
                    }`}
                  />

                  {item.label}
                </span>

                {item.badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-arena-orange text-arena-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl border border-rose-400/20 px-3.5 text-left text-sm font-semibold text-rose-200 transition hover:border-rose-400/40 hover:bg-rose-500/10 lg:hidden"
            onClick={() => {
              setIsMobileMenuOpen(false);
              onLogout();
            }}
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Keluar
          </button>
        </nav>
      </div>

      <div className="mt-3 hidden min-h-0 space-y-3 lg:block lg:mt-auto">
        <div className="hidden rounded-2xl border border-arena-purple/40 bg-gradient-to-br from-slate-900 to-arena-black p-4 lg:block">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-arena-electric">
            <Zap className="h-4 w-4 fill-arena-electric" />
            Mode Arena Aktif
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Sinkronisasi otomatis dengan layar smartboard kelas.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
          <p className="truncate text-sm font-semibold text-white">
            {guru?.nama || "Guru"}
          </p>
          <p className="truncate text-xs text-slate-400">{guru?.email}</p>
          <button
            className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-sm font-semibold text-slate-200 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-electric"
            onClick={onLogout}
            type="button"
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </div>
    </aside>
  );
}