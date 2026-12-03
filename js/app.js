/* Dashboard Progres Persiapan Event */
const $ = id => document.getElementById(id);
const S = { events: [], tasks: [], sel: "ALL", jenis: "ALL", tahun: "ALL", bulan: "ALL" };
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
let barChart, doughChart;

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const weight = t => Number(t.bobot) || 1;
const score = t => CONFIG.STATUS_SCORE[t.status] ?? 0;
const pct = tasks => {
  tasks = tasks.filter(t => CONFIG.STATUS_SCORE[t.status] !== null); // N/A tidak dihitung
  const w = tasks.reduce((a, t) => a + weight(t), 0);
  return w ? Math.round(tasks.reduce((a, t) => a + weight(t) * score(t), 0) / w * 100) : 0;
};
const colorOf = p => p < 40 ? CONFIG.COLORS.low : p < 80 ? CONFIG.COLORS.mid : CONFIG.COLORS.high;
const jenisOf = e => e.jenis || "Event";
// Tanggal pelaksanaan -> {y, m}. Mendukung yyyy-mm-dd dan dd/mm/yyyy; selain itu dianggap "tanpa tanggal"
const ym = e => {
  const s = String(e.tanggal_pelaksanaan || "");
  let m = /^(\d{4})-(\d{1,2})/.exec(s);
  if (m) return +m[2] >= 1 && +m[2] <= 12 ? { y: m[1], m: m[2].padStart(2, "0") } : null;
  m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(s);
  return m && +m[2] >= 1 && +m[2] <= 12 ? { y: m[3], m: m[2].padStart(2, "0") } : null;
};
const passDate = e => {
  if (S.tahun === "ALL" && S.bulan === "ALL") return true;
  const d = ym(e);
  if (S.tahun === "NONE") return !d;
  return !!d && (S.tahun === "ALL" || d.y === S.tahun) && (S.bulan === "ALL" || d.m === S.bulan);
};
const evs = () => S.events.filter(e => (S.jenis === "ALL" || jenisOf(e) === S.jenis) && passDate(e));
function filterLabel() {
  if (S.tahun === "ALL" && S.bulan === "ALL") return "";
  if (S.tahun === "NONE") return " · Tanpa tanggal";
  return " · " + [S.bulan !== "ALL" ? BULAN[+S.bulan - 1] : "", S.tahun !== "ALL" ? S.tahun : ""].filter(Boolean).join(" ");
}
const jName = () => S.jenis === "ALL" ? "Kegiatan" : S.jenis;
const tasksOf = id => {
  if (id !== "ALL") return S.tasks.filter(t => t.event_id === id);
  const ids = new Set(evs().map(e => e.event_id));
  return S.tasks.filter(t => ids.has(t.event_id));
};
const evName = id => (S.events.find(e => e.event_id === id) || {}).nama_event || "-";
const modal = id => bootstrap.Modal.getOrCreateInstance($(id));
const bar = p => `<div class="progress"><div class="progress-bar" style="width:${p}%;background:${colorOf(p)}"></div></div>`;
const statusCls = s => "form-select form-select-sm status-select " + (CONFIG.STATUS_CLASS[s] || "st-unk");
const statusOpts = cur => {
  const list = CONFIG.STATUSES.includes(cur) ? CONFIG.STATUSES : [cur ?? "", ...CONFIG.STATUSES]; // status tak dikenal tetap terlihat
  return list.map(s => `<option value="${esc(s)}" ${s === cur ? "selected" : ""}>${esc(s) || "(kosong)"}</option>`).join("");
};

function toast(msg, err = false) {
  $("toast").classList.toggle("bg-danger", err);
  $("toast").classList.toggle("bg-success", !err);
  $("toastMsg").textContent = msg;
  bootstrap.Toast.getOrCreateInstance($("toast"), { delay: 3000 }).show();
}

async function load(silent = false) {
  try {
    const d = await Api.get("getAll", silent);
    S.events = d.events; S.tasks = d.tasks;
    if (S.sel !== "ALL" && !S.events.some(e => e.event_id === S.sel)) S.sel = "ALL";
    render();
  } catch (e) { toast(e.message, true); }
}

function render() {
  if (S.sel !== "ALL" && !evs().some(e => e.event_id === S.sel)) S.sel = "ALL";
  renderTabs(); renderFilters(); renderKpi(); renderCharts(); renderCards(); renderDetail();
}

function renderFilters() {
  const years = [...new Set(S.events.map(e => ym(e)?.y).filter(Boolean))].sort().reverse();
  const hasNone = S.events.some(e => !ym(e));
  if (S.tahun !== "ALL" && !(S.tahun === "NONE" ? hasNone : years.includes(S.tahun))) S.tahun = "ALL";
  $("fTahun").innerHTML = `<option value="ALL">Semua Tahun</option>` + years.map(y => `<option value="${y}">${y}</option>`).join("") +
    (hasNone ? `<option value="NONE">Tanpa tanggal</option>` : "");
  $("fTahun").value = S.tahun;
  $("fBulan").innerHTML = `<option value="ALL">Semua Bulan</option>` + BULAN.map((n, i) => `<option value="${String(i + 1).padStart(2, "0")}">${n}</option>`).join("");
  $("fBulan").value = S.bulan;
  $("fBulan").disabled = S.tahun === "NONE";
  $("btnResetFilter").style.display = (S.tahun !== "ALL" || S.bulan !== "ALL") ? "" : "none";
}

function renderTabs() {
  document.querySelectorAll("#jenisTabs .nav-link").forEach(b => b.classList.toggle("active", b.dataset.j === S.jenis));
  $("btnAddEvent").textContent = "+ Tambah " + jName() + " Baru";
  $("listTitle").textContent = "Daftar " + jName() + filterLabel();
}
function setTab(j) { S.jenis = j; S.sel = "ALL"; render(); }

function renderKpi() {
  const T = tasksOf("ALL"), E = evs();
  const avg = E.length ? Math.round(E.reduce((a, e) => a + pct(tasksOf(e.event_id)), 0) / E.length) : 0;
  const k = [["Total " + jName(), E.length], ["Rata-rata Kesiapan", avg + "%"],
    ["Parameter Selesai", T.filter(t => t.status === "Selesai").length],
    ["Parameter Sedang Dikerjakan", T.filter(t => t.status === "Sedang Dikerjakan").length]];
  $("kpi").innerHTML = k.map(([l, v]) => `<div class="col-6 col-lg-3"><div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div></div>`).join("");
}

function renderCharts(noAnim) {
  const E = evs();
  const labels = E.map(e => (e.kode_kegiatan ? e.kode_kegiatan + ". " : "") + String(e.nama_event).slice(0, 28) + "…");
  const vals = E.map(e => pct(tasksOf(e.event_id)));
  const T = tasksOf("ALL"), counts = CONFIG.STATUSES.map(s => T.filter(t => t.status === s).length);
  if (!barChart) {
    barChart = new Chart($("barChart"), {
      type: "bar",
      data: { labels, datasets: [{ data: vals, backgroundColor: vals.map(colorOf), borderRadius: 6 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { callback: v => v + "%" } } } }
    });
    doughChart = new Chart($("doughChart"), {
      type: "doughnut",
      data: { labels: CONFIG.STATUSES, datasets: [{ data: counts, backgroundColor: CONFIG.STATUSES.map(s => CONFIG.STATUS_COLOR[s]) }] },
      options: { maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "bottom" } } }
    });
    return;
  }
  const mode = noAnim ? "none" : undefined;
  barChart.data.labels = labels;
  barChart.data.datasets[0].data = vals;
  barChart.data.datasets[0].backgroundColor = vals.map(colorOf);
  barChart.update(mode);
  doughChart.data.datasets[0].data = counts;
  doughChart.update(mode);
}

function cardHtml(id, code, name, p, sub, extra = "") {
  return `<div class="col-md-6 col-xl-3"><div class="card-box ev-card ${S.sel === id ? "active" : ""}" data-id="${esc(id)}">
    <span class="code">${esc(code)}</span>${extra}<div class="name">${esc(name)}</div>${bar(p)}<small class="text-muted">${sub}</small></div></div>`;
}
function renderCards() {
  const pAll = pct(tasksOf("ALL"));
  $("eventCards").innerHTML = cardHtml("ALL", "SEMUA", "Semua " + jName(), pAll, pAll + "% siap") +
    evs().map(e => {
      const p = pct(tasksOf(e.event_id));
      const badge = S.jenis === "ALL" ? `<span class="code ms-1" style="background:${jenisOf(e) === "Event" ? "#0F294A" : "#F97316"}">${esc(jenisOf(e))}</span>` : "";
      return cardHtml(e.event_id, e.kode_kegiatan || "-", e.nama_event, p, p + "% siap" + (e.tanggal_pelaksanaan ? " · " + esc(e.tanggal_pelaksanaan) : ""), badge);
    }).join("");
}

function select(id) { S.sel = id; renderCards(); renderDetail(); }

function renderDetail(skipTable) {
  const one = S.sel !== "ALL", list = tasksOf(S.sel), p = pct(list), ev = S.events.find(e => e.event_id === S.sel);
  $("btnEditEvent").style.display = $("btnDelEvent").style.display = one ? "" : "none";
  $("detailHead").innerHTML = `<div class="d-flex justify-content-between"><strong>${one ? esc(ev?.nama_event) : "Semua " + jName()}</strong><strong style="color:${colorOf(p)}">${p}%</strong></div>${bar(p)}` +
    (one && ev ? `<small class="text-muted">${[ev.tanggal_pelaksanaan, ev.lokasi, ev.pic_utama && "PIC: " + ev.pic_utama].filter(Boolean).map(esc).join(" · ")}</small>` : "");
  if (skipTable) return;
  $("eventSelect").innerHTML = `<option value="ALL">Semua ${jName()}</option>` + evs().map(e =>
    `<option value="${esc(e.event_id)}">${esc((e.kode_kegiatan ? e.kode_kegiatan + ". " : "") + String(e.nama_event).slice(0, 70))}</option>`).join("");
  $("eventSelect").value = S.sel;
  document.querySelector("#taskTable thead th:first-child").style.display = one ? "none" : "";
  $("taskBody").innerHTML = list.length ? list.map(t => `<tr>
    <td class="small" style="${one ? "display:none" : ""}">${esc(String(evName(t.event_id)).slice(0, 40))}…</td>
    <td>${esc(t.parameter)}</td>
    <td><select data-id="${esc(t.task_id)}" class="${statusCls(t.status)}">${statusOpts(t.status)}</select></td>
    <td>${weight(t)}</td><td class="small">${esc(t.pic)}</td><td class="small">${esc(t.catatan)}</td>
    <td class="text-nowrap"><button class="btn btn-sm btn-outline-navy" data-act="edit" data-id="${esc(t.task_id)}"><i class="bi bi-pencil"></i></button>
    <button class="btn btn-sm btn-outline-danger" data-act="del" data-id="${esc(t.task_id)}"><i class="bi bi-trash"></i></button></td></tr>`).join("")
    : `<tr><td colspan="7" class="text-center text-muted py-4">Belum ada parameter.</td></tr>`;
}

/* Ganti status: hanya bagian yang perlu diperbarui, tanpa membangun ulang tabel */
async function changeStatus(id, val) {
  const t = S.tasks.find(x => x.task_id === id);
  if (!t) return;
  const old = t.status, el = document.querySelector(`select[data-id="${CSS.escape(id)}"]`);
  const refresh = () => { renderKpi(); renderCharts(true); renderCards(); renderDetail(true); };
  t.status = val;
  if (el) { el.className = statusCls(val); el.disabled = true; }
  refresh();
  try {
    await Api.post({ action: "updateStatus", task_id: id, status: val }, true);
    toast("Status tersimpan");
  } catch (e) {
    t.status = old;
    if (el) { el.value = old; el.className = statusCls(old); }
    refresh();
    toast("Gagal menyimpan: " + e.message, true);
  } finally { if (el) el.disabled = false; }
}

/* ---------- Event CRUD ---------- */
function updDefaultN() {
  $("evDefaultN").textContent = ($("evJenis").value === "Non-Event" ? CONFIG.DEFAULT_PARAMS_NONEVENT : CONFIG.DEFAULT_PARAMS).length;
}
function openEvent(id) {
  const e = S.events.find(x => x.event_id === id) || {};
  $("eventModalTitle").textContent = id ? "Edit Kegiatan" : "Tambah Kegiatan Baru";
  $("evJenis").value = e.jenis || (S.jenis === "ALL" ? "Event" : S.jenis);
  updDefaultN();
  $("evId").value = id || "";
  $("evKode").value = e.kode_kegiatan || ""; $("evNama").value = e.nama_event || "";
  $("evTgl").value = e.tanggal_pelaksanaan || ""; $("evLokasi").value = e.lokasi || "";
  $("evPic").value = e.pic_utama || ""; $("evKet").value = e.keterangan || "";
  $("evDefaultWrap").style.display = id ? "none" : "";
  modal("eventModal").show();
}
async function saveEvent() {
  const id = $("evId").value, nama = $("evNama").value.trim();
  if (!nama) return toast("Nama kegiatan wajib diisi", true);
  const data = { jenis: $("evJenis").value, kode_kegiatan: $("evKode").value.trim(), nama_event: nama, tanggal_pelaksanaan: $("evTgl").value, lokasi: $("evLokasi").value.trim(), pic_utama: $("evPic").value.trim(), keterangan: $("evKet").value.trim() };
  try {
    if (id) await Api.post({ action: "updateEvent", event_id: id, data });
    else await Api.post({ action: "addEvent", data, params: $("evDefault").checked ? (data.jenis === "Non-Event" ? CONFIG.DEFAULT_PARAMS_NONEVENT : CONFIG.DEFAULT_PARAMS) : [] });
    modal("eventModal").hide(); toast("Data tersimpan");
    if (S.jenis !== "ALL" && S.jenis !== data.jenis) { S.jenis = data.jenis; S.sel = "ALL"; }
    if (!passDate(data)) { S.tahun = "ALL"; S.bulan = "ALL"; } // agar kegiatan yang baru disimpan tetap terlihat
    load(true);
  } catch (e) { toast(e.message, true); }
}
async function delEvent() {
  if (!confirm("Hapus kegiatan ini beserta seluruh parameternya?")) return;
  try { await Api.post({ action: "deleteEvent", event_id: S.sel }); S.sel = "ALL"; toast("Kegiatan dihapus"); load(true); }
  catch (e) { toast(e.message, true); }
}

/* ---------- Parameter CRUD ---------- */
function openTask(id) {
  const t = S.tasks.find(x => x.task_id === id) || {};
  $("taskModalTitle").textContent = id ? "Edit Parameter" : "Tambah Parameter/Checklist";
  $("tkId").value = id || "";
  $("tkEvent").innerHTML = S.events.map(e => `<option value="${esc(e.event_id)}">${esc(String(e.nama_event).slice(0, 80))}</option>`).join("");
  $("tkEvent").value = t.event_id || (S.sel !== "ALL" ? S.sel : evs()[0]?.event_id || "");
  $("tkStatus").innerHTML = CONFIG.STATUSES.map(s => `<option>${s}</option>`).join("");
  $("tkStatus").value = CONFIG.STATUSES.includes(t.status) ? t.status : CONFIG.STATUSES[0];
  $("tkParam").value = t.parameter || ""; $("tkBobot").value = t.bobot || 1;
  $("tkPic").value = t.pic || ""; $("tkCatatan").value = t.catatan || "";
  modal("taskModal").show();
}
async function saveTask() {
  const id = $("tkId").value, parameter = $("tkParam").value.trim();
  if (!parameter || !$("tkEvent").value) return toast("Event dan parameter wajib diisi", true);
  const data = { event_id: $("tkEvent").value, parameter, status: $("tkStatus").value, bobot: Number($("tkBobot").value) || 1, pic: $("tkPic").value.trim(), catatan: $("tkCatatan").value.trim() };
  try {
    await Api.post(id ? { action: "updateTask", task_id: id, data } : { action: "addTask", data });
    modal("taskModal").hide(); toast("Parameter tersimpan"); load(true);
  } catch (e) { toast(e.message, true); }
}
async function delTask(id) {
  if (!confirm("Hapus parameter ini?")) return;
  try { await Api.post({ action: "deleteTask", task_id: id }); toast("Parameter dihapus"); load(true); }
  catch (e) { toast(e.message, true); }
}

document.addEventListener("DOMContentLoaded", () => {
  if (!Auth.token) { location.replace("login.html"); return; }
  $("userName").textContent = (Auth.user?.nama || "") + (Auth.user?.role ? " (" + Auth.user.role + ")" : "");
  $("btnLogout").onclick = () => Auth.logout();
  document.querySelectorAll("#jenisTabs .nav-link").forEach(b => b.onclick = () => setTab(b.dataset.j));
  $("eventCards").onclick = e => { const c = e.target.closest(".ev-card"); if (c) select(c.dataset.id); };
  $("taskBody").onchange = e => { const s = e.target.closest("select[data-id]"); if (s) changeStatus(s.dataset.id, s.value); };
  $("taskBody").onclick = e => { const b = e.target.closest("button[data-act]"); if (b) (b.dataset.act === "edit" ? openTask : delTask)(b.dataset.id); };
  $("btnRefresh").onclick = () => load();
  $("btnAddEvent").onclick = () => openEvent();
  $("btnEditEvent").onclick = () => openEvent(S.sel);
  $("btnDelEvent").onclick = delEvent;
  $("btnAddTask").onclick = () => S.events.length ? openTask() : toast("Tambah kegiatan terlebih dahulu", true);
  $("btnSaveEvent").onclick = saveEvent;
  $("btnSaveTask").onclick = saveTask;
  $("evJenis").onchange = updDefaultN;
  $("fTahun").onchange = e => { S.tahun = e.target.value; S.sel = "ALL"; render(); };
  $("fBulan").onchange = e => { S.bulan = e.target.value; S.sel = "ALL"; render(); };
  $("btnResetFilter").onclick = () => { S.tahun = "ALL"; S.bulan = "ALL"; S.sel = "ALL"; render(); };
  $("eventSelect").onchange = e => select(e.target.value);
  load();
});
