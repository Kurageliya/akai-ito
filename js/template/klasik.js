// Klasik: kertas foto putih, foto hitam putih, cap tanggal oranye seperti bilik foto lama.
// Ukuran dalam satuan 4R (lembar 1200 lebar, dua kolom). skala 'kolom': satu kolom 600 = skala 1.
// Elemen (elemen.js, aset/elemen/klasik/<nama>.webp, warnanya tetap walau foto hitam putih): tirai beludru bilik foto
// tersibak di pojok atas, kamera pers di pojok bawah keluar dari pinggir, bantalan tinta dan stempel tanggal di atas
// tanggal oranye seolah baru dicap, koin token di sela foto.

/*
 * Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas). k: pengali ukuran.
 * foto: foto acuan [koin, tinta dan cap, kamera]; o: kolom orang [tirai kanan, koin, tinta dan cap, kamera], null =
 * strip sendiri. koin, tinta, cap, kamera: ganti letak (tidak ikut k).
 */
function bilik({ k = 1, foto = [1, -1, -1], o = [null, null, null, null], koin, tinta, cap, kamera }) {
  const [oTirai, oKoin, oTinta, oKamera] = o;
  const tirai = { nama: 'tirai', z: 'atas', jangkar: [0, 0], x: -0.2 * k, titik: [0, 0], lebar: 0.5 * k, rasio: 0.605, dorong: [-1, 0] };
  return [
    // tirai tersibak ke kiri, batangnya di pinggir atas; berdua: satu lagi dicerminkan di pojok kanan
    { ...tirai, orang: oTirai == null ? null : 0 },
    ...(oTirai == null ? [] : [{ ...tirai, orang: oTirai, jangkar: [1, 0], x: 0.2 * k, cermin: true, dorong: [1, 0] }]),
    { nama: 'koin', z: 'atas', orang: oKoin, di: 'foto', foto: foto[0], datar: 'kolom', jangkar: [0, 1], x: 0.06 * k, y: 0.02 * k,
      titik: [0.5, 0.5], lebar: 0.28 * k, putar: 12, rasio: 0.849, dorong: [-1, 0], ...koin },
    // bantalan tinta di pojok bawah, stempel berdiri di atasnya
    { nama: 'tinta', z: 'atas', orang: oTinta, di: 'foto', foto: foto[1], datar: 'kolom', jangkar: [0, 1], x: 0.05 * k, y: -0.14 * k,
      titik: [0.5, 0.5], lebar: 0.3 * k, rasio: 1.046, dorong: [-1, 0], ...tinta },
    { nama: 'cap', z: 'atas', orang: oTinta, di: 'elemen', elemen: 'tinta', jangkar: [0.75, 0.2], titik: [0.5, 0.85],
      lebar: 0.19 * k, putar: 24, rasio: 0.463, dorong: [-1, 0], ...cap },
    // kamera pers: lensa dan reflektor lampu kilat terlihat, separuh badannya keluar dari pinggir kanan
    { nama: 'kamera', z: 'atas', orang: oKamera, di: 'foto', foto: foto[2], datar: 'kolom', jangkar: [1, 1], x: -0.22 * k, y: 0.015 * k,
      titik: [0, 1], lebar: 0.5 * k, putar: -6, rasio: 0.912, dorong: [1, 0], ...kamera },
  ];
}

const strip = bilik({});
const berdua = (foto = [0, -1, -1]) => bilik({ foto, o: [1, 0, 0, 1] });
/*
 * Lembar 1200 satu kolom (k = kali ukuran strip): di atas tanggal ada ruang selebar kanvas, jadi bantalan tinta, stempel
 * yang tergeletak, dan kamera ditaruh di situ. ruang: [tengah, bawah] ruang itu, diukur dari pinggir bawah foto; t:
 * lebar bantalan tinta; kamera: ganti letak kamera.
 */
const lembar = (k, foto, [tengah, bawah], t, koin, kamera) => bilik({
  k: k / 2, foto, koin,
  tinta: { x: 0.15, y: tengah, lebar: t },
  cap: { jangkar: [1, 0.5], x: 0.14, titik: [0.5, 0.5], putar: -78, lebar: 0.13, dorong: [0, -1] },
  kamera: { x: -0.25, y: bawah, lebar: 0.32, putar: -4, ...kamera },
});

export default {
  id: 'klasik', nama: 'Klasik', koleksi: 'vintage',
  ket: 'Hitam putih dengan cap tanggal oranye, tirai bilik foto, kamera pers, dan stempel tanggal.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 69px VT323'],
  latar: { warna: '#FBFAF7', tepi: 'rgba(34,48,42,.07)' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  foto: { filter: 'hitam-putih' },
  elemen: berdua(),
  lapisan: [
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}',
      huruf: 'VT323', ukuran: 69, warna: '#D0612C', jarakHuruf: 0.05 },
    // berdua: dua nama diikat satu simpul benang merah di garis tengah
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'VT323', ukuran: 69, warna: '#D0612C', jarakHuruf: 0.05,
      ikat: 150, bawah: { isi: '{judul}', ukuran: 46 } },
  ],
  teksBebas: { judul: '{tanggalAngka}  {jam1}' },
  khusus: {
    strip4: { elemen: strip },
    strip3: { elemen: strip },
    // Kotak: 1,4 kali ukuran strip, koin di silang tengah di antara empat foto
    kotak: { elemen: lembar(1.4, [0, 2, 3], [-0.02, 0.07], 0.17, { datar: null, jangkar: [1, 1], x: 0.011, y: 0.011, dorong: null },
      { x: -0.2, lebar: 0.28 }) },
    // Polaroid berskala 2 (satu foto besar), jadi elemennya ikut dua kali ukuran strip; koin di pinggir kanan
    polaroid: { elemen: lembar(2, [0, 0, 0], [-0.053, 0.045], 0.19, { jangkar: [1, 0], x: -0.03, y: 0.24, dorong: [1, 0] }) },
  },
};
