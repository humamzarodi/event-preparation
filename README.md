# Dashboard Progres Persiapan Event

Struktur: `index.html` (landing) · `login.html` · `dashboard.html` · `css/` · `js/` · `assets/` · `backend/Code.gs`

## Setup pertama kali
1. Buat Google Sheet baru → Extensions → Apps Script → tempel isi `backend/Code.gs` → Save.
2. (Disarankan) ganti `SALT` di baris atas dengan teks acak Anda.
3. Pilih fungsi `setup` → Run → beri izin. Sheet `Events`, `Checklist_Progres`, `Users` dibuat otomatis (akun awal: `admin` / `admin123`, segera ganti).
4. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → salin URL `/exec`.
5. Tempel URL itu di `js/config.js` (`GAS_WEB_APP_URL`).
6. Jalankan `index.html` dengan Live Server (VS Code) atau `python -m http.server`.

## Update Code.gs di kemudian hari
Tempel kode baru → Save → Deploy → Manage deployments → pensil → Version: New version → Deploy (URL tetap sama).

## Fungsi perawatan (jalankan dari editor Apps Script)
- `buatUser` — tambah user (admin / editor / viewer)
- `perbaikiIdDuplikat` — perbaiki task_id kembar (akibat copy/drag baris di Sheet)
- `normalisasiStatus` — rapikan penulisan status
- `resetCache` — paksa pengecekan sheet ulang
- `migrasiParameterEvent` / `migrasiParameterNonEvent` — opsional, perbarui parameter kegiatan lama

## Keamanan
Jangan upload folder `backend/` ke repository publik (berisi SALT).
