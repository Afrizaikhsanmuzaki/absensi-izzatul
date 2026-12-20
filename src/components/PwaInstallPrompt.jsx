import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

const DISMISS_KEY = "pwa_install_dismissed_at";
const COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // 3 hari

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // 1. Cek apakah sudah berjalan sebagai aplikasi terinstal (PWA)
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    // 2. Cek apakah user baru saja menutup banner (cooldown 3 hari)
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (dismissedAt && Date.now() - dismissedAt < COOLDOWN_MS) return;
    } catch {
      // Abaikan jika storage dibatasi
    }

    // 3. Deteksi iOS Safari (tidak mendukung beforeinstallprompt)
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);

    if (isIos && isSafari) {
      setShowIosGuide(true);
      setVisible(true);
      return;
    }

    // 4. Tangkap event install bawaan Android / Chrome / Edge
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Abaikan
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 animate-fade-in">
      <div className="relative rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-2xl shadow-emerald-950/15 p-4">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup"
          className="absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3 pr-6">
          <div className="shrink-0 w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30">
            <Smartphone className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
              Pasang Absensi Izzatul Islam di HP
            </h4>

            {showIosGuide ? (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Ketuk ikon{" "}
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <Share className="w-3.5 h-3.5 inline" /> Bagikan
                </span>{" "}
                di bawah browser Safari, lalu pilih{" "}
                <span className="font-semibold">Tambahkan ke Layar Utama</span>.
              </p>
            ) : (
              <>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Akses absen pagi cukup 1 ketukan dari layar utama, lebih cepat tanpa buka browser.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-semibold shadow-sm transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Pasang Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    Nanti saja
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}