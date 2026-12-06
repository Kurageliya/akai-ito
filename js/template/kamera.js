// Kamera instan: kamera di atas, tiap kolom jadi strip putih yang seolah baru keluar dari celahnya,
// stiker hati, bintang, ceri, susu, dan pita. Berdua: nama di bawah dua strip diikat satu simpul melintasi celahnya.
// Ukuran dari tema.html (320×480) dikali 3,75.
// Elemen (elemen.js, aset/elemen/kamera/<nama>.webp): kamera instan di atas tiap kartu (Kotak dan berdua: satu kamera per
// kartu), pinggir bawah badannya menutup pinggir atas kartu, jadi kartunya tampak keluar dari celah kamera. Kamera utuh
// di dalam kanvas (pitanya tidak terpotong); strip diberi pinggir atas lebih tinggi supaya kameranya cukup besar. Stiker
// bergantian di pinggir kiri dan kanan, sebagian keluar dari pinggir kanvas.
const TINTA = '#2A2422';
const huruf = { huruf: 'Caveat', tebal: 600, ukuran: 56.25, warna: TINTA };

// kamera di atas foto pertama kartu ke-foto; pinggir bawah badannya (titik y 0.965) tepat di atas foto
const kamera = (lebar, foto = 0, y = -0.012, o = {}) => ({ nama: 'kamera', z: 'bawah', di: 'foto', foto, jangkar: [0.5, 0], y,
  titik: [0.515, 0.965], lebar, rasio: 1.014, ...o });
// stiker di pinggir kiri (fx 0) atau kanan (fx 1) foto ke-foto, keluar dari pinggir kanvas
const stiker = (nama, rasio, fx, foto, fy, lebar, putar, x = 0.02, o = null) => ({ nama, z: 'atas', orang: o, di: 'foto', foto,
  datar: 'kolom', jangkar: [fx, fy], x: fx ? -x : x, titik: [0.5, 0.5], lebar, putar, rasio, dorong: [fx ? 1 : -1, 0] });
const hati = (...a) => stiker('hati', 1.154, ...a);
const bintang = (...a) => stiker('bintang', 1.07, ...a);
const ceri = (...a) => stiker('ceri', 0.968, ...a);
const susu = (...a) => stiker('susu', 0.765, ...a);
const pita = (...a) => stiker('pita', 1.237, ...a);

const lapisan = [
  { jenis: 'nama-kolom', mode: 'berdua', di: 'kanvas', isi: '{nama}', ...huruf, ikat: 360, sela: 0.3 },
  { jenis: 'nama-kolom', mode: 'sendiri', di: 'kanvas', isi: '{judul}', ...huruf },
];

// strip: stiker bergantian di kiri dan kanan, separuh keluar dari pinggir kanvas
const strip = [kamera(0.62), hati(0, 0, 0.72, 0.3, -14, 0.08), bintang(1, 1, 0.12, 0.3, 8, 0.08), pita(0, 1, 0.95, 0.3, -12, 0.08),
  susu(1, 2, 0.55, 0.24, 10, 0.08), ceri(0, -1, 0.6, 0.3, -10, 0.08)];
// berdua: satu kamera per kartu (strip tiap orang keluar dari kameranya sendiri, sebelum garis gunting); hati, pita,
// dan ceri di pinggir luar kolom kiri, bintang dan susu di pinggir luar kolom kanan
const berdua = [kamera(0.705, 0, -0.012, { lintasCelah: true }), hati(0, 0, 0.72, 0.36, -14, 0.1, 0),
  pita(0, 1, 0.95, 0.34, -12, 0.1, 0), ceri(0, -1, 0.6, 0.34, -10, 0.1, 0),
  bintang(1, 0, 0.3, 0.34, 8, 0.1, 1), susu(1, -1, 0.4, 0.28, 10, 0.1, 1)];

export default {
  id: 'kamera', nama: 'Kamera instan', koleksi: 'lucu',
  ket: 'Kamera instan di atas, strip seolah baru keluar dari celahnya, stiker hati, bintang, ceri, susu, dan pita di sekitar.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['600 56px Caveat'],
  latar: { warna: '#FFF5EC' },
  pinggir: [363.75, 138.75, 41.25], celah: [37.5, 22.5],
  kartu: { warna: '#fff', garis: '#EADFD3', pinggir: [52.5, 22.5, 0] },
  kepala: { tinggi: 0 },
  kaki: { tinggi: 82.5 },
  foto: { filter: 'asli' },
  elemen: berdua,
  lapisan,
  teksBebas: { judul: { sendiri: '{tanggal}' } },
  khusus: {
    strip4: { pinggir: [315, 57, 41.25], elemen: strip },
    strip3: { pinggir: [315, 57, 41.25], elemen: strip },
    // Kotak: satu kamera per kartu; Polaroid: kamera lebih kecil dari kartunya (ruang di atas foto hanya 370)
    kotak: { pinggir: [399, 90, 41.25], elemen: [kamera(0.384, 0, -0.006), kamera(0.384, 2, -0.006), hati(0, 0, 0.4, 0.18, -14, 0.05),
      ceri(0, 1, 0.75, 0.17, -10, 0.05), bintang(1, 2, 0.3, 0.17, 8, 0.05), pita(1, 2, 1.02, 0.16, 12, 0.05), susu(1, 3, 0.75, 0.14, 10, 0.05)] },
    polaroid: { skala: 'lembar', pinggir: [369.5, 130.5, 41.25], elemen: [kamera(0.358, 0, -0.006), hati(0, 0, 0.12, 0.17, -14, 0.06),
      bintang(1, 0, 0.25, 0.17, 8, 0.06), ceri(0, 0, 0.7, 0.17, -10, 0.06), susu(1, 0, 0.75, 0.14, 10, 0.06), pita(0, 0, 1.08, 0.15, -12, 0.08)] },
    // berdua 4 (dua baris): hati dan ceri di kiri, bintang, pita, dan susu di kanan
    berdua4: { elemen: [kamera(0.705, 0, -0.012, { lintasCelah: true }), hati(0, 0, 0.3, 0.32, -14, 0.1, 0),
      ceri(0, 1, 0.8, 0.32, -10, 0.1, 0), bintang(1, 0, 0.18, 0.3, 8, 0.1, 1), pita(1, 1, -0.04, 0.3, 12, 0.1, 1),
      susu(1, 1, 0.88, 0.24, 10, 0.1, 1)] },
  },
};
