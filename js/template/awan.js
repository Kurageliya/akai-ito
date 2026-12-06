// Awan (doodle Korea): jendela foto bentuk awan berpinggir putih, doodle kelinci, kilau, dan hati.
// Berdua: dua nama di bawah judul diikat satu simpul. Ukuran dari tema.html (320×480) dikali 3,75.
const BIRU = '#2D3A6B', PINK = '#E06F8B';

export default {
  id: 'awan', nama: 'Awan', koleksi: 'lucu',
  ket: 'Jendela foto bentuk awan, doodle kelinci dan kilau, warna pastel. Gaya photobox Korea.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['700 105px Gaegu', '400 64px Gaegu'],
  latar: { warna: '#DCEAFB' },
  pinggir: [127.5, 60], celah: [30, 30],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 431 },
  foto: { bentuk: 'awan', bingkai: { warna: '#fff', tebal: 18.75 }, filter: 'asli' },
  lapisan: [
    { jenis: 'hiasan', di: 'kanvas', isi: [
      { bentuk: 'kilau', x: 150, y: 67.5, ukuran: 75, warna: BIRU },
      { bentuk: 'kilau', x: 240, y: 82.5, ukuran: 45, warna: BIRU },
      { bentuk: 'hati-garis', x: 'tengah', y: 67.5, ukuran: 60, warna: PINK },
      { bentuk: 'kelinci', dariKanan: 228.75, y: 93.75, ukuran: 172.5 },
      { bentuk: 'hati-garis', x: 108.75, dariBawah: 296.25, ukuran: 67.5, warna: PINK },
      { bentuk: 'kilau', dariKanan: 123.75, dariBawah: 266.25, ukuran: 67.5, warna: BIRU },
    ] },
    { jenis: 'tumpuk', di: 'kaki', dariBawah: 60, baris: [
      { isi: '{judul}', huruf: 'Gaegu', tebal: 700, ukuran: 105, garis: 1, warna: BIRU },
      { nama: true, mode: 'berdua', huruf: 'Gaegu', ukuran: 63.75, garis: 1.2, ikat: 150, warna: BIRU },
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
