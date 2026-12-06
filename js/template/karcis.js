// Karcis: tiap foto jadi karcis salem bernomor dengan sobekan bergaris putus-putus.
// Berdua: dua nama diikat simpul di keterangan. Ukuran dari mockup index.html (strip 150 lebar) dikali 4.
// Elemen (elemen.js, aset/elemen/karcis/<nama>.webp): pasar malam. Bianglala besar di pojok kanan bawah keluar dari
// pinggir, atap tenda sirkus di pojok kanan atas, seikat balon melayang keluar dari pinggir atas, kuda komidi putar di
// pinggir, gulungan karcis di dekat tulisan "Karcis masuk", gulali di Kotak dan berdua. Tulisan diukur dari hurufnya
// (zona 'huruf').
const TINTA = '#3B1F1A';

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas); x, y dari
 * jangkar (pojok kolom). o: hanya di kolom orang itu (berdua). Nomor di sobekan karcis (pinggir kiri) adalah tulisan,
 * jadi benda di pinggir kiri bergeser menjauhinya.
 */
// tenda sirkus di pojok atas, atapnya dan benderanya di dalam kanvas, sisi luarnya keluar dari pinggir
const tenda = (fx, lebar, x, y, o = null) => ({ nama: 'tenda', z: 'atas', orang: o, jangkar: [fx, 0], x: fx ? -x : x, y,
  titik: [0.5, 0], lebar, rasio: 1.085, dorong: [fx ? 1 : -1, -1] });
// seikat balon melayang keluar dari pinggir atas; titik = tengah gugus balonnya
const balon = (fx, lebar, x, y, o = null) => ({ nama: 'balon', z: 'atas', orang: o, jangkar: [fx, 0], x: fx ? -x : x, y,
  titik: [0.5, 0.25], lebar, putar: fx ? 6 : -6, rasio: 0.707, dorong: [fx ? 1 : -1, -1] });
// kuda komidi putar di pinggir, menghadap ke dalam (gambarnya menghadap ke kanan)
const kuda = (fx, foto, fy, lebar, x, o = null) => ({ nama: 'kuda', z: 'atas', orang: o, di: 'foto', foto, datar: 'kolom',
  jangkar: [fx, fy], x: fx ? -x : x, titik: [0.5, 0.5], lebar, cermin: !!fx, rasio: 0.877, dorong: [fx ? 1 : -1, 0] });
// bianglala besar di pojok bawah, keluar dari pinggir; titik = poros rodanya. x, y: letak porosnya dari pojok
const bianglala = (fx, lebar, x, y, o = null) => ({ nama: 'bianglala', z: 'atas', orang: o, jangkar: [fx, 1], x: fx ? -x : x, y,
  titik: [0.5, 0.42], lebar, rasio: 0.925, dorong: [fx ? 1 : -1, 1] });
// gulungan karcis di dekat tulisan "Karcis masuk"
const gulungan = (fx, lebar, x, y, o = null) => ({ nama: 'gulungan-karcis', z: 'atas', orang: o, jangkar: [fx, 1], x: fx ? -x : x, y,
  titik: [0.5, 0.5], lebar, putar: fx ? 8 : -8, cermin: !!fx, rasio: 1.47, dorong: [fx ? 1 : -1, 1] });
// gulali di pojok bawah, miring
const gulali = (fx, lebar, x, y, o = null) => ({ nama: 'gulali', z: 'atas', orang: o, jangkar: [fx, 1], x: fx ? -x : x, y,
  titik: [0.5, 0.5], lebar, putar: fx ? 14 : -14, rasio: 0.592, dorong: [fx ? 1 : -1, 1] });

// strip 600: balon di kiri atas (talinya di antara nomor karcis dan foto), tenda di kanan atas, kuda di pinggir kanan,
// bianglala di pojok kanan bawah, gulungan karcis di kiri bawah tulisan
const strip = [balon(0, 0.3, 0.27, 0.035), tenda(1, 0.4, 0.07, 0.01), kuda(1, 1, 0.5, 0.36, 0.04),
  bianglala(1, 0.6, -0.033, -0.533), gulungan(0, 0.36, 0.117, -0.09)];
// lembar 1200: Kotak (kuda di silang tengah, di antara empat karcis) dan Polaroid
const kotak = [balon(0, 0.17, 0.135, 0.02), tenda(1, 0.24, 0.07, 0.004), { ...kuda(0, 0, 1, 0.2, 0), x: 0.533, y: 0.011 },
  bianglala(1, 0.4, 0.05, -0.17), gulungan(0, 0.22, 0.19, -0.2), gulali(0, 0.12, 0.05, -0.07)];
const polaroid = [balon(0, 0.2, 0.19, 0.03), tenda(1, 0.27, 0.07, 0.004), kuda(1, 0, 0.5, 0.25, 0.06),
  bianglala(1, 0.42, -0.01, -0.105), gulungan(0, 0.26, 0.13, -0.08)];
// berdua: balon, gulali, dan gulungan karcis di kolom kiri; tenda, kuda, dan bianglala di kolom kanan
const berdua = [balon(0, 0.3, 0.27, 0.035, 0), gulali(0, 0.2, 0.1, -0.18, 0), gulungan(0, 0.38, 0.5, -0.17, 0),
  tenda(1, 0.4, 0.07, 0.01, 1), kuda(1, 1, 0.5, 0.36, 0.04, 1), bianglala(1, 0.7, 0.117, -0.3, 1)];

export default {
  id: 'karcis', nama: 'Karcis', koleksi: 'lucu',
  ket: 'Tiap foto jadi karcis bernomor dengan sobekan, bianglala, tenda sirkus, balon, dan kuda komidi putar.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 51px Bungee', '400 45px VT323'],
  latar: { warna: '#FBF3EA', tepi: 'rgba(59,31,26,.07)' },
  pinggir: 42, celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  // karcis = foto + pinggir; sobekan bernomor di kiri. Pinggir dipasang di luar foto, jadi foto tetap 4:3.
  foto: { bingkai: { tebal: [18, 18, 18, 96] }, filter: 'asli' },
  elemen: berdua,
  lapisan: [
    { jenis: 'karcis', di: 'foto', belakang: true, warna: '#EE9C80', sudut: 12, takik: 21, sobek: 78, tebalGaris: 6,
      tinta: TINTA, ukuran: 45, mulai: 412 },
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}', huruf: 'Bungee', ukuran: 51, warna: TINTA,
      zona: 'huruf' },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', huruf: 'Bungee', ukuran: 51, warna: TINTA, ikat: 150,
      bawah: { isi: '{judul}', ukuran: 38 }, zona: 'huruf' },
  ],
  teksBebas: { judul: 'Karcis masuk' },
  khusus: {
    strip4: { elemen: strip },
    // Strip 3: tulisannya lebih rendah (kakinya lebih tinggi), jadi poros bianglala di bawah ujung kanan tulisan
    strip3: { elemen: strip.map(e => (e.nama === 'bianglala' ? { ...e, x: 0.067, y: -0.167 } : e)) },
    kotak: { elemen: kotak },
    polaroid: { elemen: polaroid },
  },
};
