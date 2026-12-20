import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import PwaInstallPrompt from "./components/PwaInstallPrompt.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm font-medium">
          Memuat modul...
        </div>
      }
    >
      <App />
    </Suspense>
    <PwaInstallPrompt />
  </StrictMode>
);