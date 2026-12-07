/**
 * ARENA57 — Master Data Cabang Lomba & Peserta/Tim
 * Digunakan oleh Panel Admin & Halaman Live Score (SMPN 57 Surabaya)
 */

(function (global) {
  "use strict";

  const MASTER_CABOR = [
    {
      id: "futsal",
      nama: "Futsal Putra",
      kategori: "Olahraga Tim",
      mode: "timer-team",
      targetPoin: 0,
      durasiMenit: 10,
      jumlahGame: 1,
      poinMenang: 30,
      poinSeri: 15,
      poinKalah: 10,
      pesertaPerLaga: 2,
      deskripsi: "Pertandingan futsal antar kelas dengan waktu pertandingan terukur."
    },
    {
      id: "voli",
      nama: "Bola Voli",
      kategori: "Olahraga Tim",
      mode: "best-of-3",
      targetPoin: 25,
      durasiMenit: 0,
      jumlahGame: 3,
      poinMenang: 30,
      poinSeri: 0,
      poinKalah: 10,
      pesertaPerLaga: 2,
      deskripsi: "Sistem Best-of-3 (2 kemenangan set/game untuk menang laga)."
    },
    {
      id: "badminton",
      nama: "Bulu Tangkis",
      kategori: "Raketsport",
      mode: "best-of-3",
      targetPoin: 21,
      durasiMenit: 0,
      jumlahGame: 3,
      poinMenang: 30,
      poinSeri: 0,
      poinKalah: 10,
      pesertaPerLaga: 2,
      deskripsi: "Sistem Best-of-3 rally point target 21 poin."
    },
    {
      id: "basket",
      nama: "Basket 3x3",
      kategori: "Olahraga Tim",
      mode: "points-race",
      targetPoin: 15,
      durasiMenit: 8,
      jumlahGame: 1,
      poinMenang: 30,
      poinSeri: 0,
      poinKalah: 10,
      pesertaPerLaga: 2,
      deskripsi: "Perlombaan poin ke target skor atau batas waktu."
    },
    {
      id: "estafet",
      nama: "Estafet / Lari Cepat",
      kategori: "Atletik",
      mode: "multi",
      targetPoin: 1,
      durasiMenit: 0,
      jumlahGame: 1,
      poinMenang: 30,
      poinSeri: 0,
      poinKalah: 10,
      pesertaPerLaga: 7,
      deskripsi: "Perlombaan multi-regu serentak dengan penentuan peringkat/juara."
    },
    {
      id: "cerdas-cermat",
      nama: "Cerdas Cermat Informatika",
      kategori: "Akademik & KKA",
      mode: "quiz",
      targetPoin: 100,
      durasiMenit: 15,
      jumlahGame: 1,
      poinMenang: 30,
      poinSeri: 0,
      poinKalah: 10,
      pesertaPerLaga: 2,
      deskripsi: "Penilaian poin soal benar/salah dengan tombol penalti & bonus."
    },
    {
      id: "senam-kreasi",
      nama: "Senam Kreasi / Ritma",
      kategori: "Seni & Gerak",
      mode: "judge",
      targetPoin: 100,
      durasiMenit: 5,
      jumlahGame: 1,
      poinMenang: 30,
      poinSeri: 0,
      poinKalah: 10,
      pesertaPerLaga: 2,
      deskripsi: "Penilaian berbasis skor/poin juri secara langsung."
    }
  ];

  const DAFTAR_KELAS_9 = [
    { id: "kls-9a", nama: "Tim Kelas 9A", kelas: "9A", caborDefault: "all" },
    { id: "kls-9b", nama: "Tim Kelas 9B", kelas: "9B", caborDefault: "all" },
    { id: "kls-9c", nama: "Tim Kelas 9C", kelas: "9C", caborDefault: "all" },
    { id: "kls-9d", nama: "Tim Kelas 9D", kelas: "9D", caborDefault: "all" },
    { id: "kls-9e", nama: "Tim Kelas 9E", kelas: "9E", caborDefault: "all" },
    { id: "kls-9f", nama: "Tim Kelas 9F", kelas: "9F", caborDefault: "all" },
    { id: "kls-9g", nama: "Tim Kelas 9G", kelas: "9G", caborDefault: "all" }
  ];

  // MASTER_TIM dibuat per cabor agar mudah difilter maupun dipakai lintas cabor
  const MASTER_TIM = MASTER_CABOR.flatMap((cabor) =>
    DAFTAR_KELAS_9.map((kls) => ({
      id: `${cabor.id}-${kls.id}`,
      nama: kls.nama,
      kelas: kls.kelas,
      caborId: cabor.id,
      caborNama: cabor.nama
    }))
  );

  function cloneMasterCabor() {
    return MASTER_CABOR.map((item) => ({ ...item }));
  }

  function cloneMasterTim(caborId = null) {
    const list = caborId
      ? MASTER_TIM.filter((t) => t.caborId === caborId)
      : MASTER_TIM;
    return list.map((item) => ({ ...item }));
  }

  // Ekspos ke global scope (window / globalThis) agar kompatibel dengan semua skrip lama & baru
  global.MASTER_CABOR = MASTER_CABOR;
  global.MASTER_TIM = MASTER_TIM;
  global.DAFTAR_KELAS_9 = DAFTAR_KELAS_9;
  global.ARENA57_MASTER = {
    version: "2026.12-upgraded",
    getCabor: cloneMasterCabor,
    getTim: cloneMasterTim,
    getDaftarKelas: () => DAFTAR_KELAS_9.map((k) => ({ ...k }))
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
