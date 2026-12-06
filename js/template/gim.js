// Gim jadul: empat warna hijau seperti layar konsol genggam lama (filter "gim" di filter.js).
// Berdua: dua nama diikat simpul di keterangan. Ukuran dari mockup index.html (strip 150 lebar) dikali 4.
const GELAP = '#0F380F';

export default {
  id: 'gim', nama: 'Gim jadul', koleksi: 'lucu',
  ket: 'Empat warna hijau, seperti layar konsol genggam lama.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 63px VT323'],
  latar: { warna: '#9BBC0F' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  foto: { bingkai: { warna: GELAP, tebal: 15 }, filter: 'gim' },
  lapisan: [
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}', huruf: 'VT323', ukuran: 63, warna: GELAP },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'VT323', ukuran: 69, warna: GELAP, besar: true, ikat: 150,
      bawah: { isi: '{judul}', ukuran: 50 } },
  ],
  teksBebas: { judul: 'SKOR {jumlah}/{jumlah}  ♥♥♥' },
};
