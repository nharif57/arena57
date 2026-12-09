/**
 * penjadwal.js — MESIN JADWAL & TURNAMEN ARENA57
 *
 * Berisi logika murni (tanpa tampilan) yang dipakai admin.html dan index.html:
 *   • Penjadwal Cerdas multi-hari (lapangan, istirahat, rehat tim, babak berurutan)
 *   • Deteksi bentrok (lapangan, tim, kelas, pemain)
 *   • Undian + unggulan (bisa diulang dengan angka acak yang sama)
 *   • Grup / Liga (round-robin), klasemen grup, lanjut ke babak gugur
 *   • Geser jadwal massal
 *   • Validasi impor peserta (pencocokan nama lomba yang toleran) dan daftar pemain
 *
 * File ini boleh dibuka dan dipelajari, tetapi tidak perlu diubah untuk memakai aplikasi.
 */
const ArenaEngine = (() => {
  "use strict";

  /* ───────────── Utilitas dasar ───────────── */
  const jamKeMenit = (s) => {
    if (typeof s !== "string" || !s.includes(":")) return null;
    const [h, m] = s.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  };
  const menitKeJam = (t) => {
    const n = ((Math.round(t) % 1440) + 1440) % 1440;
    return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  };
  const normNama = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const adaId = (id) => Boolean(id) && id !== "BYE";
  const arr = (v) => (!v ? [] : (Array.isArray(v) ? v.filter(Boolean) : Object.entries(v).map(([k, i]) => ({ id: k, ...i }))));

  function parseIstirahat(teks) {
    return String(teks || "").split(/[;,\n]/).map(x => x.trim()).filter(Boolean).map(x => {
      const [a, b] = x.split("-").map(s => s.trim());
      const s = jamKeMenit(a), e = jamKeMenit(b);
      return (s !== null && e !== null && e > s) ? { s, e } : null;
    }).filter(Boolean);
  }

  function tambahHari(tanggal, n) {
    const d = new Date(`${tanggal}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /* Pembangkit angka acak yang bisa diulang (mulberry32) */
  function buatRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function acak(a, rng) {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  }
  const pangkatDua = (n) => { let p = 1; while (p < n) p *= 2; return p; };

  function namaTampil(namaLengkap, mode) {
    const n = String(namaLengkap || "").trim().replace(/\s+/g, " ");
    if (mode !== "inisial") return n;
    const bagian = n.split(" ");
    if (bagian.length <= 1) return n;
    return `${bagian[0]} ${bagian.slice(1).map(b => b[0].toUpperCase() + ".").join(" ")}`;
  }

  /* ───────────── Tabel / CSV ───────────── */
  function parseBaris(teks) {
    const t = String(teks || "").replace(/^\uFEFF/, "");
    const baris = t.split(/\r?\n/).filter(b => b.trim() !== "");
    if (!baris.length) return [];
    const sampel = baris[0];
    let sep = ",";
    if (sampel.includes("\t")) sep = "\t";
    else if (sampel.includes("|")) sep = "|";
    else if ((sampel.match(/;/g) || []).length > (sampel.match(/,/g) || []).length) sep = ";";
    return baris.map(b => {
      const sel = []; let cur = "", q = false;
      for (let i = 0; i < b.length; i++) {
        const c = b[i];
        if (q) { if (c === '"' && b[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
        else if (c === '"') q = true;
        else if (c === sep) { sel.push(cur.trim()); cur = ""; }
        else cur += c;
      }
      sel.push(cur.trim());
      return sel;
    });
  }

  /* ───────────── Pencocokan nama lomba ───────────── */
  const KELOMPOK_ALIAS = [
    ["badminton", "bulutangkis", "bulutangkis", "bulutangkis"],
    ["voli", "volley", "volleyball", "bolavoli"],
    ["basket", "basketball", "bolabasket"],
    ["tenismeja", "pingpong", "tabletennis"],
    ["futsal"],
    ["catur", "chess"],
    ["cerdascermat", "lcc", "quiz", "kuis"],
    ["handball", "bolatangan"],
    ["sepakbola", "bolakaki", "soccer"]
  ];

  function cocokkanCabor(teks, daftarLomba) {
    const t = normNama(teks);
    if (!t) return { ids: [], ambigu: false, tidakDikenal: false, kosong: true };
    const lomba = arr(daftarLomba).map(c => ({ id: c.id, nid: normNama(c.id), nn: normNama(c.nama) }));
    const sinonim = new Set([t]);
    KELOMPOK_ALIAS.forEach(g => { if (g.includes(t) || g.some(x => x.length >= 4 && (t.includes(x) || x.includes(t)))) g.forEach(x => sinonim.add(x)); });

    let ids = lomba.filter(c => c.nid === t || c.nn === t).map(c => c.id);
    if (ids.length) return { ids, ambigu: false, tidakDikenal: false };
    ids = lomba.filter(c => sinonim.has(c.nid) || sinonim.has(c.nn)).map(c => c.id);
    if (ids.length) return { ids, ambigu: ids.length > 1, tidakDikenal: false };
    ids = lomba.filter(c => [...sinonim].some(s => (s.length >= 3 && (c.nn.includes(s) || c.nid.includes(s))) || (c.nn.length >= 4 && s.includes(c.nn)))).map(c => c.id);
    if (ids.length) return { ids, ambigu: ids.length > 1, tidakDikenal: false };
    return { ids: [], ambigu: false, tidakDikenal: true };
  }

  /**
   * Memeriksa baris impor peserta SEBELUM disimpan.
   * rows: [{ id?, nama, kelompok, cabor: "futsal|voli" atau ["futsal","voli"] }]
   */
  function validasiImpor(rows, { lomba = [], pesertaAda = [], buatId } = {}) {
    const adaMap = new Map(arr(pesertaAda).map(p => [p.id, p]));
    const dalamFile = new Set();
    const valid = [], error = [], peringatan = [];
    const idDari = buatId || ((n) => String(n).trim().replace(/[.#$\[\]\/\s]+/g, "-"));

    rows.forEach((r, i) => {
      const baris = i + 1, catatan = [];
      const nama = String(r.nama || "").trim();
      if (!nama) { error.push({ baris, pesan: "Nama kosong." }); return; }
      const id = String(r.id || idDari(nama)).replace(/[.#$\[\]\/\s]+/g, "-");
      if (!id) { error.push({ baris, pesan: `ID untuk "${nama}" tidak valid.` }); return; }
      if (dalamFile.has(id)) { error.push({ baris, pesan: `ID "${id}" muncul dua kali dalam file (nama "${nama}").` }); return; }
      dalamFile.add(id);

      const teksCabor = Array.isArray(r.cabor) ? r.cabor : String(r.cabor || "").split(/[|;,]/);
      const caborIds = [];
      teksCabor.map(x => String(x).trim()).filter(Boolean).forEach(tc => {
        const h = cocokkanCabor(tc, lomba);
        if (h.tidakDikenal) { catatan.push(`Lomba "${tc}" tidak dikenal, dilewati.`); peringatan.push({ baris, pesan: `Lomba "${tc}" tidak dikenal (${nama}).` }); }
        else {
          if (h.ambigu) peringatan.push({ baris, pesan: `"${tc}" cocok dengan ${h.ids.length} lomba (${h.ids.join(", ")}), semuanya dipakai (${nama}).` });
          h.ids.forEach(x => { if (!caborIds.includes(x)) caborIds.push(x); });
        }
      });
      if (adaMap.has(id)) catatan.push("ID sudah ada, data lama akan ditimpa.");
      valid.push({ id, nama, kelompok: String(r.kelompok || "Umum").trim() || "Umum", caborIds, timpa: adaMap.has(id), catatan });
    });
    return { valid, error, peringatan };
  }

  /** Mengubah teks tempelan/CSV menjadi baris impor (mendeteksi baris judul). */
  function bacaTabelPeserta(teks) {
    const tabel = parseBaris(teks);
    if (!tabel.length) return [];
    let mulai = 0, peta = null;
    const judul = tabel[0].map(normNama);
    if (judul.includes("nama") && (judul.includes("kelompok") || judul.includes("cabor") || judul.includes("id") || judul.includes("lomba"))) {
      mulai = 1;
      peta = {
        id: judul.indexOf("id"), nama: judul.indexOf("nama"),
        kelompok: judul.findIndex(x => x === "kelompok" || x === "kelas"),
        cabor: judul.findIndex(x => x === "cabor" || x === "lomba" || x === "cabang")
      };
    }
    return tabel.slice(mulai).map(sel => {
      if (peta) return { id: peta.id >= 0 ? sel[peta.id] : "", nama: sel[peta.nama] || "", kelompok: peta.kelompok >= 0 ? sel[peta.kelompok] : "", cabor: peta.cabor >= 0 ? sel[peta.cabor] : "" };
      if (sel.length >= 4) return { id: sel[0], nama: sel[1], kelompok: sel[2], cabor: sel[3] };
      return { id: "", nama: sel[0], kelompok: sel[1], cabor: sel[2] };
    });
  }

  /* ───────────── Kunci tim & bentrok ───────────── */
  function idPesertaMatch(m) {
    return [m.timAId, m.timBId, ...arr(m.regu).map(r => r.id)].filter(adaId);
  }

  function kunciResource(m, { mode = "ringan", peserta = {}, rosters = {} } = {}) {
    const ids = idPesertaMatch(m);
    const keys = [];
    ids.forEach(id => {
      const individu = peserta[id] && peserta[id].jenis === "individu";
      keys.push(individu || mode === "ketat" ? `K:${id}` : `T:${m.caborId}:${id}`);
      const daftar = rosters && rosters[m.caborId] && rosters[m.caborId][id];
      arr(daftar).forEach(x => { const nm = typeof x === "string" ? x : x.nama; if (nm) keys.push(`A:${normNama(nm)}|${id}`); });
    });
    return [...new Set(keys)];
  }

  const rentang = (m, defDur = 25) => {
    const s = jamKeMenit(m.jam);
    if (s === null) return null;
    const e = jamKeMenit(m.jamSelesai);
    return { s, e: e !== null && e > s ? e : s + defDur };
  };
  const tumpang = (a, b) => a.s < b.e && a.e > b.s;

  function deteksiBentrok(matches, { lomba = [], peserta = {}, rosters = {}, mode = "ringan" } = {}) {
    const hasil = [];
    const namaLomba = (id) => (arr(lomba).find(c => c.id === id) || {}).nama || id;
    const nmPeserta = (id) => (peserta[id] && peserta[id].nama) || id;
    const perTanggal = {};
    arr(matches).forEach(m => { if (m.tanggal && rentang(m)) (perTanggal[m.tanggal] = perTanggal[m.tanggal] || []).push(m); });
    Object.keys(perTanggal).forEach(tgl => {
      const lst = perTanggal[tgl];
      for (let i = 0; i < lst.length; i++) {
        for (let j = i + 1; j < lst.length; j++) {
          const a = lst[i], b = lst[j];
          if (!tumpang(rentang(a), rentang(b))) continue;
          if (a.lokasi && b.lokasi && String(a.lokasi).trim().toLowerCase() === String(b.lokasi).trim().toLowerCase()) {
            hasil.push({ berat: "keras", jenis: "lokasi", ids: [a.id, b.id], pesan: `Lapangan ${a.lokasi} dipakai bersamaan pada ${tgl} (${a.jam} ${namaLomba(a.caborId)} dan ${b.jam} ${namaLomba(b.caborId)})` });
          }
          const idsA = idPesertaMatch(a), idsB = idPesertaMatch(b);
          idsA.filter(x => idsB.includes(x)).forEach(pid => {
            const sama = a.caborId === b.caborId;
            const individu = peserta[pid] && peserta[pid].jenis === "individu";
            if (sama || individu || mode === "ketat") {
              hasil.push({ berat: "keras", jenis: "tim", ids: [a.id, b.id], pesan: `${nmPeserta(pid)} bermain bersamaan pada ${tgl} ${a.jam}–${a.jamSelesai || ""} (${namaLomba(a.caborId)} dan ${namaLomba(b.caborId)})` });
            } else if (mode === "ringan") {
              hasil.push({ berat: "ringan", jenis: "kelas", ids: [a.id, b.id], pesan: `Kelas ${nmPeserta(pid)} punya dua laga bersamaan pada ${tgl} ${a.jam} (${namaLomba(a.caborId)} dan ${namaLomba(b.caborId)}), pastikan pemainnya berbeda` });
            }
          });
          // tingkat pemain (jika daftar pemain diisi)
          const ka = kunciResource(a, { mode, peserta, rosters }).filter(k => k.startsWith("A:"));
          const kb = kunciResource(b, { mode, peserta, rosters }).filter(k => k.startsWith("A:"));
          ka.filter(k => kb.includes(k)).forEach(k => {
            hasil.push({ berat: "keras", jenis: "atlet", ids: [a.id, b.id], pesan: `Pemain "${k.slice(2).split("|")[0]}" terdaftar di dua laga bersamaan pada ${tgl} ${a.jam} (${namaLomba(a.caborId)} dan ${namaLomba(b.caborId)})` });
          });
        }
      }
    });
    return hasil;
  }

  function petaBentrok(daftarBentrok) {
    const p = {};
    daftarBentrok.forEach(b => b.ids.forEach(id => { (p[id] = p[id] || []).push(b); }));
    return p;
  }

  /** Bentrok bila sebuah kandidat jadwal (belum disimpan) ditambahkan. */
  function deteksiBentrokUntuk(kandidat, matches, opsi = {}) {
    const k = { ...kandidat, id: "__kandidat__" };
    const lainnya = arr(matches).filter(m => m.id !== kandidat.id);
    return deteksiBentrok([...lainnya, k], opsi).filter(b => b.ids.includes("__kandidat__"));
  }

  /* ───────────── Penjadwal Cerdas ───────────── */
  const babakAkhir = (babak) => /final|juara\s*3/i.test(String(babak || ""));

  function susunJadwal({ matches, lomba = [], aturan = {}, peserta = {}, rosters = {}, modeBentrok = "ringan" }) {
    const semua = arr(matches);
    const hari = arr(aturan.hari).map(h => ({
      tanggal: h.tanggal, s: jamKeMenit(h.mulai), e: jamKeMenit(h.selesai),
      ist: (Array.isArray(h.istirahat) ? h.istirahat : parseIstirahat(h.istirahat)).map(b => (typeof b.s === "number" ? b : { s: jamKeMenit(b.mulai), e: jamKeMenit(b.selesai) })).filter(b => b.s !== null && b.e !== null && b.e > b.s)
    })).filter(h => h.tanggal && h.s !== null && h.e !== null && h.e > h.s).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    if (!hari.length) return { error: "Belum ada hari yang diatur (tanggal, jam mulai, dan jam selesai)." };
    const venue = arr(aturan.lapangan).filter(v => v.nama && String(v.nama).trim()).map(v => ({ nama: String(v.nama).trim(), caborIds: Array.isArray(v.caborIds) ? v.caborIds : [] }));
    if (!venue.length) return { error: "Belum ada lapangan yang diatur." };

    const jeda = Math.max(0, Number(aturan.jedaGanti ?? 5));
    const rehat = Math.max(0, Number(aturan.rehatTim ?? 30));
    const perHari = aturan.mode === "satuBabakPerHari";
    const idLomba = arr(lomba).map(c => c.id);
    const cakupan = new Set(Array.isArray(aturan.cakupanCabor) && aturan.cakupanCabor.length ? aturan.cakupanCabor : idLomba);
    const filterBabak = aturan.babakFilter || "";
    const durCabor = (cid, akhir) => {
      const d = (aturan.durasi && aturan.durasi[cid]) || {};
      const biasa = Math.max(5, Number(d.biasa || aturan.durasiDefault || 20));
      return akhir ? Math.max(5, Number(d.akhir || biasa + 10)) : biasa;
    };
    const idxHari = {}; hari.forEach((h, i) => { idxHari[h.tanggal] = i; });
    const urutCabor = (cid) => { const i = arr(lomba).findIndex(c => c.id === cid); return i < 0 ? 999 : i; };

    const dapatDijadwal = (m) => (m.status || "upcoming") === "upcoming" && !m.kunci && cakupan.has(m.caborId) && (!filterBabak || m.babak === filterBabak);
    const rencana = semua.filter(dapatDijadwal);
    const tetap = semua.filter(m => !dapatDijadwal(m) && m.tanggal && jamKeMenit(m.jam) !== null);

    // ketergantungan antar babak
    const pemberi = {};   // id match -> [id match yang harus selesai dulu]
    const adaGrup = {};
    semua.forEach(m => { if (m.grup) (adaGrup[m.caborId] = adaGrup[m.caborId] || []).push(m.id); });
    semua.forEach(m => {
      if (m.nextMatchId) (pemberi[m.nextMatchId] = pemberi[m.nextMatchId] || []).push(m.id);
      if (m.loserNextMatchId) (pemberi[m.loserNextMatchId] = pemberi[m.loserNextMatchId] || []).push(m.id);
    });
    semua.forEach(m => { if ((m.sumberA || m.sumberB) && adaGrup[m.caborId]) pemberi[m.id] = [...new Set([...(pemberi[m.id] || []), ...adaGrup[m.caborId]])]; });

    const byId = {}; semua.forEach(m => { byId[m.id] = m; });
    const levelMemo = {};
    const level = (id, tumpukan = new Set()) => {
      if (levelMemo[id] !== undefined) return levelMemo[id];
      if (tumpukan.has(id)) return 0;
      tumpukan.add(id);
      let lv = 0;
      (pemberi[id] || []).forEach(p => { if (byId[p]) lv = Math.max(lv, 1 + level(p, tumpukan)); });
      tumpukan.delete(id);
      return (levelMemo[id] = lv);
    };

    rencana.sort((a, b) =>
      level(a.id) - level(b.id) || urutCabor(a.caborId) - urutCabor(b.caborId) ||
      (a.urutanBabak || 0) - (b.urutanBabak || 0) || (a.matchNo || 0) - (b.matchNo || 0) || String(a.id).localeCompare(String(b.id)));

    // pemakaian lapangan & tim
    const pakaiVenue = {};  // `${tanggal}|${lapangan}` -> [{s,e}]
    const pakaiTim = {};    // `${kunci}@${tanggal}` -> [{s,e}]
    const catat = (m, tanggal, s, e, lap) => {
      (pakaiVenue[`${tanggal}|${lap}`] = pakaiVenue[`${tanggal}|${lap}`] || []).push({ s, e: e + jeda });
      kunciResource(m, { mode: modeBentrok, peserta, rosters }).forEach(k => { (pakaiTim[`${k}@${tanggal}`] = pakaiTim[`${k}@${tanggal}`] || []).push({ s, e }); });
    };
    tetap.forEach(m => {
      const r = rentang(m); if (!r) return;
      catat(m, m.tanggal, r.s, r.e, String(m.lokasi || "").trim());
    });

    const hasilJadwal = {};   // id -> {tanggal,jam,jamSelesai,lokasi, d, e}
    const tidakTerjadwal = [];

    const cariSlot = (h, lap, dur, mulai, kunci) => {
      let t = mulai;
      for (let it = 0; it < 6000; it++) {
        if (t + dur > h.e) return null;
        const ist = h.ist.find(b => t < b.e && t + dur > b.s);
        if (ist) { t = ist.e; continue; }
        const bv = (pakaiVenue[`${h.tanggal}|${lap}`] || []).find(b => t < b.e && t + dur + jeda > b.s);
        if (bv) { t = bv.e; continue; }
        let geser = null;
        for (const k of kunci) {
          const bt = (pakaiTim[`${k}@${h.tanggal}`] || []).find(b => t < b.e + rehat && t + dur > b.s - rehat);
          if (bt) { geser = bt.e + rehat; break; }
        }
        if (geser !== null) { t = Math.max(t + 1, geser); continue; }
        return t;
      }
      return null;
    };

    rencana.forEach(m => {
      const dur = durCabor(m.caborId, babakAkhir(m.babak));
      const lapOk = venue.filter(v => !v.caborIds.length || v.caborIds.includes(m.caborId));
      if (!lapOk.length) { tidakTerjadwal.push({ id: m.id, alasan: "Tidak ada lapangan yang boleh dipakai lomba ini." }); return; }

      let hariMin = 0, menitMin = 0, blokir = null;
      (pemberi[m.id] || []).forEach(pid => {
        const f = byId[pid]; if (!f) return;
        const j = hasilJadwal[pid];
        let tgl, ak;
        if (j) { tgl = j.tanggal; ak = jamKeMenit(j.jamSelesai); }
        else if (f.tanggal && jamKeMenit(f.jam) !== null) { tgl = f.tanggal; ak = (rentang(f) || {}).e; }
        else if (dapatDijadwal(f)) { blokir = `Menunggu babak sebelumnya (${f.babak}) yang belum bisa dijadwalkan.`; return; }
        else return;
        const di = idxHari[tgl];
        if (di === undefined) return;
        const hMin = perHari ? di + 1 : di, mMin = perHari ? 0 : ak + rehat;
        if (hMin > hariMin || (hMin === hariMin && mMin > menitMin)) { hariMin = hMin; menitMin = mMin; }
      });
      if (blokir) { tidakTerjadwal.push({ id: m.id, alasan: blokir }); return; }

      const kunci = kunciResource(m, { mode: modeBentrok, peserta, rosters });
      let terbaik = null;
      for (let d = hariMin; d < hari.length && !terbaik; d++) {
        const h = hari[d];
        const mulai = d === hariMin ? Math.max(h.s, menitMin) : h.s;
        lapOk.forEach(v => {
          const t = cariSlot(h, v.nama, dur, mulai, kunci);
          if (t !== null && (!terbaik || t < terbaik.t)) terbaik = { d, t, v };
        });
      }
      if (!terbaik) { tidakTerjadwal.push({ id: m.id, alasan: "Tidak muat pada hari-hari yang tersedia. Tambah hari, lapangan, atau perpanjang jam." }); return; }
      const h = hari[terbaik.d];
      const rec = { tanggal: h.tanggal, jam: menitKeJam(terbaik.t), jamSelesai: menitKeJam(terbaik.t + dur), lokasi: terbaik.v.nama };
      hasilJadwal[m.id] = rec;
      catat(m, h.tanggal, terbaik.t, terbaik.t + dur, terbaik.v.nama);
    });

    const assignments = Object.keys(hasilJadwal).map(id => ({ id, ...hasilJadwal[id] }));
    const ringkasan = { perHari: {}, jumlah: assignments.length, diubah: 0 };
    assignments.forEach(a => {
      const x = ringkasan.perHari[a.tanggal] = ringkasan.perHari[a.tanggal] || { jumlah: 0, mulai: "99:99", selesai: "00:00" };
      x.jumlah++; if (a.jam < x.mulai) x.mulai = a.jam; if (a.jamSelesai > x.selesai) x.selesai = a.jamSelesai;
      const lama = byId[a.id] || {};
      if (lama.tanggal !== a.tanggal || lama.jam !== a.jam || lama.jamSelesai !== a.jamSelesai || lama.lokasi !== a.lokasi) ringkasan.diubah++;
    });
    return { assignments, tidakTerjadwal, ringkasan };
  }

  /* ───────────── Geser jadwal massal ───────────── */
  function geserJadwal(matches, { tanggal, dariJam = "00:00", menit = 0, caborIds = [], termasukKunci = false, tanggalBaru = "" } = {}) {
    const awal = jamKeMenit(dariJam) ?? 0;
    const updates = [], peringatan = []; let dilewati = 0;
    arr(matches).forEach(m => {
      if (m.tanggal !== tanggal) return;
      if (caborIds.length && !caborIds.includes(m.caborId)) return;
      if ((m.status || "upcoming") === "finished") { dilewati++; return; }
      if (m.kunci && !termasukKunci) { dilewati++; return; }
      const r = rentang(m); if (!r || r.s < awal) return;
      const sBaru = r.s + Number(menit), eBaru = r.e + Number(menit);
      if (sBaru < 0 || eBaru >= 1440) { peringatan.push(`${m.timA || "TBD"} vs ${m.timB || "TBD"} (${m.jam}) melewati batas hari, dilewati.`); dilewati++; return; }
      const u = { id: m.id, jam: menitKeJam(sBaru), jamSelesai: menitKeJam(eBaru) };
      if (tanggalBaru) u.tanggal = tanggalBaru;
      updates.push(u);
    });
    return { updates, dilewati, peringatan };
  }

  /* ───────────── Undian & unggulan ───────────── */
  function posisiUnggulan(p) {
    let s = [1];
    while (s.length < p) { const n = s.length * 2, baru = []; s.forEach(x => { baru.push(x); baru.push(n + 1 - x); }); s = baru; }
    return s;   // s[i] = nomor unggulan pada posisi i (pasangan: 0-1, 2-3, ...)
  }

  function hitungPasanganSama(slot, kunciPisah) {
    let n = 0;
    for (let i = 0; i + 1 < slot.length; i += 2) {
      const a = slot[i], b = slot[i + 1];
      if (a && b && kunciPisah(a) && kunciPisah(a) === kunciPisah(b)) n++;
    }
    return n;
  }

  /**
   * Mengurutkan peserta untuk dimasukkan ke bagan.
   * - unggulan: daftar id (unggulan 1, 2, 3, ...)
   * - jika jumlah peserta = pangkat dua: unggulan ditempatkan di posisi standar turnamen
   * - jika perlu bye: unggulan menerima bye lebih dulu
   */
  function susunUrutanUndian(tim, { unggulan = [], rng = Math.random, acakKan = true, kunciPisah = null } = {}) {
    const daftar = arr(tim);
    const p = pangkatDua(daftar.length);
    const seeds = [];
    unggulan.forEach(id => { const t = daftar.find(x => x.id === id); if (t && !seeds.includes(t)) seeds.push(t); });
    const sisa = daftar.filter(t => !seeds.includes(t));
    const sisaUrut = acakKan ? acak(sisa, rng) : sisa;

    if (daftar.length === p) {
      const slot = new Array(p).fill(null), pos = posisiUnggulan(p);
      seeds.forEach((t, i) => { slot[pos.indexOf(i + 1)] = t; });
      let k = 0;
      for (let i = 0; i < p; i++) if (!slot[i]) slot[i] = sisaUrut[k++];
      if (kunciPisah) {
        for (let it = 0; it < 400 && hitungPasanganSama(slot, kunciPisah) > 0; it++) {
          const bebas = slot.map((t, i) => (seeds.includes(t) ? -1 : i)).filter(i => i >= 0);
          if (bebas.length < 2) break;
          const i = bebas[Math.floor(rng() * bebas.length)], j = bebas[Math.floor(rng() * bebas.length)];
          if (i === j) continue;
          const sebelum = hitungPasanganSama(slot, kunciPisah);
          [slot[i], slot[j]] = [slot[j], slot[i]];
          if (hitungPasanganSama(slot, kunciPisah) > sebelum) [slot[i], slot[j]] = [slot[j], slot[i]];
        }
      }
      return slot;
    }

    const bye = p - daftar.length;
    const q = pangkatDua(bye), posQ = posisiUnggulan(q);
    const urutIdx = posQ.map((no, i) => ({ no, i })).filter(x => x.i < bye).sort((a, b) => a.no - b.no).map(x => x.i);
    const slotBye = new Array(bye).fill(null);
    let iSeed = 0;
    urutIdx.forEach(idx => { if (iSeed < seeds.length) slotBye[idx] = seeds[iSeed++]; });
    const lebihSeed = seeds.slice(iSeed);
    let k = 0;
    for (let i = 0; i < bye; i++) if (!slotBye[i]) slotBye[i] = sisaUrut[k++];
    return [...slotBye, ...lebihSeed, ...sisaUrut.slice(k)];
  }

  /* ───────────── Grup / Liga ───────────── */
  const labelGrup = (i) => String.fromCharCode(65 + i);

  function bagiGrup(tim, jumlahGrup, { unggulan = [], rng = Math.random, acakKan = true } = {}) {
    const daftar = arr(tim), G = Math.max(1, Math.min(jumlahGrup, daftar.length));
    const seeds = [];
    unggulan.forEach(id => { const t = daftar.find(x => x.id === id); if (t && !seeds.includes(t)) seeds.push(t); });
    const sisa = daftar.filter(t => !seeds.includes(t));
    const urut = [...seeds, ...(acakKan ? acak(sisa, rng) : sisa)];
    const grup = Array.from({ length: G }, () => []);
    urut.forEach((t, i) => {
      const baris = Math.floor(i / G), kol = i % G;
      grup[baris % 2 === 0 ? kol : G - 1 - kol].push(t);
    });
    return grup;
  }

  function roundRobin(ids, { duaKali = false } = {}) {
    const a = ids.slice(); if (a.length % 2) a.push(null);
    const n = a.length, putaran = [];
    for (let r = 0; r < n - 1; r++) {
      const ps = [];
      for (let i = 0; i < n / 2; i++) {
        const x = a[i], y = a[n - 1 - i];
        if (x != null && y != null) ps.push(r % 2 ? [y, x] : [x, y]);
      }
      putaran.push(ps);
      a.splice(1, 0, a.pop());
    }
    if (duaKali) putaran.push(...putaran.map(r => r.map(([x, y]) => [y, x])));
    return putaran;
  }

  /** Membuat laga fase grup. grupList: [[{id,nama},...], ...] */
  function buatLagaGrup({ caborId, prefix, grupList, duaKali = false }) {
    const out = [];
    grupList.forEach((anggota, gi) => {
      const lb = labelGrup(gi);
      roundRobin(anggota.map(t => t.id), { duaKali }).forEach((rd, ri) => {
        rd.forEach(([a, b], k) => {
          const ta = anggota.find(t => t.id === a), tb = anggota.find(t => t.id === b);
          out.push({
            id: `${prefix}_G${lb}_R${ri + 1}_M${k + 1}`, caborId, babak: `Grup ${lb}`, grup: lb, urutanBabak: ri + 1, matchNo: gi * 100 + k + 1,
            status: "upcoming", mode: "1v1", tanggal: "", jam: "", jamSelesai: "", lokasi: "",
            timAId: ta.id, timA: ta.nama, skorA: 0, timBId: tb.id, timB: tb.nama, skorB: 0, nextMatchId: "", nextSlot: ""
          });
        });
      });
    });
    return out;
  }

  function hasilLaga(m) {
    // mengembalikan 'A' | 'B' | 'S' (seri) untuk laga selesai
    if (m.pemenangId) return m.pemenangId === m.timAId ? "A" : (m.pemenangId === m.timBId ? "B" : "S");
    const a = Number(m.skorA || 0), b = Number(m.skorB || 0);
    return a > b ? "A" : (b > a ? "B" : "S");
  }

  function hitungKlasemenGrup(matches, caborId, { poinMenang = 3, poinSeri = 1, poinKalah = 0 } = {}) {
    const lagaGrup = arr(matches).filter(m => m.caborId === caborId && m.grup);
    const tabel = {};
    const ambil = (g, id, nama) => (tabel[g] = tabel[g] || {})[id] || (tabel[g][id] = { id, nama, grup: g, main: 0, menang: 0, seri: 0, kalah: 0, gm: 0, gk: 0, sg: 0, poin: 0 });
    lagaGrup.forEach(m => { ambil(m.grup, m.timAId, m.timA); ambil(m.grup, m.timBId, m.timB); });
    const selesai = lagaGrup.filter(m => m.status === "finished");
    selesai.forEach(m => {
      const A = ambil(m.grup, m.timAId, m.timA), B = ambil(m.grup, m.timBId, m.timB);
      const sa = Number(m.skorA || 0), sb = Number(m.skorB || 0), h = hasilLaga(m);
      A.main++; B.main++; A.gm += sa; A.gk += sb; B.gm += sb; B.gk += sa;
      if (h === "A") { A.menang++; B.kalah++; A.poin += poinMenang; B.poin += poinKalah; }
      else if (h === "B") { B.menang++; A.kalah++; B.poin += poinMenang; A.poin += poinKalah; }
      else { A.seri++; B.seri++; A.poin += poinSeri; B.poin += poinSeri; }
    });
    const hasil = {}, lengkap = {};
    Object.keys(tabel).sort().forEach(g => {
      const baris = Object.values(tabel[g]);
      baris.forEach(b => { b.sg = b.gm - b.gk; });
      baris.sort((x, y) => y.poin - x.poin || y.sg - x.sg || y.gm - x.gm || String(x.nama).localeCompare(String(y.nama)));
      // head-to-head untuk kelompok yang seri penuh (poin, selisih, gol)
      let i = 0; const urut = [];
      while (i < baris.length) {
        let j = i + 1;
        while (j < baris.length && baris[j].poin === baris[i].poin && baris[j].sg === baris[i].sg && baris[j].gm === baris[i].gm) j++;
        const blok = baris.slice(i, j);
        if (blok.length > 1) {
          const ids = blok.map(b => b.id), mini = {};
          ids.forEach(id => { mini[id] = { poin: 0, sg: 0 }; });
          selesai.filter(m => m.grup === g && ids.includes(m.timAId) && ids.includes(m.timBId)).forEach(m => {
            const sa = Number(m.skorA || 0), sb = Number(m.skorB || 0), h = hasilLaga(m);
            mini[m.timAId].sg += sa - sb; mini[m.timBId].sg += sb - sa;
            if (h === "A") mini[m.timAId].poin += poinMenang; else if (h === "B") mini[m.timBId].poin += poinMenang;
            else { mini[m.timAId].poin += poinSeri; mini[m.timBId].poin += poinSeri; }
          });
          blok.sort((x, y) => mini[y.id].poin - mini[x.id].poin || mini[y.id].sg - mini[x.id].sg || String(x.nama).localeCompare(String(y.nama)));
        }
        urut.push(...blok); i = j;
      }
      urut.forEach((b, k) => { b.peringkat = k + 1; });
      hasil[g] = urut;
      const laga = lagaGrup.filter(m => m.grup === g);
      lengkap[g] = laga.length > 0 && laga.every(m => m.status === "finished");
    });
    return { grup: hasil, lengkap };
  }

  /** Membuat babak gugur setelah fase grup (penempatan peserta berupa placeholder "G:A:1"). */
  function buatGugurDariGrup({ caborId, prefix, jumlahGrup, lolosPerGrup = 2, juara3 = true }) {
    const G = jumlahGrup, N = lolosPerGrup, Q = G * N, p = pangkatDua(Math.max(2, Q));
    const posisi = posisiUnggulan(p);
    const sumber = (no) => { const r = Math.floor((no - 1) / G) + 1, g = (no - 1) % G; return `G:${labelGrup(g)}:${r}`; };
    const teksSumber = (s) => { const [, g, r] = s.split(":"); return r === "1" ? `Juara Grup ${g}` : (r === "2" ? `Runner-up Grup ${g}` : `Peringkat ${r} Grup ${g}`); };
    const slot = posisi.map(no => (no <= Q ? sumber(no) : null));

    const rounds = [];
    let jml = p / 2, nb = 1;
    while (jml >= 1) {
      const nama = jml === 1 ? "Final" : (jml === 2 ? "Semifinal" : `${jml * 2} Besar`);
      const lst = [];
      for (let i = 0; i < jml; i++) {
        lst.push({
          id: `${prefix}_K${nb}_M${i + 1}`, caborId, babak: nama, urutanBabak: 50 + nb, matchNo: i + 1,
          status: "upcoming", mode: "1v1", tanggal: "", jam: "", jamSelesai: "", lokasi: "",
          timAId: "", timA: "TBD", skorA: 0, timBId: "", timB: "TBD", skorB: 0, nextMatchId: "", nextSlot: "", sumberA: "", sumberB: ""
        });
      }
      rounds.push(lst);
      if (jml === 1) break;
      jml /= 2; nb++;
    }
    for (let r = 0; r < rounds.length - 1; r++) {
      rounds[r].forEach((m, i) => { m.nextMatchId = rounds[r + 1][Math.floor(i / 2)].id; m.nextSlot = i % 2 === 0 ? "A" : "B"; });
    }
    // babak pertama; bye = peserta langsung ke babak berikutnya
    const hapus = new Set();
    rounds[0].forEach((m, i) => {
      const a = slot[i * 2], b = slot[i * 2 + 1];
      if (a && b) { m.sumberA = a; m.timA = teksSumber(a); m.sumberB = b; m.timB = teksSumber(b); }
      else {
        const s = a || b;
        hapus.add(m.id);
        const next = rounds[1] && rounds[1].find(x => x.id === m.nextMatchId);
        if (next && s) { next[`sumber${m.nextSlot}`] = s; next[`tim${m.nextSlot}`] = teksSumber(s); }
      }
    });
    let semua = rounds.flat().filter(m => !hapus.has(m.id));
    if (juara3 && rounds.length >= 2) {
      const semi = rounds[rounds.length - 2];
      if (semi.length === 2) {
        const j3 = { id: `${prefix}_J3`, caborId, babak: "Juara 3", urutanBabak: 50 + rounds.length, matchNo: 2, status: "upcoming", mode: "1v1", tanggal: "", jam: "", jamSelesai: "", lokasi: "", timAId: "", timA: "TBD", skorA: 0, timBId: "", timB: "TBD", skorB: 0, nextMatchId: "", nextSlot: "" };
        semi[0].loserNextMatchId = j3.id; semi[0].loserNextSlot = "A";
        semi[1].loserNextMatchId = j3.id; semi[1].loserNextSlot = "B";
        semua.push(j3);
      }
    }
    return semua;
  }

  /** Menghitung pengisian slot gugur dari hasil grup. Mengembalikan daftar perubahan. */
  function lanjutkanGrup(matches, caborId, opsiKlasemen = {}) {
    const semua = arr(matches);
    const { grup, lengkap } = hitungKlasemenGrup(semua, caborId, opsiKlasemen);
    const updates = [];
    semua.filter(m => m.caborId === caborId && !m.grup && (m.sumberA || m.sumberB)).forEach(m => {
      ["A", "B"].forEach(sisi => {
        const src = m[`sumber${sisi}`]; if (!src) return;
        const [, g, r] = src.split(":");
        let idBaru = "", namaBaru = null;
        if (lengkap[g] && grup[g] && grup[g][Number(r) - 1]) { idBaru = grup[g][Number(r) - 1].id; namaBaru = grup[g][Number(r) - 1].nama; }
        if (namaBaru !== null) {
          if (m[`tim${sisi}Id`] !== idBaru) updates.push({ id: m.id, sisi, timId: idBaru, tim: namaBaru });
        } else if (m[`tim${sisi}Id`] && (m.status || "upcoming") === "upcoming") {
          const teks = r === "1" ? `Juara Grup ${g}` : (r === "2" ? `Runner-up Grup ${g}` : `Peringkat ${r} Grup ${g}`);
          updates.push({ id: m.id, sisi, timId: "", tim: teks });
        }
      });
    });
    return updates;
  }

  /* ───────────── Daftar pemain (roster) ───────────── */
  function validasiRoster({ rosters = {}, lomba = [], peserta = [], aturan = {} }) {
    const isu = [];
    const maxLomba = Number(aturan.maxLombaPerSiswa || 0);
    const pes = arr(peserta);
    const jmlPerSiswa = {};
    arr(lomba).forEach(c => {
      const lst = pes.filter(p => p.jenis !== "individu" && (!p.caborIds || !p.caborIds.length || p.caborIds.includes(c.id)));
      if (c.jenisPeserta === "tim-roster") {
        lst.forEach(p => {
          const nm = arr(rosters[c.id] && rosters[c.id][p.id]).map(x => (typeof x === "string" ? x : x.nama)).filter(Boolean);
          if (!nm.length) { isu.push({ tingkat: "peringatan", pesan: `${c.nama}: ${p.nama} belum punya daftar pemain.` }); return; }
          if (c.minPemain && nm.length < c.minPemain) isu.push({ tingkat: "error", pesan: `${c.nama}: ${p.nama} hanya ${nm.length} pemain (minimal ${c.minPemain}).` });
          if (c.maxPemain && nm.length > c.maxPemain) isu.push({ tingkat: "error", pesan: `${c.nama}: ${p.nama} ada ${nm.length} pemain (maksimal ${c.maxPemain}).` });
          const lihat = new Set();
          nm.forEach(n => { const k = normNama(n); if (lihat.has(k)) isu.push({ tingkat: "peringatan", pesan: `${c.nama}: nama "${n}" tertulis dua kali di ${p.nama}.` }); lihat.add(k); });
        });
      }
    });
    Object.keys(rosters || {}).forEach(cid => {
      Object.keys(rosters[cid] || {}).forEach(kid => {
        arr(rosters[cid][kid]).map(x => (typeof x === "string" ? x : x.nama)).filter(Boolean).forEach(n => {
          const k = `${normNama(n)}|${kid}`;
          (jmlPerSiswa[k] = jmlPerSiswa[k] || { nama: n, kelas: kid, lomba: new Set() }).lomba.add(cid);
        });
      });
    });
    if (maxLomba > 0) {
      Object.values(jmlPerSiswa).forEach(s => {
        if (s.lomba.size > maxLomba) isu.push({ tingkat: "error", pesan: `${s.nama} (${s.kelas}) ikut ${s.lomba.size} lomba, melebihi batas ${maxLomba}.` });
      });
    }
    return isu;
  }

  /** Jadwal satu kelas/peserta lintas lomba, terurut waktu. */
  function jadwalPeserta(matches, pesertaId) {
    return arr(matches).filter(m => idPesertaMatch(m).includes(pesertaId))
      .sort((a, b) => `${a.tanggal || "9999"} ${a.jam || "99:99"}`.localeCompare(`${b.tanggal || "9999"} ${b.jam || "99:99"}`));
  }

  return {
    jamKeMenit, menitKeJam, normNama, parseIstirahat, tambahHari, buatRng, acak, pangkatDua, namaTampil,
    parseBaris, cocokkanCabor, validasiImpor, bacaTabelPeserta,
    kunciResource, deteksiBentrok, petaBentrok, deteksiBentrokUntuk, susunJadwal, geserJadwal,
    posisiUnggulan, susunUrutanUndian, bagiGrup, roundRobin, buatLagaGrup, hitungKlasemenGrup, buatGugurDariGrup, lanjutkanGrup,
    validasiRoster, jadwalPeserta, labelGrup
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = ArenaEngine;
