import React, { useState, useEffect, useMemo } from "react";
import {
  CalendarDays,
  Plus,
  Trash2,
  Lock,
  Unlock,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  CalendarRange,
} from "lucide-react";
import { supabase } from "../lib/supabase";

// Helper 0ms untuk format YYYY-MM-DD waktu lokal/WIB
export const getTodayIsoWIB = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Format tampilan tanggal singkat (mis. 17 Agu 2027)
const formatIndoDate = (isoStr) => {
  if (!isoStr) return "-";
  const [y, m, d] = isoStr.split("-").map(Number);
  const bulan = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  return `${d} ${bulan[(m || 1) - 1]} ${y}`;
};

// Generate deretan tanggal ISO untuk input rentang (Dari - Sampai)
const expandDateRange = (startIso, endIso) => {
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso || startIso}T00:00:00`);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return [];

  const dates = [];
  const cur = new Date(start);
  let safety = 0;
  while (cur <= end && safety < 60) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, "0");
    const d = String(cur.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
    safety++;
  }
  return dates;
};

const KATEGORI_META = {
  nasional: {
    label: "Nasional",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
  },
  cuti_bersama: {
    label: "Cuti Bersama",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  sekolah: {
    label: "Libur Sekolah",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
};

export const HolidayManagerCard = () => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [holidays, setHolidays] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState("");

  // Form state
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [kategori, setKategori] = useState("nasional");
  const [kunciAbsensi, setKunciAbsensi] = useState(true);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  };

  const fetchHolidays = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("hari_libur")
      .select("*")
      .order("tanggal", { ascending: true });

    if (!error && data) {
      setHolidays(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const filteredHolidays = useMemo(() => {
    return holidays.filter((h) => h.tanggal?.startsWith(String(selectedYear)));
  }, [holidays, selectedYear]);

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    if (!startDate || !keterangan.trim()) return;

    const targetDates = expandDateRange(startDate, endDate || startDate);
    if (targetDates.length === 0) {
      alert("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = targetDates.map((tgl) => ({
        tanggal: tgl,
        keterangan: keterangan.trim(),
        kategori,
        kunci_absensi: kunciAbsensi,
      }));

      const { error } = await supabase
        .from("hari_libur")
        .upsert(payload, { onConflict: "tanggal" });

      if (error) throw error;

      setStartDate("");
      setEndDate("");
      setKeterangan("");
      await fetchHolidays();
      showNotice(`${payload.length} hari libur tersimpan`);
    } catch (err) {
      console.error("Gagal menyimpan hari libur:", err);
      alert("Gagal menyimpan hari libur. Pastikan Anda login sebagai Admin.");
    } finally {
      setIsSaving(false);
    }
  };

  // Impor cepat tanggal merah tetap nasional untuk tahun yang dipilih (0 API eksternal)
  const handleImportFixedNational = async () => {
    const y = selectedYear;
    const fixedPresets = [
      { tanggal: `${y}-01-01`, keterangan: "Tahun Baru Masehi", kategori: "nasional", kunci_absensi: true },
      { tanggal: `${y}-05-01`, keterangan: "Hari Buruh Internasional", kategori: "nasional", kunci_absensi: true },
      { tanggal: `${y}-06-01`, keterangan: "Hari Lahir Pancasila", kategori: "nasional", kunci_absensi: true },
      { tanggal: `${y}-08-17`, keterangan: "Hari Kemerdekaan RI", kategori: "nasional", kunci_absensi: true },
      { tanggal: `${y}-12-25`, keterangan: "Hari Raya Natal", kategori: "nasional", kunci_absensi: true },
    ];

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("hari_libur")
        .upsert(fixedPresets, { onConflict: "tanggal", ignoreDuplicates: true });

      if (error) throw error;
      await fetchHolidays();
      showNotice(`Preset libur tetap ${y} ditambahkan`);
    } catch (err) {
      console.error("Gagal impor preset:", err);
      alert("Gagal mengimpor preset libur nasional.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleLockItem = async (item) => {
    const nextVal = !item.kunci_absensi;
    setHolidays((prev) =>
      prev.map((h) =>
        h.tanggal === item.tanggal ? { ...h, kunci_absensi: nextVal } : h
      )
    );

    const { error } = await supabase
      .from("hari_libur")
      .update({ kunci_absensi: nextVal })
      .eq("tanggal", item.tanggal);

    if (error) {
      // Rollback jika gagal
      setHolidays((prev) =>
        prev.map((h) =>
          h.tanggal === item.tanggal ? { ...h, kunci_absensi: !nextVal } : h
        )
      );
      alert("Gagal memperbarui status kunci tanggal ini.");
    }
  };

  const handleDeleteItem = async (tanggal) => {
    const { error } = await supabase
      .from("hari_libur")
      .delete()
      .eq("tanggal", tanggal);

    if (!error) {
      setHolidays((prev) => prev.filter((h) => h.tanggal !== tanggal));
      showNotice("Tanggal dihapus");
    } else {
      alert("Gagal menghapus tanggal libur.");
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm w-full relative overflow-hidden">
      {/* Header Kartu */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl border bg-rose-50 border-rose-200 text-rose-600 shrink-0">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-rose-500 mb-0.5">
              <CalendarRange className="h-3 w-3" /> Holiday & Red-Date Engine
            </div>
            <h3 className="text-lg font-bold text-slate-800 font-serif">
              Kalender Hari Libur & Tanggal Merah
            </h3>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border bg-slate-50 text-slate-700 border-slate-200">
          {filteredHolidays.length} Hari ({selectedYear})
        </span>
      </div>

      {/* Form Tambah Tanggal Tunggal / Rentang */}
      <form
        onSubmit={handleAddHoliday}
        className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 mb-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Tanggal Mulai *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-rose-500 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Sampai Tanggal (Opsional)
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-rose-500 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Nama Hari Libur / Keterangan *
            </label>
            <input
              type="text"
              placeholder="Contoh: Libur Semester / Idul Fitri"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:ring-2 focus:ring-rose-500 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Kategori
            </label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-rose-500 outline-none"
            >
              <option value="nasional">Nasional</option>
              <option value="cuti_bersama">Cuti Bersama</option>
              <option value="sekolah">Libur Sekolah</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={kunciAbsensi}
              onChange={(e) => setKunciAbsensi(e.target.checked)}
              className="w-4 h-4 rounded accent-rose-600"
            />
            <span className="text-xs font-semibold text-slate-600">
              Kunci presensi guru di tanggal ini
            </span>
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {isSaving ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Simpan Libur
          </button>
        </div>
      </form>

      {/* Toolbar Filter Tahun + Tombol Preset */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {[currentYear, currentYear + 1].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                selectedYear === yr
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {yr}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {notice && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" /> {notice}
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleImportFixedNational}
            className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Isi Preset Tetap {selectedYear}
          </button>
        </div>
      </div>

      {/* Daftar Hari Libur */}
      <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-64 overflow-y-auto">
        {isLoading ? (
          <div className="p-6 text-center text-xs text-slate-400">
            Memuat kalender libur...
          </div>
        ) : filteredHolidays.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            Belum ada hari libur terdaftar untuk tahun {selectedYear}.
          </div>
        ) : (
          filteredHolidays.map((item) => {
            const meta = KATEGORI_META[item.kategori] || KATEGORI_META.nasional;
            return (
              <div
                key={item.tanggal}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-800">
                      {formatIndoDate(item.tanggal)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${meta.badge}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {item.keterangan}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleLockItem(item)}
                    title={
                      item.kunci_absensi
                        ? "Presensi dikunci (klik untuk membuka)"
                        : "Presensi dibuka, bebas Alfa (klik untuk mengunci)"
                    }
                    className={`p-1.5 rounded-lg border transition-colors ${
                      item.kunci_absensi
                        ? "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100"
                        : "bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100"
                    }`}
                  >
                    {item.kunci_absensi ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.tanggal)}
                    title="Hapus tanggal libur"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};