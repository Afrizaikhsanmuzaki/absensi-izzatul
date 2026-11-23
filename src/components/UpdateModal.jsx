import React, { useState, useEffect } from "react";
import {
  Sparkles,
  X,
  Ticket,
  Lock,
  Zap,
  ArrowRight,
  History,
  ChevronLeft,
  ShieldCheck,
  Calendar,
  CheckCircle2,
} from "lucide-react";

// ============================================================================
// --- DATA RIWAYAT PERKEMBANGAN WEBSITE (Tambahkan versi baru di paling atas) ---
// ============================================================================
const CHANGELOG_HISTORY = [
  {
    version: "2.1.0",
    date: "24 November 2026",
    tag: "Terbaru",
    title: "Sistem Presensi Acara & Smart Lock",
    summary:
      "Penyempurnaan besar pada manajemen kegiatan luar sekolah dan proteksi presensi reguler otomatis.",
    highlights: [
      {
        icon: Ticket,
        color: "bg-indigo-50 text-indigo-600 border-indigo-100",
        title: "Menu Presensi Acara Khusus",
        desc: "Pantau agenda kegiatan sebulan penuh dalam tampilan kalender, lengkap dengan absen masuk & pulang khusus acara.",
      },
      {
        icon: Lock,
        color: "bg-emerald-50 text-emerald-600 border-emerald-100",
        title: "Smart Lock Presensi Reguler",
        desc: "Tab absen masuk & pulang reguler terkunci otomatis saat ada acara hari ini, sementara tab Izin / Sakit tetap terbuka bagi yang berhalangan.",
      },
      {
        icon: Zap,
        color: "bg-amber-50 text-amber-600 border-amber-100",
        title: "Optimasi Kecepatan & Laporan",
        desc: "Pemuatan data paralel lebih instan, perbaikan tampilan jam masuk acara di Riwayat Kehadiran, serta filter izin lebih akurat.",
      },
    ],
  },
  {
    version: "2.0.0",
    date: "Oktober 2026",
    tag: "Major",
    title: "Integrasi Jadwal & Laporan PDF Native",
    summary:
      "Penambahan modul akademik guru dan mesin cetak laporan PDF super ringan anti-potong.",
    highlights: [
      {
        icon: Calendar,
        color: "bg-blue-50 text-blue-600 border-blue-100",
        title: "Jadwal Mengajar Guru",
        desc: "Guru dapat melihat agenda mengajar harian di dashboard dan jadwal mingguan lengkap secara real-time.",
      },
      {
        icon: ShieldCheck,
        color: "bg-teal-50 text-teal-600 border-teal-100",
        title: "Keamanan Login Cloudflare Turnstile",
        desc: "Proteksi halaman login modern anti-bot tanpa mengganggu kenyamanan pengguna.",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "September 2026",
    tag: "Rilis Awal",
    title: "Peluncuran Portal Presensi SDIT Izzatul Islam",
    summary:
      "Rilis perdana sistem presensi digital berbasis GPS Geofencing (radius 25m) dari sekolah.",
    highlights: [
      {
        icon: CheckCircle2,
        color: "bg-slate-100 text-slate-600 border-slate-200",
        title: "Presensi GPS & Pengajuan Izin",
        desc: "Absen masuk, absen pulang (SOP 16:00), pengajuan izin/sakit, serta rekap kehadiran bulanan.",
      },
    ],
  },
];

// Otomatis mengambil versi paling atas sebagai versi aktif
const LATEST_UPDATE = CHANGELOG_HISTORY[0];
const APP_VERSION = LATEST_UPDATE.version;

const UpdateModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const seenVersion = localStorage.getItem("izzatul_seen_version");
    if (seenVersion !== APP_VERSION) {
      const timer = setTimeout(() => setIsOpen(true), 400);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    localStorage.setItem("izzatul_seen_version", APP_VERSION);
    setIsOpen(false);
    setShowHistory(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop Glassmorphism */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity animate-in fade-in duration-300"
        onClick={handleClose}
      ></div>

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-lg bg-white rounded-[2rem] shadow-[0_25px_70px_-15px_rgba(15,23,42,0.5)] border border-white/20 overflow-hidden animate-in zoom-in-95 fade-in duration-300 flex flex-col max-h-[88vh]">
        
        {/* Header Mewah */}
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-6 md:p-7 text-white overflow-hidden shrink-0">
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-emerald-500/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl"></div>

          <button
            onClick={handleClose}
            aria-label="Tutup"
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors z-20"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative z-10">
            {showHistory ? (
              <>
                <button
                  onClick={() => setShowHistory(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-200 mb-3 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" /> Kembali ke Pembaruan Terbaru
                </button>
                <h2 className="text-2xl font-bold font-serif tracking-wide">
                  Riwayat Perkembangan Web
                </h2>
                <p className="text-slate-300 text-xs mt-1.5 leading-relaxed">
                  Jejak evolusi dan penyempurnaan Portal Presensi SDIT Izzatul Islam dari waktu ke waktu.
                </p>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-widest mb-3">
                  <Sparkles className="h-3 w-3" /> Pembaruan v{APP_VERSION} • {LATEST_UPDATE.date}
                </div>
                <h2 className="text-2xl font-bold font-serif tracking-wide">
                  Apa yang Baru di Portal Presensi?
                </h2>
                <p className="text-slate-300 text-xs mt-1.5 leading-relaxed">
                  {LATEST_UPDATE.summary}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Body Konten (Bisa di-scroll jika panjang) */}
        <div className="p-6 overflow-y-auto flex-1">
          {!showHistory ? (
            /* --- TAMPILAN 1: RINGKASAN UPDATE TERBARU --- */
            <div className="space-y-3.5 animate-in fade-in slide-in-from-left-2 duration-200">
              {LATEST_UPDATE.highlights.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div
                    key={index}
                    className="flex items-start gap-4 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 hover:border-slate-200 transition-colors"
                  >
                    <div className={`p-2.5 rounded-xl border shrink-0 ${item.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* --- TAMPILAN 2: TIMELINE SEMUA HISTORY PERKEMBANGAN --- */
            <div className="relative pl-6 space-y-7 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 animate-in fade-in slide-in-from-right-2 duration-200">
              {CHANGELOG_HISTORY.map((release, idx) => (
                <div key={release.version} className="relative">
                  {/* Titik Timeline */}
                  <div
                    className={`absolute -left-6 top-1 h-6 w-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center ${
                      idx === 0 ? "bg-emerald-500 ring-4 ring-emerald-50" : "bg-slate-300"
                    }`}
                  ></div>

                  {/* Header Versi */}
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg ${
                        idx === 0
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      v{release.version}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {release.date}
                    </span>
                    {release.tag && (
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          idx === 0
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {release.tag}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-800 mb-1">
                    {release.title}
                  </h3>
                  <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                    {release.summary}
                  </p>

                  {/* Daftar Poin Perubahan di Versi Tersebut */}
                  <div className="space-y-2 bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                    {release.highlights.map((h, hIdx) => (
                      <div key={hIdx} className="flex items-start gap-2.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <strong className="text-slate-800">{h.title}:</strong> {h.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer dengan 2 Tombol Aksi */}
        <div className="p-5 bg-slate-50/70 border-t border-slate-100 flex flex-col sm:flex-row gap-3 shrink-0">
          {!showHistory && (
            <button
              onClick={() => setShowHistory(true)}
              className="sm:flex-1 py-3 px-4 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <History className="h-4 w-4 text-slate-500" /> Lihat Semua History
            </button>
          )}
          <button
            onClick={handleClose}
            className="sm:flex-1 py-3 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            Mengerti & Lanjutkan <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpdateModal;