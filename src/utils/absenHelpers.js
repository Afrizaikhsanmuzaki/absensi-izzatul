// ============================================================================
// --- KONFIGURASI LOKASI SEKOLAH (Geofencing) ---
// ============================================================================

export const SCHOOL_LOCATION = {
    latitude: -6.3403,
    longitude: 107.3551,
    radiusAllowedMeters: 25,
  };
  
  // --- KONFIGURASI AKURASI GPS ---
  export const gpsOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0
  };
  
  export function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const p1 = (lat1 * Math.PI) / 180;
    const p2 = (lat2 * Math.PI) / 180;
    const deltaP = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(deltaP / 2) * Math.sin(deltaP / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  
  // ============================================================================
  // --- FUNGSI FORMAT TANGGAL & WAKTU MANUAL (ANTI-CRASH 100%) ---
  // ============================================================================
  export const getTodayDateString = () => {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    return `${d}/${m}/${y}`;
  };
  
  export const getCurrentTimeString = () => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };
  