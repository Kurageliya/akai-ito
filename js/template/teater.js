// Tiket teater: tiap orang satu tiket marun bergerigi (susunan 'kolom').
// Berdua: dua tiket diikat benang merah lewat lubang pons di samping barcode.
// Elemen (elemen.js, aset/elemen/teater/<nama>.webp): strip: tirai panggung, lambrekinnya melintang di atas judul dan
// tirai sampingnya turun di dua pinggir. Berdua tanpa tirai (celah di antara dua judul terlalu sempit untuk tirai
// samping). Lampu sorot di samping foto pertama menyorot ke foto, teropong opera di pinggir, popcorn dan mawar di pojok
// kiri bawah, topeng di samping barcode. Judul dan nama diukur dari hurufnya (zona 'huruf').
const KRIM = '#F3E6CF';

// tirai panggung di atas tiket: lambrekin melintang tepat di atas judul, tirai samping turun di dua pinggir kanvas.
// yAtas: pinggir atas gambar dalam piksel kanvas (negatif: keluar dari atas), diukur dari foto pertama (y 334). Judul
// ("Pertunjukan") hampir selebar tiket, jadi tirainya lebih lebar dari kanvas supaya tirai sampingnya lewat di luar
// judul dan tabel baris-kursi-jam.
const tirai = (lebar, yAtas) => ({ nama: 'tirai', z: 'atas', di: 'foto', foto: 0, jangkar: [0.5, 0], y: (yAtas - 334) / 600,
  titik: [0.5, 0], lebar, rasio: 1.3, dorong: [0, -1] });
// lampu sorot di samping pojok atas foto pertama, miring menyorot ke foto (gambarnya menghadap ke kiri; sisi kiri
// dicerminkan). Pojok atas tiket sudah penuh judul dan tabel, jadi lampunya di bawah tabel.
const lampu = (fx, lebar, x, y, o = null) => ({ nama: 'lampu', z: 'atas', orang: o, di: 'foto', foto: 0, datar: 'kolom',
  jangkar: [fx, 0], x: fx ? -x : x, y, titik: [0.5, 0.4], lebar, putar: fx ? -30 : 30, cermin: !fx, rasio: 0.703,
  dorong: [fx ? 1 : -1, 0] });
const teropong = (fx, foto, fy, lebar, x, o = null) => ({ nama: 'teropong', z: 'atas', orang: o, di: 'foto', foto, datar: 'kolom',
  jangkar: [fx, fy], x: fx ? -x : x, titik: [0.5, 0.5], lebar, putar: fx ? -28 : 28, cermin: !fx, rasio: 0.795, dorong: [fx ? 1 : -1, 0] });
// popcorn berdiri di pojok kiri bawah, mawar tergeletak miring di depannya
const popcorn = (lebar, x, y, o = null) => ({ nama: 'popcorn', z: 'atas', orang: o, jangkar: [0, 1], x, y, titik: [0.5, 1], lebar,
  putar: -10, rasio: 0.67, dorong: [-1, 1] });
const mawar = (lebar, x, y, o = null) => ({ nama: 'mawar', z: 'atas', orang: o, jangkar: [0, 1], x, y, titik: [0.5, 0.5], lebar,
  putar: 42, rasio: 0.696, dorong: [-1, 1] });
// topeng di samping kanan barcode
const topeng = (lebar, x, y, o = null) => ({ nama: 'topeng', z: 'atas', orang: o, jangkar: [1, 1], x: -x, y, titik: [0.5, 0.5],
  lebar, putar: 12, rasio: 1.335, dorong: [1, 1] });

// strip: tirai, lampu di kanan foto pertama, teropong di kiri foto kedua, popcorn dan mawar di pojok kiri bawah, topeng
// di samping barcode
const strip = [tirai(1.45, -135), lampu(1, 0.26, 0.08, 0.08), teropong(0, 1, 0.55, 0.3, 0.06), popcorn(0.24, 0.05, -0.01),
  mawar(0.22, 0.2, -0.07), topeng(0.3, 0.1, -0.12)];
// berdua: lampu di sisi luar foto pertama tiap tiket; popcorn dan mawar di tiket kiri, teropong dan topeng di tiket kanan
const berdua = [lampu(0, 0.26, 0.08, 0.08, 0), lampu(1, 0.26, 0.08, 0.08, 1), teropong(1, -2, 0.5, 0.3, 0.06, 1),
  popcorn(0.24, 0.05, -0.01, 0), mawar(0.22, 0.2, -0.07, 0), topeng(0.3, 0.1, -0.12, 1)];

export default {
  id: 'teater', nama: 'Tiket teater', koleksi: 'vintage',
  ket: 'Tiket marun bergerigi dengan baris, kursi, dan jam, tirai panggung, lampu sorot, popcorn, dan topeng. Berdua: dua tiket diikat benang merah lewat lubang pons.',
  cocok: ['strip4', 'strip3', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['400 94px "Pinyon Script"', '500 24px Figtree', '700 37px "Courier Prime"'],
  latar: { warna: '#F2E7D7' },
  pinggir: [30, 34], celah: [37.5, 18.75],
  kartu: { warna: '#6B1A24', pinggir: [45, 37.5, 37.5], gerigi: { r: 15, jarak: 41.25 } },
  kepala: { tinggi: 259 },
  kaki: { tinggi: 154 },
  foto: { lebar: 390, bingkai: { warna: KRIM, tebal: 7.5 }, filter: 'asli' },
  elemen: berdua,
  lapisan: [
    { jenis: 'teks', di: 'kepala', x: 'tengah', y: 7.5, isi: '{judul}', huruf: 'Pinyon Script', ukuran: 94, warna: KRIM, zona: 'huruf' },
    { jenis: 'info-tiket', di: 'kepala', y: 127.5, tinggi: 98, warna: KRIM,
      label: { huruf: 'Figtree', tebal: 500, ukuran: 24 }, nilai: { huruf: 'Courier Prime', tebal: 700, ukuran: 37.5 },
      isi: [['Baris', 'B'], ['Kursi', '{kursi}'], ['Jam', '{jam}']] },
    { jenis: 'barcode', di: 'kaki', y: 0, lebar: 390, tinggi: 64, warna: KRIM },
    { jenis: 'teks', di: 'kaki', x: 'tengah', y: 71.5, isi: '{nama}', huruf: 'Pinyon Script', ukuran: 75, garis: 1.1, warna: KRIM,
      zona: 'huruf' },
    { jenis: 'ikat-lubang', mode: 'berdua', di: 'kanvas', y: 32, r: 13.5, dariTepi: 64 },
  ],
  teksBebas: { judul: 'Pertunjukan' },
  khusus: {
    strip4: { elemen: strip },
    strip3: { elemen: strip },
    // berdua 4 (dua baris): teropong di baris kedua, jauh dari lampu
    berdua4: { elemen: berdua.map(e => (e.nama === 'teropong' ? { ...e, foto: 1, jangkar: [1, 0.6] } : e)) },
  },
};
