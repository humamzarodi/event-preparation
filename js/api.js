const Auth = {
  get token() { return localStorage.getItem("tok"); },
  get user() { try { return JSON.parse(localStorage.getItem("usr")); } catch { return null; } },
  save(d) { localStorage.setItem("tok", d.token); localStorage.setItem("usr", JSON.stringify({ nama: d.nama, role: d.role })); },
  logout() { localStorage.removeItem("tok"); localStorage.removeItem("usr"); location.href = "login.html"; }
};

const Api = {
  _n: 0,
  _loading(on) {
    this._n += on ? 1 : -1;
    const l = document.getElementById("loader");
    if (l) l.style.display = this._n > 0 ? "flex" : "none";
  },
  _check() {
    if (!CONFIG.GAS_WEB_APP_URL || CONFIG.GAS_WEB_APP_URL.startsWith("PASTE")) {
      throw new Error("GAS_WEB_APP_URL belum diisi di js/config.js");
    }
  },
  // text/plain => "simple request", tidak memicu preflight CORS
  async post(payload, silent = false) {
    this._check();
    if (!silent) this._loading(true);
    try {
      const res = await fetch(CONFIG.GAS_WEB_APP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...payload, token: Auth.token })
      });
      const json = await res.json();
      if (!json.success) {
        if (json.error === "SESI_BERAKHIR") { Auth.logout(); throw new Error("Sesi berakhir, silakan masuk lagi"); }
        throw new Error(json.error || "Terjadi kesalahan di server");
      }
      return json.data;
    } finally { if (!silent) this._loading(false); }
  },
  get(action, silent = false) { return this.post({ action }, silent); }
};
