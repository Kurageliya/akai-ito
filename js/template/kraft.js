// Kraft: kertas cokelat, foto berbingkai putih agak miring, selotip kuning, tulisan tangan.
export default {
  id: 'kraft', nama: 'Kraft', koleksi: 'vintage',
  ket: 'Kertas cokelat, foto berbingkai putih ditempel selotip, tulisan tangan.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['600 90px Caveat'],
  latar: { warna: '#C59F73', pola: 'kraft' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 140 },
  foto: { bingkai: { warna: '#FFFDF8', tebal: 18 }, filter: 'asli', miring: [-1.8, 1.4] },
  lapisan: [
    // selotip di foto yang (baris + kolom) genap, ikut miring bersama fotonya
    { jenis: 'selotip', di: 'foto', warna: 'rgba(240,207,98,.82)', kiri: 0.36, lebar: 0.3, naik: 27, tinggi: 51, putar: [-5, 4] },
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}',
      huruf: 'Caveat', tebal: 600, ukuran: 90, warna: '#3A2716' },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'Caveat', tebal: 600, ukuran: 90, warna: '#3A2716',
      ikat: 168, bawah: { isi: '{judul}', ukuran: 54 } },
  ],
  teksBebas: { judul: '{tanggal}' },
};
