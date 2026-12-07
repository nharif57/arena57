/**
 * ARENA57 — Template Cetak Jadwal, Rekap Juara & Sertifikat
 * Aman dari karakter HTML liar, ramah cetak (A4/Landscape), dan tahan tanpa QR eksternal
 */

(function (global) {
  "use strict";

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function openPrintWindow(title, bodyHtml, landscape = true) {
    const win = window.open("", "_blank", "width=1024,height=720");
    if (!win) {
      alert("Jendela cetak diblokir browser. Izinkan pop-up untuk situs ini lalu coba lagi.");
      return null;
    }

    const orientationCss = landscape
      ? "@page { size: A4 landscape; margin: 12mm; }"
      : "@page { size: A4 portrait; margin: 14mm; }";

    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <style>
    ${orientationCss}
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 16px;
    }
    .kop {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 10px;
      margin-bottom: 16px;
    }
    .kop-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .kop img {
      width: 52px;
      height: 52px;
      object-fit: contain;
    }
    .kop h1 {
      margin: 0;
      font-size: 18px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .kop p {
      margin: 2px 0 0;
      font-size: 12px;
      color: #475569;
    }
    .meta-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #f8fafc;
      white-space: nowrap;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 7px 9px;
      text-align: left;
      vertical-align: middle;
    }
    th {
      background: #f1f5f9;
      font-weight: 700;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .footer-note {
      margin-top: 14px;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  ${bodyHtml}
  <div class="no-print" style="margin-top:16px; text-align:right;">
    <button onclick="window.print()" style="padding:8px 16px; font-weight:700; cursor:pointer;">Cetak Halaman</button>
  </div>
</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try { win.print(); } catch (_) {}
    }, 250);
    return win;
  }

  function resolveCaborLabel(caborId, cabors = []) {
    if (!caborId || caborId === "all") return "Semua Cabang Lomba";
    const found = Array.isArray(cabors) ? cabors.find((c) => c.id === caborId) : null;
    return found?.nama || String(caborId).replace(/-/g, " ").toUpperCase();
  }

  function cetakJadwalResmi(matches = [], meta = {}, cabors = []) {
    const namaEvent = meta.namaEvent || "ARENA57 — CLASS MEETING SMPN 57 SURABAYA";
    const labelCabor = resolveCaborLabel(meta.filterCabor, cabors);
    const logoSrc = meta.logoUrl || "./logo-smpn57.jpg";

    const list = Array.isArray(matches) ? matches : [];
    const rowsHtml = list.length
      ? list.map((m, idx) => {
          const isMulti = m.mode === "multi" && Array.isArray(m.regu) && m.regu.length > 0;
          const pesertaText = isMulti
            ? m.regu.map((r) => `${esc(r.nama)} (${esc(r.skor ?? 0)})`).join(", ")
            : `${esc(m.timA || "TBD")} <span style="color:#64748b;padding:0 4px;">vs</span> ${esc(m.timB || "TBD")}`;

          const skorText = isMulti
            ? "Multi-Regu"
            : `${esc(m.skorA ?? 0)} — ${esc(m.skorB ?? 0)}`;

          const statusLabel =
            m.status === "live"
              ? "BERLANGSUNG"
              : m.status === "finished"
              ? "SELESAI"
              : "TERJADWAL";

          return `
            <tr>
              <td class="center">${idx + 1}</td>
              <td>${esc(m.babak || "-")}</td>
              <td class="bold">${pesertaText}</td>
              <td class="center bold">${skorText}</td>
              <td>${esc(m.lokasi || m.lapangan || "-")}</td>
              <td class="center">${statusLabel}</td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="6" class="center" style="padding:18px;color:#64748b;">Belum ada jadwal pertandingan untuk ditampilkan.</td></tr>`;

    const bodyHtml = `
      <div class="kop">
        <div class="kop-left">
          <img src="${esc(logoSrc)}" alt="Logo SMPN 57 Surabaya" onerror="this.style.display='none'" />
          <div>
            <h1>${esc(namaEvent)}</h1>
            <p>Jadwal & Hasil Pertandingan Resmi • Cabang: <strong>${esc(labelCabor)}</strong></p>
          </div>
        </div>
        <div class="meta-badge">Total: ${list.length} Laga</div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="center" style="width:46px;">No</th>
            <th style="width:130px;">Babak</th>
            <th>Pertandingan / Peserta</th>
            <th class="center" style="width:110px;">Skor</th>
            <th style="width:130px;">Lokasi / Lapangan</th>
            <th class="center" style="width:105px;">Status</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="footer-note">
        <span>Dicetak otomatis oleh sistem ARENA57</span>
        <span>${esc(new Date().toLocaleString("id-ID"))}</span>
      </div>
    `;

    return openPrintWindow(`Jadwal — ${labelCabor}`, bodyHtml, true);
  }

  function cetakSertifikatJuara(data = {}) {
    const namaEvent = data.namaEvent || "CLASS MEETING SMP NEGERI 57 SURABAYA";
    const juaraLabel = data.juara || "JUARA 1";
    const namaTim = data.namaTim || "Tim Kelas";
    const namaCabor = data.namaCabor || "Cabang Lomba";
    const tanggal = data.tanggal || new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    const logoSrc = data.logoUrl || "./logo-smpn57.jpg";

    const bodyHtml = `
      <div style="border:6px double #0f172a; padding:28px 36px; text-align:center; background:#fff;">
        <img src="${esc(logoSrc)}" alt="Logo" style="width:68px;height:68px;object-fit:contain;margin-bottom:8px;" onerror="this.style.display='none'" />
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#475569;font-weight:700;">
          Piagam Penghargaan • ${esc(namaEvent)}
        </div>
        <h2 style="font-size:30px;margin:10px 0 6px;color:#0f172a;letter-spacing:1px;">
          ${esc(juaraLabel)}
        </h2>
        <div style="font-size:14px;color:#475569;margin-bottom:10px;">Diberikan kepada:</div>
        <div style="font-size:26px;font-weight:800;color:#0369a1;padding:8px 20px;border-bottom:2px solid #cbd5e1;display:inline-block;margin-bottom:12px;">
          ${esc(namaTim)}
        </div>
        <div style="font-size:15px;color:#1e293b;margin-top:6px;">
          Atas prestasi pada cabang lomba <strong>${esc(namaCabor)}</strong>
        </div>
        <div style="margin-top:26px;font-size:12px;color:#475569;">
          Surabaya, ${esc(tanggal)} • ARENA57
        </div>
      </div>
    `;

    return openPrintWindow(`Sertifikat — ${namaTim}`, bodyHtml, true);
  }

  global.ArenaPrintTemplates = {
    version: "2026.12-upgraded",
    esc,
    cetakJadwalResmi,
    cetakSertifikatJuara
  };
  global.cetakJadwalResmi = cetakJadwalResmi;
  global.cetakSertifikatJuara = cetakSertifikatJuara;
})(typeof globalThis !== "undefined" ? globalThis : window);
