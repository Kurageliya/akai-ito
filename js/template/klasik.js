// Klasik: kertas foto putih, foto hitam putih, cap tanggal oranye seperti bilik foto lama.
// Ukuran dalam satuan 4R (lembar 1200 lebar, dua kolom). skala 'kolom': satu kolom 600 = skala 1.
export default {
  id: 'klasik', nama: 'Klasik', koleksi: 'vintage',
  ket: 'Hitam putih dengan cap tanggal oranye, seperti bilik foto lama.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 69px VT323'],
  latar: { warna: '#FBFAF7', tepi: 'rgba(34,48,42,.07)' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  foto: { filter: 'hitam-putih' },
  lapisan: [
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}',
      huruf: 'VT323', ukuran: 69, warna: '#D0612C', jarakHuruf: 0.05 },
    // berdua: dua nama diikat satu simpul benang merah di garis tengah
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'VT323', ukuran: 69, warna: '#D0612C', jarakHuruf: 0.05,
      ikat: 150, bawah: { isi: '{judul}', ukuran: 46 } },
  ],
  teksBebas: { judul: '{tanggalAngka}  {jam1}' },
};
