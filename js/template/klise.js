// Klise 35 mm: klise film cokelat tua, lubang di kiri kanan, warna agak hangat, keterangan jingga.
// Ukuran dari mockup index.html (strip 150 lebar) dikali 4. Berdua 4 dan 6 foto: satu lembar film,
// dua nama diikat simpul di keterangan. Berdua 8 foto: dua strip film berdampingan (lihat khusus).
// Elemen (elemen.js, aset/elemen/klise/<nama>.webp): kaleng film di pojok atas, ujung filmnya menjulur ke strip seolah
// strip ini ditarik dari situ; gulungan film separuh keluar di belakang satu sisi; kamera rangefinder di dekat
// keterangan "400 ▸12A"; klise negatif yang melengkung, bingkai slide, dan kotak film di pojok bawah.
const FILM = '#241E19', LUBANG = '#EDE6DA';
const keterangan = { huruf: 'VT323', warna: '#E39A3B', jarakHuruf: 0.04 };

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas); x, y dari jangkar.
 * o: hanya di kolom orang itu (berdua).
 */
// kaleng berdiri di pojok kiri atas, utuh selebar pinggir kiri foto, tutupnya keluar dari pinggir atas, ujung filmnya
// menjulur ke bawah sepanjang strip; x, y: tengah kaleng
const kaleng = (lebar, x, y, o = null) => ({ nama: 'kaleng', z: 'atas', orang: o, jangkar: [0, 0], x, y, titik: [0.43, 0.48],
  lebar, putar: 82, rasio: 1.667, dorong: [-1, -0.3] });
// gulungan di belakang foto, separuh keluar dari pinggir kanan, di sela dua foto
const rol = (lebar, foto, o = null) => ({ nama: 'rol', z: 'bawah', orang: o, di: 'foto', foto, datar: 'kolom', jangkar: [1, 1],
  y: 0.02, titik: [0.5, 0.5], lebar, putar: 15, rasio: 0.996 });
// kamera di atas keterangan, di bawah foto terakhir
const kamera = (lebar, x, y, o = null) => ({ nama: 'kamera', z: 'atas', orang: o, di: 'foto', foto: -1, datar: 'kolom',
  jangkar: [0.5, 1], x, y, titik: [0.5, 0.5], lebar, putar: -5, rasio: 1.527, dorong: [0, -1] });
// barang di pojok bawah: negatif di kiri, bingkai slide atau kotak film di kanan
const pojok = (nama, rasio, fx, lebar, x, y, putar, o = null) => ({ nama, z: 'atas', orang: o, jangkar: [fx, 1], x, y,
  titik: [0.5, 0.5], lebar, putar, rasio, dorong: [fx ? 1 : -1, 1] });
const negatif = (lebar, x, y, o) => pojok('negatif', 1.325, 0, lebar, x, y, -8, o);
const slide = (lebar, x, y, o) => pojok('bingkai-slide', 1.432, 1, lebar, x, y, 10, o);
const kotak = (lebar, x, y, o) => pojok('kotak', 1.232, 1, lebar, x, y, -6, o);
// barang yang sama di pinggir kiri (fx 0) atau kanan (fx 1), di bawah foto ke-foto (di sela dua foto)
const samping = (e, fx, foto) => ({ ...e, di: 'foto', foto, datar: 'kolom', jangkar: [fx, 1], x: fx ? -0.04 : 0.04, y: 0.02,
  dorong: [fx ? 1 : -1, 0] });

const strip = [kaleng(0.5, 0.15, 0.17), rol(0.6, 1), kamera(0.55, 0.06, 0.18), negatif(0.62, 0.15, -0.13), slide(0.42, -0.12, -0.13)];
// berdua satu lembar film: kaleng, bingkai slide, dan negatif di pinggir kiri; gulungan, kotak film, dan kamera (di
// atas nama) di pinggir kanan. Berdua 4 foto: negatif dan kotak di pojok bawah, di bawah nama.
const berdua6 = [kaleng(0.5, 0.15, 0.17, 0), rol(0.6, 0, 1), samping(slide(0.3, 0, 0, 0), 0, 0), samping(negatif(0.45, 0, 0, 0), 0, 1),
  samping(kotak(0.32, 0, 0, 1), 1, 1), kamera(0.33, 0.25, -0.023, 1)];
const berdua4 = [kaleng(0.5, 0.15, 0.17, 0), rol(0.6, 0, 1), samping(slide(0.3, 0, 0, 0), 0, 0), negatif(0.42, 0.16, -0.08, 0),
  kotak(0.34, -0.1, -0.08, 1), kamera(0.45, 0.2, 0.06, 1)];

export default {
  id: 'klise', nama: 'Klise 35 mm', koleksi: 'vintage',
  ket: 'Klise film, lubang di kiri kanan, warna agak hangat, kaleng dan gulungan film, kamera rangefinder.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 51px VT323'],
  latar: { warna: FILM },
  pinggir: [42, 108], celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  foto: { filter: 'hangat' },
  elemen: berdua6,
  lapisan: [
    // lubang digambar sebelum elemen, jadi kaleng dan gulungan menutupinya
    { jenis: 'lubang-film', di: 'kartu', belakang: true, lebar: 45, dariTepi: 30, warna: LUBANG },
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}', ...keterangan, ukuran: 51 },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', ...keterangan, ukuran: 60, besar: true, ikat: 150, bawah: { isi: '{judul}', ukuran: 46 } },
  ],
  teksBebas: { judul: '400  ▸12A' },
  khusus: {
    strip4: { elemen: strip },
    strip3: { elemen: strip },
    kotak: { elemen: [kaleng(0.3, 0.08, 0.11), rol(0.36, 0), kamera(0.3, 0.05, 0.06), negatif(0.3, 0.12, -0.06),
      kotak(0.22, -0.09, -0.07), { ...slide(0.16, 0, 0), di: 'foto', foto: 0, jangkar: [1, 1], x: 0.011, y: 0.011, dorong: null }] },
    polaroid: { elemen: [kaleng(0.5, 0.14, 0.17), rol(0.5, 0), kamera(0.38, 0.05, 0.04), negatif(0.4, 0.14, -0.1),
      kotak(0.25, -0.1, -0.1)] },
    berdua4: { elemen: berdua4 },
    // dua strip film berdampingan (tinggal digunting di celahnya); nama di bawah tiap strip,
    // diikat satu simpul yang melintasi celah, seperti "Hasil berdua" di mockup index.html
    berdua8: {
      susunan: 'kolom',
      latar: { warna: '#F3EEE6' },
      pinggir: [0, 0, 0], celah: [56, 27],
      kartu: { warna: FILM, pinggir: [42, 103, 0] },
      kaki: { tinggi: 580 },
      lapisan: [
        { jenis: 'lubang-film', di: 'kartu', belakang: true, lebar: 43, dariTepi: 28.6, warna: LUBANG },
        { jenis: 'nama-kolom', di: 'kanvas', isi: '{nama} ▸ 1–{jumlah}', besar: true, ...keterangan, ukuran: 51, ikat: 600, sela: 0.3 },
      ],
      // kaki tiap strip panjang: bingkai slide dan kamera di atas nama, negatif dan kotak film di bawahnya
      elemen: [kaleng(0.5, 0.14, 0.17, 0), rol(0.6, 1, 1), { ...slide(0.42, 0, 0, 0), di: 'foto', foto: -1, datar: 'kolom', jangkar: [0.5, 1],
        x: -0.05, y: 0.2, dorong: [0, -1] }, kamera(0.5, 0.05, 0.22, 1), negatif(0.5, 0.32, -0.2, 0), kotak(0.36, -0.3, -0.18, 1)],
    },
  },
};
