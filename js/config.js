const CONFIG = {
  // GANTI dengan URL Web App hasil deploy Apps Script (berakhiran /exec)
  GAS_WEB_APP_URL: "https://script.google.com/macros/s/AKfycbwH7kI4-NLoivJsRPOJn87QgWzZxZTTE5yxl1zTDDocW_LOBI1_rP5VWaXeu5sq9v02/exec",

  STATUSES: ["Belum Dikerjakan", "Sedang Dikerjakan", "Selesai"],
  // Skor progres per status (Sedang = 50%)
  STATUS_SCORE: { "Belum Dikerjakan": 0, "Sedang Dikerjakan": 0.5, "Selesai": 1 },
  // Kelas select inline & warna chart
  STATUS_CLASS: { "Belum Dikerjakan": "st-0", "Sedang Dikerjakan": "st-1", "Selesai": "st-2" },
  STATUS_COLOR: { "Belum Dikerjakan": "#dc2626", "Sedang Dikerjakan": "#f59e0b", "Selesai": "#16a34a" },
  // Warna progress bar: <40 merah, 40-79 kuning, >=80 hijau
  COLORS: { low: "#dc2626", mid: "#f59e0b", high: "#16a34a" },

  DEFAULT_PARAMS: [
    "Penyiapan KAK / TOR & Concept Note",
    "Penyusunan & Persetujuan Budget (RAB)",
    "Pengurusan Travel Request (Perjalanan Dinas)",
    "Purchase Order (PO) Venue & Konsumsi",
    "Pengiriman Undangan & Konfirmasi Peserta",
    "Penyiapan Materi, Modul & Skenario Simulasi",
    "Kesiapan Logistik, Perangkat & Dokumentasi"
  ]
};
