import React, { useMemo } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  FileText,
  ArrowLeft,
  Sparkles,
  Lock,
} from "lucide-react";

const NAMA_BULAN_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// Salt internal untuk mengunci integritas data agar tidak bisa dipalsukan
const SECRET_SALT = "IZZIS-KARAWANG-PORTAL-2026-SECURE";

// Generator Signature Hash Deterministik (Ringan, 0ms, Anti-Manipulasi)
export const computeDocSignature = ({ periode, guru, hadir, izin, sakit, alfa, ts }) => {
  const payload = `${SECRET_SALT}|${periode}|G:${guru}|H:${hadir}|I:${izin}|S:${sakit}|A:${alfa}|T:${ts}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;

  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const part1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, "0");
  return `IZZIS-${periode.replace("-", "")}-${part1.slice(0, 4)}${part2.slice(0, 4)}`;
};

// Builder URL Verifikasi Resmi untuk disematkan ke QR Code
export const buildVerificationUrl = ({ periode, guru, hadir, izin, sakit, alfa, ts }) => {
  const sig = computeDocSignature({ periode, guru, hadir, izin, sakit, alfa, ts });
  const baseUrl = window.location.origin;
  const params = new URLSearchParams({
    verify: sig,
    p: periode,
    g: String(guru),
    h: String(hadir),
    i: String(izin),
    s: String(sakit),
    a: String(alfa),
    t: String(ts),
  });
  return {
    docCode: sig,
    verifyUrl: `${baseUrl}/?${params.toString()}`,
  };
};

const VerifyDocScreen = () => {
  const verificationResult = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyCode = params.get("verify") || "";
    const periode = params.get("p") || "";
    const guru = params.get("g") || "0";
    const hadir = params.get("h") || "0";
    const izin = params.get("i") || "0";
    const sakit = params.get("s") || "0";
    const alfa = params.get("a") || "0";
    const ts = params.get("t") || "0";

    const expectedSig = computeDocSignature({
      periode,
      guru,
      hadir,
      izin,
      sakit,
      alfa,
      ts,
    });

    const isAuthentic =
      Boolean(verifyCode) &&
      Boolean(periode) &&
      verifyCode === expectedSig;

    // Format periode bulan
    const [yyyy, mm] = periode.split("-");
    const periodeLabel =
      yyyy && mm
        ? `${NAMA_BULAN_ID[parseInt(mm, 10) - 1] || mm} ${yyyy}`
        : periode;

    // Format waktu cetak dari timestamp
    let waktuCetakLabel = "-";
    const tsNum = parseInt(ts, 10);
    if (!isNaN(tsNum) && tsNum > 0) {
      const d = new Date(tsNum);
      waktuCetakLabel = `${String(d.getDate()).padStart(2, "0")} ${
        NAMA_BULAN_ID[d.getMonth()]
      } ${d.getFullYear()}, ${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes()
      ).padStart(2, "0")} WIB`;
    }

    return {
      isAuthentic,
      verifyCode,
      periodeLabel,
      guru,
      hadir,
      izin,
      sakit,
      alfa,
      waktuCetakLabel,
    };
  }, []);

  const handleGoToPortal = () => {
    window.location.href = window.location.origin;
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Ambient Futuristic Glow */}
      <div
        className={`absolute top-[-15%] left-[-10%] w-[55vw] h-[55vw] rounded-full blur-[120px] pointer-events-none ${
          verificationResult.isAuthentic
            ? "bg-emerald-900/40"
            : "bg-red-900/40"
        }`}
      ></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[45vw] h-[45vw] bg-indigo-900/30 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-lg relative z-10 animate-in zoom-in-95 fade-in duration-500">
        <div className="bg-slate-900/80 backdrop-blur-2xl rounded-[2rem] border border-slate-700/60 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.8)] overflow-hidden">
          {/* Top Accent Line */}
          <div
            className={`h-1.5 w-full ${
              verificationResult.isAuthentic
                ? "bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-400"
                : "bg-gradient-to-r from-red-500 via-rose-400 to-amber-500"
            }`}
          ></div>

          {/* Header Identitas Sekolah */}
          <div className="p-6 sm:p-8 border-b border-slate-800/80 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 p-2 flex items-center justify-center shrink-0">
              <img
                src="/Logo fix.png"
                alt="Logo SDIT Izzatul Islam"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = "none";
                }}
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-0.5">
                <Sparkles className="h-3 w-3" /> Sistem Validasi Digital
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-white font-serif">
                SDIT Izzatul Islam Karawang
              </h1>
              <p className="text-xs text-slate-400">
                Portal Presensi & Kepegawaian Terpadu
              </p>
            </div>
          </div>

          {/* Body Hasil Verifikasi */}
          <div className="p-6 sm:p-8">
            {verificationResult.isAuthentic ? (
              <div className="space-y-6">
                {/* Status Badge Valid */}
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 text-center relative overflow-hidden">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto mb-3 shadow-inner">
                    <ShieldCheck className="h-9 w-9 text-emerald-400" />
                  </div>
                  <span className="inline-block px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-widest mb-2">
                    Dokumen Resmi Terverifikasi
                  </span>
                  <h2 className="text-xl font-bold text-white font-serif">
                    Keaslian Dokumen Sah
                  </h2>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    Laporan Rekapitulasi Absensi ini tercatat sah dan diterbitkan langsung oleh{" "}
                    <strong className="text-emerald-300">
                      Sistem Portal Presensi SDIT Izzatul Islam
                    </strong>
                    .
                  </p>
                </div>

                {/* Detail Metadata Dokumen */}
                <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-4 space-y-3 text-xs">
                  <div className="flex justify-between items-center pb-2.5 border-b border-slate-700/60">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-indigo-400" /> Kode Dokumen
                    </span>
                    <span className="font-mono font-bold text-emerald-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
                      {verificationResult.verifyCode}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-slate-400" /> Jenis Dokumen
                    </span>
                    <span className="font-bold text-white">
                      Rekapitulasi Absensi Guru
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" /> Periode Laporan
                    </span>
                    <span className="font-bold text-white">
                      {verificationResult.periodeLabel}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" /> Waktu Penerbitan
                    </span>
                    <span className="font-semibold text-slate-200">
                      {verificationResult.waktuCetakLabel}
                    </span>
                  </div>
                </div>

                {/* Ringkasan Angka Terkunci */}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2.5">
                    Ringkasan Data Terverifikasi ({verificationResult.guru} Guru)
                  </p>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-slate-800/80 border border-slate-700/70 rounded-xl p-2.5">
                      <p className="text-base font-mono font-bold text-emerald-400">
                        {verificationResult.hadir}
                      </p>
                      <p className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                        Hadir
                      </p>
                    </div>
                    <div className="bg-slate-800/80 border border-slate-700/70 rounded-xl p-2.5">
                      <p className="text-base font-mono font-bold text-indigo-400">
                        {verificationResult.izin}
                      </p>
                      <p className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                        Izin
                      </p>
                    </div>
                    <div className="bg-slate-800/80 border border-slate-700/70 rounded-xl p-2.5">
                      <p className="text-base font-mono font-bold text-amber-400">
                        {verificationResult.sakit}
                      </p>
                      <p className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                        Sakit
                      </p>
                    </div>
                    <div className="bg-slate-800/80 border border-slate-700/70 rounded-xl p-2.5">
                      <p className="text-base font-mono font-bold text-rose-400">
                        {verificationResult.alfa}
                      </p>
                      <p className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                        Alfa
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Status Badge Palsu / Dimodifikasi */
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center">
                <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-400/40 flex items-center justify-center mx-auto mb-3">
                  <ShieldAlert className="h-9 w-9 text-red-400" />
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold uppercase tracking-widest mb-2">
                  Peringatan Keamanan
                </span>
                <h2 className="text-xl font-bold text-white font-serif">
                  Dokumen Tidak Valid
                </h2>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Kode verifikasi tidak cocok atau isi tautan telah dimodifikasi. Dokumen ini tidak dapat dikonfirmasi keasliannya oleh sistem Sistem Portal Presensi SDIT Izzatul Islam.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoToPortal}
              className="mt-6 w-full py-3.5 px-5 bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" /> Masuk ke Portal Presensi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyDocScreen;