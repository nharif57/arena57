/**
 * data-master.js — DATA AWAL ARENA57 (template cabang lomba & kelas)
 *
 * File ini HANYA berisi data (daftar lomba dan daftar kelas), bukan tampilan.
 * Dipakai oleh dua halaman:
 *   1. admin.html → tombol "📥 Muat Template" menyalin data ini ke Firebase.
 *   2. index.html → tampilan cadangan jika database Firebase masih KOSONG.
 *
 * Setelah data masuk ke Firebase, semua perubahan (tambah/ubah/hapus lomba
 * dan kelas) dilakukan lewat halaman admin, bukan lewat file ini.
 *
 * ─────────────────────────────────────────────────────────────
 * CARA MENGUBAH DATA (aman untuk pemula)
 * ─────────────────────────────────────────────────────────────
 * • Tambah lomba : salin satu baris { ... }, tempel di bawahnya, ubah isinya.
 *                  Jangan lupa tanda koma (,) di akhir baris.
 * • Hapus lomba  : hapus satu baris { ... } utuh.
 * • id           : huruf kecil, angka, dan tanda minus (-) saja. Harus unik.
 * • mesin        : pilih salah satu dari lima di bawah ini.
 *
 *     "timer-team" → Babak + timer          (Futsal, Basket, Handball)
 *     "rally-set"  → Game/Set sampai poin   (Bulu Tangkis, Tenis Meja)
 *     "chess"      → Duel & catur           (Catur, duel 1 lawan 1)
 *     "quiz"       → Kuis banyak regu       (Cerdas Cermat)
 *     "judge"      → Penilaian juri         (Seni, Vokal, Tari)
 *
 * jenisPeserta   : "tim"        → cukup nama tim/kelas (class meeting)
 *                  "tim-roster" → tim dengan daftar pemain (event resmi). Boleh tambah minPemain / maxPemain
 *                  "perorangan" → peserta siswa per siswa (misal catur tunggal)
 */

const MASTER_CABOR = [
  { id: "futsal",        nama: "Futsal",        ikon: "⚽", kategori: "Olahraga", mesin: "timer-team", jenisPeserta: "tim", urutan: 1 },
  { id: "basket",        nama: "Bola Basket",   ikon: "🏀", kategori: "Olahraga", mesin: "timer-team", jenisPeserta: "tim", urutan: 2 },
  { id: "bulu-tangkis",  nama: "Bulu Tangkis",  ikon: "🏸", kategori: "Olahraga", mesin: "rally-set", jenisPeserta: "tim",  urutan: 3 },
  { id: "tenis-meja",    nama: "Tenis Meja",    ikon: "🏓", kategori: "Olahraga", mesin: "rally-set", jenisPeserta: "tim",  urutan: 4 },
  { id: "catur",         nama: "Catur",         ikon: "♟️", kategori: "Akademik", mesin: "chess", jenisPeserta: "tim",      urutan: 5 },
  { id: "cerdas-cermat", nama: "Cerdas Cermat", ikon: "🧠", kategori: "Akademik", mesin: "quiz", jenisPeserta: "tim",       urutan: 6 },
  { id: "vokal-grup",    nama: "Vokal Grup",    ikon: "🎤", kategori: "Seni",     mesin: "judge", jenisPeserta: "tim",      urutan: 7 }
];

/**
 * DAFTAR KELAS PESERTA
 * Dibuat otomatis dari pengaturan di bawah → default: 7A–7H, 8A–8H, 9A–9H (24 kelas).
 */
const PENGATURAN_KELAS = {
  jenjang: ["7", "8", "9"],                              // tingkat kelas
  huruf: ["A", "B", "C", "D", "E", "F", "G", "H"],       // rombel per tingkat
  ikutSemuaLomba: true                                   // true = tiap kelas otomatis terdaftar di semua lomba
};

const MASTER_TIM = PENGATURAN_KELAS.jenjang.flatMap(j =>
  PENGATURAN_KELAS.huruf.map(h => ({
    id: `kelas-${j}${h.toLowerCase()}`,   // contoh: kelas-7a
    nama: `${j}${h}`,                     // contoh: 7A
    jenjang: j,                           // dipakai untuk label "Kelas 7", "Kelas 8", "Kelas 9"
    caborIds: PENGATURAN_KELAS.ikutSemuaLomba ? MASTER_CABOR.map(c => c.id) : []
  }))
);
