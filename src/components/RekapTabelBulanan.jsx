import React, { useState, useEffect, useMemo } from "react";
import {
  Table,
  Search,
  Calendar,
  RefreshCw,
  Download,
  Printer,
  Sparkles,
  X,
  ArrowUpDown,
  CheckCircle2,
  FileText,
  AlertCircle,
  Users,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { buildVerificationUrl } from "./VerifyDocScreen";

const NAMA_BULAN_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// Menghitung daftar tanggal hari kerja efektif (Senin-Jumat) pada bulan terpilih
const getEffectiveWorkdaySet = (yearMonth, includeSaturday = false, holidaySet = new Set()) => {
  if (!yearMonth) return new Set();
  const [yyyyStr, mmStr] = yearMonth.split("-");
  const year = parseInt(yyyyStr, 10);
  const month = parseInt(mmStr, 10);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentDate = now.getDate();

  if (year > currentYear || (year === currentYear && month > currentMonth)) {
    return new Set();
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const maxDay =
    year === currentYear && month === currentMonth
      ? Math.min(currentDate, daysInMonth)
      : daysInMonth;

  const workdaySet = new Set();
  for (let d = 1; d <= maxDay; d++) {
    const dateObj = new Date(year, month - 1, d);
    const day = dateObj.getDay(); // 0 = Minggu, 6 = Sabtu
    if (day !== 0 && (includeSaturday || day !== 6)) {
      const dd = String(d).padStart(2, "0");
      const mm = String(month).padStart(2, "0");
      const isoKey = `${year}-${mm}-${dd}`;
      if (!holidaySet.has(isoKey)) {
        workdaySet.add(`${dd}/${mm}/${year}`);
      }
    }
  }
  return workdaySet;
};

const RekapTabelBulanan = () => {
  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

  const [selectedBulan, setSelectedBulan] = useState(defaultMonth);
  const [includeSaturday, setIncludeSaturday] = useState(false);
  const [guruList, setGuruList] = useState([]);
  const [absensiList, setAbsensiList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("nama_asc");
  const [holidaySet, setHolidaySet] = useState(new Set());

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [yyyy, mm] = selectedBulan.split("-");
      const suffixPattern = `%/${mm}/${yyyy}`;

      const [resPegawai, resAbsen, resLibur] = await Promise.all([
        supabase
          .from("pegawai")
          .select("username, name, role, is_admin")
          .order("name", { ascending: true }),
        supabase
          .from("absensi")
          .select("nip_guru, tanggal, jenis_absen, status")
          .like("tanggal", suffixPattern),
        supabase.from("hari_libur").select("tanggal"),
      ]);

      if (!resPegawai.error && resPegawai.data) {
        const onlyGuru = resPegawai.data.filter(
          (u) => !u.is_admin && (u.role || "").toLowerCase() !== "admin"
        );
        setGuruList(onlyGuru);
      }

      if (!resAbsen.error && resAbsen.data) {
        setAbsensiList(resAbsen.data);
      }

      if (!resLibur.error && resLibur.data) {
        setHolidaySet(new Set(resLibur.data.map((h) => h.tanggal)));
      }
    } catch (err) {
      console.error("Gagal memuat rekap tabel bulanan:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedBulan]);

  const effectiveWorkdaySet = useMemo(
    () => getEffectiveWorkdaySet(selectedBulan, includeSaturday, holidaySet),
    [selectedBulan, includeSaturday, holidaySet]
  );

  const rekapRows = useMemo(() => {
    const recordsByNip = {};
    absensiList.forEach((rec) => {
      if (!recordsByNip[rec.nip_guru]) {
        recordsByNip[rec.nip_guru] = [];
      }
      recordsByNip[rec.nip_guru].push(rec);
    });

    const totalHariKerja = effectiveWorkdaySet.size;

    return guruList.map((guru) => {
      const records = recordsByNip[guru.username] || [];
      const tanggalTercatatSet = new Set();

      let hadir = 0;
      let tepatWaktu = 0;
      let terlambat = 0;
      let izin = 0;
      let sakit = 0;

      records.forEach((r) => {
        if (r.tanggal) tanggalTercatatSet.add(r.tanggal);
        const jenis = (r.jenis_absen || "Hadir").toLowerCase();

        if (jenis.includes("hadir")) {
          hadir++;
          if (r.status === "Terlambat") terlambat++;
          else tepatWaktu++;
        } else if (jenis === "sakit") {
          sakit++;
        } else if (jenis === "izin" || jenis === "dinas luar") {
          izin++;
        }
      });

      let alfa = 0;
      effectiveWorkdaySet.forEach((tglKerja) => {
        if (!tanggalTercatatSet.has(tglKerja)) {
          alfa++;
        }
      });

      const totalTercatat = hadir + izin + sakit;
      const totalKeseluruhan = totalTercatat + alfa;
      const persentaseHadir =
        totalHariKerja > 0
          ? Math.min(100, Math.round((hadir / totalHariKerja) * 100))
          : 0;

      return {
        username: guru.username,
        name: guru.name,
        hadir,
        tepatWaktu,
        terlambat,
        izin,
        sakit,
        alfa,
        totalTercatat,
        totalKeseluruhan,
        totalHariKerja,
        persentaseHadir,
      };
    });
  }, [guruList, absensiList, effectiveWorkdaySet]);

  const processedRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = rekapRows.filter(
      (r) =>
        !q ||
        (r.name || "").toLowerCase().includes(q) ||
        (r.username || "").toLowerCase().includes(q)
    );

    return [...filtered].sort((a, b) => {
      if (sortBy === "hadir_desc") return b.hadir - a.hadir;
      if (sortBy === "alfa_desc") return b.alfa - a.alfa;
      if (sortBy === "izin_sakit_desc")
        return b.izin + b.sakit - (a.izin + a.sakit);
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [rekapRows, searchQuery, sortBy]);

  const grandTotals = useMemo(() => {
    return processedRows.reduce(
      (acc, r) => ({
        hadir: acc.hadir + r.hadir,
        tepatWaktu: acc.tepatWaktu + r.tepatWaktu,
        terlambat: acc.terlambat + r.terlambat,
        izin: acc.izin + r.izin,
        sakit: acc.sakit + r.sakit,
        alfa: acc.alfa + r.alfa,
        totalTercatat: acc.totalTercatat + r.totalTercatat,
        totalKeseluruhan: acc.totalKeseluruhan + r.totalKeseluruhan,
      }),
      {
        hadir: 0,
        tepatWaktu: 0,
        terlambat: 0,
        izin: 0,
        sakit: 0,
        alfa: 0,
        totalTercatat: 0,
        totalKeseluruhan: 0,
      }
    );
  }, [processedRows]);

  const handleExportCSV = () => {
    if (processedRows.length === 0) return;
    const headers = [
      "No",
      "NIP",
      "Nama Lengkap",
      "Hadir (Total)",
      "Tepat Waktu",
      "Terlambat",
      "Izin / Dinas",
      "Sakit",
      "Alfa",
      "Total Tercatat (H+I+S)",
      "Total Hari Kerja",
      "Persentase Hadir (%)",
    ];

    const rows = processedRows.map((r, i) => [
      i + 1,
      r.username,
      `"${r.name}"`,
      r.hadir,
      r.tepatWaktu,
      r.terlambat,
      r.izin,
      r.sakit,
      r.alfa,
      r.totalTercatat,
      r.totalHariKerja,
      `${r.persentaseHadir}%`,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((e) => e.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekap_Tabel_Guru_${selectedBulan}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- CETAK PDF RESMI DENGAN KOP SURAT LOGO & QR CODE VERIFIKASI ---
  // --- CETAK PDF RESMI 1 HALAMAN A4 LANDSCAPE (ANTI-DUPLIKAT TOTAL & QR VERIFIKASI) ---
  const handlePrintPDF = () => {
    if (processedRows.length === 0) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak PDF.");
      return;
    }

    const origin = window.location.origin;
    const logoUrl = `${origin}/Logo%20fix.png`;

    const [yyyyStr, mmStr] = selectedBulan.split("-");
    const namaBulanLabel = `${NAMA_BULAN_ID[parseInt(mmStr, 10) - 1] || mmStr} ${yyyyStr}`;

    const now = new Date();
    const waktuCetak = `${String(now.getDate()).padStart(2, "0")} ${NAMA_BULAN_ID[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} WIB`;
    const tanggalTtd = `Karawang, ${String(now.getDate()).padStart(2, "0")} ${NAMA_BULAN_ID[now.getMonth()]} ${now.getFullYear()}`;

    const { docCode, verifyUrl } = buildVerificationUrl({
      periode: selectedBulan,
      guru: processedRows.length,
      hadir: grandTotals.hadir,
      izin: grandTotals.izin,
      sakit: grandTotals.sakit,
      alfa: grandTotals.alfa,
      ts: now.getTime(),
    });

    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=4&color=064e3b&data=${encodeURIComponent(verifyUrl)}`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Rekapitulasi Absensi Guru - ${namaBulanLabel}</title>
          <style>
            * { box-sizing: border-box; }
            @page {
              size: A4 landscape;
              size: 297mm 210mm;
              margin: 8mm 10mm;
            }
            html, body {
              width: 100%;
              margin: 0;
              padding: 0;
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              color: #1e293b;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            /* KOP SURAT RESMI SEKOLAH */
            .letterhead {
              display: flex;
              align-items: center;
              justify-content: space-between;
              border-bottom: 2.5px double #065f46;
              padding-bottom: 8px;
              margin-bottom: 10px;
              gap: 14px;
            }
            .lh-left {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            .lh-logo {
              width: 54px;
              height: 54px;
              object-fit: contain;
              border-radius: 10px;
              padding: 3px;
              border: 1px solid #d1fae5;
              background: #ffffff;
            }
            .lh-title-group .yayasan {
              font-size: 9px;
              font-weight: 700;
              letter-spacing: 1.4px;
              color: #059669;
              text-transform: uppercase;
              margin: 0 0 1px 0;
            }
            .lh-title-group h1 {
              font-size: 18px;
              font-weight: 800;
              color: #064e3b;
              margin: 0;
              letter-spacing: 0.3px;
            }
            .lh-title-group .sub {
              font-size: 10px;
              color: #475569;
              margin: 2px 0 0 0;
              font-weight: 500;
            }
            .lh-badge {
              text-align: right;
              background: #f0fdf4;
              border: 1px solid #bbf7d0;
              padding: 6px 10px;
              border-radius: 8px;
            }
            .lh-badge .badge-tag {
              display: inline-block;
              background: #065f46;
              color: #ffffff;
              font-size: 8.5px;
              font-weight: 700;
              letter-spacing: 0.8px;
              padding: 2px 7px;
              border-radius: 4px;
              text-transform: uppercase;
              margin-bottom: 3px;
            }
            .lh-badge .doc-code {
              font-family: monospace;
              font-size: 10px;
              font-weight: 700;
              color: #064e3b;
              margin: 0;
            }
            .lh-badge .print-time {
              font-size: 9px;
              color: #64748b;
              margin: 1px 0 0 0;
            }

            /* BANNER JUDUL & METADATA */
            .report-banner {
              display: flex;
              justify-content: space-between;
              align-items: center;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-left: 4px solid #059669;
              padding: 6px 12px;
              border-radius: 6px;
              margin-bottom: 9px;
              font-size: 10.5px;
            }
            .report-banner .report-name {
              font-size: 12px;
              font-weight: 800;
              color: #0f172a;
              text-transform: uppercase;
              letter-spacing: 0.3px;
            }
            .report-meta {
              display: flex;
              gap: 16px;
              color: #334155;
            }

            /* TABEL PRESISI (TAMPIL 1 HALAMAN PENUH) */
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 9.8px;
            }
            th, td {
              border: 1px solid #cbd5e1;
              padding: 4px 7px;
              text-align: center;
              line-height: 1.25;
            }
            th {
              background: #0f172a;
              color: #f8fafc;
              font-weight: 700;
              text-transform: uppercase;
              font-size: 9px;
              letter-spacing: 0.4px;
              padding: 6px 7px;
            }
            td.left, th.left { text-align: left; }
            tbody tr:nth-child(even) { background: #f8fafc; }
            tr { page-break-inside: avoid; }

            /* BARIS TOTAL TUNGGAL DI AKHIR TBODY (TIDAK MENGULANG TIAP HALAMAN) */
            tr.grand-total-row td {
              background: #ecfdf5 !important;
              font-weight: 800;
              color: #064e3b;
              border-top: 2px solid #059669;
              border-bottom: 2px solid #059669;
              padding: 6px 7px;
              font-size: 10.2px;
            }

            /* FOOTER AUTENTIKASI QR CODE & PENGESAHAN */
            .auth-footer {
              margin-top: 12px;
              display: flex;
              justify-content: space-between;
              align-items: stretch;
              gap: 16px;
              page-break-inside: avoid;
            }
            .qr-box {
              display: flex;
              align-items: center;
              gap: 10px;
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 8px;
              padding: 8px 12px;
              max-width: 64%;
            }
            .qr-img {
              width: 62px;
              height: 62px;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              background: #ffffff;
              padding: 2px;
              flex-shrink: 0;
            }
            .qr-info h4 {
              margin: 0 0 2px 0;
              font-size: 9.8px;
              font-weight: 800;
              color: #064e3b;
              text-transform: uppercase;
              letter-spacing: 0.3px;
            }
            .qr-info p {
              margin: 0 0 3px 0;
              font-size: 9px;
              color: #475569;
              line-height: 1.35;
            }
            .qr-info .hash-pill {
              display: inline-block;
              font-family: monospace;
              font-size: 9px;
              font-weight: 700;
              color: #0f172a;
              background: #e2e8f0;
              padding: 1.5px 6px;
              border-radius: 4px;
            }
            .sign-box {
              text-align: center;
              min-width: 210px;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              padding: 2px 8px;
              font-size: 9.8px;
            }
            .sign-box .sign-role {
              font-weight: 700;
              color: #1e293b;
              margin-top: 1px;
            }
            .sign-box .digital-stamp {
              margin: 8px auto 6px auto;
              border: 1.5px dashed #10b981;
              color: #059669;
              font-size: 8px;
              font-weight: 800;
              letter-spacing: 0.7px;
              padding: 3px 9px;
              border-radius: 4px;
              text-transform: uppercase;
            }
            .sign-box .sign-line {
              border-top: 1px solid #475569;
              padding-top: 2px;
              font-weight: 700;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          <!-- KOP SURAT RESMI -->
          <div class="letterhead">
            <div class="lh-left">
              <img
                id="schoolLogo"
                src="${logoUrl}"
                alt="Logo SDIT Izzatul Islam"
                class="lh-logo"
                onerror="this.style.display='none'"
              />
              <div class="lh-title-group">
                <p class="yayasan">Sekolah Dasar Islam Terpadu</p>
                <h1>SDIT IZZATUL ISLAM KARAWANG</h1>
                <p class="sub">Sistem Informasi Presensi & Kepegawaian Terpadu • absensi-izzatul.vercel.app</p>
              </div>
            </div>
            <div class="lh-badge">
              <span class="badge-tag">Dokumen Sistem Resmi</span>
              <p class="doc-code">ID: ${docCode}</p>
              <p class="print-time">Dicetak: ${waktuCetak}</p>
            </div>
          </div>

          <!-- BANNER JUDUL & PERIODE -->
          <div class="report-banner">
            <span class="report-name">Rekapitulasi Kehadiran Seluruh Guru — ${namaBulanLabel}</span>
            <div class="report-meta">
              <span><strong>Hari Kerja Efektif:</strong> ${effectiveWorkdaySet.size} Hari</span>
              <span><strong>Jumlah Guru:</strong> ${processedRows.length} Orang</span>
            </div>
          </div>

          <!-- TABEL MATRIKS KEHADIRAN -->
          <table>
            <thead>
              <tr>
                <th style="width: 30px;">No</th>
                <th class="left">Nama Lengkap Guru</th>
                <th>NIP</th>
                <th>Hadir</th>
                <th>Izin / Dinas</th>
                <th>Sakit</th>
                <th>Alfa</th>
                <th>Total Tercatat</th>
                <th>Presentase Kehadiran</th>
              </tr>
            </thead>
            <tbody>
              ${processedRows
                .map(
                  (r, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td class="left"><strong>${r.name}</strong></td>
                  <td style="font-family: monospace;">${r.username}</td>
                  <td><strong>${r.hadir}</strong> <span style="font-size:8.5px;color:#64748b;">(${r.tepatWaktu} TW / ${r.terlambat} Tlt)</span></td>
                  <td>${r.izin}</td>
                  <td>${r.sakit}</td>
                  <td style="color:${r.alfa > 0 ? "#dc2626" : "#334155"};font-weight:${r.alfa > 0 ? "800" : "normal"};">${r.alfa}</td>
                  <td><strong>${r.totalTercatat}</strong> / ${r.totalHariKerja}</td>
                  <td><strong>${r.persentaseHadir}%</strong></td>
                </tr>
              `
                )
                .join("")}
              <tr class="grand-total-row">
                <td colspan="3" class="left">TOTAL AKUMULASI KESELURUHAN (${processedRows.length} GURU)</td>
                <td>${grandTotals.hadir}</td>
                <td>${grandTotals.izin}</td>
                <td>${grandTotals.sakit}</td>
                <td>${grandTotals.alfa}</td>
                <td>${grandTotals.totalTercatat}</td>
                <td>-</td>
              </tr>
            </tbody>
          </table>

          <!-- FOOTER QR CODE VERIFIKASI & PENGESAHAN -->
          <div class="auth-footer">
            <div class="qr-box">
              <img
                id="verifyQr"
                src="${qrImageUrl}"
                alt="QR Verifikasi Dokumen"
                class="qr-img"
                onerror="this.style.display='none'"
              />
              <div class="qr-info">
                <h4>Validasi Digital Portal Presensi SDIT Izzatul Islam</h4>
                <p>
                  Dokumen ini diterbitkan secara otomatis oleh sistem digital SDIT Izzatul Islam Karawang.
                  Pindai <strong>QR Code</strong> di samping untuk memverifikasi integritas data dan kode dokumen.
                </p>
                <span class="hash-pill">Kode Verifikasi: ${docCode}</span>
              </div>
            </div>

            <div class="sign-box">
              <div>
                <div>${tanggalTtd}</div>
                <div class="sign-role">Mengetahui, Kepala Sekolah / Admin</div>
              </div>
              <div class="digital-stamp">Terverifikasi Otomatis • Portal Presensi</div>
              <div class="sign-line">SDIT Izzatul Islam Karawang</div>
            </div>
          </div>

          <script>
            (function() {
              var printed = false;
              function triggerPrint() {
                if (printed) return;
                printed = true;
                window.print();
              }

              var imgs = Array.from(document.images);
              if (imgs.length === 0) {
                setTimeout(triggerPrint, 300);
                return;
              }

              var loadedCount = 0;
              function onAssetReady() {
                loadedCount++;
                if (loadedCount >= imgs.length) {
                  setTimeout(triggerPrint, 250);
                }
              }

              imgs.forEach(function(img) {
                if (img.complete) {
                  onAssetReady();
                } else {
                  img.addEventListener("load", onAssetReady);
                  img.addEventListener("error", onAssetReady);
                }
              });

              setTimeout(triggerPrint, 1500);
            })();
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* FUTURISTIC HEADER BANNER */}
      <div className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl overflow-hidden border border-slate-800">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-widest mb-3">
              <Sparkles className="h-3 w-3" /> Matriks Kehadiran Terpadu
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif tracking-wide">
              Tabel Rekap Absensi Seluruh Guru
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
              Ringkasan akumulasi <strong>Hadir, Izin, Sakit, dan Alfa</strong> seluruh guru pada periode{" "}
              <strong className="text-white">{selectedBulan}</strong> ({effectiveWorkdaySet.size} hari kerja efektif berjalan).
            </p>
          </div>

          {/* KONTROL PERIODE & EKSPOR */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <div className="bg-white/10 backdrop-blur-md p-1.5 rounded-xl border border-white/15 flex items-center flex-1 sm:flex-none">
              <div className="px-2.5 text-emerald-400">
                <Calendar className="h-4 w-4" />
              </div>
              <input
                type="month"
                value={selectedBulan}
                onChange={(e) => setSelectedBulan(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-white focus:ring-0 outline-none pr-2 cursor-pointer w-full [color-scheme:dark]"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={isLoading || processedRows.length === 0}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Excel / CSV
            </button>

            <button
              type="button"
              onClick={handlePrintPDF}
              disabled={isLoading || processedRows.length === 0}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold rounded-xl transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" /> Cetak PDF
            </button>
          </div>
        </div>
      </div>

      {/* KPI MINI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Kehadiran
            </p>
            <p className="text-2xl font-bold text-emerald-700">
              {grandTotals.hadir}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Izin / Dinas
            </p>
            <p className="text-2xl font-bold text-indigo-700">
              {grandTotals.izin}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Sakit
            </p>
            <p className="text-2xl font-bold text-amber-600">
              {grandTotals.sakit}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Alfa
            </p>
            <p className="text-2xl font-bold text-rose-600">
              {grandTotals.alfa}
            </p>
          </div>
        </div>
      </div>

      {/* TOOLBAR PENCARIAN & URUTAN */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama lengkap atau NIP..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={includeSaturday}
              onChange={(e) => setIncludeSaturday(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            Hitung Hari Sabtu
          </label>

          <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="nama_asc">Urutkan: Nama (A–Z)</option>
              <option value="hadir_desc">Hadir Terbanyak</option>
              <option value="alfa_desc">Alfa Terbanyak</option>
              <option value="izin_sakit_desc">Izin & Sakit Terbanyak</option>
            </select>
          </div>
        </div>
      </div>

      {/* TABEL REKAPITULASI FUTURISTIK */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-900 text-slate-200 text-[11px] uppercase tracking-wider">
                <th className="py-4 px-4 font-bold text-center w-14">No</th>
                <th className="py-4 px-5 font-bold">Nama Lengkap Guru</th>
                <th className="py-4 px-4 font-bold text-center">Hadir</th>
                <th className="py-4 px-4 font-bold text-center">Izin</th>
                <th className="py-4 px-4 font-bold text-center">Sakit</th>
                <th className="py-4 px-4 font-bold text-center">Alfa</th>
                <th className="py-4 px-5 font-bold text-center">
                  Total Tercatat
                </th>
                <th className="py-4 px-5 font-bold text-right">Prensentase Kehadiran</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-slate-500">
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto text-emerald-500 mb-3" />
                    <p className="text-xs font-bold">
                      Menyusun Tabel Rekapitulasi {selectedBulan}...
                    </p>
                  </td>
                </tr>
              ) : processedRows.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-slate-400">
                    <Table className="h-10 w-10 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-bold">
                      Data guru tidak ditemukan.
                    </p>
                  </td>
                </tr>
              ) : (
                processedRows.map((row, idx) => (
                  <tr
                    key={row.username}
                    className="hover:bg-slate-50/90 transition-colors group"
                  >
                    <td className="py-3.5 px-4 text-center font-mono text-xs font-bold text-slate-400">
                      {idx + 1}
                    </td>

                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-200 shrink-0">
                          {row.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm group-hover:text-indigo-700 transition-colors">
                            {row.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">
                            NIP: {row.username}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-mono font-bold text-xs">
                        {row.hadir}
                      </span>
                      {row.terlambat > 0 && (
                        <span className="block text-[10px] text-rose-500 font-semibold mt-0.5">
                          ({row.terlambat} telat)
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-lg font-mono font-bold text-xs border ${
                          row.izin > 0
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200/80"
                            : "bg-slate-50 text-slate-400 border-slate-100"
                        }`}
                      >
                        {row.izin}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-lg font-mono font-bold text-xs border ${
                          row.sakit > 0
                            ? "bg-amber-50 text-amber-700 border-amber-200/80"
                            : "bg-slate-50 text-slate-400 border-slate-100"
                        }`}
                      >
                        {row.sakit}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-lg font-mono font-bold text-xs border ${
                          row.alfa > 0
                            ? "bg-rose-50 text-rose-700 border-rose-200/80"
                            : "bg-slate-50 text-slate-400 border-slate-100"
                        }`}
                      >
                        {row.alfa}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-center">
                      <div className="inline-flex items-baseline gap-1 font-mono">
                        <span className="text-sm font-bold text-slate-800">
                          {row.totalTercatat}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          / {row.totalHariKerja} hr
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex flex-col items-end w-24">
                        <span
                          className={`text-xs font-mono font-bold ${
                            row.persentaseHadir >= 90
                              ? "text-emerald-600"
                              : row.persentaseHadir >= 75
                              ? "text-amber-600"
                              : "text-rose-600"
                          }`}
                        >
                          {row.persentaseHadir}%
                        </span>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full ${
                              row.persentaseHadir >= 90
                                ? "bg-emerald-500"
                                : row.persentaseHadir >= 75
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${row.persentaseHadir}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {!isLoading && processedRows.length > 0 && (
              <tfoot>
                <tr className="bg-slate-900 text-white font-bold text-xs">
                  <td colSpan="2" className="py-4 px-5 uppercase tracking-wider">
                    Total Akumulasi ({processedRows.length} Guru)
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-emerald-400 text-sm">
                    {grandTotals.hadir}
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-indigo-300 text-sm">
                    {grandTotals.izin}
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-amber-300 text-sm">
                    {grandTotals.sakit}
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-rose-400 text-sm">
                    {grandTotals.alfa}
                  </td>
                  <td className="py-4 px-5 text-center font-mono text-white text-sm">
                    {grandTotals.totalTercatat}
                  </td>
                  <td className="py-4 px-5 text-right text-[11px] text-slate-400">
                    H + I + S
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default RekapTabelBulanan;