import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  X,
  Search,
  CheckSquare,
  Square,
  Calendar,
  CalendarRange,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  UserCheck,
  RefreshCw,
  FileText,
  Database,
  Check,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const getTodayISO = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const formatISOToDB = (isoDate) => {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
};

const generateTargetDatesDB = (mode, singleDate, startDate, endDate, skipWeekend) => {
  if (mode === "single") {
    return singleDate ? [formatISOToDB(singleDate)] : [];
  }

  if (!startDate || !endDate) return [];
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return [];

  const dates = [];
  const cursor = new Date(start);
  let safetyCounter = 0;

  while (cursor <= end && safetyCounter < 14) {
    const dayOfWeek = cursor.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    if (!skipWeekend || !isWeekend) {
      const dd = String(cursor.getDate()).padStart(2, "0");
      const mm = String(cursor.getMonth() + 1).padStart(2, "0");
      const yyyy = cursor.getFullYear();
      dates.push(`${dd}/${mm}/${yyyy}`);
    }

    cursor.setDate(cursor.getDate() + 1);
    safetyCounter++;
  }

  return dates;
};

const BulkAbsenModal = ({ onSuccess }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Stage transaksi: "idle" | "saving" | "success"
  const [submitStage, setSubmitStage] = useState("idle");
  const [savedSummary, setSavedSummary] = useState({
    totalRows: 0,
    totalGuru: 0,
    jenis: "",
  });

  const [guruList, setGuruList] = useState([]);
  const [existingDatesByNip, setExistingDatesByNip] = useState({});
  const [singleDayDetailMap, setSingleDayDetailMap] = useState({});

  const [selectedNips, setSelectedNips] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Mode Tanggal: "single" | "range"
  const [dateMode, setDateMode] = useState("single");
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [tanggalMulai, setTanggalMulai] = useState(getTodayISO());
  const [tanggalSelesai, setTanggalSelesai] = useState(getTodayISO());
  const [skipWeekend, setSkipWeekend] = useState(true);

  const [jenisAbsen, setJenisAbsen] = useState("Hadir");
  const [statusAbsen, setStatusAbsen] = useState("Tepat Waktu");
  const [waktuMasuk, setWaktuMasuk] = useState("06:45:00");
  const [waktuPulang, setWaktuPulang] = useState("");
  const [keterangan, setKeterangan] = useState(
    "Input Massal Admin (Kendala Koneksi / Lupa Absen)"
  );
  const [errorText, setErrorText] = useState("");

  const isHadirType = jenisAbsen === "Hadir" || jenisAbsen.includes("Acara");
  const isBusy = submitStage === "saving" || submitStage === "success";

  const targetDatesDB = useMemo(
    () =>
      generateTargetDatesDB(
        dateMode,
        tanggal,
        tanggalMulai,
        tanggalSelesai,
        skipWeekend
      ),
    [dateMode, tanggal, tanggalMulai, tanggalSelesai, skipWeekend]
  );

  const handleJenisChange = (val) => {
    setJenisAbsen(val);
    const willBeHadir = val === "Hadir" || val.includes("Acara");

    if (willBeHadir) {
      setStatusAbsen("Tepat Waktu");
      if (!waktuMasuk) setWaktuMasuk("06:45:00");
      setKeterangan("Input Massal Admin (Kendala Koneksi / Lupa Absen)");
    } else {
      setStatusAbsen("Diizinkan");
      setWaktuMasuk("");
      setWaktuPulang("");
      setKeterangan(`Input Massal Admin (${val})`);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const fetchGuruAndAttendance = async () => {
      setIsLoadingData(true);
      setErrorText("");
      try {
        const resPegawaiPromise = supabase
          .from("pegawai")
          .select("username, name, role, is_admin")
          .order("name", { ascending: true });

        const resAbsenPromise =
          targetDatesDB.length > 0
            ? supabase
                .from("absensi")
                .select("nip_guru, tanggal, jenis_absen, waktu_absen, status")
                .in("tanggal", targetDatesDB)
            : Promise.resolve({ data: [], error: null });

        const [resPegawai, resAbsen] = await Promise.all([
          resPegawaiPromise,
          resAbsenPromise,
        ]);

        if (!resPegawai.error && resPegawai.data) {
          const filteredGuru = resPegawai.data.filter(
            (u) => !u.is_admin && (u.role || "").toLowerCase() !== "admin"
          );
          setGuruList(filteredGuru);
        }

        const datesMap = {};
        const detailMap = {};

        if (!resAbsen.error && resAbsen.data) {
          resAbsen.data.forEach((rec) => {
            if (!datesMap[rec.nip_guru]) {
              datesMap[rec.nip_guru] = new Set();
            }
            datesMap[rec.nip_guru].add(rec.tanggal);
            detailMap[rec.nip_guru] = rec;
          });
        }

        setExistingDatesByNip(datesMap);
        setSingleDayDetailMap(detailMap);

        setSelectedNips((prev) =>
          prev.filter((nip) => {
            const existingSet = datesMap[nip] || new Set();
            const missingCount = targetDatesDB.filter(
              (d) => !existingSet.has(d)
            ).length;
            return missingCount > 0;
          })
        );
      } catch (err) {
        console.error("Gagal memuat data guru:", err);
        setErrorText("Gagal memuat daftar guru. Periksa koneksi internet Anda.");
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchGuruAndAttendance();
  }, [isOpen, targetDatesDB]);

  const getMissingDatesForGuru = (nip) => {
    const existingSet = existingDatesByNip[nip] || new Set();
    return targetDatesDB.filter((d) => !existingSet.has(d));
  };

  const filteredGuru = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return guruList;
    return guruList.filter(
      (g) =>
        (g.name || "").toLowerCase().includes(q) ||
        (g.username || "").toLowerCase().includes(q)
    );
  }, [guruList, searchQuery]);

  const availableGuru = useMemo(
    () =>
      guruList.filter((g) => getMissingDatesForGuru(g.username).length > 0),
    [guruList, existingDatesByNip, targetDatesDB]
  );

  const totalRowsToCreate = useMemo(() => {
    return selectedNips.reduce(
      (acc, nip) => acc + getMissingDatesForGuru(nip).length,
      0
    );
  }, [selectedNips, existingDatesByNip, targetDatesDB]);

  const toggleSelectGuru = (nip) => {
    if (getMissingDatesForGuru(nip).length === 0) return;
    setSelectedNips((prev) =>
      prev.includes(nip) ? prev.filter((item) => item !== nip) : [...prev, nip]
    );
  };

  const handleSelectAllAvailable = () => {
    const availableFilteredNips = filteredGuru
      .filter((g) => getMissingDatesForGuru(g.username).length > 0)
      .map((g) => g.username);

    const allSelected =
      availableFilteredNips.length > 0 &&
      availableFilteredNips.every((nip) => selectedNips.includes(nip));

    if (allSelected) {
      setSelectedNips((prev) =>
        prev.filter((nip) => !availableFilteredNips.includes(nip))
      );
    } else {
      const merged = new Set([...selectedNips, ...availableFilteredNips]);
      setSelectedNips(Array.from(merged));
    }
  };

  const formatTimeWithSeconds = (t) => {
    if (!t) return null;
    return t.length === 5 ? `${t}:00` : t;
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (targetDatesDB.length === 0) {
      setErrorText(
        "Rentang tanggal tidak valid. Pastikan tanggal mulai tidak melewati tanggal selesai."
      );
      return;
    }
    if (selectedNips.length === 0 || totalRowsToCreate === 0) {
      setErrorText("Pilih minimal 1 guru yang memiliki jadwal kosong.");
      return;
    }
    if (isHadirType && !waktuMasuk) {
      setErrorText("Jam masuk wajib diisi untuk kategori kehadiran.");
      return;
    }

    setErrorText("");
    setSubmitStage("saving");

    try {
      const guruMap = {};
      guruList.forEach((g) => {
        guruMap[g.username] = g.name;
      });

      const rowsToInsert = [];
      const guruCount = selectedNips.length;

      selectedNips.forEach((nip) => {
        const missingDates = getMissingDatesForGuru(nip);
        missingDates.forEach((tglDB) => {
          rowsToInsert.push({
            nip_guru: nip,
            nama_guru: guruMap[nip] || nip,
            tanggal: tglDB,
            waktu_absen: isHadirType ? formatTimeWithSeconds(waktuMasuk) : null,
            waktu_pulang:
              isHadirType && waktuPulang
                ? formatTimeWithSeconds(waktuPulang)
                : null,
            status: statusAbsen,
            jarak: isHadirType ? "Input Admin (0m)" : "Luar Area",
            jenis_absen: jenisAbsen,
            keterangan:
              keterangan.trim() || `Input Massal Admin (${jenisAbsen})`,
          });
        });
      });

      // Jalankan insert database + minimal visual feedback 650ms agar animasi terbaca nyaman
      const [dbResult] = await Promise.all([
        supabase.from("absensi").insert(rowsToInsert),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);

      if (dbResult.error) throw dbResult.error;

      setSavedSummary({
        totalRows: rowsToInsert.length,
        totalGuru: guruCount,
        jenis: jenisAbsen,
      });
      setSubmitStage("success");
      setSelectedNips([]);

      if (typeof onSuccess === "function") {
        onSuccess();
      }

      // Tampilkan layar sukses selama 2,2 detik sebelum menutup otomatis
      setTimeout(() => {
        setIsOpen(false);
        setSubmitStage("idle");
      }, 2200);
    } catch (err) {
      console.error("Bulk insert error:", err);
      setSubmitStage("idle");
      setErrorText(`Gagal menyimpan data: ${err.message}`);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSubmitStage("idle");
          setErrorText("");
          setIsOpen(true);
        }}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/15 transition-all active:scale-95 w-full sm:w-auto"
      >
        <Users className="h-4 w-4" />
        <span>Input Absensi Massal</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => !isBusy && setIsOpen(false)}
          ></div>

          <div className="relative z-10 w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
            {/* OVERLAY ANIMASI PROSES & SUKSES TERSIMPAN */}
            {submitStage !== "idle" && (
              <div className="absolute inset-0 z-30 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
                {submitStage === "saving" ? (
                  <div className="max-w-sm w-full flex flex-col items-center animate-in zoom-in-95 duration-300">
                    {/* Dual-Ring Orbital Spinner */}
                    <div className="relative w-24 h-24 flex items-center justify-center mb-6">
                      <div className="absolute inset-0 rounded-full border-4 border-indigo-100"></div>
                      <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-indigo-600 border-r-emerald-500 animate-spin"></div>
                      <div className="absolute inset-2.5 rounded-full border-2 border-dashed border-emerald-300 animate-[spin_4s_linear_infinite_reverse]"></div>
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/25 animate-pulse">
                        <Database className="h-6 w-6" />
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold uppercase tracking-widest mb-2.5">
                      <RefreshCw className="h-3 w-3 animate-spin" /> Sinkronisasi Cloud
                    </span>
                    <h3 className="text-xl font-bold text-slate-800 font-serif">
                      Menyimpan ke Database...
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      Sedang memperbarui <strong>{totalRowsToCreate} catatan presensi</strong> untuk{" "}
                      <strong>{selectedNips.length} guru</strong> secara serentak.
                    </p>

                    {/* Indeterminate Sleek Progress Bar */}
                    <div className="w-56 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-6">
                      <div className="h-full w-2/3 bg-gradient-to-r from-indigo-600 via-emerald-500 to-indigo-600 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-md w-full flex flex-col items-center animate-in zoom-in-95 duration-300">
                    {/* Glowing Success Badge */}
                    <div className="relative w-24 h-24 flex items-center justify-center mb-6">
                      <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping"></div>
                      <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xl shadow-emerald-600/30 border-4 border-white">
                        <Check className="h-10 w-10 stroke-[3]" />
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-widest mb-2.5">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Tersimpan di Database
                    </span>
                    <h3 className="text-2xl font-bold text-slate-800 font-serif">
                      Presensi Berhasil Diperbarui!
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      Data kehadiran telah masuk ke sistem dan laporan rekapitulasi langsung diperbarui.
                    </p>

                    {/* Summary Pills */}
                    <div className="grid grid-cols-3 gap-2.5 w-full mt-6 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                      <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm">
                        <p className="text-lg font-bold text-indigo-600 leading-none">
                          {savedSummary.totalGuru}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-slate-400 mt-1">
                          Guru
                        </p>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm">
                        <p className="text-lg font-bold text-emerald-600 leading-none">
                          {savedSummary.totalRows}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-slate-400 mt-1">
                          Total Data
                        </p>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-center">
                        <p className="text-xs font-bold text-slate-700 truncate">
                          {savedSummary.jenis}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-slate-400 mt-1">
                          Kategori
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-emerald-950 px-6 py-5 text-white flex items-center justify-between shrink-0">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                  <Sparkles className="h-3 w-3" /> Mode Koreksi & Darurat Admin
                </div>
                <h2 className="text-lg sm:text-xl font-bold font-serif">
                  Input Presensi Guru Secara Massal
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Mendukung input 1 hari maupun rapel beberapa hari sekaligus tanpa bentrok data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isBusy}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorText && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl border bg-red-50 border-red-200 text-red-700 flex items-center gap-3 text-xs font-bold shrink-0">
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
                <span>{errorText}</span>
              </div>
            )}

            <form
              onSubmit={handleBulkSubmit}
              className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* KOLOM KIRI: DAFTAR GURU */}
              <div className="lg:col-span-7 flex flex-col border border-slate-200 rounded-2xl bg-slate-50/50 overflow-hidden">
                <div className="p-3.5 bg-white border-b border-slate-200 space-y-2.5">
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama guru atau NIP..."
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={handleSelectAllAvailable}
                      disabled={isLoadingData || availableGuru.length === 0}
                      className="inline-flex items-center gap-1.5 font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-40"
                    >
                      <CheckSquare className="h-4 w-4" />
                      Pilih Semua yang Belum Lengkap ({availableGuru.length})
                    </button>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-100">
                      {selectedNips.length} Guru
                    </span>
                  </div>
                </div>

                <div className="p-3 space-y-1.5 overflow-y-auto max-h-[360px] flex-1">
                  {isLoadingData ? (
                    <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
                      <RefreshCw className="h-6 w-6 animate-spin text-indigo-500" />
                      <span className="text-xs font-medium">
                        Memeriksa status presensi ({targetDatesDB.length} hari)...
                      </span>
                    </div>
                  ) : targetDatesDB.length === 0 ? (
                    <div className="py-10 text-center text-xs text-amber-600 font-medium">
                      Rentang tanggal tidak menghasilkan hari aktif.
                    </div>
                  ) : filteredGuru.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      Nama guru tidak ditemukan.
                    </div>
                  ) : (
                    filteredGuru.map((guru) => {
                      const missingDates = getMissingDatesForGuru(guru.username);
                      const isComplete = missingDates.length === 0;
                      const isChecked = selectedNips.includes(guru.username);
                      const singleDetail = singleDayDetailMap[guru.username];

                      return (
                        <div
                          key={guru.username}
                          onClick={() => toggleSelectGuru(guru.username)}
                          className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                            isComplete
                              ? "bg-slate-100/80 border-slate-200/70 opacity-65 cursor-not-allowed"
                              : isChecked
                              ? "bg-indigo-50/90 border-indigo-300 shadow-sm cursor-pointer"
                              : "bg-white border-slate-200/80 hover:border-indigo-200 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {isComplete ? (
                              <UserCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                            ) : isChecked ? (
                              <CheckSquare className="h-4 w-4 text-indigo-600 shrink-0" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-300 shrink-0" />
                            )}
                            <div className="truncate">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {guru.name}
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono">
                                {guru.username}
                              </p>
                            </div>
                          </div>

                          {isComplete ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 shrink-0 ml-2">
                              {dateMode === "single" && singleDetail
                                ? singleDetail.waktu_absen
                                  ? `Sudah: ${singleDetail.jenis_absen} (${singleDetail.waktu_absen})`
                                  : `Sudah: ${singleDetail.jenis_absen}`
                                : `Lengkap (${targetDatesDB.length}/${targetDatesDB.length} Hari)`}
                            </span>
                          ) : (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ml-2 ${
                                isChecked
                                  ? "bg-indigo-600 text-white"
                                  : missingDates.length < targetDatesDB.length
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {dateMode === "single"
                                ? isChecked
                                  ? "Akan Diinput"
                                  : "Belum Absen"
                                : `Kurang ${missingDates.length} Hari`}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* KOLOM KANAN: PARAMETER & PILIHAN TANGGAL */}
              <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-2">
                    Parameter Presensi Massal
                  </h3>

                  {/* Segmented Toggle: 1 Hari vs Beberapa Hari */}
                  <div className="grid grid-cols-2 p-1 bg-slate-200/70 rounded-xl gap-1">
                    <button
                      type="button"
                      onClick={() => setDateMode("single")}
                      className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                        dateMode === "single"
                          ? "bg-white text-indigo-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" /> 1 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateMode("range")}
                      className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                        dateMode === "range"
                          ? "bg-white text-indigo-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      <CalendarRange className="h-3.5 w-3.5" /> Beberapa Hari
                    </button>
                  </div>

                  {dateMode === "single" ? (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tanggal Presensi
                      </label>
                      <div className="relative">
                        <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="date"
                          required
                          value={tanggal}
                          onChange={(e) => setTanggal(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 bg-white p-3 rounded-xl border border-indigo-100">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Dari Tanggal
                          </label>
                          <input
                            type="date"
                            required
                            value={tanggalMulai}
                            onChange={(e) => setTanggalMulai(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Sampai Tanggal
                          </label>
                          <input
                            type="date"
                            required
                            min={tanggalMulai}
                            value={tanggalSelesai}
                            onChange={(e) => setTanggalSelesai(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={skipWeekend}
                            onChange={(e) => setSkipWeekend(e.target.checked)}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          Lewati Sabtu & Minggu
                        </label>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                          {targetDatesDB.length} Hari Aktif
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jenis Kehadiran
                      </label>
                      <select
                        value={jenisAbsen}
                        onChange={(e) => handleJenisChange(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                      >
                        <option value="Hadir">Hadir Reguler</option>
                        <option value="Hadir Acara">Hadir Acara</option>
                        <option value="Izin">Izin</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Dinas Luar">Dinas Luar</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Status
                      </label>
                      <select
                        value={statusAbsen}
                        onChange={(e) => setStatusAbsen(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                      >
                        <option value="Tepat Waktu">Tepat Waktu</option>
                        <option value="Terlambat">Terlambat</option>
                        <option value="Diizinkan">Diizinkan</option>
                      </select>
                    </div>
                  </div>

                  {/* KONDISIONAL JAM: Muncul hanya jika Hadir / Hadir Acara */}
                  {isHadirType ? (
                    <div className="grid grid-cols-2 gap-2.5 animate-in fade-in duration-200">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Jam Masuk
                        </label>
                        <div className="relative">
                          <Clock className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="time"
                            step="1"
                            required
                            value={waktuMasuk}
                            onChange={(e) => setWaktuMasuk(e.target.value)}
                            className="w-full pl-8 pr-2 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Jam Pulang{" "}
                          <span className="text-slate-400 font-normal">(Opsional)</span>
                        </label>
                        <div className="relative">
                          <Clock className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="time"
                            step="1"
                            value={waktuPulang}
                            onChange={(e) => setWaktuPulang(e.target.value)}
                            className="w-full pl-8 pr-2 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-xl flex items-start gap-2.5 animate-in fade-in duration-200">
                      <FileText className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-800 leading-relaxed">
                        Mode <strong>{jenisAbsen}</strong> aktif. Kolom jam masuk & pulang otomatis dikosongkan (<code className="font-mono font-bold">-</code>).
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Keterangan / Alasan Input
                    </label>
                    <input
                      type="text"
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      placeholder={
                        isHadirType
                          ? "Contoh: Kendala jaringan / Lupa absen..."
                          : `Contoh: Surat keterangan ${jenisAbsen.toLowerCase()}...`
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                </div>

                {/* Tombol Simpan Dinamis */}
                <button
                  type="submit"
                  disabled={isBusy || totalRowsToCreate === 0}
                  className="w-full py-3.5 px-5 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white font-bold text-xs rounded-2xl shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {dateMode === "range"
                    ? `Simpan ${totalRowsToCreate} Data (${selectedNips.length} Guru)`
                    : `Simpan Presensi (${selectedNips.length} Guru)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default BulkAbsenModal;