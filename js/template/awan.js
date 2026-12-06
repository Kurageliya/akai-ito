// Awan (doodle Korea): jendela foto bentuk awan berpinggir putih, doodle kelinci, kilau, dan hati.
// Berdua: dua nama di bawah judul diikat satu simpul. Ukuran dari tema.html (320×480) dikali 3,75.
// Elemen (elemen.js, aset/elemen/awan/<nama>.webp): awan berpelangi dan bulan di dua pojok atas, balon udara di pinggir,
// seikat balon terikat di pojok bawah, gugus kilau di pinggir seberangnya, dan kelinci mengintip dari balik tanggal
// (berdua: dari pinggir bawah kanvas, garis pijakannya tepat di pinggir). Tanggal dan nama diukur dari hurufnya
// (zona 'huruf'), jadi balon dan kelinci boleh di samping atau di atasnya.
const BIRU = '#2D3A6B';

/*
 * Elemen. Satuan: lebar kolom (strip 600, Kotak dan Polaroid 1200 = seluruh kanvas, kolom berdua 600); x, y dari
 * jangkar. o: hanya di kolom orang itu (berdua).
 */
const awanPelangi = (lebar, x, y, o = null) => ({ nama: 'awan-pelangi', z: 'atas', orang: o, jangkar: [0, 0], x, y,
  titik: [0.5, 0.5], lebar, rasio: 1.617, dorong: [-1, -1] });
const bulan = (lebar, x, y, o = null) => ({ nama: 'bulan', z: 'atas', orang: o, jangkar: [1, 0], x: -x, y, titik: [0.5, 0.5],
  lebar, putar: 6, rasio: 0.945, dorong: [1, -1] });
// di pinggir kiri (fx 0) atau kanan (fx 1) kolom, setinggi pecahan fy foto ke-foto; x: jarak pusatnya dari pinggir
const samping = (nama, rasio, putar) => (fx, foto, fy, lebar, x, o = null) => ({ nama, z: 'atas', orang: o, di: 'foto', foto,
  datar: 'kolom', jangkar: [fx, fy], x: fx ? -x : x, titik: [0.5, 0.5], lebar, putar: fx ? putar : -putar, rasio,
  dorong: [fx ? 1 : -1, 0] });
const balonUdara = samping('balon-udara', 0.678, 6);
const kilau = samping('kilau', 1.003, 0);
// seikat balon, simpul talinya di pojok bawah kolom (fx 0 kiri, 1 kanan)
const balon = (fx, lebar, x, y, o = null) => ({ nama: 'balon', z: 'atas', orang: o, jangkar: [fx, 1], x: fx ? -x : x, y,
  titik: [0.5, 0.98], lebar, putar: fx ? 8 : -8, rasio: 0.835, dorong: [fx ? 1 : -1, 0] });
// kelinci mengintip; titik = garis pijakannya (93% tinggi gambar). Di atas tanggal: y dari pinggir bawah kolom
const kelinci = (fx, lebar, y, o = null) => ({ nama: 'kelinci', z: 'atas', orang: o, jangkar: [fx, 1], y, titik: [0.5, 0.935],
  lebar, rasio: 0.96, dorong: [0, -1] });

// strip 600: kelinci mengintip dari balik tanggal, di tengah (Strip 4 lebih kecil: foto terakhirnya melebar, wajahnya
// lebih dekat ke tanggal)
const strip = kecil => [awanPelangi(0.62, 0.2, 0.09), bulan(0.36, 0.12, 0.1), kilau(0, 0, 1.02, 0.3, 0.08),
  balonUdara(1, 1, 0.65, 0.28, 0.08), balon(0, 0.32, 0.11, -0.01), kelinci(0.5, kecil, -0.163)];
// lembar 1200 (Kotak, Polaroid)
const lembar = (fKiri, fyKiri, fKanan, fyKanan, kelinciY) => [awanPelangi(0.4, 0.13, 0.07), bulan(0.24, 0.1, 0.09),
  balonUdara(0, fKiri, fyKiri, 0.17, 0.07), kilau(1, fKanan, fyKanan, 0.17, 0.07), balon(0, 0.2, 0.09, -0.01),
  kelinci(0.5, 0.23, kelinciY)];
// berdua: awan, balon udara, dan balon di kolom kiri; bulan, kilau, dan kelinci (di pojok kanan bawah, garis
// pijakannya di pinggir bawah kanvas) di kolom kanan. Berdua 6 dan 8 (lebih jangkung): kilau kedua di kolom kiri, di
// antara awan dan balon udara.
const kanan = [bulan(0.44, 0.17, 0.17, 1), kilau(1, 1, 0.5, 0.34, 0.14, 1), { ...kelinci(1, 0.4, 0, 1), x: -0.19, titik: [0.5, 0.93] }];
const berdua = [awanPelangi(0.72, 0.24, 0.13, 0), kilau(0, 0, 1.04, 0.26, 0.12, 0), balonUdara(0, -2, 0.6, 0.36, 0.14, 0),
  balon(0, 0.38, 0.14, -0.01, 0), ...kanan];
const berdua4 = [awanPelangi(0.72, 0.24, 0.13, 0), balonUdara(0, 1, 0.5, 0.36, 0.14, 0), balon(0, 0.38, 0.14, -0.01, 0), ...kanan];

export default {
  id: 'awan', nama: 'Awan', koleksi: 'lucu',
  ket: 'Jendela foto bentuk awan, awan berpelangi, bulan, balon, dan kelinci mengintip, warna pastel. Gaya photobox Korea.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['700 105px Gaegu', '400 64px Gaegu'],
  latar: { warna: '#DCEAFB' },
  pinggir: [127.5, 60], celah: [30, 30],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 431 },
  foto: { bentuk: 'awan', bingkai: { warna: '#fff', tebal: 18.75 }, filter: 'asli' },
  elemen: berdua,
  lapisan: [
    { jenis: 'tumpuk', di: 'kaki', dariBawah: 60, zona: 'huruf', baris: [
      { isi: '{judul}', huruf: 'Gaegu', tebal: 700, ukuran: 105, garis: 1, warna: BIRU },
      { nama: true, mode: 'berdua', huruf: 'Gaegu', ukuran: 63.75, garis: 1.2, ikat: 150, warna: BIRU },
    ] },
  ],
  teksBebas: { judul: '{tanggal}' },
  // strip sempit: semua ukuran ikut lebar lembar, jadi strip tampak seperti separuh desainnya
  khusus: {
    strip4: { skala: 'lembar', elemen: strip(0.29) },
    strip3: { skala: 'lembar', elemen: strip(0.33) },
    kotak: { elemen: lembar(0, 1.02, 1, 1.02, -0.161) },
    polaroid: { skala: 'lembar', elemen: lembar(0, 0.4, 0, 0.55, -0.161) },
    berdua4: { elemen: berdua4 },
  },
};
