// Kamera instan: kamera di atas, tiap kolom jadi strip putih yang seolah baru keluar dari celahnya,
// stiker hati, bintang, dan ceri. Berdua: nama di bawah dua strip diikat satu simpul melintasi celahnya.
// Ukuran dari tema.html (320×480) dikali 3,75.
const TINTA = '#2A2422';
const huruf = { huruf: 'Caveat', tebal: 600, ukuran: 56.25, warna: TINTA };

/** Stiker di pinggir kiri dan kanan; tepi = jarak pusat stiker kiri dari pinggir, k = skala, ty = skala tinggi. */
function stiker(tepi = 80, k = 1, ty = 1) {
  return { jenis: 'hiasan', di: 'kanvas', isi: [
    { bentuk: 'hati', x: tepi, y: 611 * ty, ukuran: 97.5 * k, warna: '#E2574C' },
    { bentuk: 'bintang', dariKanan: tepi + 13, y: 799 * ty, ukuran: 97.5 * k, warna: '#F2C14E' },
    { bentuk: 'bintang', x: tepi + 3, y: 967.5 * ty, ukuran: 60 * k, warna: '#F2A7B8' },
    { bentuk: 'ceri', x: tepi - 8, y: 1294 * ty, ukuran: 112.5 * k },
    { bentuk: 'hati', dariKanan: tepi + 6, y: 1459 * ty, ukuran: 67.5 * k, warna: '#F2A7B8' },
  ] };
}

function lapisan(st) {
  return [
    { jenis: 'kamera', di: 'kanvas', pita: { warna: '#D6334A', garis: '#8E1F30' } },
    { jenis: 'nama-kolom', mode: 'berdua', di: 'kanvas', isi: '{nama}', ...huruf, ikat: 360, sela: 0.3 },
    { jenis: 'nama-kolom', mode: 'sendiri', di: 'kanvas', isi: '{judul}', ...huruf },
    st,
  ];
}

export default {
  id: 'kamera', nama: 'Kamera instan', koleksi: 'lucu',
  ket: 'Kamera di atas, strip seolah baru keluar dari celahnya, stiker hati, bintang, dan ceri di sekitar.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['600 56px Caveat'],
  latar: { warna: '#FFF5EC' },
  // kartu mulai tepat di bawah celah kamera; kamera ikut lebar deretan kartu (lihat lapisan kamera)
  pinggir: [363.75, 138.75, 41.25], celah: [37.5, 22.5],
  kartu: { warna: '#fff', garis: '#EADFD3', pinggir: [52.5, 22.5, 0] },
  kepala: { tinggi: 0 },
  kaki: { tinggi: 82.5 },
  foto: { filter: 'asli' },
  lapisan: lapisan(stiker()),
  teksBebas: { judul: { sendiri: '{tanggal}' } },
  khusus: {
    strip4: { pinggir: [206, 57, 41.25], lapisan: lapisan(stiker(30, 0.72)) },
    strip3: { pinggir: [206, 57, 41.25], lapisan: lapisan(stiker(30, 0.72)) },
    kotak: { pinggir: [399, 90, 41.25], lapisan: lapisan(stiker(48, 0.82)) },
    polaroid: { skala: 'lembar', pinggir: [369.5, 130.5, 41.25], lapisan: lapisan(stiker(70, 0.95, 0.8)) },
    berdua4: { lapisan: lapisan(stiker(80, 0.9, 0.667)) },
  },
};
