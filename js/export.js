/* Ekspor ke Excel (.xlsx) dan PDF. Berjalan di browser; memakai SheetJS, jsPDF, dan jsPDF-AutoTable. */
(function () {
  const p2 = n => String(n).padStart(2, "0");
  const stamp = () => { const d = new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); };
  const printDate = () => { const d = new Date(); return d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear(); };
  const slug = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);

  // scope "all" = semua kegiatan yang tampil (sesuai tab & filter), "one" = kegiatan yang sedang dipilih
  function getData(scope) {
    let list, label;
    if (scope === "one") {
      const e = S.events.find(x => x.event_id === S.sel);
      if (!e) return null;
      list = [e]; label = e.nama_event;
    } else { list = evs(); label = "Semua " + jName() + filterLabel(); }
    if (!list.length) return null;
    const items = list.map(e => {
      const t = tasksOf(e.event_id), c = s => t.filter(x => x.status === s).length;
      return { e, t, total: t.length, selesai: c("Selesai"), sedang: c("Sedang Dikerjakan"), belum: c("Belum Dikerjakan"), na: c("N/A"), persen: pct(t) };
    });
    return { items, label };
  }
  const noData = scope => toast(scope === "one" ? "Pilih satu kegiatan terlebih dahulu" : "Tidak ada kegiatan untuk diekspor pada filter ini", true);
  const fname = (d, scope, ext) => "Progres_" + slug(scope === "one" ? d.items[0].e.nama_event : d.label) + "_" + stamp() + "." + ext;

  function exportXlsx(scope) {
    const d = getData(scope);
    if (!d) return noData(scope);
    if (typeof XLSX === "undefined") return toast("Library Excel belum termuat. Periksa koneksi internet.", true);
    const sum = [["Kode", "Jenis", "Nama Kegiatan", "Tanggal Pelaksanaan", "Lokasi", "PIC Utama", "Total Parameter", "Selesai", "Sedang Dikerjakan", "Belum Dikerjakan", "N/A", "Kesiapan (%)"]];
    const det = [["Kode", "Nama Kegiatan", "Parameter", "Status", "Bobot", "PIC", "Catatan", "Terakhir Diperbarui"]];
    d.items.forEach(i => {
      const e = i.e;
      sum.push([e.kode_kegiatan || "", jenisOf(e), e.nama_event, e.tanggal_pelaksanaan || "", e.lokasi || "", e.pic_utama || "", i.total, i.selesai, i.sedang, i.belum, i.na, i.persen]);
      i.t.forEach(t => det.push([e.kode_kegiatan || "", e.nama_event, t.parameter, t.status, Number(t.bobot) || 1, t.pic || "", t.catatan || "", t.last_updated || ""]));
    });
    const wb = XLSX.utils.book_new(), s1 = XLSX.utils.aoa_to_sheet(sum), s2 = XLSX.utils.aoa_to_sheet(det);
    s1["!cols"] = [8, 11, 55, 18, 20, 20, 14, 9, 17, 16, 6, 13].map(wch => ({ wch }));
    s2["!cols"] = [8, 45, 32, 18, 8, 20, 30, 20].map(wch => ({ wch }));
    s2["!autofilter"] = { ref: "A1:H" + det.length };
    XLSX.utils.book_append_sheet(wb, s1, "Ringkasan");
    XLSX.utils.book_append_sheet(wb, s2, "Parameter");
    XLSX.writeFile(wb, fname(d, scope, "xlsx"));
    toast("File Excel dibuat");
  }

  function exportPdf(scope) {
    const d = getData(scope);
    if (!d) return noData(scope);
    const lib = window.jspdf;
    if (!lib || !lib.jsPDF) return toast("Library PDF belum termuat. Periksa koneksi internet.", true);
    const doc = new lib.jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    if (typeof doc.autoTable !== "function") return toast("Plugin tabel PDF belum termuat. Periksa koneksi internet.", true);
    const pw = doc.internal.pageSize.getWidth(), ph = doc.internal.pageSize.getHeight(), M = 14, NAVY = [15, 41, 74];
    const col = p => p < 40 ? [220, 38, 38] : p < 80 ? [217, 119, 6] : [22, 163, 74];
    const stCol = { "Selesai": [22, 163, 74], "Sedang Dikerjakan": [217, 119, 6], "Belum Dikerjakan": [220, 38, 38], "N/A": [100, 116, 139] };
    const base = { margin: { left: M, right: M }, styles: { fontSize: 8.5, cellPadding: 2 }, headStyles: { fillColor: NAVY }, alternateRowStyles: { fillColor: [244, 246, 250] } };
    let first = true;

    if (scope === "all") {
      doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(...NAVY);
      doc.text("Laporan Progres Persiapan Kegiatan", M, 16);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(80);
      doc.text(d.label + "  |  Dicetak " + printDate(), M, 23);
      doc.autoTable({
        ...base, startY: 28,
        head: [["Kode", "Jenis", "Nama Kegiatan", "Tanggal", "PIC Utama", "Selesai", "Sedang", "Belum", "N/A", "Kesiapan"]],
        body: d.items.map(i => [i.e.kode_kegiatan || "-", jenisOf(i.e), i.e.nama_event, i.e.tanggal_pelaksanaan || "-", i.e.pic_utama || "-", i.selesai, i.sedang, i.belum, i.na, i.persen + "%"]),
        columnStyles: { 2: { cellWidth: 85 }, 9: { fontStyle: "bold" } },
        didParseCell: h => { if (h.section === "body" && h.column.index === 9) h.cell.styles.textColor = col(parseInt(h.cell.raw, 10)); }
      });
      first = false;
    }

    d.items.forEach(i => {
      if (!first) doc.addPage();
      first = false;
      const e = i.e, lines = doc.splitTextToSize(e.nama_event, pw - 2 * M);
      doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...NAVY);
      doc.text(lines, M, 16);
      const y = 16 + lines.length * 6;
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(90);
      doc.text([jenisOf(e), e.tanggal_pelaksanaan, e.lokasi, e.pic_utama && "PIC: " + e.pic_utama].filter(Boolean).join("  |  "), M, y);
      doc.setFont("helvetica", "bold"); doc.setTextColor(...col(i.persen));
      doc.text("Kesiapan " + i.persen + "%  (" + i.selesai + " dari " + (i.total - i.na) + " parameter selesai" + (i.na ? ", " + i.na + " N/A" : "") + ")", M, y + 6);
      doc.autoTable({
        ...base, startY: y + 11,
        head: [["No", "Parameter", "Status", "Bobot", "PIC", "Catatan"]],
        body: i.t.length ? i.t.map((t, k) => [k + 1, t.parameter, t.status, Number(t.bobot) || 1, t.pic || "-", t.catatan || "-"]) : [["", "Belum ada parameter", "", "", "", ""]],
        columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 75 }, 2: { cellWidth: 40 }, 3: { cellWidth: 16 } },
        didParseCell: h => { if (h.section === "body" && h.column.index === 2) { h.cell.styles.textColor = stCol[h.cell.raw] || [0, 0, 0]; h.cell.styles.fontStyle = "bold"; } }
      });
    });

    const n = doc.getNumberOfPages();
    for (let k = 1; k <= n; k++) {
      doc.setPage(k); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(120);
      doc.text("Progres Persiapan Event", M, ph - 8);
      doc.text("Halaman " + k + " / " + n, pw - M, ph - 8, { align: "right" });
    }
    doc.save(fname(d, scope, "pdf"));
    toast("File PDF dibuat");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const menu = $("expMenu"), btn = $("btnExport");
    if (!menu || !btn) return;
    // "Kegiatan terpilih" hanya aktif bila satu kegiatan sedang dipilih
    btn.addEventListener("show.bs.dropdown", () => {
      menu.querySelectorAll('[data-scope="one"]').forEach(x => x.classList.toggle("disabled", S.sel === "ALL"));
    });
    menu.addEventListener("click", e => {
      const b = e.target.closest("[data-exp]");
      if (!b || b.classList.contains("disabled")) return;
      e.preventDefault();
      try { (b.dataset.exp === "xlsx" ? exportXlsx : exportPdf)(b.dataset.scope); }
      catch (err) { console.error(err); toast("Gagal membuat file: " + err.message, true); }
    });
  });

  window.exportXlsx = exportXlsx; window.exportPdf = exportPdf;
})();
