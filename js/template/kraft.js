// Kraft: kertas cokelat, foto berbingkai putih agak miring, selotip kuning, tulisan tangan.
// Elemen (elemen.js, aset/elemen/kraft/<nama>.webp): tali rami dengan dua jepitan melintasi pinggir atas baris foto
// pertama, jadi foto seolah digantung di tali (selotip mulai baris kedua); daun dan bunga kering, pensil, gunting, dan
// label kraft di pinggir dan pojok; klip kertas di pinggir satu foto.

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas); x, y dari jangkar.
 * o: hanya di kolom orang itu (berdua).
 */
// tali di pinggir atas foto pertama (strip sendiri) atau melintasi seluruh kanvas (dua foto sebaris, satu jepitan per
// foto); titik = garis tali
const tali = (lebar, y, kanvas) => ({ nama: 'tali-jepit', z: 'atas', ...(kanvas ? { di: 'kanvas' } : { di: 'foto', foto: 0, datar: 'kolom' }),
  jangkar: [0.5, 0], y, titik: [0.5, 0.69], lebar, putar: -1.5, rasio: 3.85 });
// barang di pinggir kiri (fx 0) atau kanan (fx 1) kolom, di bawah foto ke-foto; keluar dari pinggir
const samping = (nama, rasio, fx, foto, lebar, putar, x = 0.03, y = 0.02, o = null) => ({ nama, z: 'atas', orang: o, di: 'foto', foto,
  datar: 'kolom', jangkar: [fx, 1], x: fx ? -x : x, y, titik: [0.5, 0.5], lebar, putar, rasio, dorong: [fx ? 1 : -1, 0] });
const daun = (fx, foto, lebar, ...a) => samping('daun', 0.823, fx, foto, lebar, fx ? 35 : -35, ...a);
const pensil = (fx, foto, lebar, ...a) => samping('pensil', 0.523, fx, foto, lebar, 12, ...a);
const gunting = (fx, foto, lebar, ...a) => samping('gunting', 0.668, fx, foto, lebar, fx ? -32 : 32, ...a);
const bunga = (fx, foto, lebar, ...a) => samping('bunga', 0.757, fx, foto, lebar, fx ? -28 : 28, ...a);
const label = (fx, foto, lebar, ...a) => samping('label', 0.623, fx, foto, lebar, fx ? 14 : -14, ...a);
// klip menjepit pinggir foto ke-foto di titik [fx, fy] foto itu (bawaan: pinggir atas dekat pojok kanan); putar 90: pinggir kanan
const klip = (foto, lebar, o = null, [fx, fy] = [0.86, 0], putar = 8) => ({ nama: 'klip', z: 'atas', orang: o, di: 'foto', foto,
  jangkar: [fx, fy], titik: [0.5, 0.3], lebar, putar, rasio: 0.703 });

// label kraft tergantung di tali, di pojok kiri atas (Kotak)
const gantung = lebar => ({ nama: 'label', z: 'atas', jangkar: [0, 0], x: 0.07, y: 0.02, titik: [0.45, 0.05], lebar, putar: -8,
  rasio: 0.623, dorong: [-1, 0] });
// lembar 1200: bunga dan gunting tergeletak di ruang di atas tanggal, di bawah foto kiri (fKiri) dan kanan (fKanan)
const tergeletak = (fKiri, fKanan, y) => [
  { ...samping('bunga', 0.757, 0, fKiri, 0.18, 80, 0.13, y), dorong: [-1, 0] },
  { ...samping('gunting', 0.668, 1, fKanan, 0.14, -75, 0.14, y), dorong: [1, 0] },
];

// strip: daun di kiri dan pensil di kanan di sela foto, gunting dan bunga di pinggir foto terakhir
const strip = [tali(1.15, -0.015), klip(1, 0.14, null, [0.14, 0], -8), daun(0, 1, 0.4), pensil(1, 0, 0.2), gunting(1, 2, 0.32), bunga(0, -1, 0.36, 0.04, -0.2)];
// berdua: tali melintasi dua foto baris pertama; daun, bunga, dan label di kolom kiri, pensil, gunting, dan klip (di
// pinggir kanan foto terakhir) di kolom kanan. Berdua 4 foto (dua baris): bunga dan pensil di samping baris pertama,
// daun dan gunting di samping baris kedua, klip di pinggir atas foto kiri bawah.
const berdua = [tali(0.86, 0.025, true), daun(0, 0, 0.4, 0.03, 0.02, 0), bunga(0, 1, 0.36, 0.04, 0.02, 0), label(0, -1, 0.22, 0.1, -0.25, 0),
  pensil(1, 0, 0.2, 0.03, 0.02, 1), gunting(1, 1, 0.32, 0.03, 0.02, 1), klip(-1, 0.14, 1, [1, 0.6], 90)];
const berdua4 = [tali(0.86, 0.025, true), bunga(0, 0, 0.32, 0.04, -0.25, 0), daun(0, -1, 0.36, 0.03, -0.15, 0),
  pensil(1, 0, 0.2, 0.03, -0.25, 1), gunting(1, -1, 0.3, 0.03, -0.15, 1), klip(-1, 0.14, 0, [0.14, 0], -8)];

export default {
  id: 'kraft', nama: 'Kraft', koleksi: 'vintage',
  ket: 'Kertas cokelat, foto berbingkai putih digantung di tali dan ditempel selotip, daun kering, gunting, tulisan tangan.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['600 90px Caveat'],
  latar: { warna: '#C59F73', pola: 'kraft' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 140 },
  foto: { bingkai: { warna: '#FFFDF8', tebal: 18 }, filter: 'asli', miring: [-1.8, 1.4] },
  elemen: berdua,
  lapisan: [
    // selotip di foto yang (baris + kolom) genap, ikut miring bersama fotonya; baris pertama sudah digantung di tali
    { jenis: 'selotip', di: 'foto', dariBaris: 1, warna: 'rgba(240,207,98,.82)', kiri: 0.36, lebar: 0.3, naik: 27, tinggi: 51, putar: [-5, 4] },
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}',
      huruf: 'Caveat', tebal: 600, ukuran: 90, warna: '#3A2716' },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'Caveat', tebal: 600, ukuran: 90, warna: '#3A2716',
      ikat: 168, bawah: { isi: '{judul}', ukuran: 54 } },
  ],
  teksBebas: { judul: '{tanggal}' },
  khusus: {
    strip4: { elemen: strip },
    strip3: { elemen: [tali(1.15, -0.015), klip(1, 0.14, null, [0, 0.55], -90), daun(0, 0, 0.4), pensil(1, 0, 0.2), gunting(1, 1, 0.32), bunga(0, -1, 0.36, 0.04, -0.2)] },
    // Kotak: daun di silang tengah, label tergantung di tali, bunga dan gunting tergeletak di atas tanggal
    kotak: { elemen: [tali(1.04, 0.022, true), klip(3, 0.07), { ...daun(0, 0, 0.2), datar: null, jangkar: [1, 1], x: 0.011, y: 0.011, dorong: null },
      gantung(0.11), ...tergeletak(-2, -1, -0.045)] },
    polaroid: { elemen: [tali(1.15, 0.05), klip(0, 0.12, null, [1, 0.62], 90), daun(0, 0, 0.32, 0.03, -0.55), pensil(1, 0, 0.18, 0.02, -0.6),
      ...tergeletak(0, 0, -0.076)] },
    berdua4: { elemen: berdua4 },
  },
};
