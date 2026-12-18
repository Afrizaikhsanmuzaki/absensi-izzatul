import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Lock,
  Unlock,
  CalendarOff,
  CheckCircle2,
  RefreshCw,
  Info,
} from "lucide-react";
import { supabase } from "../lib/supabase";

// Helper murni (0ms) untuk mengecek apakah hari ini Sabtu (6) atau Minggu (0)
export const isWeekendDayWIB = () => {
  const day = new Date().getDay();
  return day === 0 || day === 6;
};

export const WeekendLockCard = () => {
  const [isLocked, setIsLocked] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    supabase
      .from("pengaturan")
      .select("lock_weekend")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data && typeof data.lock_weekend === "boolean") {
          setIsLocked(data.lock_weekend);
        }
        setIsLoading(false);
      });
  }, []);

  const handleToggleLock = async () => {
    const nextValue = !isLocked;
    setIsLocked(nextValue);
    setIsSaving(true);
    setSavedNotice(false);

    try {
      const { error } = await supabase
        .from("pengaturan")
        .upsert([{ id: 1, lock_weekend: nextValue }]);

      if (error) throw error;

      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      console.error("Gagal menyimpan pengaturan kunci akhir pekan:", err);
      alert("Gagal menyimpan! Pastikan Anda masih login sebagai Admin (jangan login akun Guru di tab lain browser yang sama).");
      setIsLocked(!nextValue);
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
              isLocked
                ? "bg-rose-50 border-rose-200 text-rose-600"
                : "bg-emerald-50 border-emerald-200 text-emerald-600"
            }`}
          >
            {isLocked ? (
              <CalendarOff className="h-6 w-6" />
            ) : (
              <ShieldCheck className="h-6 w-6" />
            )}
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-rose-500 mb-0.5">
              <Lock className="h-3 w-3" /> Weekend Access Guard
            </div>
            <h3 className="text-lg font-bold text-slate-800 font-serif">
              Kunci Presensi Sabtu & Minggu
            </h3>
          </div>
        </div>

        {/* Status Live Badge */}
        <span
          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
            isLocked
              ? "bg-rose-50 text-rose-700 border-rose-200"
              : "bg-emerald-50 text-emerald-700 border-emerald-200"
          }`}
        >
          {isLoading
            ? "Memuat..."
            : isLocked
            ? "Terkunci (Aktif)"
            : "Dibuka (Nonaktif)"}
        </span>
      </div>

      {/* Panel Sakelar Interaktif */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isLocked
                ? "bg-slate-900 text-rose-400"
                : "bg-emerald-600 text-white"
            }`}
          >
            {isLocked ? (
              <Lock className="h-5 w-5" />
            ) : (
              <Unlock className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">
              {isLocked
                ? "Blokir Absensi Akhir Pekan"
                : "Izinkan Absensi Akhir Pekan"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {isLocked
                ? "Guru tidak dapat melakukan absen masuk, pulang, maupun izin di hari Sabtu & Minggu."
                : "Guru diperbolehkan melakukan absensi pada hari Sabtu & Minggu."}
            </p>
          </div>
        </div>

        {/* Modern Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isLocked}
          disabled={isLoading || isSaving}
          onClick={handleToggleLock}
          className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none disabled:opacity-50 ${
            isLocked ? "bg-rose-600" : "bg-slate-300"
          }`}
          style={{ width: "52px" }}
        >
          <span
            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-300 ease-in-out ${
              isLocked ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Footer Info & Notifikasi */}
      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-slate-600 leading-relaxed">
          <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            Matikan sakelar ini sementara hanya jika ada kegiatan sekolah atau jadwal khusus di hari <strong>Sabtu / Minggu</strong> yang mewajibkan presensi.
          </p>
        </div>

        {isSaving ? (
          <RefreshCw className="h-4 w-4 animate-spin text-rose-500 shrink-0" />
        ) : savedNotice ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 shrink-0">
            <CheckCircle2 className="h-4 w-4" /> Tersimpan
          </span>
        ) : null}
      </div>
    </div>
  );
};