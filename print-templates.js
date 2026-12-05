/**
 * print-templates.js
 * Modul Cetak Dokumen Resmi (Jadwal 3 Tema) & Sertifikat Juara (Bawaan / Canva Mail Merge) - ARENA57
 */

const PRINT_THEME_COLORS = {
  cyan: "#0891b2",
  emerald: "#059669",
  amber: "#d97706",
  rose: "#e11d48",
  violet: "#7c3aed"
};

function getEventMeta() {
  const cfg = typeof eventConfig !== "undefined" ? eventConfig : {};
  return {
    namaEvent: cfg.namaEvent || "CLASS MEETING SMPN 57 SURABAYA",
    subjudul: cfg.subjudul || "Jadwal & Hasil Resmi Pertandingan",
    logoUrl: cfg.logoUrl || "logo-smpn57.png",
    warna: PRINT_THEME_COLORS[cfg.warnaAksen] || "#0891b2"
  };
}

// ============================================================================
// 1. TEMPLATE CETAK JADWAL & HASIL PERTANDINGAN (3 TEMA + QR CODE + LOGO)
// ============================================================================
function cetakJadwalResmi(opsi = {}) {
  const tema = opsi.tema || document.getElementById("pilih-tema-cetak")?.value || "klasik";
  const filterCabor = opsi.cabor || document.getElementById("filter-cabor-jadwal")?.value || "all";
  const filterTanggal = opsi.tanggal || document.getElementById("filter-tgl-cetak")?.value || "all";

  let matches = (typeof daftarMatch !== "undefined" ? daftarMatch : [])
    .filter(m => filterCabor === "all" || m.caborId === filterCabor);

  if (filterTanggal !== "all" && filterTanggal !== "") {
    matches = matches.filter(m => m.tanggal === filterTanggal);
  }

  if (matches.length === 0) {
    return alert("Belum ada jadwal pertandingan yang sesuai dengan filter untuk dicetak.");
  }

  const meta = getEventMeta();
  const judulCabor = filterCabor === "all" ? "SEMUA CABANG LOMBA" : filterCabor.toUpperCase();
  const labelTanggal = filterTanggal === "all" || !filterTanggal ? "Semua Tanggal" : filterTanggal;

  const totalLaga = matches.length;
  const selesaiLaga = matches.filter(m => m.status === "finished").length;
  const akanLaga = totalLaga - selesaiLaga;

  const grupBabak = {};
  matches.forEach(m => {
    const babak = m.babak || "Pertandingan";
    if (!grupBabak[babak]) grupBabak[babak] = [];
    grupBabak[babak].push(m);
  });

  let htmlTabel = "";
  let noUrut = 1;
  for (const [babak, list] of Object.entries(grupBabak)) {
    htmlTabel += `<tr class="babak-header"><td colspan="7">BABAK: ${babak.toUpperCase()}</td></tr>`;
    list.forEach(m => {
      const waktu = [m.tanggal || "-", m.jam ? `${m.jam} WIB` : ""].filter(Boolean).join(" • ");
      const isFinished = m.status === "finished";
      const isLive = m.status === "live";
      const skor = isFinished
        ? `<strong>${m.skorA ?? 0} - ${m.skorB ?? 0}</strong>`
        : (isLive ? `<span class="badge-live">LIVE: ${m.skorA ?? 0}-${m.skorB ?? 0}</span>` : "___ - ___");

      const menangA = isFinished && (m.pemenang === m.timA || Number(m.skorA) > Number(m.skorB));
      const menangB = isFinished && (m.pemenang === m.timB || Number(m.skorB) > Number(m.skorA));

      htmlTabel += `
        <tr>
          <td class="center">${noUrut++}</td>
          <td class="center">${waktu}</td>
          <td>${m.lokasi || "Lapangan Utama"}</td>
          <td class="${menangA ? 'winner' : 'bold'}">${menangA ? '👑 ' : ''}${m.timA || "TBD"}</td>
          <td class="center vs">VS</td>
          <td class="${menangB ? 'winner' : 'bold'}">${menangB ? '👑 ' : ''}${m.timB || "TBD"}</td>
          <td class="center">${skor}</td>
        </tr>
      `;
    });
  }

  const isSporty = tema === "sporty";
  const isRingkas = tema === "ringkas";
  const accent = isSporty ? meta.warna : "#0f172a";
  const fontSize = isRingkas ? "9.5px" : "11px";
  const cellPad = isRingkas ? "4px 6px" : "6px 8px";
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=${encodeURIComponent("https://arena57.vercel.app")}`;

  const win = window.open("", "_blank");
  win.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>Jadwal Resmi - ${meta.namaEvent}</title>
      <style>
        @page { size: A4 portrait; margin: ${isRingkas ? "10mm" : "14mm"}; }
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; font-size: ${fontSize}; }
        .kop { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px ${isSporty ? 'solid' : 'double'} ${accent}; padding-bottom: 10px; margin-bottom: 12px; }
        .kop-left { display: flex; align-items: center; gap: 12px; }
        .kop-logo { width: 48px; height: 48px; object-fit: contain; }
        .kop-text h1 { margin: 0; font-size: ${isRingkas ? "16px" : "18px"}; text-transform: uppercase; color: ${accent}; }
        .kop-text p { margin: 2px 0 0; font-size: 10.5px; color: #475569; }
        .badge-cabor { background: ${accent}; color: #fff; padding: 6px 12px; border-radius: 6px; font-weight: bold; font-size: 10.5px; text-align: right; }
        .stats { display: flex; gap: 14px; margin-bottom: 10px; font-size: 10px; color: #475569; background: #f8fafc; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0; }
        
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #cbd5e1; padding: ${cellPad}; text-align: left; }
        th { background-color: ${accent}; color: #fff; font-size: 9.5px; text-transform: uppercase; text-align: center; }
        tr:nth-child(even) { background-color: #f8fafc; }
        .babak-header td { background-color: ${isSporty ? accent + "18" : "#e2e8f0"}; color: #0f172a; font-weight: bold; font-size: 10px; }
        .center { text-align: center; }
        .bold { font-weight: 600; }
        .winner { font-weight: 700; color: #0f172a; background-color: #fef3c7 !important; }
        .vs { color: #64748b; font-weight: bold; font-size: 9px; }
        .badge-live { color: #e11d48; font-weight: bold; }

        .bottom-area { margin-top: 18px; display: flex; justify-content: space-between; align-items: flex-end; page-break-inside: avoid; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
        .qr-box { display: flex; align-items: center; gap: 10px; max-width: 60%; }
        .qr-box img { width: 64px; height: 64px; border: 1px solid #cbd5e1; padding: 2px; border-radius: 4px; }
        .ttd-box { width: 200px; text-align: center; }
        .ttd-space { height: 48px; }
      </style>
    </head>
    <body>
      <div class="kop">
        <div class="kop-left">
          <img src="${meta.logoUrl}" class="kop-logo" onerror="this.style.display='none'" alt="Logo">
          <div class="kop-text">
            <h1>${meta.namaEvent}</h1>
            <p>${meta.subjudul} • SMP Negeri 57 Surabaya</p>
          </div>
        </div>
        <div class="badge-cabor">
          <div>${judulCabor}</div>
          <div style="font-weight:normal; font-size:9px; opacity:0.9;">${labelTanggal}</div>
        </div>
      </div>

      <div class="stats">
        <span>📋 Total Laga: <strong>${totalLaga}</strong></span>
        <span>✅ Selesai: <strong>${selesaiLaga}</strong></span>
        <span>🕒 Akan Datang: <strong>${akanLaga}</strong></span>
      </div>

      <table>
        <thead>
          <tr>
            <th width="5%">No</th>
            <th width="18%">Tanggal & Jam</th>
            <th width="16%">Lokasi</th>
            <th width="22%">Tim / Peserta A</th>
            <th width="5%">VS</th>
            <th width="22%">Tim / Peserta B</th>
            <th width="12%">Skor</th>
          </tr>
        </thead>
        <tbody>${htmlTabel}</tbody>
      </table>

      <div class="bottom-area">
        <div class="qr-box">
          <img src="${qrUrl}" alt="QR Live Score">
          <div style="font-size:9.5px; color:#475569; line-height:1.4;">
            <strong>Pantau Live Score Resmi:</strong><br>
            Scan QR Code di samping atau buka <strong>arena57.vercel.app</strong>.<br>
            Peserta harap hadir 10 menit sebelum jadwal dimulai.
          </div>
        </div>
        <div class="ttd-box">
          <div>Surabaya, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</div>
          <div>Koordinator Pertandingan</div>
          <div class="ttd-space"></div>
          <div style="border-top: 1px solid #0f172a; padding-top: 3px;"><strong>( ........................................ )</strong></div>
        </div>
      </div>

      <script>window.onload = function() { setTimeout(() => window.print(), 300); };</script>
    </body>
    </html>
  `);
  win.document.close();
}

// ============================================================================
// 2. TEMPLATE SERTIFIKAT JUARA (A4 LANDSCAPE - BAWAAN & CANVA MAIL MERGE)
// ============================================================================
function cetakSertifikatJuara(daftarPenerima, opsi = {}) {
  const list = Array.isArray(daftarPenerima) ? daftarPenerima : [daftarPenerima];
  if (list.length === 0) return alert("Data penerima sertifikat kosong.");

  const meta = getEventMeta();
  const tglDefault = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  // Opsi global sertifikat (bisa di-override per penerima)
  const tampilkanKop = opsi.tampilkanKop !== false; // default true
  const modeCanva = Boolean(opsi.canvaBgUrl); // jika ada URL/Base64 gambar Canva
  const canvaBgUrl = opsi.canvaBgUrl || "";
  const kotaTerbit = opsi.kota || "Surabaya";
  const tanggalTerbit = opsi.tanggal || tglDefault;
  const kepalaSekolah = opsi.kepalaSekolah || "Hermin Purwanti, S.Pd.";
  const ketuaPanitia = opsi.ketuaPanitia || "( ........................................ )";

  const pagesHtml = list.map((p, idx) => {
    const nomorSurat = p.nomor || opsi.nomor || `421.3/0${idx + 1}/436.7.1.P57/${new Date().getFullYear()}`;

    if (modeCanva) {
      // MODE CANVA MAIL MERGE (Teks menempel di atas gambar desain Canva A4 Landscape)
      return `
        <div class="cert-page canva-mode" style="background-image: url('${canvaBgUrl}');">
          <div class="canva-overlay">
            ${nomorSurat ? `<div class="canva-nomor">No: ${nomorSurat}</div>` : ""}
            <div class="canva-name">${p.nama || "NAMA PESERTA / TIM"}</div>
            <div class="canva-desc">
              Atas prestasi dan partisipasi aktifnya sebagai
              <div class="cert-rank">${p.peringkat || "JUARA 1"}</div>
              dalam cabang lomba <strong>${p.cabor || "Cabang Lomba"}</strong> pada kegiatan <strong>${meta.namaEvent}</strong>.
            </div>
            <div class="canva-date">${kotaTerbit}, ${p.tanggal || tanggalTerbit}</div>
          </div>
        </div>
      `;
    }

    // MODE TEMPLATE BAWAAN RESMI
    return `
      <div class="cert-page">
        <div class="cert-border-outer">
          <div class="cert-border-inner">
            ${tampilkanKop ? `
              <div class="cert-header">
                <img src="${meta.logoUrl}" class="cert-logo" onerror="this.style.display='none'" alt="Logo">
                <div class="cert-school">PEMERINTAH KOTA SURABAYA • DINAS PENDIDIKAN</div>
                <div class="cert-school-name">SMP NEGERI 57 SURABAYA</div>
              </div>
            ` : `<div style="height:12px;"></div>`}

            <div>
              <div class="cert-title">SERTIFIKAT PENGHARGAAN</div>
              ${nomorSurat ? `<div class="cert-nomor">Nomor: ${nomorSurat}</div>` : ""}
              <div class="cert-subtitle">Diberikan dengan bangga kepada:</div>
            </div>

            <div>
              <div class="cert-name">${p.nama || "NAMA PESERTA / TIM"}</div>
              <div class="cert-line"></div>
            </div>

            <div class="cert-desc">
              Atas prestasi dan partisipasi aktifnya sebagai
              <div class="cert-rank">${p.peringkat || "JUARA 1"}</div>
              dalam cabang lomba <strong>${p.cabor || "Cabang Lomba"}</strong> pada kegiatan
              <strong>${meta.namaEvent}</strong>.
            </div>

            <div class="cert-footer">
              <div class="cert-sign">
                <div>Mengetahui,</div>
                <div>Kepala SMP Negeri 57 Surabaya</div>
                <div class="sign-space"></div>
                <div class="sign-name">${kepalaSekolah}</div>
              </div>
              <div class="cert-seal">🏆</div>
              <div class="cert-sign">
                <div>${kotaTerbit}, ${p.tanggal || tanggalTerbit}</div>
                <div>Ketua Panitia Pelaksana</div>
                <div class="sign-space"></div>
                <div class="sign-name">${ketuaPanitia}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  const win = window.open("", "_blank");
  win.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>Sertifikat - ${meta.namaEvent}</title>
      <style>
        @page { size: A4 landscape; margin: 0; }
        body { margin: 0; padding: 0; font-family: 'Georgia', serif; background: #fff; color: #0f172a; }
        .cert-page { width: 297mm; height: 210mm; padding: 12mm; box-sizing: border-box; page-break-after: always; display: flex; position: relative; }
        .cert-page:last-child { page-break-after: auto; }
        .cert-border-outer { flex: 1; border: 6px solid #0f172a; padding: 4px; display: flex; }
        .cert-border-inner { flex: 1; border: 2px solid #d97706; padding: 16px 36px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; background: radial-gradient(circle at center, #ffffff 60%, #fefce8 100%); }
        
        .cert-logo { height: 52px; object-fit: contain; margin-bottom: 4px; }
        .cert-school { font-family: 'Segoe UI', sans-serif; font-size: 10px; letter-spacing: 2px; color: #475569; font-weight: 600; }
        .cert-school-name { font-family: 'Segoe UI', sans-serif; font-size: 13px; letter-spacing: 1.5px; color: #0f172a; font-weight: 800; }
        
        .cert-title { font-size: 31px; font-weight: bold; letter-spacing: 4px; color: #0f172a; margin-top: 4px; }
        .cert-nomor { font-family: 'Segoe UI', sans-serif; font-size: 11px; color: #475569; margin: 2px 0 6px; font-weight: 600; }
        .cert-subtitle { font-family: 'Segoe UI', sans-serif; font-size: 13px; color: #475569; font-style: italic; }
        
        .cert-name { font-size: 30px; font-weight: bold; color: #b45309; text-transform: uppercase; letter-spacing: 1px; }
        .cert-line { width: 420px; height: 2px; background: linear-gradient(90deg, transparent, #0f172a, transparent); margin: 4px auto 0; }
        
        .cert-desc { font-family: 'Segoe UI', sans-serif; font-size: 13.5px; line-height: 1.6; color: #334155; max-width: 82%; }
        .cert-rank { display: inline-block; margin: 6px 0; padding: 4px 18px; background: #0f172a; color: #fbbf24; font-weight: bold; font-size: 16px; letter-spacing: 2px; border-radius: 4px; }
        
        .cert-footer { width: 100%; display: flex; justify-content: space-between; align-items: flex-end; margin-top: 6px; font-family: 'Segoe UI', sans-serif; font-size: 12px; }
        .cert-sign { width: 240px; text-align: center; }
        .sign-space { height: 50px; }
        .sign-name { font-weight: bold; border-top: 1px solid #0f172a; padding-top: 4px; }
        .cert-seal { font-size: 38px; opacity: 0.85; padding-bottom: 10px; }

        /* Styling Khusus Mode Canva Mail Merge */
        .canva-mode { padding: 0; background-size: cover; background-position: center; background-repeat: no-repeat; }
        .canva-overlay { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 20mm; box-sizing: border-box; }
        .canva-nomor { font-family: 'Segoe UI', sans-serif; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 14px; }
        .canva-name { font-size: 34px; font-weight: bold; color: #0f172a; text-transform: uppercase; margin-bottom: 10px; }
        .canva-desc { font-family: 'Segoe UI', sans-serif; font-size: 14px; color: #1e293b; max-width: 75%; line-height: 1.6; }
        .canva-date { font-family: 'Segoe UI', sans-serif; font-size: 12px; font-weight: 600; color: #334155; margin-top: 24px; }
      </style>
    </head>
    <body>
      ${pagesHtml}
      <script>window.onload = function() { setTimeout(() => window.print(), 350); };</script>
    </body>
    </html>
  `);
  win.document.close();
}
