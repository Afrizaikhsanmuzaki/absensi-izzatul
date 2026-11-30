import React, { useState, useEffect } from "react";
import {
  Send,
  Sparkles,
  CheckCircle2,
  Star,
} from "lucide-react";
import { supabase } from "../lib/supabase";

// ============================================================================
// --- ENGINE PENGECEK HARI KERJA AKHIR BULAN (SENIN - JUMAT, 0ms DB CALL) ---
// ============================================================================
const isEndOfMonthWorkday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();
  const day = now.getDay(); // 0 = Minggu, 1 = Senin, ..., 5 = Jumat, 6 = Sabtu

  const isWorkday = day >= 1 && day <= 5;
  if (!isWorkday) return false;

  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  return date >= lastDayOfMonth - 4;
};

const getCurrentMonthKey = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
};

const CATEGORIES = [
  "Kecepatan & Performa",
  "Tampilan & Kemudahan",
  "Fitur Presensi Acara",
  "Akurasi GPS",
  "Ide Fitur Baru",
];

const RATING_LABELS = {
  1: "Perlu Banyak Perbaikan",
  2: "Kurang Nyaman",
  3: "Cukup Baik",
  4: "Sangat Membantu",
  5: "Luar Biasa & Cepat!",
};

const FeedbackModal = ({ user, forcePreview = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("Tampilan & Kemudahan");
  const [pesan, setPesan] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const monthKey = getCurrentMonthKey();
  const storageKey = `izzatul_feedback_${monthKey}_${user?.username || "guest"}`;

  useEffect(() => {
    if (!user) return;

    if (forcePreview) {
      setIsOpen(true);
      return;
    }

    const alreadySubmitted = localStorage.getItem(storageKey);
    if (!alreadySubmitted && isEndOfMonthWorkday()) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [user, storageKey, forcePreview]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pesan.trim()) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("kritik_saran").insert([
        {
          nip_guru: user?.username || "-",
          nama_guru: user?.name || "Guru",
          periode_bulan: monthKey,
          rating: rating,
          kategori: selectedCategory,
          pesan: pesan.trim(),
        },
      ]);

      if (error) throw error;

      localStorage.setItem(storageKey, "submitted");
      setIsSubmitted(true);

      setTimeout(() => {
        setIsOpen(false);
      }, 4000);
    } catch (err) {
      console.error("Gagal mengirim feedback:", err.message);
      alert("Maaf, gagal mengirim masukan. Silakan coba beberapa saat lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      {/* Backdrop Terkunci (Tidak bisa ditutup dengan klik area luar) */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity animate-in fade-in duration-300"></div>

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-[2rem] shadow-[0_25px_70px_-15px_rgba(15,23,42,0.45)] border border-slate-100 overflow-hidden animate-in zoom-in-95 fade-in duration-300">
        {isSubmitted ? (
          <div className="p-8 text-center py-12 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-emerald-50 border-2 border-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 font-serif mb-2">
              Jazakumullahu Khairan!
            </h3>
            <p className="text-sm text-slate-500 leading-relaxed max-w-xs mx-auto">
              Kritik dan saran Anda sangat berarti untuk pengembangan Portal Presensi SDIT Izzatul Islam ke depannya.
            </p>
          </div>
        ) : (
          <>
            {/* Header Mewah Tanpa Tombol Close */}
            <div className="relative bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950 p-6 text-white overflow-hidden">
              <div className="absolute -top-10 -right-10 w-36 h-36 bg-indigo-500/20 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl"></div>

              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-300 text-[10px] font-bold uppercase tracking-widest mb-2.5">
                  <Sparkles className="h-3 w-3" /> Evaluasi Akhir Bulan • Wajib Diisi
                </div>
                <h2 className="text-xl font-bold font-serif tracking-wide">
                  Suara Anda Membangun Kami
                </h2>
                <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                  Halo <b>{user?.name?.split(" ")[0] || "Bapak/Ibu"}</b>, silakan isi evaluasi singkat berikut sebelum melanjutkan presensi (Hanya 30 detik saja ko...).
                </p>
              </div>
            </div>

            {/* Form Kritik & Saran */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Rating Bintang Interaktif */}
              <div className="text-center bg-slate-50/80 p-4 rounded-2xl border border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Bagaimana Pengalaman Anda Bulan Ini?
                </p>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 transition-transform hover:scale-110 active:scale-95 focus:outline-none"
                      >
                        <Star
                          className={`h-8 w-8 transition-colors ${
                            active
                              ? "fill-amber-400 text-amber-400 drop-shadow-sm"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs font-bold text-indigo-700 mt-1.5">
                  {RATING_LABELS[hoverRating || rating]}
                </p>
              </div>

              {/* Pilihan Kategori Cepat (Chips) */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">
                  Fokus Masukan
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                        selectedCategory === cat
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Kolom Pesan Wajib Isi */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Kritik, Saran, atau Ide Fitur Baru <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows="3"
                  value={pesan}
                  onChange={(e) => setPesan(e.target.value)}
                  placeholder="Tuliskan pengalaman, kendala, atau usulan fitur yang Anda harapkan..."
                  className="w-full px-4 py-3 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-2xl text-sm resize-none outline-none transition-all"
                ></textarea>
              </div>

              {/* Tombol Kirim Full-Width */}
              <button
                type="submit"
                disabled={isSubmitting || !pesan.trim()}
                className="w-full py-3.5 px-5 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  "Mengirim Masukan..."
                ) : (
                  <>
                    Kirim Masukan & Lanjutkan Presensi <Send className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default FeedbackModal;