// Scrapbook marun: kain marun, foto berbingkai krem yang miring, catatan tulisan tangan, dan tumpukan barang
// (elemen.js): kertas kusut, sobekan koran, dan film negatif di belakang foto, kamera instan di atas, mawar kering di
// pojok foto, renda di bawah catatan, piringan hitam dan amplop bersegel di bawah. Berdua: dua nama diikat simpul di
// dalam catatan. Gambar: aset/elemen/marun/<nama>.webp, ubin kain aset/elemen/marun/kain.jpg (strip kecil:
// kecil/kain.webp, 96 px = 0,2 dari ubin 480; kalau tidak ada: kain marun dari kode). Ukuran tulisan dan foto dari
// tema.html (320×480) dikali 3,75.
const MARUN = '#5B1A22', KRIM = '#F3EAD8';
const tulisan = { huruf: 'Caveat', tebal: 600, warna: MARUN };

/** Catatan kertas sobek di tengah kaki: {catatan}, lalu dua nama (berdua) atau tanggal (sendiri). */
const catatan = (dariBawah = 127.5) => ({
  jenis: 'catatan', di: 'kanvas', x: 'tengah', dariBawah, lebar: 487.5, pad: [45, 45, 37.5], putar: -3, warna: KRIM,
  baris: [
    { isi: '{catatan}', ...tulisan, ukuran: 71.25, garis: 1, maksBaris: 2 },
    { nama: true, mode: 'berdua', ...tulisan, ukuran: 48.75, garis: 1.2, ikat: 127.5, jarak: 11.25, alfa: 0.8 },
    { isi: '{tanggal}', mode: 'sendiri', ...tulisan, ukuran: 48.75, garis: 1.2, jarak: 11.25, alfa: 0.8 },
  ],
});

const selotip = { jenis: 'selotip', di: 'foto', pertama: true, warna: 'rgba(232,214,180,.85)', kiri: 0.34, lebar: 0.306, naik: 26.25, tinggi: 48.75, putar: [-6] };

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas). Urutan = urutan
 * gambar: barang di belakang foto dulu, lalu renda, piringan, amplop di kaki (di bawah catatan), lalu kamera dan mawar
 * di atas foto. o: hanya di kolom orang itu (berdua); k: pengali ukuran.
 */
function barang({ k = 1, o = [null, null, null, null, null, null], foto = [0, 2, -1, 0, 1], mawarX = 0.09, mawarY = 1, renda, piringan, amplop }) {
  const [oKertas, oKoran, oFilm, oKamera, oMawar, oKaki] = o;
  return [
    { nama: 'kertas', z: 'bawah', orang: oKertas, di: 'foto', foto: foto[0], datar: 'kolom', jangkar: [0.42, 1], titik: [0.5, 0.5], lebar: 0.8 * k, putar: -7, rasio: 0.73 },
    { nama: 'koran', z: 'bawah', orang: oKoran, di: 'foto', foto: foto[1], datar: 'kolom', jangkar: [1, 0.4], x: 0.02 * k, titik: [0.5, 0.5], lebar: 0.5 * k, putar: 9, rasio: 0.72 },
    { nama: 'film', z: 'bawah', orang: oFilm, di: 'foto', foto: foto[2], datar: 'kolom', jangkar: [0.5, 0.35], titik: [0.5, 0.5], lebar: 0.98 * k, putar: -24, rasio: 2.47 },
    { nama: 'renda', z: 'bawah', ...renda, titik: [0.5, 0.5], rasio: 1 },
    { nama: 'piringan', z: 'bawah', orang: oKaki, di: 'kolom', jangkar: [0, 1], ...piringan, titik: [0.5, 0.5], rasio: 1 },
    { nama: 'amplop', z: 'bawah', orang: oKaki == null ? null : 1, di: 'kolom', jangkar: [1, 1], ...amplop, titik: [0.5, 0.5], putar: -14, rasio: 1.43 },
    // kamera menggantung di pinggir kanan foto, dekat pojok atasnya: sisi kirinya di luar tengah foto, sedikit keluar kanvas
    { nama: 'kamera', z: 'atas', orang: oKamera, di: 'foto', foto: foto[3], jangkar: [1, 0], y: 0.03 * k, titik: [0.42, 0.5], lebar: 0.32 * k, putar: 7, rasio: 1.17, dorong: [1, -0.3] },
    // mawar: kepalanya di pinggir kiri, di antara dua foto (atau di samping foto, mawarY); tangkainya miring melintasi pojok foto
    { nama: 'mawar', z: 'atas', orang: oMawar, di: 'foto', foto: foto[4], datar: 'kolom', jangkar: [mawarX, mawarY], y: mawarY === 1 ? 0.02 * k : 0, titik: [0.5, 0.16], lebar: 0.24 * k, putar: -20, rasio: 0.58, dorong: [-1, 0] },
  ];
}

// strip sempit 600: renda di bawah catatan, piringan di pojok kiri bawah, amplop di pojok kanan bawah
const strip = barang({
  renda: { di: 'kolom', jangkar: [0.5, 1], y: -0.3, lebar: 0.8 },
  piringan: { x: 0.05, y: -0.1, lebar: 0.47 },
  amplop: { x: -0.07, y: -0.13, lebar: 0.42 },
});
// berdua: barang di belakang foto dan kamera di satu kolom saja, dari pinggir luar (celah tengah bebas); renda di
// tengah di bawah catatan yang melintasi dua kolom
const berdua = (foto = [0, 1, -1, 0, 1]) => barang({
  o: [0, 1, 0, 1, 0, 0], foto, mawarX: 0.15,
  renda: { di: 'kanvas', jangkar: [0.5, 1], y: -0.2, lebar: 0.42 },
  piringan: { x: 0.2, y: -0.3, lebar: 0.8 },
  amplop: { x: -0.18, y: -0.2, lebar: 0.5 },
});
// lembar 1200 satu kolom: ukuran separuh strip
const lembar = (foto, kaki, mawarX = 0.05, mawarY = 1) => barang({ k: 0.5, foto, mawarX, mawarY,
  renda: { di: 'kolom', jangkar: [0.5, 1], y: -kaki, lebar: 0.42 },
  piringan: { x: 0.1, y: -0.15, lebar: 0.4 },
  amplop: { x: -0.09, y: -0.1, lebar: 0.25 },
});

export default {
  id: 'marun', nama: 'Scrapbook marun', koleksi: 'vintage',
  ket: 'Kain marun, foto berbingkai krem miring di atas kertas kusut dan koran, kamera, mawar kering, piringan hitam, catatan tulisan tangan.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['600 71px Caveat'],
  latar: {
    warna: MARUN, pola: 'tekstur', gambar: 'aset/elemen/marun/kain.jpg', gambarKecil: 'aset/elemen/marun/kecil/kain.webp',
    ubin: 480, cadangan: 'marun',
  },
  pinggir: [67.5, 105], celah: [60, 37.5],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 470 },
  // bingkai krem seperti foto cetak: pinggir bawah lebih tebal, dipasang di luar foto
  foto: { bingkai: { warna: KRIM, tebal: [18.75, 18.75, 48.75, 18.75], bayang: { warna: 'rgba(0,0,0,.25)', y: 7.5 } },
    filter: 'asli', miring: [-2.2, 1.6, 1.3, -1.5] },
  elemen: berdua(),
  lapisan: [selotip, catatan()],
  teksBebas: { catatan: { berdua: 'kangen kamu, tiap hari', sendiri: 'hari yang manis' } },
  khusus: {
    // strip sempit: kaki lebih pendek supaya foto lebih besar
    strip4: { kaki: { tinggi: 360 }, celah: [60, 30], lapisan: [selotip, catatan(70)], elemen: strip },
    strip3: { kaki: { tinggi: 360 }, celah: [60, 30], lapisan: [selotip, catatan(70)], elemen: strip },
    kotak: { elemen: lembar([0, 3, 2, 1, 0], 0.18) },
    polaroid: { skala: 'lembar', elemen: lembar([0, 0, 0, 0, 0], 0.18, 0.07, 0.5) },
    berdua4: { elemen: berdua([0, 1, -1, 0, 0]) }, // dua baris: mawar di antara foto 1 dan 2
    berdua6: { kaki: { tinggi: 420 } },
    berdua8: { kaki: { tinggi: 420 } },
  },
};
