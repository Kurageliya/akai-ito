// Arcade: tiap kolom jadi mesin arcade (Player 1 merah, Player 2 biru) di atas lantai kotak-kotak.
// Berdua: nama di dua papan nama diikat satu simpul melintasi celah di antara mesin.
// Ukuran dari tema.html (320×480) dikali 3,75.
// Elemen (elemen.js, aset/elemen/arcade/<nama>.webp): capit mesin capit turun dari luar pinggir atas kanvas di samping
// papan nama, hati di cakarnya di samping pojok atas layar. Tuas dan tombol di panel diganti gambar (lapisan
// mesin-arcade kendali: false). Koin di lantai di pojok bawah, karcis hadiah tumpah di lantai, boneka kelinci duduk di
// pojok panel. Berdua: capit di sisi luar tiap mesin. Tulisan "P1" diukur dari hurufnya (zona 'huruf'), jadi kabel
// capit boleh lewat di sampingnya.
const KUNING = '#F7C744';
const huruf = { huruf: 'Press Start 2P', ukuran: 31.875, warna: KUNING };

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Polaroid 1200 = seluruh kanvas); x, y dari jangkar di foto
 * (mesin mengikuti fotonya, jadi letak di panel sama di semua bentuk). o: hanya di kolom orang itu (berdua).
 */
// capit di sisi kiri (fx 0) atau kanan (fx 1) foto pertama, x: jarak tengahnya ke luar dari pinggir foto. Pinggir atas
// gambar (ujung kabel) di luar kanvas, cakarnya di bawah papan nama
const capit = (fx, lebar, x, y, o = null) => ({ nama: 'capit', z: 'atas', orang: o, di: 'foto', foto: 0, jangkar: [fx, 0],
  x: fx ? x : -x, y, titik: [0.5, 0], lebar, rasio: 0.422, dorong: [fx ? 1 : -1, 0] });
// tuas dan tombol di panel (di bawah foto terakhir): bagian mesin, jadi 'bawah'. Tuas: titik = dasar kotaknya; tuas mesin
// kanan dekat celah tengah, tapi tetap di dalam mesinnya, di sisi garis guntingnya sendiri (lintasCelah)
const tuas = (lebar, x, y) => ({ nama: 'tuas', z: 'bawah', di: 'foto', foto: -1, jangkar: [0, 1], x, y, titik: [0.5, 1],
  lebar, rasio: 0.765, lintasCelah: true });
const tombol = (lebar, x, y) => ({ nama: 'tombol', z: 'bawah', di: 'foto', foto: -1, jangkar: [1, 1], x: -x, y,
  titik: [0.5, 0.5], lebar, rasio: 1.604 });
// boneka kelinci duduk di pojok kanan panel; titik = alas kakinya
const boneka = (lebar, x, y, o = null) => ({ nama: 'boneka', z: 'atas', orang: o, di: 'foto', foto: -1, jangkar: [1, 1],
  x, y, titik: [0.5, 0.98], lebar, rasio: 0.668, dorong: [1, 1] });
// koin di lantai di pojok kiri bawah, keluar dari pinggir kiri
const koin = (lebar, x, y, o = null) => ({ nama: 'koin', z: 'atas', orang: o, di: 'foto', foto: -1, jangkar: [0, 1],
  x: -x, y, titik: [0.5, 0.5], lebar, rasio: 1.283, dorong: [-1, 1] });
// karcis hadiah tumpah di lantai, keluar dari pinggir bawah
const tiket = (lebar, x, y, o = null) => ({ nama: 'tiket', z: 'atas', orang: o, di: 'foto', foto: -1, jangkar: [0.5, 1],
  x, y, titik: [0.5, 0.5], lebar, putar: -5, rasio: 1.954, dorong: [0, 1] });

// strip 600: capit di kiri, tuas dan tombol di panel, koin, karcis, dan boneka di bawah
const strip = [capit(0, 0.29, 0.06, -0.383), tuas(0.22, 0.098, 0.325), tombol(0.3, 0.233, 0.225), tiket(0.45, 0, 0.36),
  koin(0.22, 0.068, 0.363), boneka(0.27, 0.035, 0.4)];
// Polaroid 1200: satu mesin lebar
const polaroid = [capit(0, 0.18, 0.033, -0.192), tuas(0.13, 0.068, 0.1625), tombol(0.17, 0.1475, 0.113), tiket(0.28, 0, 0.183),
  koin(0.13, 0.045, 0.187), boneka(0.17, 0.019, 0.216)];
// berdua: capit di sisi luar tiap mesin, tuas dan tombol di tiap mesin; koin dan karcis di mesin kiri, boneka di kanan
const berdua = [capit(0, 0.29, 0.06, -0.383, 0), capit(1, 0.29, 0.06, -0.383, 1), tuas(0.22, 0.098, 0.325),
  tombol(0.3, 0.233, 0.225), tiket(0.45, 0, 0.36, 0), koin(0.22, 0.068, 0.363, 0), boneka(0.27, 0.035, 0.4, 1)];

export default {
  id: 'arcade', nama: 'Arcade', koleksi: 'lucu',
  ket: 'Dua mesin arcade: Player 1 dan Player 2, capit dengan hati, koin, karcis hadiah, dan boneka kelinci. Lantai kotak-kotak.',
  // kotak (sendiri, dua kolom) tidak: dua mesin untuk satu orang terasa aneh
  cocok: ['strip4', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['400 32px "Press Start 2P"'],
  latar: { warna: '#F1E6D2' },
  pinggir: [30, 56.25, 15], celah: [37.5, 18.75],
  // kartu = satu mesin; kepala = papan nama + atas layar, kaki = bawah layar + panel tombol + kaki mesin
  kartu: { pinggir: [0, 48.75, 0] },
  kepala: { tinggi: 187.5 },
  kaki: { tinggi: 255 },
  foto: { filter: 'asli' },
  elemen: berdua,
  lapisan: [
    { jenis: 'lantai', di: 'kanvas', belakang: true, tinggi: 157.5, kotak: 37.5, warna: '#1E1E1E', alfa: 0.9 },
    { jenis: 'mesin-arcade', di: 'kartu', belakang: true, warna: [['#D93A2B', '#A82A1F'], ['#2F5DA8', '#22467F']], kendali: false },
    { jenis: 'teks', di: 'kartu', x: 'tengah', y: 27, kotakTinggi: 48, isi: 'P{ke}', ...huruf, zona: 'huruf' },
    { jenis: 'nama-kolom', di: 'kanvas', dari: 'kartu', y: 99, isi: '{nama}', besar: true, ...huruf, maksLebar: 0.8, ikat: 420, sela: 0.25 },
  ],
  khusus: {
    strip4: { pinggir: [30, 37.5, 15], elemen: strip },
    strip3: { pinggir: [30, 37.5, 15], elemen: strip },
    polaroid: { skala: 'lembar', pinggir: [30, 75, 15], elemen: polaroid },
  },
};
