import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  GraduationCap,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Eye,
  Calendar,
  CheckCircle,
} from "lucide-react";

// ============================================================================
// KONFIGURASI TANGGAL BAGI RAPORT (Format: "YYYY-MM-DD" zona WIB)
// Ubah DEV_PREVIEW ke true untuk tes tampilan sekarang.
// Pastikan kembali ke false sebelum npm run build & git push ke Vercel.
// ============================================================================
const DEV_PREVIEW = false;

const RAPORT_SCHEDULE = [
  {
    date: "2026-12-21",
    semesterLabel: "Semester Ganjil 2026/2027",
    headline: "Hari Pembagian Raport Kelas 1",
  },
  {
    date: "2026-12-22",
    semesterLabel: "Semester Ganjil 2026/2027",
    headline: "Hari Pembagian Raport Kelas 2&3",
  },
  {
    date: "2027-06-19",
    semesterLabel: "Semester Genap & Kenaikan Kelas",
    headline: "Hari Pembagian Raport",
  },
];

const getTodayIsoWIB = () => {
  const nowWIB = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" })
  );
  const y = nowWIB.getFullYear();
  const m = String(nowWIB.getMonth() + 1).padStart(2, "0");
  const d = String(nowWIB.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getActiveRaportEvent = () => {
  if (DEV_PREVIEW) return RAPORT_SCHEDULE[0];
  const todayIso = getTodayIsoWIB();
  return RAPORT_SCHEDULE.find((item) => item.date === todayIso) || null;
};

// 11 Partikel Kilau Emas (CSS GPU-Accelerated, nol beban JS loop)
const GOLD_PARTICLES = [
  { left: "6%", delay: "0s", duration: "11s", size: "text-sm", opacity: "opacity-80" },
  { left: "14%", delay: "3.1s", duration: "14s", size: "text-xs", opacity: "opacity-55" },
  { left: "22%", delay: "1.2s", duration: "12s", size: "text-base", opacity: "opacity-75" },
  { left: "31%", delay: "4.8s", duration: "15s", size: "text-xs", opacity: "opacity-50" },
  { left: "40%", delay: "0.7s", duration: "11s", size: "text-lg", opacity: "opacity-65" },
  { left: "49%", delay: "3.9s", duration: "13s", size: "text-xs", opacity: "opacity-70" },
  { left: "58%", delay: "2.0s", duration: "12s", size: "text-sm", opacity: "opacity-80" },
  { left: "67%", delay: "5.4s", duration: "16s", size: "text-base", opacity: "opacity-55" },
  { left: "75%", delay: "1.5s", duration: "11s", size: "text-xs", opacity: "opacity-75" },
  { left: "84%", delay: "4.2s", duration: "14s", size: "text-lg", opacity: "opacity-60" },
  { left: "92%", delay: "0.9s", duration: "12s", size: "text-sm", opacity: "opacity-75" },
];

const SYMBOLS = ["✦", "✧", "❖", "✦"];

const RaportThemeEngine = ({ currentUser }) => {
  const activeEvent = useMemo(() => getActiveRaportEvent(), []);
  const [showWelcome, setShowWelcome] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const prevUserRef = useRef(null);

  // 1. Pasang atribut global pada <html> agar Login, Sidebar, & Dashboard otomatis terskin
  useEffect(() => {
    if (!activeEvent) return;
    document.documentElement.setAttribute("data-event-theme", "raport");
    return () => {
      document.documentElement.removeAttribute("data-event-theme");
    };
  }, [activeEvent]);

  // 2. Picu layar sambutan full-screen otomatis tepat setelah user selesai login
  useEffect(() => {
    if (!activeEvent) return;
    if (currentUser && !prevUserRef.current) {
      setIsClosing(false);
      setShowWelcome(true);
    }
    if (!currentUser) {
      setShowWelcome(false);
    }
    prevUserRef.current = currentUser;
  }, [activeEvent, currentUser]);

  // 3. Tutup layar sambutan dengan tombol Escape
  useEffect(() => {
    if (!showWelcome) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleCloseWelcome();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showWelcome]);

  if (!activeEvent) return null;

  const isAdmin = Boolean(currentUser?.is_admin);
  const firstName = currentUser?.name?.split(" ")[0] || "Bapak/Ibu";

  const handleCloseWelcome = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setShowWelcome(false);
      setIsClosing(false);
    }, 380);
  };

  return (
    <>
      {/* ====================================================================
          GLOBAL ROYAL ACADEMIC SKIN (TEMBUS LOGIN, SIDEBAR, GURU, & ADMIN)
         ==================================================================== */}
      <style>{`
        /* --- 1. KEYFRAMES GPU-ACCELERATED --- */
        @keyframes raportLiquidFlowRight {
          0%   { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0%, 0, 0); }
        }
        @keyframes raportBgSlideRight {
          0%   { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes raportSweep {
          0%   { transform: translate3d(-160%, 0, 0) skewX(-22deg); }
          45%  { transform: translate3d(320%, 0, 0) skewX(-22deg); }
          100% { transform: translate3d(320%, 0, 0) skewX(-22deg); }
        }
        @keyframes raportFloatUp {
          0%   { transform: translate3d(0, 105vh, 0) rotate(0deg) scale(0.75); opacity: 0; }
          15%  { opacity: 0.85; }
          85%  { opacity: 0.65; }
          100% { transform: translate3d(20px, -10vh, 0) rotate(240deg) scale(1); opacity: 0; }
        }
        @keyframes raportAurora {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50%      { transform: translate3d(35px, -25px, 0) scale(1.1); }
        }
        @keyframes raportShimmer {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes raportReveal {
          0%   { opacity: 0; transform: translate3d(0, 20px, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes raportPulse {
          0%   { transform: scale(0.92); opacity: 0.72; }
          75%  { transform: scale(1.38); opacity: 0; }
          100% { transform: scale(1.38); opacity: 0; }
        }

        /* --- 2. TOMBOL LIQUID METALLIC GOLD (GPU 60FPS, KIRI KE KANAN) --- */
        .raport-btn-luxury {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background-color: #b45309;
          box-shadow:
            0 14px 36px -8px rgba(245, 158, 11, 0.62),
            0 0 0 1px rgba(254, 240, 138, 0.6) inset;
        }
        .raport-btn-luxury::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          width: 200%;
          height: 100%;
          z-index: 0;
          background: linear-gradient(
            90deg,
            #92400e 0%,
            #d97706 12%,
            #fbbf24 22%,
            #fef9c3 27%,
            #fbbf24 32%,
            #d97706 42%,
            #92400e 50%,
            #d97706 62%,
            #fbbf24 72%,
            #fef9c3 77%,
            #fbbf24 82%,
            #d97706 92%,
            #92400e 100%
          );
          animation: raportLiquidFlowRight 2.8s linear infinite;
          will-change: transform;
        }
        .raport-btn-luxury:hover::before {
          animation-duration: 1.6s;
        }
        .raport-btn-luxury:hover {
          box-shadow:
            0 18px 44px -6px rgba(251, 191, 36, 0.8),
            0 0 0 1px rgba(255, 255, 255, 0.8) inset;
        }

        /* --- 3. TEMBUS KE DALAM DASHBOARD (SIDEBAR, BANNER, KARTU, TOMBOL) --- */

        /* Sidebar: bingkai emas + pendaran hangat */
        html[data-event-theme="raport"] aside {
          border-right-color: rgba(245, 158, 11, 0.35) !important;
          box-shadow: 4px 0 36px -12px rgba(245, 158, 11, 0.22);
        }

        /* Menu aktif di Sidebar: berubah menjadi Liquid Gold mengalir kiri ke kanan */
        html[data-event-theme="raport"] aside button.bg-emerald-600 {
          background-image: linear-gradient(
            90deg,
            #b45309 0%,
            #f59e0b 25%,
            #fde68a 50%,
            #f59e0b 75%,
            #b45309 100%
          ) !important;
          background-size: 220% 100% !important;
          animation: raportBgSlideRight 3.2s linear infinite;
          color: #1c1002 !important;
          font-weight: 700 !important;
          box-shadow:
            0 8px 22px -6px rgba(245, 158, 11, 0.55),
            0 0 0 1px rgba(254, 240, 138, 0.5) inset !important;
        }
        html[data-event-theme="raport"] aside button.bg-emerald-600 svg {
          color: #1c1002 !important;
        }

        /* Latar area main: sapuan cahaya emas lembut (aman di Light & Dark Mode) */
        html[data-event-theme="raport"] main {
          background-image:
            radial-gradient(circle at 12% 0%, rgba(251, 191, 36, 0.09), transparent 42%),
            radial-gradient(circle at 92% 10%, rgba(16, 185, 129, 0.06), transparent 38%);
        }

        /* Header mobile: garis emas tipis */
        html[data-event-theme="raport"] header {
          border-bottom-color: rgba(245, 158, 11, 0.35) !important;
        }

        /* Banner Utama Dashboard Guru (Emerald-Teal) & Admin (Slate-900) */
        html[data-event-theme="raport"] main .from-emerald-800.to-teal-700,
        html[data-event-theme="raport"] main .bg-slate-900.rounded-3xl {
          border: 1px solid rgba(251, 191, 36, 0.45) !important;
          box-shadow:
            0 18px 42px -14px rgba(180, 83, 9, 0.3),
            0 0 0 1px rgba(254, 240, 138, 0.14) inset !important;
          background-image:
            radial-gradient(circle at 88% 15%, rgba(251, 191, 36, 0.24), transparent 46%),
            linear-gradient(115deg, #064e3b 0%, #065f46 52%, #1e293b 100%) !important;
        }

        /* Tombol "Buka Presensi Guru" di dalam Banner Guru ikut jadi Liquid Gold */
        html[data-event-theme="raport"] main .from-emerald-800.to-teal-700 button {
          background-image: linear-gradient(
            90deg,
            #d97706 0%,
            #fbbf24 25%,
            #fef08a 50%,
            #fbbf24 75%,
            #d97706 100%
          ) !important;
          background-size: 220% 100% !important;
          animation: raportBgSlideRight 3s linear infinite;
          color: #1c1002 !important;
          border: 1px solid rgba(254, 249, 195, 0.7) !important;
          box-shadow: 0 10px 26px -6px rgba(245, 158, 11, 0.55) !important;
        }

        /* Kartu-kartu di dalam dashboard: aksen border champagne lembut & hover emas */
        html[data-event-theme="raport"] main .border-slate-200 {
          border-color: rgba(217, 119, 6, 0.22) !important;
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
        }
        html[data-event-theme="raport"] main .border-slate-200:hover {
          border-color: rgba(245, 158, 11, 0.42) !important;
        }

        /* Seleksi teks bernuansa Champagne Gold */
        html[data-event-theme="raport"] ::selection {
          background-color: rgba(251, 191, 36, 0.32);
          color: inherit;
        }

        /* Utility Animasi Welcome Screen */
        .raport-particle {
          animation: raportFloatUp linear infinite;
          will-change: transform, opacity;
        }
        .raport-aurora {
          animation: raportAurora 13s ease-in-out infinite;
          will-change: transform;
        }
        .raport-shimmer {
          background-size: 220% auto;
          animation: raportShimmer 4.5s ease-in-out infinite;
        }
        .raport-sweep {
          animation: raportSweep 2.6s ease-in-out infinite;
          will-change: transform;
        }
        .raport-reveal {
          opacity: 0;
          animation: raportReveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .raport-radar {
          animation: raportPulse 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .raport-particle, .raport-aurora, .raport-radar {
            animation: none !important;
          }
          .raport-reveal {
            opacity: 1 !important;
            animation: none !important;
          }
        }
      `}</style>

      {/* ====================================================================
          FASE A: LOGIN SCREEN RIBBON + AMBIENT GOLD (Saat belum login)
         ==================================================================== */}
      {!currentUser && (
        <>
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md pointer-events-none">
            <div className="flex items-center justify-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/90 border border-amber-400/40 backdrop-blur-xl shadow-[0_8px_30px_-8px_rgba(245,158,11,0.45)]">
              <Sparkles className="h-3.5 w-3.5 text-yellow-300 shrink-0 animate-pulse" />
              <p className="text-[11px] sm:text-xs font-bold tracking-wide text-amber-100 truncate">
                {activeEvent.headline} •{" "}
                <span className="text-emerald-300">{activeEvent.semesterLabel}</span>
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-20 overflow-hidden"
          >
            <div className="w-full h-32 bg-gradient-to-b from-amber-500/15 via-emerald-500/5 to-transparent" />
            {GOLD_PARTICLES.slice(0, 7).map((p, idx) => (
              <span
                key={`login-p-${idx}`}
                className={`raport-particle absolute top-0 select-none text-amber-300/80 ${p.size} ${p.opacity}`}
                style={{
                  left: p.left,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              >
                {SYMBOLS[idx % SYMBOLS.length]}
              </span>
            ))}
          </div>
        </>
      )}

      {/* ====================================================================
          FASE B: FULL-SCREEN HYBRID WELCOME (Emerald-Slate + Liquid Gold)
         ==================================================================== */}
      {currentUser && showWelcome && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sambutan Hari Pembagian Raport"
          className={`fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-[#040D0A] transition-all duration-400 ${
            isClosing ? "opacity-0 scale-105" : "opacity-100 scale-100"
          }`}
        >
          {/* Latar Aurora Deep Royal Emerald + Warm Gold */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none">
            <div className="raport-aurora absolute -top-28 -left-24 w-[66vw] h-[66vw] max-w-[680px] max-h-[680px] rounded-full blur-[125px] bg-emerald-600/30" />
            <div
              className="raport-aurora absolute -bottom-28 -right-24 w-[60vw] h-[60vw] max-w-[620px] max-h-[620px] rounded-full blur-[125px] bg-amber-500/22"
              style={{ animationDelay: "-5s" }}
            />
            <div
              className="absolute inset-0 opacity-[0.045]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #fde68a 1px, transparent 1px), linear-gradient(to bottom, #fde68a 1px, transparent 1px)",
                backgroundSize: "52px 52px",
              }}
            />

            {GOLD_PARTICLES.map((p, idx) => (
              <span
                key={`full-p-${idx}`}
                className={`raport-particle absolute top-0 select-none text-amber-200 ${p.size} ${p.opacity}`}
                style={{
                  left: p.left,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              >
                {SYMBOLS[idx % SYMBOLS.length]}
              </span>
            ))}
          </div>

          {/* Kartu Glassmorphism Slate-950 dengan Bingkai Emas Halus */}
          <div
            className={`relative z-10 w-full max-w-2xl p-[1.5px] rounded-[2.3rem] bg-gradient-to-br from-yellow-200/55 via-amber-400/25 to-emerald-400/30 shadow-[0_32px_95px_-15px_rgba(0,0,0,0.9),0_0_55px_-22px_rgba(245,158,11,0.32)] transition-all duration-400 ${
              isClosing ? "translate-y-6 opacity-0 scale-95" : "translate-y-0 opacity-100 scale-100"
            }`}
          >
            <div className="relative rounded-[2.25rem] bg-slate-950/85 backdrop-blur-2xl p-7 sm:p-11 text-center overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-amber-300/75 to-transparent" />

              {/* Emblem Logo Sekolah */}
              <div
                className="raport-reveal relative inline-flex items-center justify-center mb-6"
                style={{ animationDelay: "0.05s" }}
              >
                <div className="raport-radar absolute -inset-3 rounded-full border-2 border-amber-400/45" />
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white/10 border border-amber-300/35 backdrop-blur-md p-3.5 flex items-center justify-center shadow-[0_0_28px_-8px_rgba(251,191,36,0.35)]">
                  <img
                    src="/Logo fix.png"
                    alt="SDIT Izzatul Islam"
                    className="w-full h-full object-contain drop-shadow-lg"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <div className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-slate-950 shadow-lg border border-yellow-100/60">
                    {isAdmin ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <GraduationCap className="h-4 w-4" />
                    )}
                  </div>
                </div>
              </div>

              {/* Badge Edisi Full Gold */}
              <div
                className="raport-reveal flex justify-center mb-4"
                style={{ animationDelay: "0.16s" }}
              >
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.2em] border bg-amber-400/15 text-amber-200 border-amber-300/40 shadow-[0_0_20px_-6px_rgba(251,191,36,0.3)]">
                  <Sparkles className="h-3.5 w-3.5 text-yellow-300 animate-pulse" />
                  {activeEvent.semesterLabel}
                </span>
              </div>

              {/* Judul Personal */}
              <h1
                className="raport-reveal text-3xl sm:text-5xl font-bold font-serif text-white tracking-tight leading-[1.15]"
                style={{ animationDelay: "0.26s" }}
              >
                {activeEvent.headline}
                <span className="raport-shimmer block mt-1 bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-400 bg-clip-text text-transparent">
                  {isAdmin
                    ? `Siap Kawal Sistem, ${firstName}`
                    : `Semangat Melayani, ${firstName}`}
                </span>
              </h1>

              {/* Pesan Apresiasi */}
              <p
                className="raport-reveal mt-4 text-sm sm:text-base text-slate-300/90 max-w-lg mx-auto leading-relaxed"
                style={{ animationDelay: "0.36s" }}
              >
                {isAdmin
                  ? "Pantau kehadiran seluruh dewan guru secara real-time untuk kelancaran agenda pembagian raport bersama Ayah & Bunda wali murid hari ini."
                  : "Terima kasih atas ketulusan membimbing ananda sepanjang semester ini. Mari sambut Ayah & Bunda wali murid dengan senyum terbaik hari ini."}
              </p>

              {/* Highlight Ringkas */}
              <div
                className="raport-reveal mt-6 mb-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto text-left"
                style={{ animationDelay: "0.45s" }}
              >
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-950/55 border border-emerald-400/20">
                  <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      {isAdmin ? "Command Center" : "Presensi Hari Ini"}
                    </p>
                    <p className="text-xs text-slate-200/90">
                      {isAdmin
                        ? "Rekap & validasi siap digunakan"
                        : "Jangan lupa catat presensi masuk"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900/75 border border-amber-400/25">
                  <Calendar className="h-5 w-5 text-amber-300 shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Agenda Sekolah
                    </p>
                    <p className="text-xs text-slate-200/90">
                      Penerimaan Raport Wali Murid
                    </p>
                  </div>
                </div>
              </div>

              {/* Tombol CTA Liquid Metallic Gold (GPU Flowing Left -> Right) */}
              <div
                className="raport-reveal flex flex-col items-center gap-3"
                style={{ animationDelay: "0.54s" }}
              >
                <button
                  type="button"
                  onClick={handleCloseWelcome}
                  className="raport-btn-luxury group w-full sm:w-auto min-w-[270px] px-8 py-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 text-[#1A1102] transition-transform duration-300 hover:scale-[1.03] active:scale-95 cursor-pointer"
                >
                  {/* Kilau cahaya specular menyapu kiri ke kanan */}
                  <span
                    aria-hidden="true"
                    className="raport-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 z-[1] bg-gradient-to-r from-transparent via-white/65 to-transparent blur-[2px]"
                  />
                  {/* Garis kilap tipis di bibir atas tombol */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 h-px z-[2] bg-gradient-to-r from-transparent via-white/90 to-transparent"
                  />
                  <span className="relative z-10 tracking-wide">
                    {isAdmin ? "Buka Command Center" : "Lanjut ke Portal Presensi"}
                  </span>
                  <ArrowRight className="relative z-10 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
                </button>
                <p className="text-[11px] text-slate-500">
                  SDIT Izzatul Islam Karawang • Cerdas, Mandiri, Terampil, Berakhlak Mulia & Amanah
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          FASE C: AMBIENT GOLD MODE DI DASHBOARD GURU, ABSENSI, & ADMIN
         ==================================================================== */}
      {currentUser && !showWelcome && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-30 overflow-hidden"
          >
            <div className="w-full h-24 bg-gradient-to-b from-amber-400/15 via-yellow-500/5 to-transparent" />
            {GOLD_PARTICLES.slice(0, 5).map((p, idx) => (
              <span
                key={`amb-p-${idx}`}
                className={`raport-particle absolute top-0 select-none text-amber-400/55 ${p.size}`}
                style={{
                  left: p.left,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              >
                {SYMBOLS[idx % SYMBOLS.length]}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowWelcome(true)}
            title="Putar ulang sambutan Hari Pembagian Raport"
            className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-amber-400/45 bg-slate-900/92 text-amber-200 backdrop-blur-md shadow-[0_8px_24px_-6px_rgba(245,158,11,0.5)] text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <GraduationCap className="h-3.5 w-3.5 text-yellow-300" />
            <span>Edisi Bagi Raport</span>
            <Eye className="h-3 w-3 opacity-70" />
          </button>
        </>
      )}
    </>
  );
};

export default RaportThemeEngine;