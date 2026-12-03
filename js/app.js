const $ = id => document.getElementById(id);
const S = { events: [], tasks: [], sel: "ALL" };
let barChart, doughChart;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const weight = t => Number(t.bobot) || 1;
const score = t => CONFIG.STATUS_SCORE[t.status] ?? 0;
const pct = tasks => {
  const w = tasks.reduce((a, t) => a + weight(t), 0);
  return w ? Math.round(tasks.reduce((a, t) => a + weight(t) * score(t), 0) / w * 100) : 0;
};
const colorOf = p => p < 40 ? CONFIG.COLORS.low : p < 80 ? CONFIG.COLORS.mid : CONFIG.COLORS.high;
const tasksOf = id => id === "ALL" ? S.tasks : S.tasks.filter(t => t.event_id === id);
const evName = id => (S.events.find(e => e.event_id === id) || {}).nama_event || "-";
const modal = id => bootstrap.Modal.getOrCreateInstance($(id));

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

function render() { renderKpi(); renderCharts(); renderCards(); renderDetail(); }

function renderKpi() {
  const done = S.tasks.filter(t => t.status === "Selesai").length;
  const prog = S.tasks.filter(t => t.status === "Sedang Dikerjakan").length;
  const avg = S.events.length ? Math.round(S.events.reduce((a, e) => a + pct(tasksOf(e.event_id)), 0) / S.events.length) : 0;
  const k = [["Total Event", S.events.length], ["Rata-rata Kesiapan", avg + "%"], ["Parameter Selesai", done], ["Parameter Sedang Dikerjakan", prog]];
  $("kpi").innerHTML = k.map(([l, v]) => `<div class="col-6 col-lg-3"><div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div></div>`).join("");
}

function renderCharts() {
  const labels = S.events.map(e => (e.kode_kegiatan ? e.kode_kegiatan + ". " : "") + String(e.nama_event).slice(0, 28) + "…");
  const vals = S.events.map(e => pct(tasksOf(e.event_id)));
  barChart?.destroy(); doughChart?.destroy();
  barChart = new Chart($("barChart"), {
    type: "bar",
    data: { labels, datasets: [{ data: vals, backgroundColor: vals.map(colorOf), borderRadius: 6 }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { callback: v => v + "%" } } } }
  });
  const counts = CONFIG.STATUSES.map(s => S.tasks.filter(t => t.status === s).length);
  doughChart = new Chart($("doughChart"), {
    type: "doughnut",
    data: { labels: CONFIG.STATUSES, datasets: [{ data: counts, backgroundColor: CONFIG.STATUSES.map(s => CONFIG.STATUS_COLOR[s]) }] },
    options: { maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "bottom" } } }
  });
}

const bar = p => `<div class="progress"><div class="progress-bar" style="width:${p}%;background:${colorOf(p)}"></div></div>`;

function renderCards() {
  const all = `<div class="col-md-6 col-xl-3"><div class="card-box ev-card ${S.sel === "ALL" ? "active" : ""}" data-id="ALL"><span class="code">SEMUA</span><div class="name">Semua Event</div>${bar(pct(S.tasks))}<small class="text-muted">${pct(S.tasks)}% siap</small></div></div>`;
  $("eventCards").innerHTML = all + S.events.map(e => {
    const p = pct(tasksOf(e.event_id));
    return `<div class="col-md-6 col-xl-3"><div class="card-box ev-card ${S.sel === e.event_id ? "active" : ""}" data-id="${esc(e.event_id)}">
      <span class="code">${esc(e.kode_kegiatan || "-")}</span><div class="name">${esc(e.nama_event)}</div>${bar(p)}
      <small class="text-muted">${p}% siap${e.tanggal_pelaksanaan ? " · " + esc(e.tanggal_pelaksanaan) : ""}</small></div></div>`;
  }).join("");
  document.querySelectorAll(".ev-card").forEach(c => c.onclick = () => select(c.dataset.id));
}

function select(id) { S.sel = id; renderCards(); renderDetail(); }

function renderDetail() {
  $("eventSelect").innerHTML = `<option value="ALL">Semua Event</option>` + S.events.map(e => `<option value="${esc(e.event_id)}">${esc((e.kode_kegiatan ? e.kode_kegiatan + ". " : "") + String(e.nama_event).slice(0, 70))}</option>`).join("");
  $("eventSelect").value = S.sel;
  const one = S.sel !== "ALL";
  $("btnEditEvent").style.display = $("btnDelEvent").style.display = one ? "" : "none";
  const list = tasksOf(S.sel), p = pct(list), ev = S.events.find(e => e.event_id === S.sel);
  $("detailHead").innerHTML = `<div class="d-flex justify-content-between"><strong>${one ? esc(ev?.nama_event) : "Semua Event"}</strong><strong style="color:${colorOf(p)}">${p}%</strong></div>${bar(p)}` +
    (one && ev ? `<small class="text-muted">${[ev.tanggal_pelaksanaan, ev.lokasi, ev.pic_utama && "PIC: " + ev.pic_utama].filter(Boolean).map(esc).join(" · ")}</small>` : "");
  document.querySelector("#taskTable thead th:first-child").style.display = one ? "none" : "";
  $("taskBody").innerHTML = list.length ? list.map(t => `<tr>
    <td class="small" style="${one ? "display:none" : ""}">${esc(evName(t.event_id).slice(0, 40))}…</td>
    <td>${esc(t.parameter)}</td>
    <td><select class="form-select form-select-sm status-select ${CONFIG.STATUS_CLASS[t.status]}" onchange="changeStatus('${esc(t.task_id)}',this.value)">${CONFIG.STATUSES.map(s => `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
    <td>${weight(t)}</td><td class="small">${esc(t.target_selesai)}</td><td class="small">${esc(t.catatan)}</td>
    <td class="text-nowrap"><button class="btn btn-sm btn-outline-navy" onclick="openTask('${esc(t.task_id)}')"><i class="bi bi-pencil"></i></button>
    <button class="btn btn-sm btn-outline-danger" onclick="delTask('${esc(t.task_id)}')"><i class="bi bi-trash"></i></button></td></tr>`).join("")
    : `<tr><td colspan="7" class="text-center text-muted py-4">Belum ada parameter.</td></tr>`;
}

async function changeStatus(id, val) {
  const t = S.tasks.find(x => x.task_id === id), old = t.status;
  t.status = val; render();
  try { await Api.post({ action: "updateStatus", task_id: id, status: val }, true); toast("Status tersimpan"); }
  catch (e) { t.status = old; render(); toast("Gagal menyimpan: " + e.message, true); }
}

/* ---------- Event CRUD ---------- */
function openEvent(id) {
  const e = S.events.find(x => x.event_id === id) || {};
  $("eventModalTitle").textContent = id ? "Edit Event" : "Tambah Event Baru";
  $("evId").value = id || "";
  $("evKode").value = e.kode_kegiatan || ""; $("evNama").value = e.nama_event || "";
  $("evTgl").value = e.tanggal_pelaksanaan || ""; $("evLokasi").value = e.lokasi || "";
  $("evPic").value = e.pic_utama || ""; $("evKet").value = e.keterangan || "";
  $("evDefaultWrap").style.display = id ? "none" : "";
  modal("eventModal").show();
}
async function saveEvent() {
  const id = $("evId").value, nama = $("evNama").value.trim();
  if (!nama) return toast("Nama event wajib diisi", true);
  const data = { kode_kegiatan: $("evKode").value.trim(), nama_event: nama, tanggal_pelaksanaan: $("evTgl").value, lokasi: $("evLokasi").value.trim(), pic_utama: $("evPic").value.trim(), keterangan: $("evKet").value.trim() };
  try {
    if (id) await Api.post({ action: "updateEvent", event_id: id, data });
    else await Api.post({ action: "addEvent", data, params: $("evDefault").checked ? CONFIG.DEFAULT_PARAMS : [] });
    modal("eventModal").hide(); toast("Event tersimpan"); load(true);
  } catch (e) { toast(e.message, true); }
}
async function delEvent() {
  if (!confirm("Hapus event ini beserta seluruh parameternya?")) return;
  try { await Api.post({ action: "deleteEvent", event_id: S.sel }); S.sel = "ALL"; toast("Event dihapus"); load(true); }
  catch (e) { toast(e.message, true); }
}

/* ---------- Task CRUD ---------- */
function openTask(id) {
  const t = S.tasks.find(x => x.task_id === id) || {};
  $("taskModalTitle").textContent = id ? "Edit Parameter" : "Tambah Parameter/Checklist";
  $("tkId").value = id || "";
  $("tkEvent").innerHTML = S.events.map(e => `<option value="${esc(e.event_id)}">${esc(String(e.nama_event).slice(0, 80))}</option>`).join("");
  $("tkEvent").value = t.event_id || (S.sel !== "ALL" ? S.sel : S.events[0]?.event_id || "");
  $("tkStatus").innerHTML = CONFIG.STATUSES.map(s => `<option>${s}</option>`).join("");
  $("tkStatus").value = t.status || CONFIG.STATUSES[0];
  $("tkParam").value = t.parameter || ""; $("tkBobot").value = t.bobot || 1;
  $("tkTarget").value = t.target_selesai || ""; $("tkCatatan").value = t.catatan || "";
  modal("taskModal").show();
}
async function saveTask() {
  const id = $("tkId").value, parameter = $("tkParam").value.trim();
  if (!parameter || !$("tkEvent").value) return toast("Event dan parameter wajib diisi", true);
  const data = { event_id: $("tkEvent").value, parameter, status: $("tkStatus").value, bobot: Number($("tkBobot").value) || 1, target_selesai: $("tkTarget").value, catatan: $("tkCatatan").value.trim() };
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
  $("btnRefresh").onclick = () => load();
  $("btnAddEvent").onclick = () => openEvent();
  $("btnEditEvent").onclick = () => openEvent(S.sel);
  $("btnDelEvent").onclick = delEvent;
  $("btnAddTask").onclick = () => S.events.length ? openTask() : toast("Tambah event terlebih dahulu", true);
  $("btnSaveEvent").onclick = saveEvent;
  $("btnSaveTask").onclick = saveTask;
  $("eventSelect").onchange = e => select(e.target.value);
  load();
});
