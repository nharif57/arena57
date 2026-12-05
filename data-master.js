<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>ARENA57 — Live Event Hub</title>

  <link rel="manifest" href="manifest.json" />
  <meta name="theme-color" content="#0B0F19" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black" />
  <link rel="apple-touch-icon" href="logo-smpn57.png" />

  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

  <!-- Firebase SDK v10 Compat -->
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>

  <style>
    :root {
      --accent: #22d3ee;
      --accent-soft: rgba(34, 211, 238, 0.14);
      --accent-border: rgba(34, 211, 238, 0.4);
      --accent-contrast: #083344;
    }

    body {
      font-family: 'Inter', sans-serif;
      background-color: #0B0F19;
      color: #F8FAFC;
    }
    .font-sport {
      font-family: 'Chakra Petch', sans-serif;
    }
    .tabular-nums {
      font-variant-numeric: tabular-nums;
    }
    .no-scrollbar::-webkit-scrollbar {
      display: none;
    }
    .no-scrollbar {
      -ms-overflow-style: none;
      scrollbar-width: none;
    }

    .bg-accent {
      background-color: var(--accent);
      color: var(--accent-contrast);
    }
    .bg-accent-soft {
      background-color: var(--accent-soft);
    }
    .text-accent {
      color: var(--accent);
    }
    .border-accent {
      border-color: var(--accent-border);
    }

    .ticker-wrap {
      overflow: hidden;
      white-space: nowrap;
    }
    .ticker-move {
      display: inline-block;
      padding-left: 100%;
      animation: ticker-scroll 26s linear infinite;
    }
    .ticker-wrap:hover .ticker-move {
      animation-play-state: paused;
    }
    @keyframes ticker-scroll {
      0% { transform: translateX(0); }
      100% { transform: translateX(-100%); }
    }

    body.ifp-mode .hide-on-ifp {
      display: none !important;
    }
    body.ifp-mode .score-big {
      font-size: clamp(2.4rem, 4.5vw, 4.2rem);
    }
  </style>
</head>
<body class="min-h-screen flex flex-col">

  <!-- SPANDUK PENGUMUMAN DARURAT -->
  <div id="urgent-banner" class="hidden bg-rose-600/95 text-white border-b border-rose-400/50 py-2 px-4 text-xs sm:text-sm font-semibold">
    <div class="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
      <span>🚨</span>
      <span id="urgent-text"></span>
    </div>
  </div>

  <!-- RUNNING TEXT PENGUMUMAN -->
  <div id="running-text-bar" class="hidden bg-accent-soft border-b border-accent py-1.5 px-3 text-xs sm:text-sm font-medium text-accent">
    <div class="max-w-7xl mx-auto flex items-center gap-2">
      <span class="shrink-0 px-2 py-0.5 rounded bg-accent font-sport font-bold text-[10px] tracking-wider uppercase">INFO</span>
      <div class="ticker-wrap flex-1">
        <span id="running-text-content" class="ticker-move"></span>
      </div>
    </div>
  </div>

  <!-- HEADER UTAMA DINAMIS -->
  <header class="sticky top-0 z-40 bg-[#0B0F19]/92 backdrop-blur border-b border-slate-800">
    <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <img id="event-logo" src="logo-smpn57.png" onerror="this.style.display='none'" alt="Logo Event" class="w-10 h-10 sm:w-11 sm:h-11 object-contain rounded-xl bg-white/5 p-1 shrink-0" />
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h1 id="event-title" class="font-sport text-xl sm:text-2xl font-bold tracking-wider text-white truncate">
              MEMUAT EVENT...
            </h1>
            <span class="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> LIVE
            </span>
          </div>
          <p id="event-subtitle" class="text-xs text-slate-400 truncate">Menghubungkan ke server jadwal...</p>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <span id="jam-live" class="hidden md:inline-block font-sport text-sm text-amber-400 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 tabular-nums">00:00:00 WIB</span>
        <button type="button" onclick="toggleModeIFP()" id="btn-ifp" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-accent border border-slate-700 transition">
          📺 Mode IFP
        </button>
        <a href="admin.html" class="hide-on-ifp px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent hover:opacity-90 transition">
          🔐 Admin / Wasit
        </a>
      </div>
    </div>

    <!-- BAR COUNTDOWN JIKA WAKTU MULAI DISET -->
    <div id="countdown-bar" class="hidden bg-amber-500/10 border-t border-amber-500/25 px-4 py-1.5 text-center text-xs text-amber-200">
      ⏳ Kick-off event dimulai dalam <strong id="countdown-teks" class="font-sport text-amber-400 tabular-nums">00j 00m 00d</strong>
    </div>

    <!-- BAR KONTROL AUTO-SLIDE IFP -->
    <div id="ifp-autoslide-bar" class="hidden bg-slate-900/95 border-t border-slate-800 px-4 py-2">
      <div class="max-w-7xl mx-auto flex items-center justify-between text-xs">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold">AUTO-SLIDE IFP</span>
          <span id="ifp-slide-label" class="font-semibold text-white">🔴 Laga LIVE</span>
          <span class="text-slate-400">• Berganti dalam <strong id="ifp-slide-timer" class="text-amber-400 tabular-nums">12</strong> dtk</span>
        </div>
        <button type="button" id="btn-toggle-autoslide" onclick="togglePauseAutoSlide()" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700">
          ⏸ Jeda
        </button>
      </div>
    </div>

    <!-- NAVIGASI DAFTAR LOMBA DINAMIS -->
    <div class="hide-on-ifp max-w-7xl mx-auto px-4 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar" id="cabor-tabs"></div>
  </header>

  <!-- KONTEN UTAMA -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-6">

    <!-- Status Koneksi / Info Template -->
    <div id="status-banner" class="hidden text-xs px-4 py-2.5 rounded-xl border"></div>

    <!-- BARIS KONTROL: 3 TAB JADWAL + LACAK PESERTA -->
    <section class="hide-on-ifp bg-slate-900/75 border border-slate-800 rounded-2xl p-3 sm:p-4 space-y-3">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full lg:w-auto">
          <button type="button" onclick="setTabJadwal('live')" id="tab-btn-live" class="jadwal-tab px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition">
            <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            <span>Sedang Main</span>
            <span id="count-live" class="px-1.5 py-0.5 text-[10px] rounded-full bg-slate-800 text-slate-300 tabular-nums">0</span>
          </button>
          <button type="button" onclick="setTabJadwal('upcoming')" id="tab-btn-upcoming" class="jadwal-tab px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition">
            <span>🕒 Akan Datang</span>
            <span id="count-upcoming" class="px-1.5 py-0.5 text-[10px] rounded-full bg-slate-800 text-slate-300 tabular-nums">0</span>
          </button>
          <button type="button" onclick="setTabJadwal('finished')" id="tab-btn-finished" class="jadwal-tab px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition">
            <span>✅ Selesai</span>
            <span id="count-finished" class="px-1.5 py-0.5 text-[10px] rounded-full bg-slate-800 text-slate-300 tabular-nums">0</span>
          </button>
        </div>

        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <div class="relative flex-1 sm:w-52">
            <select id="select-peserta" onchange="pilihLacakPeserta(this.value)" aria-label="Lacak Peserta" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-400">
              <option value="">🔍 Lacak Peserta / Kelas...</option>
            </select>
          </div>
          <input id="input-cari" oninput="ubahKataKunci(this.value)" type="search" placeholder="Cari tim, babak, atau lokasi..." class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 sm:w-52" />
          <button type="button" id="btn-reset-filter" onclick="resetSemuaFilter()" class="hidden px-3 py-2 rounded-xl text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25">
            ✕ Reset
          </button>
        </div>
      </div>

      <div id="info-filter-aktif" class="hidden flex items-center justify-between text-xs bg-accent-soft border border-accent rounded-xl px-3 py-2 text-accent">
        <span id="teks-filter-aktif"></span>
        <button type="button" onclick="resetSemuaFilter()" class="underline font-bold">Tampilkan Semua</button>
      </div>
    </section>

    <!-- SECTION LIVE SCORE & JADWAL -->
    <section id="section-live">
      <div class="flex items-center justify-between mb-3">
        <h2 id="judul-seksi-jadwal" class="font-sport text-lg sm:text-xl font-bold tracking-wide text-white">
          🔴 PERTANDINGAN SEDANG BERLANGSUNG
        </h2>
        <span id="info-cabor-aktif" class="text-xs text-accent font-semibold">Semua Lomba</span>
      </div>

      <div id="live-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
    </section>

    <!-- SECTION KLASEMEN PESERTA DINAMIS -->
    <section id="section-klasemen" class="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 class="font-sport text-lg sm:text-xl font-bold text-amber-400">🏆 KLASEMEN SEMENTARA</h2>
          <p id="subjudul-klasemen" class="text-xs text-slate-400">Peringkat peserta otomatis berdasarkan hasil pertandingan</p>
        </div>
        <div id="kelompok-filters" class="hide-on-ifp flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800"></div>
      </div>

      <div id="klasemen-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-3"></div>
    </section>

    <!-- SECTION SPONSOR (KHUSUS AUTO-SLIDE IFP) -->
    <section id="section-sponsor" class="hidden py-6 space-y-5">
      <div class="text-center space-y-1">
        <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">🤝 DIDUKUNG OLEH</span>
        <h2 class="font-sport text-2xl sm:text-3xl font-bold text-white tracking-wide">MITRA &amp; SPONSOR RESMI</h2>
      </div>
      <div id="grid-sponsor-ifp" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5"></div>
    </section>

  </main>

  <!-- FOOTER KREDIT -->
  <footer class="border-t border-slate-800/80 py-4 px-4 text-center text-xs text-slate-500">
    <span id="footer-kredit">Dikembangkan oleh <strong class="text-slate-300">Arif Nur Hidayat, S.Pd.</strong>, Guru Informatika SMPN 57 Surabaya</span>
  </footer>

  <script src="data-master.js"></script>
  <script src="firebase-config.js"></script>

  <script>
    const THEME_PRESETS = {
      cyan:    { hex: "#22d3ee", soft: "rgba(34, 211, 238, 0.14)", border: "rgba(34, 211, 238, 0.4)", contrast: "#083344" },
      emerald: { hex: "#34d399", soft: "rgba(52, 211, 153, 0.14)", border: "rgba(52, 211, 153, 0.4)", contrast: "#022c22" },
      amber:   { hex: "#fbbf24", soft: "rgba(251, 191, 36, 0.14)", border: "rgba(251, 191, 36, 0.4)", contrast: "#451a03" },
      rose:    { hex: "#fb7185", soft: "rgba(251, 113, 133, 0.14)", border: "rgba(251, 113, 133, 0.4)", contrast: "#4c0519" },
      violet:  { hex: "#a78bfa", soft: "rgba(167, 139, 250, 0.14)", border: "rgba(167, 139, 250, 0.4)", contrast: "#2e1065" }
    };

    let eventConfig = {
      namaEvent: "ARENA57",
      subjudul: "Platform Multi-Event Live Score",
      logoUrl: "logo-smpn57.png",
      runningText: "",
      warnaAksen: "cyan",
      kredit: "",
      timezone: "WIB|Asia/Jakarta",
      waktuMulai: "",
      urgentAktif: false,
      urgentTeks: ""
    };

    let daftarLomba = [];
    let daftarPeserta = [];
    let daftarMatch = [];
    let daftarSponsorPublik = [];
    let dataKlasemen = {};
    let caborAktif = "all";
    let tabJadwal = "live";
    let filterKelompok = "all";
    let lacakPesertaId = "";
    let kataKunci = "";
    let sumberDariTemplate = { sports: false, participants: false };

    const DURASI_SLIDE_DETIK = 12;
    let ifpSlideAktif = "live";
    let ifpSisaDetik = DURASI_SLIDE_DETIK;
    let ifpPaused = false;
    let ifpCountdownInterval = null;

    const esc = (str) => String(str ?? "").replace(/[&<>"']/g, m => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[m]));

    const escJs = (s) => String(s ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/"/g, "&quot;");

    const toArrayWithId = (val) => {
      if (!val) return [];
      if (Array.isArray(val)) return val.filter(Boolean);
      return Object.entries(val).map(([key, item]) => ({ id: key, ...item }));
    };

    function formatTanggalPendek(tgl) {
      if (!tgl) return "";
      const d = new Date(tgl);
      if (isNaN(d.getTime())) return tgl;
      return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
    }

    function getLabelZonaWaktu() {
      const [label, iana] = String(eventConfig.timezone || "WIB|Asia/Jakarta").split("|");
      return { label: label || "WIB", iana: iana || "Asia/Jakarta" };
    }

    function perbaruiJamDanCountdown() {
      const { label, iana } = getLabelZonaWaktu();
      let jamStr = new Date().toLocaleTimeString("id-ID", { hour12: false });
      try {
        jamStr = new Date().toLocaleTimeString("id-ID", { timeZone: iana, hour12: false });
      } catch (_) {}
      const jamEl = document.getElementById("jam-live");
      if (jamEl) jamEl.textContent = `${jamStr} ${label}`;

      const bar = document.getElementById("countdown-bar");
      const teks = document.getElementById("countdown-teks");
      if (!bar || !teks) return;

      if (eventConfig.waktuMulai) {
        const targetMs = new Date(eventConfig.waktuMulai).getTime();
        const selisih = targetMs - Date.now();
        if (!isNaN(targetMs) && selisih > 0) {
          const jam = Math.floor(selisih / 3600000);
          const menit = Math.floor((selisih % 3600000) / 60000);
          const detik = Math.floor((selisih % 60000) / 1000);
          teks.textContent = `${String(jam).padStart(2, "0")}j ${String(menit).padStart(2, "0")}m ${String(detik).padStart(2, "0")}d`;
          bar.classList.remove("hidden");
          return;
        }
      }
      bar.classList.add("hidden");
    }

    setInterval(perbaruiJamDanCountdown, 1000);

    // --- MODE LAYAR IFP & AUTO-SLIDE ---
    function tampilkanSlideIFP(target) {
      ifpSlideAktif = target;
      const secLive = document.getElementById("section-live");
      const secKlasemen = document.getElementById("section-klasemen");
      const secSponsor = document.getElementById("section-sponsor");
      const labelEl = document.getElementById("ifp-slide-label");

      if (secLive) secLive.classList.toggle("hidden", target !== "live");
      if (secKlasemen) secKlasemen.classList.toggle("hidden", target !== "klasemen");
      if (secSponsor) secSponsor.classList.toggle("hidden", target !== "sponsor");

      if (labelEl) {
        labelEl.textContent =
          target === "live" ? "🔴 Laga LIVE" :
          target === "klasemen" ? "🏆 Klasemen Sementara" : "🤝 Sponsor Resmi";
      }
    }

    function mulaiAutoSlideIFP() {
      hentikanAutoSlideIFP();
      ifpPaused = false;
      ifpSisaDetik = DURASI_SLIDE_DETIK;

      const bar = document.getElementById("ifp-autoslide-bar");
      const btnPause = document.getElementById("btn-toggle-autoslide");
      if (bar) bar.classList.remove("hidden");
      if (btnPause) btnPause.textContent = "⏸ Jeda";

      tampilkanSlideIFP("live");
      document.getElementById("ifp-slide-timer").textContent = ifpSisaDetik;

      ifpCountdownInterval = setInterval(() => {
        if (ifpPaused) return;
        ifpSisaDetik--;
        if (ifpSisaDetik <= 0) {
          ifpSisaDetik = DURASI_SLIDE_DETIK;
          const urutan = daftarSponsorPublik.length > 0 ? ["live", "klasemen", "sponsor"] : ["live", "klasemen"];
          const idxBerikut = (urutan.indexOf(ifpSlideAktif) + 1) % urutan.length;
          tampilkanSlideIFP(urutan[idxBerikut]);
        }
        const timerEl = document.getElementById("ifp-slide-timer");
        if (timerEl) timerEl.textContent = ifpSisaDetik;
      }, 1000);
    }

    function hentikanAutoSlideIFP() {
      clearInterval(ifpCountdownInterval);
      ifpCountdownInterval = null;
      document.getElementById("ifp-autoslide-bar")?.classList.add("hidden");
      document.getElementById("section-live")?.classList.remove("hidden");
      document.getElementById("section-klasemen")?.classList.remove("hidden");
      document.getElementById("section-sponsor")?.classList.add("hidden");
    }

    function togglePauseAutoSlide() {
      ifpPaused = !ifpPaused;
      document.getElementById("btn-toggle-autoslide").textContent = ifpPaused ? "▶ Lanjut" : "⏸ Jeda";
    }

    function toggleModeIFP() {
      document.body.classList.toggle("ifp-mode");
      const aktif = document.body.classList.contains("ifp-mode");
      document.getElementById("btn-ifp").textContent = aktif ? "📱 Mode Normal" : "📺 Mode IFP";
      if (aktif) {
        if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
        mulaiAutoSlideIFP();
      } else {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        hentikanAutoSlideIFP();
      }
    }

    if (new URLSearchParams(window.location.search).get("mode") === "ifp") {
      document.body.classList.add("ifp-mode");
      document.getElementById("btn-ifp").textContent = "📱 Mode Normal";
      mulaiAutoSlideIFP();
    }

    // --- RENDER EVENT CONFIG ---
    function renderEventConfig() {
      const nama = eventConfig.namaEvent || "ARENA57";
      const sub = eventConfig.subjudul || "Live Score & Jadwal Pertandingan";

      document.title = `${nama} — Live Score`;
      document.getElementById("event-title").textContent = nama;
      document.getElementById("event-subtitle").textContent = sub;

      const logoEl = document.getElementById("event-logo");
      if (eventConfig.logoUrl) {
        logoEl.src = eventConfig.logoUrl;
        logoEl.style.display = "block";
      } else {
        logoEl.style.display = "none";
      }

      const theme = THEME_PRESETS[eventConfig.warnaAksen] || THEME_PRESETS.cyan;
      document.documentElement.style.setProperty("--accent", theme.hex);
      document.documentElement.style.setProperty("--accent-soft", theme.soft);
      document.documentElement.style.setProperty("--accent-border", theme.border);
      document.documentElement.style.setProperty("--accent-contrast", theme.contrast);

      const urgentBar = document.getElementById("urgent-banner");
      const urgentText = document.getElementById("urgent-text");
      if (eventConfig.urgentAktif && String(eventConfig.urgentTeks || "").trim() !== "") {
        urgentText.textContent = eventConfig.urgentTeks.trim();
        urgentBar.classList.remove("hidden");
      } else {
        urgentBar.classList.add("hidden");
      }

      const tickerBar = document.getElementById("running-text-bar");
      const tickerText = document.getElementById("running-text-content");
      if (eventConfig.runningText && eventConfig.runningText.trim() !== "") {
        tickerText.textContent = eventConfig.runningText.trim();
        tickerBar.classList.remove("hidden");
      } else {
        tickerBar.classList.add("hidden");
      }

      if (eventConfig.kredit && eventConfig.kredit.trim() !== "") {
        document.getElementById("footer-kredit").textContent = eventConfig.kredit;
      }

      perbaruiJamDanCountdown();
      renderMatches();
    }

    function renderSponsorGrid() {
      const grid = document.getElementById("grid-sponsor-ifp");
      if (!grid) return;
      grid.innerHTML = daftarSponsorPublik.map(s => `
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-3 shadow-xl">
          <div class="w-full h-28 bg-white rounded-xl p-3 flex items-center justify-center">
            <img src="${esc(s.logoUrl)}" alt="${esc(s.nama)}" class="max-h-full max-w-full object-contain" />
          </div>
          <div>
            <div class="font-sport text-base font-bold text-white">${esc(s.nama)}</div>
            ${s.keterangan ? `<div class="text-xs text-cyan-400 mt-0.5">${esc(s.keterangan)}</div>` : ""}
          </div>
        </div>
      `).join("");
    }

    // --- NAVIGASI LOMBA & FILTER ---
    function renderTabsLomba() {
      const container = document.getElementById("cabor-tabs");
      let html = `<button type="button" onclick="pilihCabor('all')" class="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition border ${caborAktif === "all" ? "bg-accent border-accent" : "bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500"}">🏆 Semua Lomba</button>`;
      daftarLomba.forEach(c => {
        const aktif = caborAktif === c.id;
        html += `<button type="button" onclick="pilihCabor('${escJs(c.id)}')" class="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition border ${aktif ? "bg-accent border-accent" : "bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500"}">${esc(c.ikon || "🏅")} ${esc(c.nama)}</button>`;
      });
      container.innerHTML = html;
    }

    function pilihCabor(id) {
      caborAktif = id;
      const cabor = daftarLomba.find(c => c.id === id);
      document.getElementById("info-cabor-aktif").textContent = cabor ? `${cabor.ikon || "🏅"} ${cabor.nama}` : "Semua Lomba";
      renderTabsLomba();
      renderMatches();
    }

    function renderDropdownPeserta() {
      const select = document.getElementById("select-peserta");
      const nilaiSebelumnya = lacakPesertaId;
      let html = `<option value="">🔍 Lacak Peserta / Tim (${daftarPeserta.length})...</option>`;
      const urut = [...daftarPeserta].sort((a, b) =>
        String(a.kelompok || "").localeCompare(String(b.kelompok || "")) ||
        String(a.nama || "").localeCompare(String(b.nama || ""))
      );
      urut.forEach(p => {
        html += `<option value="${esc(p.id)}">${esc(p.nama)}${esc(p.kelompok ? ` [${p.kelompok}]` : "")}</option>`;
      });
      select.innerHTML = html;
      select.value = nilaiSebelumnya;
    }

    function pilihLacakPeserta(id) {
      lacakPesertaId = id;
      perbaruiBannerFilter();
      renderMatches();
    }

    function ubahKataKunci(val) {
      kataKunci = val.trim().toLowerCase();
      perbaruiBannerFilter();
      renderMatches();
    }

    function resetSemuaFilter() {
      lacakPesertaId = "";
      kataKunci = "";
      caborAktif = "all";
      document.getElementById("select-peserta").value = "";
      document.getElementById("input-cari").value = "";
      document.getElementById("info-cabor-aktif").textContent = "Semua Lomba";
      perbaruiBannerFilter();
      renderTabsLomba();
      renderMatches();
    }

    function perbaruiBannerFilter() {
      const adaFilter = Boolean(lacakPesertaId || kataKunci);
      document.getElementById("btn-reset-filter").classList.toggle("hidden", !adaFilter);
      document.getElementById("info-filter-aktif").classList.toggle("hidden", !adaFilter);
      if (adaFilter) {
        const parts = [];
        if (lacakPesertaId) {
          const p = daftarPeserta.find(x => x.id === lacakPesertaId);
          parts.push(`Peserta: ${p ? p.nama : lacakPesertaId}`);
        }
        if (kataKunci) parts.push(`Kata kunci: "${kataKunci}"`);
        document.getElementById("teks-filter-aktif").textContent = `Filter Aktif → ${parts.join(" • ")}`;
      }
    }

    function matchCocokFilter(m) {
      if (caborAktif !== "all" && m.caborId !== caborAktif) return false;
      const reguMulti = toArrayWithId(m.regu);
      if (lacakPesertaId) {
        const pObj = daftarPeserta.find(x => x.id === lacakPesertaId);
        const pNama = pObj ? pObj.nama.toLowerCase() : "";
        const cocok1v1 = m.timAId === lacakPesertaId || m.timBId === lacakPesertaId ||
          (pNama && (String(m.timA || "").toLowerCase() === pNama || String(m.timB || "").toLowerCase() === pNama));
        const cocokMulti = reguMulti.some(r => r.id === lacakPesertaId || (pNama && String(r.nama || "").toLowerCase() === pNama));
        if (!cocok1v1 && !cocokMulti) return false;
      }
      if (kataKunci) {
        const gabungan = [m.timA, m.timB, m.babak, m.lokasi, m.catatan, m.pemenang, ...reguMulti.map(r => r.nama)].join(" ").toLowerCase();
        if (!gabungan.includes(kataKunci)) return false;
      }
      return true;
    }

    function setTabJadwal(status) {
      tabJadwal = status;
      const judulMap = {
        live: "🔴 PERTANDINGAN SEDANG BERLANGSUNG",
        upcoming: "🕒 JADWAL PERTANDINGAN AKAN DATANG",
        finished: "✅ HASIL PERTANDINGAN SELESAI"
      };
      document.getElementById("judul-seksi-jadwal").textContent = judulMap[status];
      renderTabJadwalStyling();
      renderMatches();
    }

    function renderTabJadwalStyling() {
      ["live", "upcoming", "finished"].forEach(st => {
        const btn = document.getElementById(`tab-btn-${st}`);
        const aktif = tabJadwal === st;
        btn.className = `jadwal-tab px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition ${aktif ? "bg-accent shadow" : "text-slate-400 hover:text-white hover:bg-slate-900"}`;
      });
    }

    function renderMatches() {
      const tzLabel = getLabelZonaWaktu().label;
      const semuaTerfilter = daftarMatch.filter(matchCocokFilter);
      const hitung = { live: 0, upcoming: 0, finished: 0 };
      semuaTerfilter.forEach(m => {
        const st = m.status || "upcoming";
        if (hitung[st] !== undefined) hitung[st]++;
      });

      document.getElementById("count-live").textContent = hitung.live;
      document.getElementById("count-upcoming").textContent = hitung.upcoming;
      document.getElementById("count-finished").textContent = hitung.finished;

      const items = semuaTerfilter
        .filter(m => (m.status || "upcoming") === tabJadwal)
        .sort((a, b) => {
          const wA = `${a.tanggal || "9999-99-99"} ${a.jam || "99:99"}`;
          const wB = `${b.tanggal || "9999-99-99"} ${b.jam || "99:99"}`;
          return tabJadwal === "finished" ? wB.localeCompare(wA) : wA.localeCompare(wB);
        });

      const grid = document.getElementById("live-grid");
      if (items.length === 0) {
        const pesanKosong = {
          live: "Saat ini belum ada pertandingan yang berstatus LIVE.",
          upcoming: "Belum ada jadwal pertandingan mendatang pada filter ini.",
          finished: "Belum ada riwayat pertandingan yang selesai."
        };
        grid.innerHTML = `
          <div class="col-span-full bg-slate-900/60 border border-dashed border-slate-700 rounded-2xl p-8 text-center">
            <p class="font-sport text-base text-slate-300 mb-1">${pesanKosong[tabJadwal]}</p>
            <p class="text-xs text-slate-500">Cek tab jadwal lain atau ubah filter lomba / lacak peserta.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = items.map(m => {
        const infoCabor = daftarLomba.find(c => c.id === m.caborId) || { nama: m.caborId || "Lomba", ikon: "🏅", mesin: "timer-team" };
        const isLive = m.status === "live";
        const isFinished = m.status === "finished";
        const reguMulti = toArrayWithId(m.regu);
        const isMulti = m.mode === "multi" || infoCabor.mesin === "quiz" || reguMulti.length > 0;

        const badgeStatus = isLive
          ? `<span class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold border border-rose-500/40 shrink-0">● LIVE</span>`
          : isFinished
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30 shrink-0">${m.isWO ? "MENANG WO" : "SELESAI"}</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-semibold border border-amber-500/30 shrink-0">${esc([formatTanggalPendek(m.tanggal), m.jam ? `${m.jam} ${tzLabel}` : ""].filter(Boolean).join(" • ") || "TERJADWAL")}</span>`;

        let badanSkor = "";
        if (isMulti && reguMulti.length > 0) {
          const skorTertinggi = Math.max(...reguMulti.map(r => Number(r.skor || 0)));
          badanSkor = `
            <div class="grid grid-cols-2 gap-2 my-2">
              ${reguMulti.map(r => {
                const unggul = (isFinished || isLive) && Number(r.skor || 0) === skorTertinggi && skorTertinggi > 0;
                return `
                  <div class="flex items-center justify-between px-2.5 py-2 rounded-xl border ${unggul ? "bg-amber-500/10 border-amber-500/40" : "bg-slate-950/70 border-slate-800"}">
                    <span class="text-xs font-semibold truncate pr-2 ${unggul ? "text-amber-300" : "text-slate-200"}">${esc(r.nama)}</span>
                    <span class="font-sport text-base font-bold tabular-nums ${unggul ? "text-amber-400" : "text-white"}">${esc(r.skor ?? 0)}</span>
                  </div>
                `;
              }).join("")}
            </div>
          `;
        } else {
          const menangA = isFinished && (m.pemenang === m.timA || m.pemenang === m.timAId || Number(m.skorA) > Number(m.skorB));
          const menangB = isFinished && (m.pemenang === m.timB || m.pemenang === m.timBId || Number(m.skorB) > Number(m.skorA));
          badanSkor = `
            <div class="grid grid-cols-3 items-center text-center gap-2 my-2.5">
              <div class="min-w-0"><div class="font-sport text-base sm:text-lg font-bold truncate ${menangA ? "text-amber-400" : "text-white"}">${menangA ? "👑 " : ""}${esc(m.timA || "TBD")}</div></div>
              <div class="font-sport score-big text-3xl font-bold text-amber-400 tabular-nums">${m.status === "upcoming" ? `<span class="text-slate-500 text-xl">VS</span>` : `${esc(m.skorA ?? 0)} <span class="text-slate-600 text-xl">:</span> ${esc(m.skorB ?? 0)}`}</div>
              <div class="min-w-0"><div class="font-sport text-base sm:text-lg font-bold truncate ${menangB ? "text-amber-400" : "text-white"}">${menangB ? "👑 " : ""}${esc(m.timB || "TBD")}</div></div>
            </div>
            ${m.detailSkor ? `<div class="text-center text-[11px] font-mono text-cyan-300/90 mb-1">${esc(m.detailSkor)}</div>` : ""}
          `;
        }

        return `
          <div class="bg-slate-900 border ${isLive ? "border-emerald-500/60 shadow-lg shadow-emerald-500/10" : "border-slate-800"} rounded-2xl p-4 flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2 text-xs mb-2">
              <span class="font-semibold text-accent truncate">${esc(infoCabor.ikon || "🏅")} ${esc(infoCabor.nama)} • ${esc(m.babak || "Babak")}</span>
              ${badgeStatus}
            </div>
            ${badanSkor}
            <div class="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-800/80">
              <span class="truncate">${m.lokasi ? `📍 ${esc(m.lokasi)}` : "📍 Arena Utama"}</span>
              <span class="truncate text-right">${esc(m.catatan || (isFinished && m.pemenang ? `Pemenang: ${m.pemenang}` : ""))}</span>
            </div>
          </div>
        `;
      }).join("");
    }

    function renderFilterKelompok() {
      const container = document.getElementById("kelompok-filters");
      const unik = [...new Set(daftarPeserta.map(p => p.kelompok).filter(Boolean))];
      if (unik.length === 0) {
        container.classList.add("hidden");
        return;
      }
      container.classList.remove("hidden");
      container.innerHTML = ["all", ...unik].map(k => `
        <button type="button" onclick="setFilterKelompok('${escJs(k)}')" class="px-3 py-1 rounded-lg text-xs font-semibold transition ${String(filterKelompok) === String(k) ? "bg-accent" : "text-slate-400 hover:text-white"}">${esc(k === "all" ? "Semua" : k)}</button>
      `).join("");
    }

    function setFilterKelompok(k) {
      filterKelompok = k;
      renderFilterKelompok();
      renderKlasemen();
    }

    function lacakDariKlasemen(id) {
      pilihLacakPeserta(id);
      const sel = document.getElementById("select-peserta");
      if (sel) sel.value = id;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function renderKlasemen() {
      const grid = document.getElementById("klasemen-grid");
      if (daftarPeserta.length === 0) {
        grid.innerHTML = `<p class="col-span-full text-xs text-slate-500 text-center py-4">Belum ada data peserta terdaftar.</p>`;
        return;
      }
      const daftar = daftarPeserta
        .map(t => ({
          ...t,
          poin: Number(dataKlasemen[t.id]?.poin || 0),
          menang: Number(dataKlasemen[t.id]?.menang || 0)
        }))
        .filter(t => filterKelompok === "all" || String(t.kelompok) === String(filterKelompok))
        .sort((a, b) => b.poin - a.poin || b.menang - a.menang || String(a.nama).localeCompare(String(b.nama)));

      grid.innerHTML = daftar.map((t, idx) => `
        <div onclick="lacakDariKlasemen('${escJs(t.id)}')"
             class="cursor-pointer flex items-center justify-between bg-slate-950/80 hover:bg-slate-950 border border-slate-800/90 hover:border-slate-600 rounded-xl px-3.5 py-2.5 transition">
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-sport text-sm w-6 text-center font-bold shrink-0 ${idx < 3 ? "text-amber-400" : "text-slate-500"}">#${idx + 1}</span>
            ${t.kelompok ? `<span class="px-2 py-0.5 text-[10px] font-bold rounded border bg-accent-soft text-accent border-accent shrink-0">${esc(t.kelompok)}</span>` : ""}
            <span class="font-semibold text-sm text-white truncate">${esc(t.nama)}</span>
          </div>
          <div class="flex items-center gap-4 text-xs tabular-nums shrink-0">
            <span class="text-slate-400 hidden sm:inline">${t.menang} Menang</span>
            <span class="font-sport text-base font-bold text-accent">${t.poin} pts</span>
          </div>
        </div>
      `).join("");
    }

    function perbaruiBannerStatus() {
      const banner = document.getElementById("status-banner");
      if (typeof db === "undefined" || !db) {
        banner.classList.remove("hidden");
        banner.className = "text-xs px-4 py-2.5 rounded-xl border bg-amber-500/10 border-amber-500/30 text-amber-300";
        banner.textContent = "ℹ️ Mode Pratinjau Offline: Isi firebase-config.js agar seluruh data terbaca real-time dari Firebase.";
      } else if (sumberDariTemplate.sports || sumberDariTemplate.participants) {
        banner.classList.remove("hidden");
        banner.className = "text-xs px-4 py-2.5 rounded-xl border bg-sky-500/10 border-sky-500/30 text-sky-300";
        banner.textContent = "ℹ️ Database Firebase masih kosong — menampilkan template awal.";
      } else {
        banner.classList.add("hidden");
      }
    }

    function muatTemplateCadangan() {
      if (typeof MASTER_CABOR !== "undefined" && daftarLomba.length === 0) {
        daftarLomba = MASTER_CABOR;
        sumberDariTemplate.sports = true;
      }
      if (typeof MASTER_TIM !== "undefined" && daftarPeserta.length === 0) {
        daftarPeserta = MASTER_TIM.map(t => ({
          id: t.id,
          nama: t.nama,
          kelompok: t.jenjang ? `Kelas ${t.jenjang}` : (t.kelompok || "")
        }));
        sumberDariTemplate.participants = true;
      }
    }

    if (typeof db !== "undefined" && db) {
      db.ref("eventConfig").on("value", snap => {
        if (snap.exists()) {
          eventConfig = { ...eventConfig, ...snap.val() };
          renderEventConfig();
        }
      });

      db.ref("sponsors").on("value", snap => {
        daftarSponsorPublik = toArrayWithId(snap.val());
        renderSponsorGrid();
      });

      db.ref("sports").on("value", snap => {
        if (snap.exists()) {
          daftarLomba = toArrayWithId(snap.val()).sort((a, b) => (a.urutan ?? 99) - (b.urutan ?? 99));
          sumberDariTemplate.sports = false;
        } else {
          daftarLomba = [];
          muatTemplateCadangan();
        }
        perbaruiBannerStatus();
        renderTabsLomba();
        renderMatches();
      });

      db.ref("participants").on("value", snap => {
        if (snap.exists()) {
          daftarPeserta = toArrayWithId(snap.val());
          sumberDariTemplate.participants = false;
        } else {
          daftarPeserta = [];
          muatTemplateCadangan();
        }
        perbaruiBannerStatus();
        renderDropdownPeserta();
        renderFilterKelompok();
        renderKlasemen();
      });

      db.ref("matches").on("value", snap => {
        daftarMatch = toArrayWithId(snap.val());
        renderMatches();
      });

      db.ref("standings").on("value", snap => {
        dataKlasemen = snap.val() || {};
        renderKlasemen();
      });
    } else {
      muatTemplateCadangan();
      perbaruiBannerStatus();
    }

    renderEventConfig();
    renderTabsLomba();
    renderDropdownPeserta();
    renderTabJadwalStyling();
    renderMatches();
    renderFilterKelompok();
    renderKlasemen();

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
    }
  </script>
</body>
</html>
