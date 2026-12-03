const CONFIG = {
  // GANTI dengan URL Web App hasil deploy Apps Script (berakhiran /exec)
  GAS_WEB_APP_URL: "https://script.google.com/macros/s/AKfycbwH7kI4-NLoivJsRPOJn87QgWzZxZTTE5yxl1zTDDocW_LOBI1_rP5VWaXeu5sq9v02/exec",

  STATUSES: ["Belum Dikerjakan", "Sedang Dikerjakan", "Selesai", "N/A"],
  // Skor progres per status. null = tidak dihitung dalam persentase (N/A)
  STATUS_SCORE: { "Belum Dikerjakan": 0, "Sedang Dikerjakan": 0.5, "Selesai": 1, "N/A": null },
  STATUS_CLASS: { "Belum Dikerjakan": "st-0", "Sedang Dikerjakan": "st-1", "Selesai": "st-2", "N/A": "st-3" },
  STATUS_COLOR: { "Belum Dikerjakan": "#dc2626", "Sedang Dikerjakan": "#f59e0b", "Selesai": "#16a34a", "N/A": "#94a3b8" },
  // Warna progress bar: <40 merah, 40-79 kuning, >=80 hijau
  COLORS: { low: "#dc2626", mid: "#f59e0b", high: "#16a34a" },

  // Parameter standar kegiatan berjenis Event
  DEFAULT_PARAMS: [
    "KAK", "Subar", "PR", "Hotel", "Car Rental", "Catering", "Ticket", "Undangan", "TR",
    "Google Form Evaluasi Kegiatan", "Narasumber", "Fasilitator", "Co Fasilitator", "Notaker",
    "Daily Admin", "Moderator", "MC", "Operator"
  ],

  // Parameter standar kegiatan berjenis Non-Event
  DEFAULT_PARAMS_NONEVENT: ["KAK", "Subar", "PR", "Undangan", "TR", "Lokasi/Hotel"]
};
