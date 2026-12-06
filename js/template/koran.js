// Koran: halaman depan koran, foto hitam putih. Berdua: tiap kolom diberi judul kota,
// dua kota diikat satu simpul benang merah. Ukuran dari tema.html (320×480) dikali 3,75.
// Elemen (elemen.js, aset/elemen/koran/<nama>.webp): lingkaran spidol merah mengelilingi satu foto seperti pembaca koran
// menandai "yang ini!" (strip: foto terakhir; berdua: foto kiri baris bawah, jauh dari simpul), pesawat kertas di pojok
// kiri atas, pena di samping judul berita, kacamata tergeletak melintasi pojok foto, secangkir kopi separuh keluar dari
// pojok kanan bawah, dan seikat surat di pojok kiri bawah. Nama koran, tanggal, dan judul berita diukur dari hurufnya
// (zona 'huruf'), jadi elemen boleh dekat dengan tulisan asal tidak menyentuh hurufnya.
const TINTA = '#1E1E1E';
const kecil = { huruf: 'Old Standard TT', ukuran: 32, garis: 1.3, warna: TINTA, zona: 'huruf' };

/*
 * Elemen. di: 'kanvas' (satuan lebar kanvas; Koran berskala lembar, jadi letaknya sama di semua bentuk) atau di foto
 * (satuan lebar kolom: strip dan kolom berdua 600, Kotak dan Polaroid 1200).
 */
// lingkaran spidol mengelilingi foto ke-foto di kolom orang o: hanya lewat pinggir foto (18% luarnya) dan sela foto,
// tidak pernah ke wajah. Ditaruh paling akhir (spidolnya di atas semua benda). Tinggi paling banyak 15% lebih dari rasio
// gambarnya, supaya tebal goresannya tetap; titik = tengah lubang lingkaran; tidak bergeser (kalau melanggar, dikecilkan,
// lalu tidak digambar). Ujung goresannya yang bertumpuk ada di kiri atas.
const lingkaran = (foto, o, lebar, tinggi, x = 0, y = 0, putar = -10) => ({ nama: 'lingkaran', z: 'atas', orang: o, di: 'foto', foto,
  jangkar: [0.5, 0.5], x, y, titik: [0.5, 0.545], lebar, tinggi, putar, rasio: 1.453, dorong: [0, 0], lintasCelah: true });
// cadangan untuk bentuk yang fotonya tidak muat dilingkari dengan rapi: lingkaran di "Gratis", ujung kanan baris tanggal
const lingkaranGratis = { nama: 'lingkaran', z: 'atas', di: 'kanvas', jangkar: [1, 0], x: -0.08, y: 0.1525, titik: [0.5, 0.545],
  lebar: 0.2, tinggi: 0.12, putar: -4, rasio: 1.453, dorong: [0, 0] };
const pesawat = (lebar, x, y) => ({ nama: 'pesawat', z: 'atas', di: 'kanvas', jangkar: [0, 0], x, y, titik: [0.5, 0.5], lebar,
  putar: -8, rasio: 1.158, dorong: [-1, -1] });
// pena miring (gambarnya sudah diagonal, mata pena di kiri bawah)
const pena = (lebar, x, y, putar = 0) => ({ nama: 'pena', z: 'atas', di: 'kanvas', jangkar: [1, 0], x, y, titik: [0.5, 0.5], lebar,
  putar, rasio: 0.99, dorong: [1, -0.3] });
const kopi = (lebar, x, y) => ({ nama: 'kopi', z: 'atas', di: 'kanvas', jangkar: [1, 1], x, y, titik: [0.5, 0.5], lebar,
  rasio: 0.998, dorong: [1, 1] });
const surat = (lebar, x, y) => ({ nama: 'surat', z: 'atas', di: 'kanvas', jangkar: [0, 1], x, y, titik: [0.5, 0.5], lebar,
  putar: 12, rasio: 1.37, dorong: [-1, 1] });
// kacamata melintasi pojok foto ke-foto di kolom orang o; [fx, fy] pojok foto itu
const kacamata = (lebar, foto, [fx, fy], putar, o = null, x = 0, y = 0) => ({ nama: 'kacamata', z: 'atas', orang: o, di: 'foto', foto,
  jangkar: [fx, fy], x, y, titik: [0.5, 0.5], lebar, putar, rasio: 1.76, dorong: [fx ? 1 : -1, 0] });

// sendiri (strip, Kotak, Polaroid): benda di satuan lebar kanvas, lalu kacamata dan lingkaran bentuk itu
const sendiri = (kaca, lingkar) => [pesawat(0.17, 0.08, 0.045), pena(0.2, -0.04, 0.33, -10), kaca,
  surat(0.3, 0.12, -0.07), kopi(0.34, -0.08, -0.07), lingkar];
// berdua: kacamata di pojok kanan bawah foto kanan atas; lingkaran di foto kiri baris bawah
const berdua = lingkar => [pesawat(0.17, 0.08, 0.045), pena(0.17, -0.06, 0.3, -10), kacamata(0.4, 0, [1, 1], -18, 1),
  surat(0.3, 0.12, -0.07), kopi(0.34, -0.08, -0.07), lingkar];

export default {
  id: 'koran', nama: 'Koran', koleksi: 'jarak-jauh',
  ket: 'Halaman depan koran: nama koran, tanggal, judul berita dilingkari spidol, foto hitam putih per kota, kopi dan surat.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'lembar',
  gunting: false, // satu halaman koran, tidak digunting jadi dua strip
  huruf: ['400 105px UnifrakturMaguntia', '400 32px "Old Standard TT"', '600 62px Oswald', '500 34px Oswald'],
  latar: { warna: '#ECE6D8' },
  pinggir: [45, 52.5], celah: [37.5, 22.5],
  kepala: { tinggi: { berdua: 416, sendiri: 372 } },
  kaki: { tinggi: 150 },
  foto: { filter: 'hitam-putih' },
  elemen: berdua(lingkaran(-1, 0, 1.1, 0.87, -0.087, 0.073, -8)),
  lapisan: [
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 0, isi: '{namaKoran}', huruf: 'UnifrakturMaguntia', ukuran: 105, warna: TINTA,
      zona: 'huruf' },
    { jenis: 'garis', di: 'kepala', belakang: true, y: 82.5, tebal: 7.5, warna: TINTA },
    { jenis: 'garis', di: 'kepala', belakang: true, y: 105, tebal: 3.75, warna: TINTA },
    { jenis: 'teks', di: 'kepala', x: 'kiri', y: 120, isi: '{namaHari}, {tanggal}', ...kecil },
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 120, isi: 'Edisi Kangen', mode: 'berdua', ...kecil },
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 120, isi: 'Edisi Khusus', mode: 'sendiri', ...kecil },
    { jenis: 'teks', di: 'kepala', x: 'kanan', y: 120, isi: 'Gratis', ...kecil },
    { jenis: 'garis', di: 'kepala', belakang: true, y: 172.6, tebal: 3.75, warna: TINTA },
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 206, kotakTinggi: 134, isi: '{berita}', huruf: 'Oswald', tebal: 600,
      ukuran: 62, garis: 1.08, besar: true, maksBaris: 2, seimbang: true, warna: TINTA, zona: 'huruf' },
    // berdua: nama kota di atas kolom masing-masing, diikat benang merah
    { jenis: 'kepala-kolom', mode: 'berdua', di: 'kepala', y: 384, isi: ['{kota1|nama1}', '{kota2|nama2}'],
      huruf: 'Oswald', tebal: 500, ukuran: 34, jarakHuruf: 0.08, besar: true, warna: TINTA, ikat: 345 },
    // kolom berita (garis abu) di bawah foto, juga di samping foto kalau ada ruang. Garis dan kolom berita digambar
    // sebelum elemen (belakang), jadi kopi dan surat menutupinya
    { jenis: 'kolom-teks', di: 'kaki', belakang: true, atas: 30, bawah: 37.5, kolom: 3, celah: 37.5, tebal: 7.5, jarak: 22.5,
      warna: '#BDB6A6', samping: true },
  ],
  teksBebas: {
    namaKoran: { berdua: 'Kabar Jarak Jauh', sendiri: 'Kabar Hari Ini' },
    berita: { berdua: '{nama1} dan {nama2} foto bareng dari dua kota', sendiri: '{nama1} tertangkap kamera hari ini' },
  },
  khusus: {
    // strip: kacamata melintasi pojok kanan bawah foto kedua, keluar dari pinggir kanan; lingkaran selebar strip di
    // foto terakhir
    strip4: { elemen: sendiri(kacamata(0.42, 1, [1, 1], -18), lingkaran(-1, null, 1.133, 0.897, -0.097, 0.078, -2)) },
    strip3: { elemen: sendiri(kacamata(0.42, 1, [1, 1], -18), lingkaranGratis) },
    // Kotak dan Polaroid: foto potret Kotak dan foto bujur sangkar Polaroid tidak muat dilingkari (lingkarannya harus
    // lebih lebar dari kanvas), jadi yang dilingkari "Gratis". Strip 3 juga (lingkarannya 740 di strip 600).
    // Kotak: kacamata di silang tengah, di antara empat foto; Polaroid: di pojok kiri atas foto
    kotak: { elemen: sendiri(kacamata(0.25, 0, [1, 1], -15, null, 0.016, 0.016), lingkaranGratis) },
    polaroid: { elemen: sendiri(kacamata(0.3, 0, [0, 0], 16), lingkaranGratis) },
    berdua4: { elemen: berdua(lingkaran(-1, 0, 0.917, 0.725, -0.09, 0.08, -8)) },
    berdua8: { elemen: berdua(lingkaran(-1, 0, 0.917, 0.725, -0.09, 0.08, -8)) },
  },
};
