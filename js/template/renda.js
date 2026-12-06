// Renda dan pita: polkadot cokelat, renda putih di dua sisi, pita pink di atas, label nama bulat.
// Berdua: dua nama di label diikat satu simpul. Ukuran dari tema.html (320×480) dikali 3,75.
const COKLAT = '#6A4A3A', KRIM = '#FFFDF8', LATAR = '#F3E8D8';
const nama = { huruf: 'Pinyon Script', ukuran: 97.5, garis: 1.1, warna: COKLAT };

export default {
  id: 'renda', nama: 'Renda dan pita', koleksi: 'vintage',
  ket: 'Polkadot cokelat, renda putih di dua sisi, pita pink di atas, label nama bulat.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 98px "Pinyon Script"', '500 38px Figtree'],
  latar: { warna: LATAR, pola: 'polkadot', bintik: '#8B6A55', jarak: 75, r: 11.25 },
  pinggir: [150, 153.75], celah: [37.5, 22.5],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 300 },
  foto: { bingkai: { warna: KRIM, tebal: 15 }, filter: 'asli' },
  lapisan: [
    { jenis: 'renda', di: 'kanvas', belakang: true, lebar: 112.5, warna: KRIM, lubang: LATAR },
    { jenis: 'pita', di: 'kanvas', x: 'tengah', y: 93, lebar: 285, warna: '#F2A7B8', garis: '#B9576F' },
    { jenis: 'label-bulat', di: 'kaki', warna: KRIM, pad: [15, 82.5, 22.5], maksLebar: 960, baris: [
      { nama: true, mode: 'berdua', ...nama, ikat: 165 },
      { isi: '{judul}', mode: 'berdua', huruf: 'Figtree', tebal: 500, ukuran: 37.5, garis: 1.3, warna: COKLAT },
      { isi: '{judul}', mode: 'sendiri', ...nama },
    ] },
  ],
  teksBebas: { judul: '{tanggal}' },
  // strip sempit: semua ukuran ikut lebar lembar, jadi strip tampak seperti separuh desainnya
  khusus: {
    strip4: { skala: 'lembar' },
    strip3: { skala: 'lembar' },
    polaroid: { skala: 'lembar' },
  },
};
