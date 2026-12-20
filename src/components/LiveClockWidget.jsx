import React, { useState, useEffect } from "react";
import { Calendar, Clock } from "lucide-react";

const LiveClockWidget = ({ compact = false, variant = "vertical" }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    const s = String(date.getSeconds()).padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const formatDate = (date) => {
    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember",
    ];
    return `${days[date.getDay()]}, ${String(date.getDate()).padStart(2, "0")} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  if (compact) {
    return (
      <div className="flex flex-col items-end">
        <span className="text-xl font-bold text-slate-800 tracking-wider font-mono">
          {formatTime(time)}
        </span>
        <span className="text-xs font-medium text-slate-500">
          {formatDate(time)}
        </span>
      </div>
    );
  }

  if (variant === "horizontal") {
    return (
      <div className="flex flex-col md:flex-row items-center justify-between bg-white border border-slate-200/60 p-6 rounded-2xl shadow-sm mb-6 w-full animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="flex items-center gap-4 mb-4 md:mb-0 w-full md:w-auto">
          <div className="bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl flex-shrink-0">
            <Calendar className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">
              Tanggal Hari Ini
            </p>
            <p className="text-base font-bold text-slate-800">
              {formatDate(time)}
            </p>
          </div>
        </div>

        <div className="hidden md:block h-12 w-px bg-slate-200 mx-4"></div>

        <div className="flex items-center gap-4 w-full md:w-auto md:justify-end pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
          <div className="text-left md:text-right flex-1 md:flex-none">
            <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">
              Waktu Server
            </p>
            <div className="flex items-baseline gap-1.5 justify-start md:justify-end">
              <p className="text-2xl font-mono font-bold text-emerald-600 tracking-wider">
                {formatTime(time)}
              </p>
              <span className="text-sm font-bold text-slate-400">WIB</span>
            </div>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl flex-shrink-0">
            <Clock className="h-6 w-6 text-emerald-600" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm mb-6 w-full animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="flex items-center gap-4 mb-4 pb-4 border-b border-slate-100">
        <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl flex-shrink-0">
          <Calendar className="h-5 w-5 text-emerald-600" />
        </div>
        <div className="overflow-hidden">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">
            Tanggal Hari Ini
          </p>
          <p className="text-sm font-bold text-slate-800 truncate">
            {formatDate(time)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl flex-shrink-0">
          <Clock className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">
            Waktu Server
          </p>
          <div className="flex items-baseline gap-1.5">
            <p className="text-xl font-mono font-bold text-emerald-600 tracking-wider">
              {formatTime(time)}
            </p>
            <span className="text-xs font-bold text-slate-400">WIB</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveClockWidget;