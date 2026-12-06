// Coretan (doodle Korea): kertas berpetak coretan tangan, foto berbingkai tinta yang goyang, anak-anak mengintip dari
// balik foto pertama, tangan menunjuk foto, pohon kelapa mengintip dari belakang foto, kaki duduk di pinggir bawah
// foto terakhir dan menjuntai ke kaki strip, dan balon awan berisi judul besar. Berdua: kolom kiri terang, kolom
// kanan papan kapur (garis putih, gambar versi -kapur yang dicerminkan); dua nama diikat satu simpul melintasi celah
// di bawah. Celah tengahnya bebas dari gambar.
// Gambar: aset/elemen/coretan/<nama>.png dan <nama>-kapur.png (elemen.js). Ukuran dalam satuan kolom 600.
const TINTA = '#1C1C1C', BIRU = '#2747C9', ORANYE = '#F2792B', KAPUR = '#F4F1EA', PAPAN = '#1C1C1C';
const SPIDOL = 'Permanent Marker';

// balon awan di bawah foto terakhir, dari pinggir kiri kolom (x: jarak pinggir kirinya): judul (dan nama, sendiri) di
// dalam kotak teks-nya; ditulis paling dulu karena matahari menempel padanya
const awan = (lebar, tinggiMaks, x = 0.07, y = 0.03) => ({ nama: 'awan', z: 'bawah', di: 'foto', foto: -1, datar: 'kolom',
  jangkar: [0, 1], x, y, titik: [0, 0], lebar, tinggiMaks, putar: -2, rasio: 1.21, teks: [0.13, 0.19, 0.9, 0.76] });
// matahari di pojok kiri atas awan; kalau menimpa judul, naik (bukan ke kiri: nanti terpotong pinggir kanvas)
const matahari = lebar => ({ nama: 'matahari', z: 'atas', di: 'elemen', elemen: 'awan', jangkar: [0.16, 0.06], lebar, putar: -10, rasio: 1, dorong: [0, -1] });
// garis pijakan di gambar kaki (setinggi lutut, 23,5% dari atas) duduk di pinggir bawah foto, fx: pecahan lebar foto itu
// (bukan kolom: foto berdua lebih sempit dari kolomnya, dan ujung pijakan tidak boleh masuk celah tengah)
const kaki = (foto, fx, lebar) => ({ nama: 'kaki', z: 'atas', di: 'foto', foto, jangkar: [fx, 1],
  titik: [0.5, 0.235], lebar, rasio: 1, dorong: [0, 1] });
// garis pijakan di bawah gambar anak (97,8%) di tengah pinggir atas foto: kepalanya menyembul di atas foto
const anak = (foto, lebar) => ({ nama: 'anak', z: 'atas', di: 'foto', foto, jangkar: [0.5, 0],
  titik: [0.5, 0.978], lebar, rasio: 2.07, dorong: [0, -1] });
// tangan menunjuk ke kanan atas, lengan bajunya keluar dari pinggir kiri kanvas; y: geser tegak dari pinggir foto
const tangan = (foto, fy, y, x, lebar) => ({ nama: 'tangan-hati', z: 'atas', di: 'foto', foto, datar: 'kolom',
  jangkar: [0, fy], x, y, titik: [0, 0.55], lebar, putar: 10, rasio: 1.09, dorong: [-1, 0] });

/** Strip sendiri 600 lebar (Strip 3 dan 4): anak di atas, tangan dari kiri, pohon di kanan, awan dan kaki di bawah. */
const STRIP = [
  awan(0.52, 0.47),
  matahari(0.17),
  kaki(-1, 0.83, 0.36),
  tangan(0, 1, 0.023, -0.1, 0.36),
  { nama: 'pohon', z: 'bawah', di: 'foto', foto: 1, datar: 'kolom', jangkar: [1, 1], x: 0.07, y: 0.023, titik: [1, 0.5], lebar: 0.4, putar: 6, rasio: 0.9 },
  anak(0, 0.34),
];

/**
 * Satu kolom strip berdua (600 lebar), kolom kanan dicerminkan: awan, tangan, dan pohon dari pinggir luar, kaki di
 * sisi dalam (dua pasang kaki menjuntai di kiri-kanan simpul), celah tengah tetap kosong untuk benang merah.
 * pohon: [foto, tinggi di foto itu, lebar] tempat pohon mengintip; anak: lebarnya (setinggi pinggir atas).
 */
const berduaElemen = ({ pohon = [1, 1, 0.38], awanLebar = 0.42, awanTinggi = 0.36, anakLebar = 0.34 } = {}) => [
  awan(awanLebar, awanTinggi, 0.035),
  matahari(0.15),
  kaki(-1, 0.64, 0.28),
  tangan(0, 1, 0.023, -0.1, 0.34),
  // dibalik: titik [1, ...] = sisi kanan gambar asli, yang setelah dibalik ada di kiri
  { nama: 'pohon', z: 'bawah', di: 'foto', foto: pohon[0], datar: 'kolom', jangkar: [0, pohon[1]], x: -0.07, y: pohon[1] === 1 ? 0.023 : 0, titik: [1, 0.5], lebar: pohon[2], putar: -6, cermin: true, rasio: 0.9 },
  anak(0, anakLebar),
];

/**
 * Lembar 1200 lebar, satu kolom (Kotak 2×2 dan Polaroid): satuan = lebar kanvas, jadi ukurannya separuh strip.
 * kaki: [foto tempat kaki duduk, letak mendatar di foto itu]; anak: foto yang diintip; tangan: [foto, tinggi di foto itu].
 */
const lembar = ({ kaki: k = [3, 0.55], anak: a = 0, tangan: tg = [0, 1], pohon = [1, 1, 1] } = {}) => [
  awan(0.36, 0.24, 0.12),
  matahari(0.09),
  kaki(k[0], k[1], 0.18),
  tangan(tg[0], tg[1], tg[1] === 1 ? 0.012 : 0, -0.04, 0.19),
  { nama: 'pohon', z: 'bawah', di: 'foto', foto: pohon[0], datar: 'kolom', jangkar: [1, pohon[1]], x: 0.035, y: pohon[2] ? 0.012 : 0, titik: [1, 0.5], lebar: 0.21, putar: 6, rasio: 0.9 },
  anak(a, 0.17),
];

/** Tanggal "06.12.26" di kertas hitam, menempel di pinggir kiri satu foto. */
const tanggal = (foto, y = 0.72) => ({ jenis: 'tag', di: 'foto', foto, orang: 0, isi: '{tanggalAngka}', pisah: '.',
  huruf: 'Courier Prime', tebal: 700, ukuran: 30, warna: '#FFFFFF', alas: TINTA, pad: [9, 14], jangkar: [0, y], x: -8, putar: -8 });

/** Judul di dalam balon awan; sendiri: nama kecil di bawahnya. Berdua: dua nama di bawah awan, diikat melintasi celah. */
const lapisan = ({ tag = tanggal(-2), namaY = 0 } = {}) => [
  { jenis: 'tumpuk', di: 'elemen', elemen: 'awan', baris: [
    { isi: '{judul}', huruf: SPIDOL, ukuran: 64, garis: 1, maksBaris: 2, warna: BIRU },
    { isi: '{nama1}', mode: 'sendiri', huruf: SPIDOL, ukuran: 30, garis: 1.2, jarak: 4, warna: TINTA },
  ] },
  { jenis: 'nama-kolom', mode: 'berdua', di: 'kanvas', dari: 'kaki', y: namaY, isi: '{nama}', huruf: SPIDOL, ukuran: 36,
    warna: TINTA, ikat: 300, sela: 0.4, maksLebar: 0.5 },
  tag,
];

/** Berdua: tiap kolom kartu sendiri (kanvas dibelah dua), foto di tengah kartunya; namaY dari atas kaki. */
const berdua = ({ kaki, namaY, atas = 100, samping = 60, elemen = berduaElemen(), tag = tanggal(-1, 0.7) }) => ({
  susunan: 'kolom', pinggir: [0, 0, 0], celah: [0, 28], kartu: { pinggir: [atas, samping, 0] }, kaki: { tinggi: kaki },
  elemen, lapisan: lapisan({ tag, namaY }),
});

export default {
  id: 'coretan', nama: 'Coretan', koleksi: 'lucu',
  ket: 'Kertas berpetak dan coretan tangan: kaki menjuntai, hati jari, balon awan berisi judul besar. Gaya photobooth Korea.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: [`400 64px "${SPIDOL}"`, '700 30px "Courier Prime"'],
  latar: { warna: '#FFFFFF', pola: 'grid-coret', kotak: 44, garis: 'rgba(43,43,43,.3)', tebal: 1.5, isi: [BIRU, ORANYE], peluang: 0.14 },
  pinggir: [100, 60], celah: [0, 28],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 320 },
  // bingkai tinta 7 di pinggir luar, alas putih 10 di dalamnya; tiap foto miring ±1° dari benih sesi
  foto: { bingkai: { gaya: 'coret', tebal: [17, 17, 17, 17], lebarGaris: 7, garis: TINTA, alas: '#FFFFFF' }, filter: 'asli', miringAcak: 1 },
  // kolom kanan (berdua): papan kapur, bingkai kapur tanpa alas, gambar -kapur dicerminkan, tulisan putih
  gayaKolom: [{}, {
    latar: { warna: PAPAN, pola: 'papan-kapur' },
    bingkai: { garis: KAPUR, alas: null, kapur: true },
    warna: { [BIRU]: KAPUR, [TINTA]: KAPUR },
    cerminkan: true, akhiran: '-kapur',
  }],
  elemen: STRIP,
  lapisan: lapisan(),
  teksBebas: { judul: 'HARI KITA!' },
  khusus: {
    kotak: { pinggir: [100, 70], celah: [36, 28], elemen: lembar() },
    polaroid: { skala: 'lembar', pinggir: [100, 90], elemen: lembar({ kaki: [0, 0.79], tangan: [0, 0.42], pohon: [0, 0.6, 0] }),
      lapisan: lapisan({ tag: tanggal(0, 0.8) }) },
    berdua4: berdua({ kaki: 300, namaY: 258, atas: 90, elemen: berduaElemen({ pohon: [0, 0.35, 0.3], anakLebar: 0.3 }) }),
    berdua6: berdua({ kaki: 380, namaY: 336 }),
    berdua8: berdua({ kaki: 380, namaY: 336, tag: tanggal(-2, 0.7) }),
  },
};
