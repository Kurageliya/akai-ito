// Renda dan pita: polkadot cokelat, renda putih di dua sisi, pita satin pink besar di atas, label nama bulat.
// Berdua: dua nama di label diikat satu simpul. Ukuran dari tema.html (320×480) dikali 3,75.
// Elemen (elemen.js, aset/elemen/renda/<nama>.webp): pita satin besar di pojok kiri atas menggantikan pita kecil dari
// kode; kalung mutiara terjuntai dari pinggir kanan; cangkir teh dan botol parfum di pojok bawah; buket mawar, ceri, dan
// (berdua) liontin yang tergantung di pojok kanan atas.
const COKLAT = '#6A4A3A', KRIM = '#FFFDF8', LATAR = '#F3E8D8';
const nama = { huruf: 'Pinyon Script', ukuran: 97.5, garis: 1.1, warna: COKLAT };

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas); x, y dari jangkar.
 * o: hanya di kolom orang itu (berdua).
 */
// pita di pojok kiri atas, titik = simpulnya; miring searah jarum jam supaya ekornya menyapu ke pinggir kiri, jauh dari
// wajah (di tengah atas, ekornya yang panjang pasti melintasi foto)
const pita = (lebar, x, y, o = null) => ({ nama: 'pita', z: 'atas', orang: o, jangkar: [0, 0], x, y, titik: [0.5, 0.17], lebar,
  putar: 22, rasio: 0.647, dorong: [-1, -0.5] });
// liontin tergantung dari pinggir atas di pojok kanan, rantainya keluar dari kanvas
const liontin = (lebar, o) => ({ nama: 'liontin', z: 'atas', orang: o, jangkar: [1, 0], x: -0.1, y: -0.12, titik: [0.5, 0], lebar,
  putar: -8, rasio: 0.678, dorong: [1, -1] });
// barang di pinggir kiri (fx 0) atau kanan (fx 1) kolom, di bawah foto ke-foto; keluar dari pinggir
const samping = (nama, rasio, fx, foto, lebar, putar, x = 0.02, y = 0.02, o = null) => ({ nama, z: 'atas', orang: o, di: 'foto', foto,
  datar: 'kolom', jangkar: [fx, 1], x: fx ? -x : x, y, titik: [0.5, 0.5], lebar, putar, rasio, dorong: [fx ? 1 : -1, 0] });
const mutiara = (foto, lebar, ...a) => samping('mutiara', 0.605, 1, foto, lebar, -12, ...a);
const ceri = (fx, foto, lebar, ...a) => samping('ceri', 0.832, fx, foto, lebar, fx ? 14 : -14, ...a);
const buket = (fx, foto, lebar, ...a) => samping('buket', 0.503, fx, foto, lebar, fx ? 24 : -24, ...a);
// di pojok bawah kolom (di bawah atau di samping label): cangkir di kiri, parfum di kanan
const pojok = (nama, rasio, fx, lebar, x, y, putar, o = null) => ({ nama, z: 'atas', orang: o, jangkar: [fx, 1], x: fx ? -x : x, y,
  titik: [0.5, 0.5], lebar, putar, rasio, dorong: [fx ? 1 : -1, 1] });
const cangkir = (lebar, x, y, o) => pojok('cangkir', 1.381, 0, lebar, x, y, -6, o);
const parfum = (lebar, x, y, o) => pojok('parfum', 0.76, 1, lebar, x, y, 8, o);

const strip = [pita(0.42, 0.16, 0.12), mutiara(0, 0.42), ceri(0, 1, 0.28), cangkir(0.42, 0.15, -0.09), parfum(0.3, 0.1, -0.12)];
// berdua: pita, buket, dan cangkir (di atas label) di kolom kiri, liontin, kalung, ceri, dan parfum di kolom kanan
const berdua = [pita(0.5, 0.28, 0.24, 0), liontin(0.36, 1), buket(0, 0, 0.32, 0.1, 0.02, 0), mutiara(0, 0.42, 0.02, 0.02, 1), ceri(1, 1, 0.26, 0.02, 0.02, 1),
  { ...cangkir(0.4, 0.2, -0.03, 0), di: 'foto', foto: -1, datar: 'kolom', dorong: [-1, 0] }, parfum(0.3, 0.1, -0.16, 1)];

export default {
  id: 'renda', nama: 'Renda dan pita', koleksi: 'vintage',
  ket: 'Polkadot cokelat, renda putih di dua sisi, pita satin pink, kalung mutiara, cangkir teh, label nama bulat.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 98px "Pinyon Script"', '500 38px Figtree'],
  latar: { warna: LATAR, pola: 'polkadot', bintik: '#8B6A55', jarak: 75, r: 11.25 },
  pinggir: [150, 153.75], celah: [37.5, 22.5],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 300 },
  foto: { bingkai: { warna: KRIM, tebal: 15 }, filter: 'asli' },
  elemen: berdua,
  lapisan: [
    { jenis: 'renda', di: 'kanvas', belakang: true, lebar: 112.5, warna: KRIM, lubang: LATAR },
    { jenis: 'label-bulat', di: 'kaki', warna: KRIM, pad: [15, 82.5, 22.5], maksLebar: 960, baris: [
      { nama: true, mode: 'berdua', ...nama, ikat: 165 },
      { isi: '{judul}', mode: 'berdua', huruf: 'Figtree', tebal: 500, ukuran: 37.5, garis: 1.3, warna: COKLAT },
      { isi: '{judul}', mode: 'sendiri', ...nama },
    ] },
  ],
  teksBebas: { judul: '{tanggal}' },
  // strip sempit: semua ukuran ikut lebar lembar, jadi strip tampak seperti separuh desainnya
  khusus: {
    strip4: { skala: 'lembar', elemen: strip },
    strip3: { skala: 'lembar', elemen: strip },
    // Kotak: ceri di silang tengah, buket dan cangkir di atas label, parfum di bawahnya
    kotak: { elemen: [pita(0.25, 0.14, 0.12), mutiara(0, 0.2, 0.01, 0.02), { ...ceri(0, 0, 0.13), datar: null, jangkar: [1, 1], x: 0.015, y: 0.01, dorong: null },
      { ...buket(0, -2, 0.2, 0.17, 0.027), putar: 78 }, { ...cangkir(0.22, 0, 0), di: 'foto', foto: -1, jangkar: [0.7, 1], y: 0.06, dorong: [1, -1] },
      parfum(0.11, 0.08, -0.06)] },
    polaroid: { skala: 'lembar', elemen: [pita(0.25, 0.14, 0.12), mutiara(0, 0.22, 0.01, -0.4), cangkir(0.24, 0.2, -0.33),
      parfum(0.15, 0.17, -0.34)] },
  },
};
