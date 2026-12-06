// Karcis: tiap foto jadi karcis salem bernomor dengan sobekan bergaris putus-putus.
// Berdua: dua nama diikat simpul di keterangan. Ukuran dari mockup index.html (strip 150 lebar) dikali 4.
const TINTA = '#3B1F1A';

export default {
  id: 'karcis', nama: 'Karcis', koleksi: 'lucu',
  ket: 'Tiap foto jadi karcis bernomor dengan sobekan.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 51px Bungee', '400 45px VT323'],
  latar: { warna: '#FBF3EA', tepi: 'rgba(59,31,26,.07)' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  // karcis = foto + pinggir; sobekan bernomor di kiri. Pinggir dipasang di luar foto, jadi foto tetap 4:3.
  foto: { bingkai: { tebal: [18, 18, 18, 96] }, filter: 'asli' },
  lapisan: [
    { jenis: 'karcis', di: 'foto', belakang: true, warna: '#EE9C80', sudut: 12, takik: 21, sobek: 78, tebalGaris: 6,
      tinta: TINTA, ukuran: 45, mulai: 412 },
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}', huruf: 'Bungee', ukuran: 51, warna: TINTA },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'Bungee', ukuran: 51, warna: TINTA, ikat: 150,
      bawah: { isi: '{judul}', ukuran: 38 } },
  ],
  teksBebas: { judul: 'Karcis masuk' },
};
