// Gim jadul: empat warna hijau seperti layar konsol genggam lama (filter "gim" di filter.js).
// Berdua: dua nama diikat simpul di keterangan. Ukuran dari mockup index.html (strip 150 lebar) dikali 4.
// Elemen (elemen.js, aset/elemen/gim/<nama>.png): seni piksel empat hijau, digambar tanpa penghalusan dan semua
// sepiksel sama besar. Pohon dan rumah berdiri di pinggir bawah kanvas seperti tanah di gim, peti harta di pojok bawah,
// awan melayang di atas, kucing duduk di pinggir atas foto, hati di dekat skor. Tulisan di keterangan diukur dari
// hurufnya (zona 'huruf'), jadi pohon dan rumah boleh berdiri di sampingnya.
const GELAP = '#0F380F';

// gambar: [ukuran satu piksel seni di PNG, lebar dalam piksel seni]
const SENI = { pohon: [14, 28], rumah: [13, 36], kucing: [17, 26], peti: [15, 32], awan: [15, 32], hati: [34, 14] };

/*
 * Satu benda seni piksel. p: ukuran satu piksel seni, dikali lebar kolom (strip dan kolom berdua 600, Kotak dan
 * Polaroid 1200); dibulatkan elemen.js jadi bilangan bulat piksel kanvas. Tanpa putar, supaya pikselnya tetap tegak.
 */
const seni = (nama, p, o) => ({ nama, z: 'atas', piksel: SENI[nama][0], lebar: p * SENI[nama][1], ...o });
// berdiri di pinggir bawah kanvas (fx 0 kiri, 1 kanan kolom); x: seberapa jauh keluar dari pinggir (negatif: masuk)
const berdiri = (nama, p, fx, x, o) => seni(nama, p, { jangkar: [fx, 1], x: fx ? x : -x, titik: [fx, 1], dorong: [fx ? 1 : -1, 0], ...o });
// awan di pojok atas kolom, keluar dari pinggir atas dan samping
const awan = (p, fx, x, y, o) => seni('awan', p, { jangkar: [fx, 0], x: fx ? x : -x, y: -y, titik: [fx, 0], dorong: [fx ? 1 : -1, -1], ...o });
// kucing duduk di pinggir atas foto ke-foto, fx: pecahan lebar foto
const kucing = (p, foto, fx, o) => seni('kucing', p, { di: 'foto', foto, jangkar: [fx, 0], titik: [0.5, 0.97], dorong: [fx < 0.5 ? -1 : 1, 0], ...o });
// hati melayang di bawah foto terakhir, di dekat skor; fx: pecahan lebar kolom. Kalau tulisan di sampingnya panjang,
// hati naik ke pinggir bawah foto
const hati = (p, fx, y, o) => seni('hati', p, { di: 'foto', foto: -1, datar: 'kolom', jangkar: [fx, 1], y, titik: [0.5, 0.5], dorong: [0, -1], ...o });

// strip 600: satu piksel seni = 5 piksel kanvas. Pohon dan rumah di dua pojok bawah di samping skor, sebagian keluar
// dari pinggir; kucing di pojok kiri atas foto ketiga; hati di atas ♥♥♥. Peti tidak muat (di samping skor hanya ada
// ruang untuk satu benda, peti di depan pohon menutupinya).
const P = 5 / 600;
const strip = [awan(P, 1, 0.05, 0.03), kucing(P, 2, 0.2), berdiri('pohon', P, 0, 0.02), berdiri('rumah', P, 1, 0.03), hati(P, 0.75, 0)];
// berdua (kolom 600, satu piksel seni = 7 piksel kanvas): pohon dan peti di kolom kiri, rumah di kolom kanan, awan di
// dua pojok atas, kucing di atas foto kanan baris kedua, hati di kolom kanan di samping nama
const PB = 7 / 600;
const berdua = [awan(PB, 0, 0.04, 0.03, { orang: 0 }), awan(PB, 1, 0.05, 0.05, { orang: 1 }), kucing(PB, 1, 0.85, { orang: 1 }),
  berdiri('pohon', PB, 0, 0.02, { orang: 0 }), berdiri('peti', PB, 0, -0.3, { orang: 0, titik: [0.5, 1] }),
  berdiri('rumah', PB, 1, 0.03, { orang: 1 }), hati(PB, 0.45, 0.08, { orang: 1 })];
// lembar 1200 (Kotak dan Polaroid), satu piksel seni = 8 piksel kanvas
const PL = 8 / 1200;

export default {
  id: 'gim', nama: 'Gim jadul', koleksi: 'lucu',
  ket: 'Empat warna hijau, seperti layar konsol genggam lama, dengan pohon, rumah, kucing, dan peti harta seni piksel.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 63px VT323'],
  latar: { warna: '#9BBC0F' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  foto: { bingkai: { warna: GELAP, tebal: 15 }, filter: 'gim' },
  elemen: berdua,
  // seni piksel tetap PNG, satu ukuran (sudah kecil; diperkecil lagi pikselnya tidak tegas)
  formatElemen: 'png',
  lapisan: [
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}', huruf: 'VT323', ukuran: 63, warna: GELAP,
      zona: 'huruf' },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'VT323', ukuran: 69, warna: GELAP, besar: true, ikat: 150,
      bawah: { isi: '{judul}', ukuran: 50 }, zona: 'huruf' },
  ],
  teksBebas: { judul: 'SKOR {jumlah}/{jumlah}  ♥♥♥' },
  khusus: {
    strip4: { elemen: strip },
    strip3: { elemen: strip },
    // Kotak: kucing di pinggir atas foto kiri bawah, di silang tengah; pohon dan peti di kiri skor, rumah di kanan
    kotak: { elemen: [awan(PL, 1, 0.03, 0.02), kucing(PL, 2, 0.8), berdiri('pohon', PL, 0, 0.01),
      berdiri('peti', PL, 0, -0.17, { titik: [0.5, 1] }), berdiri('rumah', PL, 1, 0.015), hati(PL, 0.73, 0.07)] },
    // Polaroid: peti dan kucing duduk di pinggir bawah foto (di atas foto tidak ada ruang), pohon dan rumah di tanah di
    // bawahnya, di dua sisi skor
    polaroid: { elemen: [awan(PL, 1, 0.03, 0.02), awan(PL, 0, 0.02, 0.02),
      seni('peti', PL, { di: 'foto', jangkar: [0.12, 1], titik: [0.5, 1] }), { ...kucing(PL, 0, 0.9), jangkar: [0.9, 1] },
      berdiri('pohon', PL, 0, 0.01), berdiri('rumah', PL, 1, 0.015), hati(PL, 0.6, 0.045)] },
  },
};
