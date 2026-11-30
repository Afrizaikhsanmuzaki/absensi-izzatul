import React, { useState, useEffect } from "react";
import {
  Moon,
  Sun,
  Clock,
  Sparkles,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const STORAGE_KEY = "izzis_theme_mode"; // "auto" | "dark" | "light"

// Logika Inti: Jam >= 18:00 (6 Sore) atau Jam < 06:00 (6 Pagi) -> Dark Mode
export const isNightTimeWIB = () => {
  const hour = new Date().getHours();
  return hour >= 18 || hour < 6;
};

export const applyDocumentTheme = (mode) => {
  const shouldBeDark =
    mode === "dark" ? true : mode === "light" ? false : isNightTimeWIB();

  const root = document.documentElement;
  if (shouldBeDark) {
    root.classList.add("izzis-dark");
  } else {
    root.classList.remove("izzis-dark");
  }
  return shouldBeDark;
};

// 1. KOMPONEN ENGINE GLOBAL (Dipasang di App.jsx, 0ms Render Overhead)
export const ThemeEngine = () => {
  useEffect(() => {
    // Terapkan instan dari cache lokal
    const cachedMode = localStorage.getItem(STORAGE_KEY) || "auto";
    applyDocumentTheme(cachedMode);

    // Sinkronkan dengan pengaturan global Admin di Supabase
    supabase
      .from("pengaturan")
      .select("theme_mode")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.theme_mode) {
          localStorage.setItem(STORAGE_KEY, data.theme_mode);
          applyDocumentTheme(data.theme_mode);
        }
      });

    // Cek pergantian jam (06:00 & 18:00) setiap 30 detik secara ringan
    const interval = setInterval(() => {
      const currentMode = localStorage.getItem(STORAGE_KEY) || "auto";
      applyDocumentTheme(currentMode);
    }, 30000);

    // Dengarkan perubahan langsung jika Admin mengubah pengaturan
    const handleStorageSync = () => {
      const updatedMode = localStorage.getItem(STORAGE_KEY) || "auto";
      applyDocumentTheme(updatedMode);
    };
    window.addEventListener("izzis-theme-updated", handleStorageSync);

    return () => {
      clearInterval(interval);
      window.removeEventListener("izzis-theme-updated", handleStorageSync);
    };
  }, []);

  return null;
};

// 2. KARTU PENGATURAN TEMA UNTUK ADMIN (Dipasang di PengaturanSistem)
export const ThemeSettingsCard = () => {
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem(STORAGE_KEY) || "auto"
  );
  const [isDarkNow, setIsDarkNow] = useState(() =>
    applyDocumentTheme(localStorage.getItem(STORAGE_KEY) || "auto")
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    supabase
      .from("pengaturan")
      .select("theme_mode")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.theme_mode) {
          setThemeMode(data.theme_mode);
          setIsDarkNow(applyDocumentTheme(data.theme_mode));
        }
      });
  }, []);

  const handleSelectMode = async (newMode) => {
    setThemeMode(newMode);
    localStorage.setItem(STORAGE_KEY, newMode);
    setIsDarkNow(applyDocumentTheme(newMode));
    window.dispatchEvent(new Event("izzis-theme-updated"));

    setIsSaving(true);
    setSavedNotice(false);
    try {
      await supabase
        .from("pengaturan")
        .upsert([{ id: 1, theme_mode: newMode }]);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      console.warn("Mode tema tersimpan lokal:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm max-w-xl relative overflow-hidden">
      {/* Header Kartu */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3.5">
          <div
            className={`p-3 rounded-2xl border transition-colors ${
              isDarkNow
                ? "bg-indigo-500/15 border-indigo-400/30 text-indigo-400"
                : "bg-amber-50 border-amber-200 text-amber-600"
            }`}
          >
            {isDarkNow ? (
              <Moon className="h-6 w-6" />
            ) : (
              <Sun className="h-6 w-6" />
            )}
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-indigo-500 mb-0.5">
              <Sparkles className="h-3 w-3" /> Adaptive UI Engine
            </div>
            <h3 className="text-lg font-bold text-slate-800 font-serif">
              Mode Tampilan Otomatis (Siang / Malam)
            </h3>
          </div>
        </div>

        {/* Status Live Badge */}
        <span
          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
            isDarkNow
              ? "bg-indigo-950 text-indigo-300 border-indigo-700"
              : "bg-amber-50 text-amber-700 border-amber-200"
          }`}
        >
          {isDarkNow ? "Dark Mode Aktif" : "Light Mode Aktif"}
        </span>
      </div>

      {/* Pilihan Mode (Segmented Futuristik) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
        <button
          type="button"
          onClick={() => handleSelectMode("auto")}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            themeMode === "auto"
              ? "bg-gradient-to-br from-indigo-600 to-emerald-600 text-white border-transparent shadow-md"
              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300"
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-xs mb-1">
            <Clock className="h-4 w-4" /> Otomatis (Jadwal)
          </div>
          <p
            className={`text-[10px] leading-snug ${
              themeMode === "auto" ? "text-indigo-100" : "text-slate-500"
            }`}
          >
            18:00 Dark • 06:00 Light
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleSelectMode("light")}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            themeMode === "light"
              ? "bg-slate-900 text-white border-slate-800 shadow-md"
              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-amber-300"
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-xs mb-1">
            <Sun className="h-4 w-4 text-amber-500" /> Selalu Light
          </div>
          <p
            className={`text-[10px] leading-snug ${
              themeMode === "light" ? "text-slate-300" : "text-slate-500"
            }`}
          >
            Tampilan cerah sepanjang hari
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleSelectMode("dark")}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            themeMode === "dark"
              ? "bg-indigo-600 text-white border-indigo-500 shadow-md"
              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300"
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-xs mb-1">
            <Moon className="h-4 w-4 text-indigo-400" /> Selalu Dark
          </div>
          <p
            className={`text-[10px] leading-snug ${
              themeMode === "dark" ? "text-indigo-100" : "text-slate-500"
            }`}
          >
            Tampilan gelap sepanjang hari
          </p>
        </button>
      </div>

      {/* Info Jadwal & Notifikasi Tersimpan */}
      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs">
        <p className="text-slate-600 leading-relaxed">
          Pada mode <strong>Otomatis</strong>, sistem beralih ke{" "}
          <strong>Dark Mode</strong> mulai pukul <strong>18:00 WIB</strong> dan kembali ke{" "}
          <strong>Light Mode</strong> pukul <strong>06:00 WIB</strong>.
        </p>

        {isSaving ? (
          <RefreshCw className="h-4 w-4 animate-spin text-indigo-500 shrink-0" />
        ) : savedNotice ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 shrink-0">
            <CheckCircle2 className="h-4 w-4" /> Tersimpan
          </span>
        ) : null}
      </div>
    </div>
  );
};