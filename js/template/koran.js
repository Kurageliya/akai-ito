// Koran: halaman depan koran, foto hitam putih. Berdua: tiap kolom diberi judul kota,
// dua kota diikat satu simpul benang merah. Ukuran dari tema.html (320×480) dikali 3,75.
const TINTA = '#1E1E1E';
const kecil = { huruf: 'Old Standard TT', ukuran: 32, garis: 1.3, warna: TINTA };

export default {
  id: 'koran', nama: 'Koran', koleksi: 'jarak-jauh',
  ket: 'Halaman depan koran: nama koran, tanggal, judul berita tentang kalian, foto hitam putih per kota.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'lembar',
  gunting: false, // satu halaman koran, tidak digunting jadi dua strip
  huruf: ['400 105px UnifrakturMaguntia', '400 32px "Old Standard TT"', '600 62px Oswald', '500 34px Oswald'],
  latar: { warna: '#ECE6D8' },
  pinggir: [45, 52.5], celah: [37.5, 22.5],
  kepala: { tinggi: { berdua: 416, sendiri: 372 } },
  kaki: { tinggi: 150 },
  foto: { filter: 'hitam-putih' },
  lapisan: [
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 0, isi: '{namaKoran}', huruf: 'UnifrakturMaguntia', ukuran: 105, warna: TINTA },
    { jenis: 'garis', di: 'kepala', y: 82.5, tebal: 7.5, warna: TINTA },
    { jenis: 'garis', di: 'kepala', y: 105, tebal: 3.75, warna: TINTA },
    { jenis: 'teks', di: 'kepala', x: 'kiri', y: 120, isi: '{namaHari}, {tanggal}', ...kecil },
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 120, isi: 'Edisi Kangen', mode: 'berdua', ...kecil },
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 120, isi: 'Edisi Khusus', mode: 'sendiri', ...kecil },
    { jenis: 'teks', di: 'kepala', x: 'kanan', y: 120, isi: 'Gratis', ...kecil },
    { jenis: 'garis', di: 'kepala', y: 172.6, tebal: 3.75, warna: TINTA },
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 206, kotakTinggi: 134, isi: '{berita}', huruf: 'Oswald', tebal: 600,
      ukuran: 62, garis: 1.08, besar: true, maksBaris: 2, seimbang: true, warna: TINTA },
    // berdua: nama kota di atas kolom masing-masing, diikat benang merah
    { jenis: 'kepala-kolom', mode: 'berdua', di: 'kepala', y: 384, isi: ['{kota1|nama1}', '{kota2|nama2}'],
      huruf: 'Oswald', tebal: 500, ukuran: 34, jarakHuruf: 0.08, besar: true, warna: TINTA, ikat: 345 },
    // kolom berita (garis abu) di bawah foto, juga di samping foto kalau ada ruang
    { jenis: 'kolom-teks', di: 'kaki', atas: 30, bawah: 37.5, kolom: 3, celah: 37.5, tebal: 7.5, jarak: 22.5,
      warna: '#BDB6A6', samping: true },
  ],
  teksBebas: {
    namaKoran: { berdua: 'Kabar Jarak Jauh', sendiri: 'Kabar Hari Ini' },
    berita: { berdua: '{nama1} dan {nama2} foto bareng dari dua kota', sendiri: '{nama1} tertangkap kamera hari ini' },
  },
};
