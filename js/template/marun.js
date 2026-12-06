// Scrapbook marun: kain marun, foto berbingkai krem yang miring, piringan hitam, segel lilin, catatan
// tulisan tangan. Berdua: dua nama diikat simpul di dalam catatan. Ukuran dari tema.html (320×480) dikali 3,75.
const MARUN = '#5B1A22', KRIM = '#F3EAD8';
const tulisan = { huruf: 'Caveat', tebal: 600, warna: MARUN };

/** Hiasan di kaki: piringan hitam di pojok kiri bawah, catatan di tengah, segel lilin di kanan. */
function hiasanKaki({ piringan, segel, catatan = 127.5 }) {
  return [
    { jenis: 'piringan', di: 'kanvas', ...piringan },
    { jenis: 'catatan', di: 'kanvas', x: 'tengah', dariBawah: catatan, lebar: 487.5, pad: [45, 45, 37.5], putar: -3, warna: KRIM,
      baris: [
        { isi: '{catatan}', ...tulisan, ukuran: 71.25, garis: 1, maksBaris: 2 },
        { nama: true, mode: 'berdua', ...tulisan, ukuran: 48.75, garis: 1.2, ikat: 127.5, jarak: 11.25, alfa: 0.8 },
        { isi: '{tanggal}', mode: 'sendiri', ...tulisan, ukuran: 48.75, garis: 1.2, jarak: 11.25, alfa: 0.8 },
      ] },
    { jenis: 'segel', di: 'kanvas', ...segel },
  ];
}

const selotip = { jenis: 'selotip', di: 'foto', pertama: true, warna: 'rgba(232,214,180,.85)', kiri: 0.34, lebar: 0.306, naik: 26.25, tinggi: 48.75, putar: [-6] };
const lebar = { piringan: { x: 120, dariBawah: 180, r: 239 }, segel: { dariKanan: 202.5, dariBawah: 217.5, ukuran: 210 } };
// strip sempit: kaki lebih pendek supaya foto lebih besar; segel menempel di pojok catatan seperti segel surat
const sempit = { piringan: { x: 30, dariBawah: 60, r: 140 }, segel: { dariKanan: 75, dariBawah: 325, ukuran: 120 }, catatan: 70 };

export default {
  id: 'marun', nama: 'Scrapbook marun', koleksi: 'vintage',
  ket: 'Latar kain marun, foto berbingkai krem miring, piringan hitam, segel lilin, dan catatan tulisan tangan.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['600 71px Caveat'],
  latar: { warna: MARUN, pola: 'marun' },
  pinggir: [67.5, 105], celah: [60, 37.5],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 470 },
  // bingkai krem seperti foto cetak: pinggir bawah lebih tebal, dipasang di luar foto
  foto: { bingkai: { warna: KRIM, tebal: [18.75, 18.75, 48.75, 18.75], bayang: { warna: 'rgba(0,0,0,.25)', y: 7.5 } },
    filter: 'asli', miring: [-2.2, 1.6, 1.3, -1.5] },
  lapisan: [selotip, ...hiasanKaki(lebar)],
  teksBebas: { catatan: { berdua: 'kangen kamu, tiap hari', sendiri: 'hari yang manis' } },
  khusus: {
    strip4: { kaki: { tinggi: 360 }, celah: [60, 30], lapisan: [selotip, ...hiasanKaki(sempit)] },
    strip3: { kaki: { tinggi: 360 }, celah: [60, 30], lapisan: [selotip, ...hiasanKaki(sempit)] },
    polaroid: { skala: 'lembar' },
    berdua6: { kaki: { tinggi: 420 } },
    berdua8: { kaki: { tinggi: 420 } },
  },
};
