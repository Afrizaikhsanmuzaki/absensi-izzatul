import React, { useState, useEffect, useMemo } from "react";
import {
  UserX,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Sparkles,
  Copy,
  Check,
  X,
  Users,
  Clock4,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import BulkAbsenModal from "./BulkAbsenModal";

const NAMA_BULAN_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

// Menghitung daftar tanggal hari kerja (Senin-Jumat) yang sudah berjalan di bulan terpilih
const getEffectiveWorkdays = (yearMonth, includeSaturday = false, holidaySet = new Set()) => {
  if (!yearMonth) return [];
  const [yyyyStr, mmStr] = yearMonth.split("-");
  const year = parseInt(yyyyStr, 10);
  const month = parseInt(mmStr, 10); // 1 - 12

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentDate = now.getDate();

  // Jika bulan masa depan, belum ada hari kerja berjalan
  if (year > currentYear || (year === currentYear && month > currentMonth)) {
    return [];
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const maxDay =
    year === currentYear && month === currentMonth
      ? Math.min(currentDate, daysInMonth)
      : daysInMonth;

  const workdays = [];
  for (let d = 1; d <= maxDay; d++) {
    const dateObj = new Date(year, month - 1, d);
    const dayOfWeek = dateObj.getDay(); // 0 = Minggu, 6 = Sabtu
    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;

    if (!isSunday && (includeSaturday || !isSaturday)) {
      const dd = String(d).padStart(2, "0");
      const mm = String(month).padStart(2, "0");
      const isoKey = `${year}-${mm}-${dd}`;
      if (!holidaySet.has(isoKey)) {
        workdays.push({
          dbFormat: `${dd}/${mm}/${year}`,
          shortLabel: `${dd} ${NAMA_BULAN_SHORT[month - 1]}`,
        });
      }
    }
  }
  return workdays;
};

const MonitoringBelumAbsen = () => {
  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

  const [selectedBulan, setSelectedBulan] = useState(defaultMonth);
  const [includeSaturday, setIncludeSaturday] = useState(false);
  const [guruList, setGuruList] = useState([]);
  const [absensiList, setAbsensiList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState("belum_semua"); // "belum_semua" | "nol_absen" | "bolong" | "lengkap"
  const [copiedNip, setCopiedNip] = useState(null);
  const [holidaySet, setHolidaySet] = useState(new Set());

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [yyyy, mm] = selectedBulan.split("-");
      const suffixPattern = `%/${mm}/${yyyy}`;

      // Parallel fetch: hanya tarik data absensi pada bulan terpilih agar super ringan
      const [resPegawai, resAbsen, resLibur] = await Promise.all([
        supabase
          .from("pegawai")
          .select("username, name, role, is_admin")
          .order("name", { ascending: true }),
        supabase
          .from("absensi")
          .select("nip_guru, tanggal, jenis_absen")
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
      console.error("Gagal memuat data monitoring:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedBulan]);

  // Hitung hari kerja efektif di memori
  const effectiveWorkdays = useMemo(
    () => getEffectiveWorkdays(selectedBulan, includeSaturday, holidaySet),
  [selectedBulan, includeSaturday, holidaySet]
  );

  // Analisa tanggal yang terlewat per guru (O(1) Lookup menggunakan Set)
  const monitoringData = useMemo(() => {
    const recordedDatesByNip = {};
    absensiList.forEach((item) => {
      if (!recordedDatesByNip[item.nip_guru]) {
        recordedDatesByNip[item.nip_guru] = new Set();
      }
      recordedDatesByNip[item.nip_guru].add(item.tanggal);
    });

    const totalWorkdays = effectiveWorkdays.length;

    return guruList.map((guru) => {
      const recordedSet = recordedDatesByNip[guru.username] || new Set();
      const missingDays = effectiveWorkdays.filter(
        (wd) => !recordedSet.has(wd.dbFormat)
      );
      const presentCount = totalWorkdays - missingDays.length;
      const percentage =
        totalWorkdays > 0 ? Math.round((presentCount / totalWorkdays) * 100) : 100;

      return {
        ...guru,
        totalWorkdays,
        presentCount,
        missingDays,
        missingCount: missingDays.length,
        percentage,
        isZeroRecord: totalWorkdays > 0 && presentCount === 0,
        isComplete: missingDays.length === 0,
      };
    });
  }, [guruList, absensiList, effectiveWorkdays]);

  // Ringkasan KPI Global
  const summaryStats = useMemo(() => {
    const totalGuru = monitoringData.length;
    const belumSamaSekali = monitoringData.filter((g) => g.isZeroRecord).length;
    const adaBolong = monitoringData.filter(
      (g) => !g.isZeroRecord && !g.isComplete
    ).length;
    const lengkap = monitoringData.filter((g) => g.isComplete).length;
    return { totalGuru, belumSamaSekali, adaBolong, lengkap };
  }, [monitoringData]);

  // Filter & Urutkan (yang paling banyak bolong tampil paling atas)
  const filteredList = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return monitoringData
      .filter((g) => {
        const matchSearch =
          !q ||
          (g.name || "").toLowerCase().includes(q) ||
          (g.username || "").toLowerCase().includes(q);
        if (!matchSearch) return false;

        if (filterMode === "belum_semua") return !g.isComplete;
        if (filterMode === "nol_absen") return g.isZeroRecord;
        if (filterMode === "bolong") return !g.isZeroRecord && !g.isComplete;
        if (filterMode === "lengkap") return g.isComplete;
        return true;
      })
      .sort((a, b) => b.missingCount - a.missingCount);
  }, [monitoringData, searchQuery, filterMode]);

  // Salin pesan pengingat siap kirim ke WhatsApp guru
  const handleCopyReminder = (guru) => {
    const daftarTgl = guru.missingDays.map((d) => d.shortLabel).join(", ");
    const teks = `Assalamu'alaikum Bapak/Ibu ${guru.name}, izin menginformasikan rekap sistem presensi periode ${selectedBulan}. Terdapat ${guru.missingCount} hari kerja yang belum tercatat presensinya (${daftarTgl}). Mohon konfirmasinya jika ada kendala jaringan atau lupa absen. Terima kasih.`;
    navigator.clipboard.writeText(teks);
    setCopiedNip(guru.username);
    setTimeout(() => setCopiedNip(null), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* HERO HEADER FUTURISTIK */}
      <div className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl overflow-hidden border border-slate-800">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-rose-500/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-[10px] font-bold uppercase tracking-widest mb-3">
              <Sparkles className="h-3 w-3" /> Radar Kepatuhan Presensi Bulanan
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif tracking-wide">
              Monitoring Guru Belum Absen
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
              Deteksi otomatis guru yang belum memiliki catatan kehadiran maupun hari kerja yang terlewat pada periode{" "}
              <strong className="text-white">{selectedBulan}</strong> ({effectiveWorkdays.length} hari kerja berjalan).
            </p>
          </div>

          {/* Kontrol Periode & Shortcut Input Massal */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <BulkAbsenModal onSuccess={fetchData} />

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
          </div>
        </div>
      </div>

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setFilterMode("belum_semua")}
          className={`cursor-pointer rounded-2xl p-5 border transition-all ${
            filterMode === "belum_semua"
              ? "bg-rose-50/90 border-rose-300 ring-2 ring-rose-500/20 shadow-sm"
              : "bg-white border-slate-200 hover:border-rose-200"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Total Belum Lengkap
            </span>
            <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
              <UserX className="h-4 w-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-800">
            {summaryStats.belumSamaSekali + summaryStats.adaBolong}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Dari {summaryStats.totalGuru} total guru aktif
          </p>
        </div>

        <div
          onClick={() => setFilterMode("nol_absen")}
          className={`cursor-pointer rounded-2xl p-5 border transition-all ${
            filterMode === "nol_absen"
              ? "bg-red-50/90 border-red-300 ring-2 ring-red-500/20 shadow-sm"
              : "bg-white border-slate-200 hover:border-red-200"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">
              Nol Absen Bulan Ini
            </span>
            <div className="p-2 rounded-xl bg-red-100 text-red-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-red-600">
            {summaryStats.belumSamaSekali}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Belum ada catatan sama sekali
          </p>
        </div>

        <div
          onClick={() => setFilterMode("bolong")}
          className={`cursor-pointer rounded-2xl p-5 border transition-all ${
            filterMode === "bolong"
              ? "bg-amber-50/90 border-amber-300 ring-2 ring-amber-500/20 shadow-sm"
              : "bg-white border-slate-200 hover:border-amber-200"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
              Terlewat Sebagian
            </span>
            <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
              <Clock4 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-amber-600">
            {summaryStats.adaBolong}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Ada hari kerja yang kosong
          </p>
        </div>

        <div
          onClick={() => setFilterMode("lengkap")}
          className={`cursor-pointer rounded-2xl p-5 border transition-all ${
            filterMode === "lengkap"
              ? "bg-emerald-50/90 border-emerald-300 ring-2 ring-emerald-500/20 shadow-sm"
              : "bg-white border-slate-200 hover:border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
              100% Tertib Absen
            </span>
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-emerald-700">
            {summaryStats.lengkap}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Seluruh hari kerja tercatat
          </p>
        </div>
      </div>

      {/* TOOLBAR FILTER & PENCARIAN */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "belum_semua", label: "Semua Belum Lengkap" },
            { id: "nol_absen", label: "Belum Absen Sama Sekali" },
            { id: "bolong", label: "Bolong Beberapa Hari" },
            { id: "lengkap", label: "Sudah Lengkap" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                filterMode === tab.id
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={includeSaturday}
              onChange={(e) => setIncludeSaturday(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            Hitung Hari Sabtu
          </label>

          <div className="relative flex-1 sm:w-60">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama guru atau NIP..."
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
        </div>
      </div>

      {/* DAFTAR KARTU MONITORING GURU */}
      {isLoading ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <RefreshCw className="h-10 w-10 animate-spin mx-auto text-indigo-600 mb-3" />
          <p className="text-sm font-bold text-slate-600">
            Memindai Rekam Jejak Presensi {selectedBulan}...
          </p>
        </div>
      ) : effectiveWorkdays.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200">
          <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">
            Belum Ada Hari Kerja Berjalan
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Periode bulan yang dipilih belum memiliki hari kerja aktif.
          </p>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border-2 border-dashed border-emerald-200 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Tidak Ada Data pada Kategori Ini
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Semua guru pada filter ini dalam kondisi aman atau tidak ditemukan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredList.map((guru) => (
            <div
              key={guru.username}
              className={`bg-white rounded-3xl border p-5 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between ${
                guru.isZeroRecord
                  ? "border-red-200 bg-gradient-to-b from-red-50/30 to-white"
                  : guru.isComplete
                  ? "border-emerald-200/80"
                  : "border-slate-200 hover:border-indigo-300"
              }`}
            >
              <div>
                {/* Header Kartu */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-11 w-11 rounded-2xl flex items-center justify-center font-bold text-lg shrink-0 border ${
                        guru.isZeroRecord
                          ? "bg-red-100 text-red-700 border-red-200"
                          : guru.isComplete
                          ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                          : "bg-amber-100 text-amber-700 border-amber-200"
                      }`}
                    >
                      {guru.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3
                        className="font-bold text-slate-800 text-sm truncate"
                        title={guru.name}
                      >
                        {guru.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400">
                        NIP: {guru.username}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      guru.isZeroRecord
                        ? "bg-red-100 text-red-700"
                        : guru.isComplete
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {guru.isZeroRecord
                      ? "0 Absen"
                      : guru.isComplete
                      ? "Lengkap"
                      : `Kurang ${guru.missingCount} Hari`}
                  </span>
                </div>

                {/* Progress Bar Kepatuhan */}
                <div className="mb-4">
                  <div className="flex justify-between text-[11px] font-bold mb-1">
                    <span className="text-slate-500">
                      Tercatat: {guru.presentCount}/{guru.totalWorkdays} Hari Kerja
                    </span>
                    <span
                      className={
                        guru.percentage === 100
                          ? "text-emerald-600"
                          : guru.percentage === 0
                          ? "text-red-600"
                          : "text-amber-600"
                      }
                    >
                      {guru.percentage}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        guru.percentage === 100
                          ? "bg-emerald-500"
                          : guru.percentage === 0
                          ? "bg-red-500"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${guru.percentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Daftar Tanggal Spesifik yang Terlewat */}
                {!guru.isComplete && (
                  <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 mb-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Tanggal Belum Tercatat:
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {guru.missingDays.map((d) => (
                        <span
                          key={d.dbFormat}
                          className="px-2 py-0.5 bg-white border border-rose-200 text-rose-700 rounded-md text-[10px] font-mono font-bold shadow-2xs"
                        >
                          {d.shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Aksi */}
              {!guru.isComplete ? (
                <button
                  type="button"
                  onClick={() => handleCopyReminder(guru)}
                  className="w-full py-2.5 px-3 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  {copiedNip === guru.username ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Teks Pengingat WA Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Pengingat WA</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="w-full py-2.5 px-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl text-center border border-emerald-100">
                  Kehadiran Bulan Ini Lengkap
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MonitoringBelumAbsen;