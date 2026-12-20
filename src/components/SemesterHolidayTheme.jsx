import React, { useState, useEffect, useMemo } from "react";
import {
  Sparkles,
  Snowflake,
  Sun,
  ArrowRight,
  Calendar,
  Eye,
} from "lucide-react";

// ============================================================================
// KONFIGURASI JADWAL LIBUR SEMESTER (Otomatis WIB)
// Ubah DEV_PREVIEW ke "semester1" atau "semester2" untuk tes manual kapan saja.
// Kembalikan ke null sebelum git push ke Vercel.
// ============================================================================
const DEV_PREVIEW = null; // null | "semester1" | "semester2"

const getNowWIB = () =>
  new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));

const getActiveSemesterTheme = () => {
  if (DEV_PREVIEW === "semester1" || DEV_PREVIEW === "semester2") {
    return DEV_PREVIEW;
  }

  const nowWIB = getNowWIB();
  const month = nowWIB.getMonth() + 1;
  const day = nowWIB.getDate();

  // Libur Semester 1 (Ganjil): 18 Desember – 5 Januari
  if ((month === 12 && day >= 22) || (month === 1 && day <= 5)) {
    return "semester1";
  }

  // Libur Semester 2 (Genap / Kenaikan Kelas): 20 Juni – 12 Juli
  if ((month === 6 && day >= 20) || (month === 7 && day <= 12)) {
    return "semester2";
  }

  return null;
};

const getCountdownData = (themeKey) => {
  const now = getNowWIB();
  const year = now.getFullYear();
  let target;

  if (themeKey === "semester1") {
    const targetYear = now.getMonth() + 1 === 12 ? year + 1 : year;
    target = new Date(targetYear, 0, 6, 7, 0, 0); // 6 Januari 07:00 WIB
  } else {
    const targetYear = now.getMonth() + 1 > 7 ? year + 1 : year;
    target = new Date(targetYear, 6, 13, 7, 0, 0); // 13 Juli 07:00 WIB
  }

  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
  const seconds = Math.floor((diffMs / 1000) % 60);

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
};

const THEME_CONFIG = {
  semester1: {
    seasonLabel: "Libur Semester Ganjil",
    headlineTop: "Selamat Berlibur,",
    headlineAccent: "Menyambut Semester Baru",
    subtitle:
      "Terima kasih atas dedikasi luar biasa sepanjang Semester 1. Nikmati waktu istirahat yang hangat bersama keluarga tercinta.",
    targetLabel: "Menuju Hari Pertama Semester Genap",
    pillText: "Mode Libur Sem. 1",
    Icon: Snowflake,
    direction: "down",
    symbols: ["❄", "✦", "❅", "✧"],
    backdropBg: "bg-[#040914]",
    auroraPrimary: "bg-sky-500/30",
    auroraSecondary: "bg-emerald-500/25",
    auroraAccent: "bg-indigo-500/25",
    meteorColor: "from-sky-300 via-cyan-200 to-transparent",
    badgeStyle: "bg-sky-400/15 text-sky-300 border-sky-400/30",
    headlineGradient: "from-sky-300 via-white to-emerald-300",
    ringBorder: "border-sky-400/40",
    pulseRing: "border-sky-400/35",
    btnStyle:
      "bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_12px_35px_-8px_rgba(56,189,248,0.65)]",
    particleText: "text-sky-200",
    ambientGlow: "from-sky-500/15 via-transparent to-transparent",
    countdownBox: "bg-sky-950/60 border-sky-400/25 text-sky-100",
    cardGlow: "from-sky-500/20 via-emerald-400/10 to-indigo-500/20",
  },
  semester2: {
    seasonLabel: "Libur Kenaikan Kelas",
    headlineTop: "Selamat Libur",
    headlineAccent: "Semester Genap & Kenaikan Kelas",
    subtitle:
      "Apresiasi setinggi-tingginya untuk seluruh pendidik SDIT Izzatul Islam atas satu tahun ajaran penuh inspirasi. Sampai jumpa dengan semangat baru!",
    targetLabel: "Menuju Tahun Ajaran Baru",
    pillText: "Mode Libur Sem. 2",
    Icon: Sun,
    direction: "up",
    symbols: ["✦", "✧", "☀", "✺"],
    backdropBg: "bg-[#05100C]",
    auroraPrimary: "bg-amber-500/30",
    auroraSecondary: "bg-emerald-500/30",
    auroraAccent: "bg-yellow-400/20",
    meteorColor: "from-amber-300 via-yellow-200 to-transparent",
    badgeStyle: "bg-amber-400/15 text-amber-300 border-amber-400/30",
    headlineGradient: "from-amber-200 via-white to-emerald-300",
    ringBorder: "border-amber-400/40",
    pulseRing: "border-amber-400/35",
    btnStyle:
      "bg-gradient-to-r from-amber-300 via-yellow-400 to-emerald-400 text-slate-950 shadow-[0_12px_35px_-8px_rgba(251,191,36,0.65)]",
    particleText: "text-amber-200",
    ambientGlow: "from-amber-500/15 via-transparent to-transparent",
    countdownBox: "bg-emerald-950/65 border-amber-400/25 text-amber-100",
    cardGlow: "from-amber-400/20 via-emerald-400/10 to-yellow-500/20",
  },
};

// 18 partikel simbol ringan (GPU transform + opacity saja)
const PARTICLES = [
  { left: "4%", delay: "0s", duration: "10s", size: "text-sm", opacity: "opacity-75" },
  { left: "9%", delay: "3.2s", duration: "14s", size: "text-xs", opacity: "opacity-50" },
  { left: "15%", delay: "1.4s", duration: "11s", size: "text-lg", opacity: "opacity-65" },
  { left: "21%", delay: "5.5s", duration: "15s", size: "text-xs", opacity: "opacity-45" },
  { left: "27%", delay: "2.1s", duration: "12s", size: "text-base", opacity: "opacity-70" },
  { left: "33%", delay: "6.4s", duration: "13s", size: "text-xs", opacity: "opacity-55" },
  { left: "40%", delay: "0.8s", duration: "11s", size: "text-xl", opacity: "opacity-40 blur-[0.6px]" },
  { left: "47%", delay: "4.1s", duration: "16s", size: "text-sm", opacity: "opacity-65" },
  { left: "54%", delay: "1.9s", duration: "12s", size: "text-xs", opacity: "opacity-60" },
  { left: "61%", delay: "5.2s", duration: "14s", size: "text-lg", opacity: "opacity-55" },
  { left: "68%", delay: "2.7s", duration: "10s", size: "text-sm", opacity: "opacity-75" },
  { left: "74%", delay: "6.8s", duration: "15s", size: "text-xs", opacity: "opacity-50" },
  { left: "80%", delay: "0.5s", duration: "13s", size: "text-base", opacity: "opacity-70" },
  { left: "86%", delay: "3.9s", duration: "11s", size: "text-xl", opacity: "opacity-45 blur-[0.5px]" },
  { left: "92%", delay: "1.2s", duration: "14s", size: "text-sm", opacity: "opacity-65" },
  { left: "96%", delay: "4.8s", duration: "12s", size: "text-xs", opacity: "opacity-55" },
];

// 3 Bintang jatuh / kilau meteor diagonal
const METEORS = [
  { top: "10%", left: "18%", delay: "1.2s", duration: "6.5s" },
  { top: "24%", left: "65%", delay: "4.0s", duration: "7.5s" },
  { top: "6%", left: "82%", delay: "7.2s", duration: "8.2s" },
];

const SemesterHolidayTheme = () => {
  const activeKey = useMemo(() => getActiveSemesterTheme(), []);

  // Selalu tampil penuh setiap kali komponen ini mount (setiap kali login)
  const [showFullscreen, setShowFullscreen] = useState(() => Boolean(activeKey));
  const [isClosing, setIsClosing] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    activeKey
      ? getCountdownData(activeKey)
      : { days: "00", hours: "00", minutes: "00", seconds: "00" }
  );

  // Timer detik hanya berjalan saat layar penuh terbuka (langsung mati saat masuk portal)
  useEffect(() => {
    if (!activeKey || !showFullscreen) return;
    setCountdown(getCountdownData(activeKey));
    const timer = setInterval(() => {
      setCountdown(getCountdownData(activeKey));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeKey, showFullscreen]);

  // Tutup dengan tombol Escape
  useEffect(() => {
    if (!showFullscreen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleEnterPortal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFullscreen]);

  if (!activeKey) return null;

  const theme = THEME_CONFIG[activeKey];
  const ThemeIcon = theme.Icon;

  const handleEnterPortal = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setShowFullscreen(false);
      setIsClosing(false);
    }, 420);
  };

  const handleReplay = () => {
    setIsClosing(false);
    setShowFullscreen(true);
  };

  return (
    <>
      <style>{`
        @keyframes swayDown {
          0%   { transform: translate3d(0px, -10vh, 0) rotate(0deg); opacity: 0; }
          10%  { opacity: 0.9; }
          35%  { transform: translate3d(26px, 32vh, 0) rotate(120deg); }
          70%  { transform: translate3d(-22px, 72vh, 0) rotate(250deg); opacity: 0.75; }
          100% { transform: translate3d(18px, 110vh, 0) rotate(360deg); opacity: 0; }
        }
        @keyframes swayUp {
          0%   { transform: translate3d(0px, 110vh, 0) rotate(0deg) scale(0.7); opacity: 0; }
          12%  { opacity: 0.9; }
          45%  { transform: translate3d(-24px, 58vh, 0) rotate(140deg) scale(1.05); }
          80%  { transform: translate3d(22px, 18vh, 0) rotate(270deg) scale(0.95); opacity: 0.7; }
          100% { transform: translate3d(-14px, -10vh, 0) rotate(360deg) scale(0.6); opacity: 0; }
        }
        @keyframes auroraDrift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          33%      { transform: translate3d(45px, -30px, 0) scale(1.12); }
          66%      { transform: translate3d(-30px, 25px, 0) scale(0.96); }
        }
        @keyframes meteorShoot {
          0%   { transform: translate3d(0, 0, 0) rotate(-35deg) scaleX(0.2); opacity: 0; }
          4%   { opacity: 1; }
          14%  { transform: translate3d(-280px, 200px, 0) rotate(-35deg) scaleX(1.2); opacity: 0; }
          100% { transform: translate3d(-280px, 200px, 0) rotate(-35deg) scaleX(1.2); opacity: 0; }
        }
        @keyframes floatSlow {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50%      { transform: translate3d(0, -8px, 0); }
        }
        @keyframes pulseRadar {
          0%   { transform: scale(0.92); opacity: 0.7; }
          70%  { transform: scale(1.38); opacity: 0; }
          100% { transform: scale(1.38); opacity: 0; }
        }
        @keyframes slowOrbit {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes textShimmer {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes btnSweep {
          0%   { transform: translateX(-140%) skewX(-22deg); }
          35%  { transform: translateX(260%) skewX(-22deg); }
          100% { transform: translateX(260%) skewX(-22deg); }
        }
        @keyframes revealUp {
          0%   { opacity: 0; transform: translate3d(0, 22px, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }

        .anim-sway-down {
          animation: swayDown linear infinite;
          will-change: transform, opacity;
        }
        .anim-sway-up {
          animation: swayUp linear infinite;
          will-change: transform, opacity;
        }
        .anim-aurora {
          animation: auroraDrift 12s ease-in-out infinite;
          will-change: transform;
        }
        .anim-meteor {
          animation: meteorShoot linear infinite;
          will-change: transform, opacity;
        }
        .anim-float {
          animation: floatSlow 4.2s ease-in-out infinite;
          will-change: transform;
        }
        .anim-radar {
          animation: pulseRadar 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, opacity;
        }
        .anim-orbit {
          animation: slowOrbit 22s linear infinite;
        }
        .anim-shimmer-text {
          background-size: 220% auto;
          animation: textShimmer 5s ease-in-out infinite;
        }
        .anim-btn-sweep {
          animation: btnSweep 3.4s ease-in-out infinite;
          will-change: transform;
        }
        .anim-reveal {
          opacity: 0;
          animation: revealUp 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @media (prefers-reduced-motion: reduce) {
          .anim-sway-down, .anim-sway-up, .anim-aurora, .anim-meteor,
          .anim-float, .anim-radar, .anim-orbit, .anim-shimmer-text,
          .anim-btn-sweep {
            animation: none !important;
          }
          .anim-reveal {
            opacity: 1 !important;
            animation: none !important;
          }
        }
      `}</style>

      {/* ====================================================================
          FASE 1: FULL-SCREEN CINEMATIC WELCOME TAKEOVER
         ==================================================================== */}
      {showFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={theme.seasonLabel}
          className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto transition-all duration-500 ${
            theme.backdropBg
          } ${isClosing ? "opacity-0 scale-105" : "opacity-100 scale-100"}`}
        >
          {/* Latar Aurora + Grid + Bintang Jatuh + Partikel */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none">
            <div
              className={`anim-aurora absolute -top-28 -left-24 w-[70vw] h-[70vw] max-w-[720px] max-h-[720px] rounded-full blur-[120px] ${theme.auroraPrimary}`}
            />
            <div
              className={`anim-aurora absolute -bottom-32 -right-24 w-[65vw] h-[65vw] max-w-[680px] max-h-[680px] rounded-full blur-[120px] ${theme.auroraSecondary}`}
              style={{ animationDelay: "-4s" }}
            />
            <div
              className={`anim-aurora absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] max-w-[520px] max-h-[520px] rounded-full blur-[130px] ${theme.auroraAccent}`}
              style={{ animationDelay: "-8s" }}
            />

            {/* Grid perspektif halus */}
            <div
              className="absolute inset-0 opacity-[0.05]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
                backgroundSize: "52px 52px",
              }}
            />

            {/* Bintang Jatuh / Meteor Streaks */}
            {METEORS.map((m, idx) => (
              <span
                key={`m-${idx}`}
                className={`anim-meteor absolute h-[2px] w-28 rounded-full bg-gradient-to-r ${theme.meteorColor}`}
                style={{
                  top: m.top,
                  left: m.left,
                  animationDelay: m.delay,
                  animationDuration: m.duration,
                }}
              />
            ))}

            {/* Partikel Salju / Sparkles Berayun & Berputar */}
            {PARTICLES.map((p, idx) => (
              <span
                key={`p-${idx}`}
                className={`absolute top-0 select-none ${p.size} ${p.opacity} ${theme.particleText} ${
                  theme.direction === "down" ? "anim-sway-down" : "anim-sway-up"
                }`}
                style={{
                  left: p.left,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              >
                {theme.symbols[idx % theme.symbols.length]}
              </span>
            ))}
          </div>

          {/* Wrapper Glow Kartu */}
          <div
            className={`relative z-10 w-full max-w-2xl p-[1.5px] rounded-[2.3rem] bg-gradient-to-br ${theme.cardGlow} shadow-[0_30px_90px_-15px_rgba(0,0,0,0.85)] transition-all duration-500 ${
              isClosing ? "translate-y-8 opacity-0 scale-95" : "translate-y-0 opacity-100 scale-100"
            }`}
          >
            <div className="relative rounded-[2.25rem] bg-slate-950/75 backdrop-blur-2xl p-7 sm:p-11 text-center overflow-hidden">
              {/* Garis cahaya atas */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />

              {/* 1. Logo Melayang + Cincin Orbit + Radar Pulse */}
              <div
                className="anim-reveal relative inline-flex items-center justify-center mb-6"
                style={{ animationDelay: "0.05s" }}
              >
                <div className="anim-float relative inline-flex items-center justify-center">
                  <div
                    className={`anim-radar absolute -inset-3 rounded-full border-2 ${theme.pulseRing}`}
                  />
                  <div
                    className={`anim-orbit absolute -inset-3.5 rounded-full border border-dashed ${theme.ringBorder}`}
                  />
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md p-3.5 flex items-center justify-center shadow-inner">
                    <img
                      src="/Logo fix.png"
                      alt="SDIT Izzatul Islam"
                      className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <div className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-slate-900 border border-white/20 shadow-lg text-white">
                      <ThemeIcon className="h-4 w-4 animate-spin" style={{ animationDuration: "10s" }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Badge Musim */}
              <div
                className="anim-reveal flex justify-center mb-4"
                style={{ animationDelay: "0.18s" }}
              >
                <span
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.2em] border ${theme.badgeStyle}`}
                >
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  {theme.seasonLabel}
                </span>
              </div>

              {/* 3. Judul Editorial dengan Gradien Mengalir */}
              <h1
                className="anim-reveal text-3xl sm:text-5xl font-bold font-serif text-white tracking-tight leading-[1.15]"
                style={{ animationDelay: "0.28s" }}
              >
                {theme.headlineTop}
                <span
                  className={`anim-shimmer-text block mt-1 bg-gradient-to-r ${theme.headlineGradient} bg-clip-text text-transparent`}
                >
                  {theme.headlineAccent}
                </span>
              </h1>

              {/* 4. Deskripsi */}
              <p
                className="anim-reveal mt-4 text-sm sm:text-base text-slate-300/90 max-w-lg mx-auto leading-relaxed"
                style={{ animationDelay: "0.38s" }}
              >
                {theme.subtitle}
              </p>

              {/* 5. Live Countdown (Hari, Jam, Menit, Detik) */}
              <div
                className="anim-reveal mt-7 mb-8"
                style={{ animationDelay: "0.48s" }}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 mb-3 flex items-center justify-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {theme.targetLabel}
                </p>
                <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-sm mx-auto">
                  {[
                    { value: countdown.days, label: "Hari" },
                    { value: countdown.hours, label: "Jam" },
                    { value: countdown.minutes, label: "Menit" },
                    { value: countdown.seconds, label: "Detik", isLive: true },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-2xl border py-3 px-1.5 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1 ${theme.countdownBox}`}
                    >
                      <p
                        className={`text-2xl sm:text-3xl font-mono font-bold leading-none ${
                          item.isLive ? "text-emerald-300" : ""
                        }`}
                      >
                        {item.value}
                      </p>
                      <p className="text-[10px] uppercase tracking-widest text-slate-400 mt-1.5 font-semibold">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Tombol CTA dengan Kilauan Cahaya Menyapu */}
              <div
                className="anim-reveal flex flex-col items-center gap-3"
                style={{ animationDelay: "0.58s" }}
              >
                <button
                  type="button"
                  onClick={handleEnterPortal}
                  className={`group relative overflow-hidden w-full sm:w-auto min-w-[270px] px-8 py-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-300 hover:scale-[1.03] active:scale-95 ${theme.btnStyle}`}
                >
                  {/* Kilau cahaya melintas di permukaan tombol */}
                  <span
                    aria-hidden="true"
                    className="anim-btn-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/40 blur-[2px]"
                  />
                  <span className="relative z-10">Masuk ke Portal Presensi</span>
                  <ArrowRight className="relative z-10 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
                </button>
                <p className="text-[11px] text-slate-500">
                  SDIT Izzatul Islam Karawang • Portal Presensi Digital
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          FASE 2: AMBIENT MODE + TOMBOL REPLAY (SETELAH MASUK PORTAL)
         ==================================================================== */}
      {!showFullscreen && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
          >
            <div className={`w-full h-28 bg-gradient-to-b ${theme.ambientGlow}`} />
            {PARTICLES.slice(0, 6).map((p, idx) => (
              <span
                key={`amb-${idx}`}
                className={`absolute top-0 select-none ${p.size} opacity-45 ${theme.particleText} ${
                  theme.direction === "down" ? "anim-sway-down" : "anim-sway-up"
                }`}
                style={{
                  left: p.left,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              >
                {theme.symbols[idx % theme.symbols.length]}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReplay}
            title="Tampilkan layar sambutan liburan"
            className={`fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-md shadow-lg text-xs font-bold transition-all hover:scale-105 active:scale-95 bg-slate-900/85 ${theme.badgeStyle}`}
          >
            <ThemeIcon className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: "12s" }} />
            <span>{theme.pillText}</span>
            <Eye className="h-3 w-3 opacity-70" />
          </button>
        </>
      )}
    </>
  );
};

export default SemesterHolidayTheme;