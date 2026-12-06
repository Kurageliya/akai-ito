// Tiket teater: tiap orang satu tiket marun bergerigi (susunan 'kolom').
// Berdua: dua tiket diikat benang merah lewat lubang pons di samping barcode.
const KRIM = '#F3E6CF';

export default {
  id: 'teater', nama: 'Tiket teater', koleksi: 'vintage',
  ket: 'Tiket marun bergerigi dengan baris, kursi, dan jam. Berdua: dua tiket diikat benang merah lewat lubang pons.',
  cocok: ['strip4', 'strip3', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['400 94px "Pinyon Script"', '500 24px Figtree', '700 37px "Courier Prime"'],
  latar: { warna: '#F2E7D7' },
  pinggir: [30, 34], celah: [37.5, 18.75],
  kartu: { warna: '#6B1A24', pinggir: [45, 37.5, 37.5], gerigi: { r: 15, jarak: 41.25 } },
  kepala: { tinggi: 259 },
  kaki: { tinggi: 154 },
  foto: { lebar: 390, bingkai: { warna: KRIM, tebal: 7.5 }, filter: 'asli' },
  lapisan: [
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 7.5, isi: '{judul}', huruf: 'Pinyon Script', ukuran: 94, warna: KRIM },
    { jenis: 'info-tiket', di: 'kepala', y: 127.5, tinggi: 98, warna: KRIM,
      label: { huruf: 'Figtree', tebal: 500, ukuran: 24 }, nilai: { huruf: 'Courier Prime', tebal: 700, ukuran: 37.5 },
      isi: [['Baris', 'B'], ['Kursi', '{kursi}'], ['Jam', '{jam}']] },
    { jenis: 'barcode', di: 'kaki', y: 0, lebar: 390, tinggi: 64, warna: KRIM },
    { jenis: 'teks', di: 'kaki', x: 'tengah', y: 71.5, isi: '{nama}', huruf: 'Pinyon Script', ukuran: 75, garis: 1.1, warna: KRIM },
    { jenis: 'ikat-lubang', mode: 'berdua', di: 'kanvas', y: 32, r: 13.5, dariTepi: 64 },
  ],
  teksBebas: { judul: 'Pertunjukan' },
};
