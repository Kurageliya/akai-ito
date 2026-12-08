// Efek wajah: resep tiap efek dan pilihannya (varian). Bagian `rias` diolah WebGL untuk seluruh layar (rias.js: kulit
// halus, kulit putih, warna, cahaya, masker kilau), lalu hiasan digambar di kanvas 2D di atasnya, per wajah: perona,
// bibir atau lipstik, softlens, bulu mata (bulu.js), kilau, stiker (anak anjing, totol), kacamata (3D lewat
// kacamata3d.js, cadangan 2D di kacamata.js).
// Hiasan tanpa ctx.filter (tidak bisa diandalkan di Safari iPhone): tepi lembut = gambar kecil yang diperbesar,
// gradasi radial, dan mode campur (color, soft-light, multiply, screen).

import { BIBIR_LUAR, BIBIR_DALAM, PIPI, xy, rata, ukurWajah, poligon, jalur } from './titik.js';
import { SEGITIGA_PIPI, SEGITIGA_HIDUNG } from './jangkar.js';
import { acakBenih, kanvasKerja, kanvasBaca, rgba, jepit } from './bantu.js';
import { gambarAnjing, siapkanAnjing, jumlahGambarAnjing } from './anjing.js';
import { gambarTotol, siapkanTotol, jumlahGambarTotol } from './totol.js';
import { gambarKacamata, siapkanKacamata, jumlahGambarKacamata } from './kacamata.js';
import { gambarKacamata3d, muatTiga, siap3d, status3d } from './kacamata3d.js';
import { gambarBulu, siapkanBulu, jumlahGambarBulu } from './bulu.js';
import { gambarLensa } from './lensa.js';
import { RIAS_NETRAL } from './rias.js';
import { catat, jam } from './profil.js';

/** Daftar efek berurutan. varian: pilihan kecil di atas baris efek (yang pertama = bawaan); warna: bulatan contohnya. */
export const EFEK = [
  { id: 'asli', label: 'Asli' },
  { id: 'halus', label: 'Halus' },
  { id: 'lentik', label: 'Lentik', varian: [
    { id: 'natural', label: 'Natural', warna: '#6E5650' },
    { id: 'tebal', label: 'Tebal', warna: '#1C1616' },
  ] },
  { id: 'merona', label: 'Merona', varian: [
    { id: 'pink', label: 'Pink', warna: '#F2A2B4' },
    { id: 'peach', label: 'Peach', warna: '#F6AE8A' },
  ] },
  { id: 'lipstik', label: 'Lipstik', varian: [
    { id: 'mawar', label: 'Mawar', warna: '#C4506C' },
    { id: 'merah', label: 'Merah', warna: '#BC3440' },
    { id: 'koral', label: 'Koral', warna: '#E4735C' },
  ] },
  { id: 'softlens', label: 'Softlens', varian: [
    { id: 'cokelat', label: 'Cokelat', warna: '#B47A3C' },
    { id: 'abu', label: 'Abu', warna: '#A2AAB2' },
    { id: 'hitam', label: 'Hitam', warna: '#1C1818' },
  ] },
  { id: 'sejuk', label: 'Sejuk' },
  { id: 'kilau', label: 'Kilau' },
  { id: 'kacamata', label: 'Kacamata', varian: [
    { id: 'hitam', label: 'Hitam', warna: '#1C1818' },
    { id: 'emas', label: 'Emas', warna: '#D49C86' },
    { id: 'hati', label: 'Hati', warna: '#F29BB6' },
  ] },
  { id: 'anjing', label: 'Anak anjing' },
  { id: 'totol', label: 'Totol' },
];

// ---------- warna hiasan ----------

/** rona: warna untuk mode 'color' (memberi rona tanpa menggelapkan), lunak: untuk soft-light (segar). */
const PERONA_TIPIS = { rona: [232, 132, 142], lunak: [255, 146, 154], ukuran: 1 };
const PERONA_MERONA = { rona: [232, 118, 136], lunak: [255, 126, 142], ukuran: 1.05 };
const PERONA_PERSIK = { rona: [238, 146, 112], lunak: [255, 164, 124], ukuran: 1.05 };
const BIBIR_ALAMI = { rona: [222, 116, 128], lunak: [240, 128, 140] };
const BIBIR_MERONA = { rona: [222, 94, 116], lunak: [244, 112, 134] };
const BIBIR_PERSIK = { rona: [224, 112, 100], lunak: [244, 134, 114] };
const BIBIR_MERAH = { rona: [204, 62, 84], lunak: [230, 82, 100] };

/**
 * Lipstik: warna lebih menutup dari pewarna bibir biasa (lapis 'color' lebih pekat dan sedikit 'multiply'), tepi tetap
 * memudar, dan sedikit kilap basah yang mengikuti tekstur bibir (kilapBibir; kilap = kekuatannya pada kekuatan 100).
 */
const lipstik = (rona, lunak) => ({
  rona, lunak, tepi: 0.02, rata: true, kilap: 1.4,
  lapis: [['color', rona, 0.46], ['soft-light', lunak, 0.34], ['multiply', lunak, 0.1]],
});
const LIPSTIK_MAWAR = lipstik([196, 72, 98], [226, 98, 120]);
const LIPSTIK_MERAH = lipstik([186, 50, 62], [214, 70, 76]);
const LIPSTIK_KORAL = lipstik([224, 104, 84], [244, 132, 104]);

// ---------- kilau: titik dan bintang kecil yang menempel di segitiga jaring wajah ----------

/**
 * Titik-titik yang menempel di kulit: tiap titik = satu segitiga jaring wajah + koordinat barisentrik,
 * dipilih acak berbenih (selalu sama), sebanding luas segitiga supaya sebarannya rata.
 */
function buatTaburan(segitiga, jumlah, benih, sifat) {
  if (!segitiga.length) return [];
  const acak = acakBenih(benih);
  const total = segitiga.reduce((n, s) => n + s[4], 0);
  const hasil = [];
  for (let i = 0; i < jumlah; i++) {
    let x = acak() * total, s = segitiga[0];
    for (const z of segitiga) { x -= z[4]; if (x <= 0) { s = z; break; } }
    let u = acak(), v = acak();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    hasil.push({ a: s[0], b: s[1], c: s[2], u, v, w: 1 - u - v, arah: s[3], luas: s[4], ...sifat(acak, i) });
  }
  return hasil;
}

const WARNA_KILAU = [[255, 255, 255], [255, 214, 228], [246, 214, 150]];

const sifatKilau = (skala) => (acak) => ({
  bintang: acak() < 0.38,
  warna: Math.floor(acak() * 3),
  ukuran: (0.008 + acak() * 0.008) * skala,
  putar: (acak() - 0.5) * 0.6,
  fase: acak() * Math.PI * 2,
  laju: 2 + acak() * 3,
});

const KILAU = [
  ...buatTaburan(SEGITIGA_PIPI, 34, 11, sifatKilau(1)),
  ...buatTaburan(SEGITIGA_HIDUNG, 9, 23, sifatKilau(0.85)),
];
const KILAU_ANJING = buatTaburan(SEGITIGA_PIPI, 16, 37, sifatKilau(0.9));

// ---------- resep ----------

/** Rias WebGL pada kekuatan 100 (nilai yang tidak disebut = netral, lihat RIAS_NETRAL di rias.js). */
const RIAS_HALUS = {
  halus: 1, angkat: 0.6, angkatKulit: 0.15, hitam: 0.02, kontras: 0.97, cahaya: 0.18, satKulit: 0.93,
  kali: [1, 0.995, 1.025],
};
const RIAS_MERONA = {
  halus: 1, angkat: 0.55, angkatKulit: 0.12, hitam: 0.025, kontras: 0.96, cahaya: 0.24, sat: 1.04, satKulit: 0.95,
  kali: [1, 0.975, 0.995], bayang: [0.02, 0, 0.012], terang: [0.045, 0, 0.022],
};
const RIAS_SEJUK = {
  halus: 1, angkat: 0.65, angkatKulit: 0.12, hitam: 0.035, kontras: 0.95, cahaya: 0.28, sat: 1.06, satKulit: 0.8, ungu: 1,
  kali: [0.95, 0.98, 1.06], bayang: [0.025, 0, 0.05], terang: [0.015, 0, 0.025],
};

/**
 * Kulit putih bersih (seperti filter Glossy Instagram): satu takaran untuk semua gaya, tingkat 0..1.
 * rias.js menerangkan kulit dengan bahu lembut (sorotan tidak pecah), menarik rona kulit ke merah muda netral (kuning
 * dan belang merah berkurang), dan hanya di kulit wajah (bobot kulit yang sama dengan kulit halus, bibir dikecualikan).
 * Supaya kulit yang lebih terang tetap kontras dengan rambut dan alis, bayangan tidak diangkat sebanyak biasanya, dan
 * saturasi kulit tidak diturunkan (kulit tetap merona, tidak pucat seperti kapur). Takarannya dipatok supaya tingkat 0,9
 * pada kekuatan 100 kira-kira seputih filter Glossy, bukan lebih.
 */
function putih(rias, tingkat) {
  return {
    ...rias, putih: tingkat, satKulit: Math.max(rias.satKulit ?? 1, 1),
    hitam: (rias.hitam ?? 0) * (1 - 0.6 * tingkat), cahaya: (rias.cahaya ?? 0) * (1 - 0.25 * tingkat),
  };
}

/**
 * Ubah bentuk dan retus untuk gaya kecantikan (nilai pada kekuatan 100; kekuatan bawaan 60 = 0,6 kalinya): mata
 * membesar 11% di tengah (6,6% pada 60), rahang ditarik 5,5% lebar wajah (3,3%), gigi dan putih mata diputihkan,
 * mata dipertajam, cahaya wajah lembut. Hanya gaya kecantikan; efek lucu (anjing, totol, kacamata) tetap wajah asli.
 */
const RETUS = { mataBesar: 0.11, tirus: 0.055, gigi: 1, mataPutih: 1, mataTajam: 1, cahayaWajah: 1 };
const cantik = rias => ({ ...rias, ...RETUS });

// bulu mata hanya di Lentik, Merona, dan Lipstik (Softlens tanpa bulu mata: lensa saja lebih bersih)
const BULU_ALAMI = { jenis: 'natural', kuat: 0.5 };

/**
 * Satu baris per efek. rias: bagian WebGL, kuatRias: pengali kekuatannya; bulu: { jenis, kuat } bulu mata;
 * perona dan bibir: { warna, kuat }; lensa: { jenis, kuat } softlens; kilau: { titik, dasar } (dasar = terlihat walau
 * kekuatan 0); masker: { dasar } kilau rapat di kulit (WebGL); anjing, totol: stiker; kacamata: jenis bingkai.
 * varian: isi yang menimpa baris dasar per pilihan (yang pertama di EFEK = bawaan).
 * Geser kekuatan (0..100, bawaan 60) mengalikan semuanya kecuali stiker dan kacamata.
 */
export const RESEP = {
  asli: {},
  halus: { rias: cantik(RIAS_HALUS) },
  lentik: {
    rias: cantik(putih(RIAS_HALUS, 0.9)),
    bulu: { jenis: 'natural', kuat: 1 },
    perona: { warna: PERONA_TIPIS, kuat: 0.3 },
    bibir: { warna: BIBIR_ALAMI, kuat: 0.6 },
    varian: { natural: {}, tebal: { bulu: { jenis: 'tebal', kuat: 1 } } },
  },
  merona: {
    rias: cantik(RIAS_MERONA), bulu: BULU_ALAMI,
    perona: { warna: PERONA_MERONA, kuat: 0.85 },
    bibir: { warna: BIBIR_MERONA, kuat: 0.8 },
    varian: {
      pink: {},
      peach: { perona: { warna: PERONA_PERSIK, kuat: 0.85 }, bibir: { warna: BIBIR_PERSIK, kuat: 0.75 } },
    },
  },
  lipstik: {
    rias: cantik(putih(RIAS_HALUS, 0.75)), bulu: BULU_ALAMI,
    perona: { warna: PERONA_TIPIS, kuat: 0.25 },
    bibir: { warna: LIPSTIK_MAWAR, kuat: 1 },
    varian: {
      mawar: {},
      merah: { bibir: { warna: LIPSTIK_MERAH, kuat: 1 } },
      koral: { bibir: { warna: LIPSTIK_KORAL, kuat: 1 } },
    },
  },
  softlens: {
    rias: cantik(putih(RIAS_HALUS, 0.45)),
    bibir: { warna: BIBIR_ALAMI, kuat: 0.4 },
    lensa: { jenis: 'cokelat', kuat: 1 },
    varian: { cokelat: {}, abu: { lensa: { jenis: 'abu', kuat: 1 } }, hitam: { lensa: { jenis: 'hitam', kuat: 1 } } },
  },
  sejuk: {
    rias: cantik(putih(RIAS_SEJUK, 0.6)),
    perona: { warna: PERONA_TIPIS, kuat: 0.3 },
    bibir: { warna: BIBIR_MERAH, kuat: 0.8 },
  },
  kilau: {
    rias: cantik(RIAS_MERONA), kuatRias: 0.6,
    perona: { warna: PERONA_MERONA, kuat: 0.6 },
    bibir: { warna: BIBIR_MERONA, kuat: 0.5 },
    kilau: { titik: KILAU, dasar: 0.45 },
  },
  kacamata: {
    rias: RIAS_HALUS, kuatRias: 0.5,
    perona: { warna: PERONA_MERONA, kuat: 0.8 },
    bibir: { warna: BIBIR_MERONA, kuat: 0.75 },
    kacamata: 'hitam',
    varian: { hitam: {}, emas: { kacamata: 'emas' }, hati: { kacamata: 'hati' } },
  },
  anjing: { rias: RIAS_HALUS, kuatRias: 0.4, kilau: { titik: KILAU_ANJING, dasar: 0.4 }, anjing: true },
  totol: { rias: RIAS_HALUS, kuatRias: 0.4, masker: { dasar: 0.4 }, totol: true },
};

const resepJadi = new Map();

/** Resep efek untuk varian ini (varian tak dikenal = yang pertama), atau null kalau efeknya tidak ada. */
export function resepUntuk(efek, varian) {
  const kunci = `${efek}/${varian || ''}`;
  if (resepJadi.has(kunci)) return resepJadi.get(kunci);
  const dasar = RESEP[efek];
  if (!dasar) return null;
  const { varian: semua, ...isi } = dasar;
  const v = semua ? (semua[varian] ?? semua[EFEK.find(e => e.id === efek).varian[0].id]) : {};
  const hasil = { ...isi, ...v };
  resepJadi.set(kunci, hasil);
  return hasil;
}

/** Nilai rias WebGL untuk efek, varian, dan kekuatan ini (0..1), atau null kalau efek ini tanpa rias. */
export function riasUntuk(efek, varian, kekuatan) {
  const r = resepUntuk(efek, varian);
  if (!r?.rias) return null;
  const k = jepit(kekuatan) * (r.kuatRias ?? 1);
  const hasil = {};
  for (const [kunci, netral] of Object.entries(RIAS_NETRAL)) {
    const mau = r.rias[kunci] ?? netral;
    hasil[kunci] = Array.isArray(netral) ? netral.map((v, i) => v + (mau[i] - v) * k) : netral + (mau - netral) * k;
  }
  if (r.masker) hasil.masker = r.masker.dasar + (1 - r.masker.dasar) * jepit(kekuatan);
  return hasil;
}

/**
 * Muat semua gambar efek (stiker, kacamata, bulu mata). Selalu selesai; yang gagal memakai gambar cadangan.
 * efek = 'kacamata': tunggu juga three.js untuk kacamata 3D (untuk foto; tampilan langsung memuatnya sendiri).
 */
export function siapkanGambar(efek) {
  return Promise.all([siapkanAnjing(), siapkanTotol(), siapkanKacamata(), siapkanBulu(), efek === 'kacamata' ? muatTiga() : null]);
}

/** Keterangan gambar untuk statistik uji: berapa gambar asli yang termuat untuk efek ini, atau ''. */
export function statusGambar(efek) {
  if (efek === 'anjing') return `stiker ${jumlahGambarAnjing()}/4`;
  if (efek === 'totol') return `stiker ${jumlahGambarTotol()}/3`;
  if (efek === 'kacamata') return `bingkai ${jumlahGambarKacamata()}/3 · ${status3d()}`;
  if (efek === 'lentik') return `bulu ${jumlahGambarBulu()}/2`;
  return '';
}

// ---------- hiasan 2D ----------

/**
 * Gambar hiasan untuk semua wajah (warna seluruh layar, kulit halus, dan masker kilau sudah dari rias.js).
 * wajah: [{ id, t: Float32Array [x0, y0, ...] piksel kanvas, jawOpen, pose: matriks pose kepala atau null }],
 * kekuatan: 0..1, waktu: detik (kelip), opsi.beku: true untuk foto (lidah langsung mengikuti mulut, tanpa animasi),
 * opsi.peta: potongan video untuk kanvas ini (lacak.js petaCover; kacamata 3D, kilap lipstik, softlens), opsi.sumber:
 * bingkai videonya (kilap lipstik, softlens). Mutu tampilan langsung (uji.js MUTU): opsi.irisan (bulu mata),
 * opsi.selangBaca (baca video untuk lensa dan kilap tiap sekian bingkai), opsi.skala3d (kacamata 3D). opsi.balik:
 * piksel kanvas yang tampil ke piksel sebelum ubah bentuk (bentuk.js), untuk membaca video di tempat yang benar.
 */
export function gambarEfek(ctx, wajah, efek, varian, kekuatan, waktu, opsi = {}) {
  const r = resepUntuk(efek, varian);
  if (!r || !wajah.length) return;
  const k = jepit(kekuatan);
  // kacamata 3D kalau three.js sudah siap dan wajahnya punya pose; selama memuat (atau kalau gagal) bingkai 2D
  if (r.kacamata) muatTiga();
  const pakai3d = !!(r.kacamata && opsi.peta && siap3d());
  const kaca3d = [];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const w of wajah) {
    const t = w.t, g = ukurWajah(t);
    if (g.s < 24) continue; // terlalu kecil untuk dihias
    if (r.perona) perona(ctx, t, g, r.perona.warna, r.perona.kuat * k);
    if (r.bibir) bibir(ctx, t, g, r.bibir.warna, r.bibir.kuat * k, opsi);
    if (r.lensa) gambarLensa(ctx, t, g, r.lensa.jenis, r.lensa.kuat * k, opsi);
    if (r.bulu) gambarBulu(ctx, t, g, r.bulu.jenis, r.bulu.kuat * k, opsi.irisan);
    if (r.kilau) taburan(ctx, t, g, r.kilau.titik, r.kilau.dasar + (1 - r.kilau.dasar) * k, waktu);
    if (r.anjing) gambarAnjing(ctx, g, t, lidahDari(w, waktu, opsi.beku));
    if (r.totol) gambarTotol(ctx, g, t);
    if (r.kacamata) {
      if (pakai3d && w.pose) kaca3d.push({ t, g, pose: w.pose });
      else gambarKacamata(ctx, t, g, r.kacamata);
    }
  }
  // semua wajah dalam satu gambar 3D (kacamata tetap lapis terakhir)
  const t3d = jam();
  const ada3d = kaca3d.length && gambarKacamata3d(ctx, kaca3d, r.kacamata, opsi.peta, opsi.skala3d);
  catat('3d', jam() - t3d);
  if (kaca3d.length && !ada3d) {
    for (const w of kaca3d) gambarKacamata(ctx, w.t, w.g, r.kacamata);
  }
  ctx.restore();
}

/** Kotak pembatas beberapa titik, diperlebar `pinggir` piksel, dijepit ke kanvas. */
function kotak(t, daftar, pinggir, W, H) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const i of daftar) {
    const x = t[i * 2], y = t[i * 2 + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  x0 = Math.max(0, Math.floor(x0 - pinggir)); y0 = Math.max(0, Math.floor(y0 - pinggir));
  x1 = Math.min(W, Math.ceil(x1 + pinggir)); y1 = Math.min(H, Math.ceil(y1 + pinggir));
  return [x0, y0, x1 - x0, y1 - y0];
}

// ---------- perona pipi ----------

/**
 * Perona di tulang pipi, diukur dari mata di sisi itu: pusat di bawah mata agak ke luar, lonjong, sumbu panjangnya
 * condong naik ke pelipis. Lebarnya mengikuti lebar mata (menyempit di pipi yang menjauh), tingginya lebar wajah.
 * 'color' memberi rona merah muda tanpa menggelapkan kulit (di cahaya redup multiply membuatnya kusam).
 */
function perona(ctx, t, g, warna, kuat) {
  if (kuat <= 0.01) return;
  const naik = 0.3; // radian ke arah pelipis
  for (const sisi of PIPI) {
    const [ax, ay] = xy(t, sisi.mata[0]), [bx, by] = xy(t, sisi.mata[1]);
    const ew = Math.hypot(bx - ax, by - ay) || 1;
    const lx = (ax - bx) / ew, ly = (ay - by) / ew; // ke luar (dari sudut dalam ke sudut luar)
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const cx = mx + g.ey[0] * 0.19 * g.s + lx * 0.28 * ew, cy = my + g.ey[1] * 0.19 * g.s + ly * 0.28 * ew;
    const dx = lx * Math.cos(naik) - g.ey[0] * Math.sin(naik), dy = ly * Math.cos(naik) - g.ey[1] * Math.sin(naik);
    const rx = 0.95 * ew * warna.ukuran, ry = 0.115 * g.s * warna.ukuran;
    for (const [mode, w, a] of [['color', warna.rona, 0.2], ['soft-light', warna.lunak, 0.32]]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.scale(1, ry / rx);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, rgba(w, a * kuat));
      gr.addColorStop(0.45, rgba(w, a * kuat * 0.62));
      gr.addColorStop(1, rgba(w, 0));
      ctx.globalCompositeOperation = mode;
      ctx.fillStyle = gr;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    }
  }
}

// ---------- bibir ----------

/**
 * Warna bibir: topeng bibir (luar dikurangi mulut) digambar kecil lalu diperbesar, jadi tepinya memudar tanpa garis.
 * Pewarna biasa lebih pekat di tengah; lipstik (warna.rata) hampir rata sampai tepi dan diberi kilap basah di atasnya
 * (kilapBibir). 'color' mengganti rona bibir tanpa menggelapkannya, soft-light menambah segar, multiply menutup.
 */
function bibir(ctx, t, g, warna, kuat, opsi) {
  if (kuat <= 0.01) return;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const [x0, y0, bw, bh] = kotak(t, BIBIR_LUAR, g.s * 0.04, W, H);
  if (bw < 4 || bh < 4) return;
  const r = Math.min(1, 1 / (g.s * (warna.tepi ?? 0.022))); // tepi memudar sekitar 2% lebar wajah
  const w2 = Math.max(4, Math.ceil(bw * r)), h2 = Math.max(4, Math.ceil(bh * r));
  const [M, mg] = kanvasKerja('bibir-topeng', w2, h2);
  mg.fillStyle = '#fff';
  mg.beginPath();
  jalur(mg, poligon(t, BIBIR_LUAR, 1.0), x0, y0, r);
  jalur(mg, poligon(t, BIBIR_DALAM, 1.05), x0, y0, r);
  mg.fill('evenodd');

  const [mx, my] = rata(t, [13, 14]);
  const lebarMulut = Math.hypot(t[291 * 2] - t[61 * 2], t[291 * 2 + 1] - t[61 * 2 + 1]);
  const tinggiBibir = Math.hypot(t[17 * 2] - t[0], t[17 * 2 + 1] - t[1]);
  const rx = lebarMulut * 0.6, ry = Math.max(tinggiBibir * 0.7, lebarMulut * 0.2);
  const lapis = warna.lapis || [['color', warna.rona, 0.34], ['soft-light', warna.lunak, 0.42]];
  const titik = warna.rata ? [[0, 1], [0.6, 0.95], [1, 0.6]] : [[0, 1], [0.5, 0.75], [1, 0.15]];
  // satu lapis per mode: topeng yang sama diisi gradasi lonjong (pekat di tengah mulut, memudar ke tepi)
  lapis.forEach(([mode, w, a], i) => {
    const [L, lg] = kanvasKerja(`bibir-${i}`, bw, bh);
    lg.drawImage(M, 0, 0, w2, h2, 0, 0, bw, bh);
    lg.globalCompositeOperation = 'source-in';
    lg.translate(mx - x0, my - y0);
    lg.rotate(g.sudut);
    lg.scale(1, ry / rx);
    const gr = lg.createRadialGradient(0, 0, 0, 0, 0, rx);
    for (const [s, v] of titik) gr.addColorStop(s, rgba(w, v));
    lg.fillStyle = gr;
    lg.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = jepit(a * kuat);
    ctx.drawImage(L, 0, 0, bw, bh, x0, y0, bw, bh);
  });
  if (warna.kilap) kilapBibir(ctx, t, x0, y0, bw, bh, warna, warna.kilap * kuat, opsi);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

/** Lebar gambar kerja kilap bibir (piksel): cukup untuk garis-garis bibir di layar HP, tetap murah dihitung per bingkai. */
const KILAP_LEBAR = 120;
/**
 * Tampilan langsung: gambar kilap dihitung ulang (tekstur dari video, topeng, sorot) tiap sekian bingkai; di antaranya
 * gambar yang sudah jadi ditempel lagi di kotak bibir yang sekarang (garis bibir hampir tidak berubah dalam
 * sepersepuluh detik). Membaca bingkai video ke memori biasa dan hitungan per piksel jauh lebih mahal daripada
 * menempel, terutama di HP lambat. Dihitung ulang juga kalau kotak bibir berubah banyak (bicara, tertawa). Foto
 * selalu menghitung.
 */
const KILAP_SEGAR = 3;
const kilapLalu = new WeakMap(); // per larik titik wajah (tetap sama untuk wajah yang sama di tampilan langsung)

/**
 * Kilap lipstik basah: sorot putih lembut (sedikit warna lipstik) yang mengikuti tekstur bibir sungguhan, ditambahkan
 * dengan 'screen' sesudah warna lipstik (jadi tidak tertelan warnanya).
 * - Tekstur: teksturBibir dari bingkai video (opsi.sumber); tanpa video hanya sorot lembutnya.
 * - Letak: paling kuat di bagian penuh atas-tengah bibir bawah, memudar ke sudut mulut, dan lebih kecil serta lebih
 *   lemah di dua puncak bibir atas.
 * - Hanya di dalam topeng bibir (tepi luar dikurangi tepi dalam yang sedikit diperbesar), jadi tidak pernah jatuh di gigi
 *   atau rongga mulut saat mulut terbuka.
 */
function kilapBibir(ctx, t, x0, y0, bw, bh, warna, kuat, opsi) {
  if (kuat <= 0.01) return;
  const lalu = opsi.beku ? null : kilapLalu.get(t);
  if (lalu && ++lalu.umur < (opsi.selangBaca || KILAP_SEGAR) && Math.abs(bw - lalu.bw) < lalu.bw * 0.08
    && Math.abs(bh - lalu.bh) < lalu.bh * 0.12 && Math.abs(kuat - lalu.kuat) < 0.01) {
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 1;
    ctx.drawImage(lalu.c, 0, 0, lalu.gw, lalu.gh, x0, y0, bw, bh);
    return;
  }
  const gw = Math.max(8, Math.min(KILAP_LEBAR, Math.round(bw))), s = gw / bw, gh = Math.max(4, Math.round(bh * s));
  const [K, kg] = kanvasBaca('bibir-kilap', gw, gh);

  // topeng bibir di ukuran kerja
  kg.fillStyle = '#fff';
  kg.beginPath();
  jalur(kg, poligon(t, BIBIR_LUAR, 1.0), x0, y0, s);
  jalur(kg, poligon(t, BIBIR_DALAM, 1.08), x0, y0, s);
  kg.fill('evenodd');
  const gambar = kg.getImageData(0, 0, gw, gh);
  const d = gambar.data;

  // tekstur bibir dari bingkai video
  const tk = opsi.peta && opsi.sumber ? { v: teksturBibir(kg, d, gw, gh, x0, y0, bw, bh, opsi), gw, gh } : null;

  // letak sorot (piksel kanvas): sepanjang mulut (61 -> 291) dan tegak lurusnya
  const ux = t[582] - t[122], uy = t[583] - t[123], lm = Math.hypot(ux, uy) || 1;
  const ex = ux / lm, ey = uy / lm;
  const antara = (a, b, f) => [t[a * 2] + (t[b * 2] - t[a * 2]) * f, t[a * 2 + 1] + (t[b * 2 + 1] - t[a * 2 + 1]) * f];
  const jarak = (a, b) => Math.hypot(t[b * 2] - t[a * 2], t[b * 2 + 1] - t[a * 2 + 1]);
  const tebalAtas = (jarak(37, 82) + jarak(267, 312)) / 2;
  const sorot = [
    { c: antara(14, 17, 0.38), a: lm * 0.27, b: Math.max(1, jarak(14, 17) * 0.3), w: 1 },     // bibir bawah
    { c: antara(37, 82, 0.45), a: lm * 0.085, b: Math.max(1, tebalAtas * 0.28), w: 0.5 },    // puncak kiri
    { c: antara(267, 312, 0.45), a: lm * 0.085, b: Math.max(1, tebalAtas * 0.28), w: 0.5 },  // puncak kanan
  ];
  // putih lembut dengan sedikit warna lipstik
  const cr = Math.round(255 * 0.86 + warna.rona[0] * 0.14), cg = Math.round(255 * 0.86 + warna.rona[1] * 0.14);
  const cb = Math.round(255 * 0.86 + warna.rona[2] * 0.14);
  for (let j = 0; j < gh; j++) {
    const Y = y0 + (j + 0.5) / s;
    const baris = tk ? Math.min(tk.gh - 1, Math.floor((j * tk.gh) / gh)) * tk.gw : 0;
    for (let i = 0; i < gw; i++) {
      const o = j * gw + i, m = d[o * 4 + 3] / 255;
      let a = 0;
      if (m > 0) {
        const X = x0 + (i + 0.5) / s;
        let w = 0;
        for (const q of sorot) {
          const dx = X - q.c[0], dy = Y - q.c[1];
          const du = (dx * ex + dy * ey) / q.a, dv = (dy * ex - dx * ey) / q.b;
          const e = du * du + dv * dv;
          if (e < 9) w = Math.max(w, q.w * Math.exp(-e));
        }
        const v = tk ? tk.v[baris + Math.min(tk.gw - 1, Math.floor((i * tk.gw) / gw))] : 0.45;
        a = m * w * v;
        // titik kilau kecil yang tajam di guratan paling terang, hanya di bagian sorot yang kuat (bibir bawah)
        if (v > 0.9 && w > 0.55) a = Math.max(a, m * Math.min(1, (v - 0.9) * 10) * w * 1.15);
      }
      d[o * 4] = cr; d[o * 4 + 1] = cg; d[o * 4 + 2] = cb;
      d[o * 4 + 3] = Math.round(jepit(a * kuat) * 255);
    }
  }
  kg.putImageData(gambar, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 1;
  ctx.drawImage(K, 0, 0, gw, gh, x0, y0, bw, bh);
  if (opsi.beku) return;
  // simpan salinannya untuk ditempel di bingkai berikutnya
  const c = lalu?.c || document.createElement('canvas');
  c.width = gw;
  c.height = gh;
  c.getContext('2d').drawImage(K, 0, 0);
  kilapLalu.set(t, { c, gw, gh, bw, bh, kuat, umur: 0 });
}

/**
 * Tekstur kilap (bobot 0..1 per piksel kerja) dari bingkai video, bukan dari kanvas, supaya kanvas tidak perlu dibaca
 * balik dari GPU: bibir di video dicermin dan dipotong seperti kanvas, diperkecil ke kanvas kerja kg. Garis-garis bibir
 * yang lebih terang dari sekitarnya (terang dikurangi buramnya, lalu sedikit dihaluskan supaya jadi guratan basah, bukan
 * bintik derau) dan bagian yang lebih terang dari rata-rata bibir (d: topeng bibir) menangkap cahaya.
 */
function teksturBibir(kg, d, gw, gh, x0, y0, bw, bh, opsi) {
  const t0 = jam();
  const p = opsi.peta, n = gw * gh;
  const vx = (p.cermin ? p.lebar - (x0 + bw) : x0) / p.k + p.sx, vy = y0 / p.k + p.sy;
  kg.clearRect(0, 0, gw, gh);
  kg.setTransform(p.cermin ? -1 : 1, 0, 0, 1, p.cermin ? gw : 0, 0);
  kg.drawImage(opsi.sumber, vx, vy, bw / p.k, bh / p.k, 0, 0, gw, gh);
  kg.setTransform(1, 0, 0, 1, 0, 0);
  const v = kg.getImageData(0, 0, gw, gh).data;
  catat('baca', jam() - t0);
  const terang = new Float32Array(n);
  for (let i = 0; i < n; i++) terang[i] = (0.299 * v[i * 4] + 0.587 * v[i * 4 + 1] + 0.114 * v[i * 4 + 2]) / 255;
  const buram = buramKotak(terang, gw, gh, Math.max(1, Math.round(gw / 30)));
  let jumlah = 0, bobot = 0;
  for (let i = 0; i < n; i++) { const m = d[i * 4 + 3] / 255; jumlah += buram[i] * m; bobot += m; }
  const rata2 = bobot > 0 ? jumlah / bobot : 0.5;
  const beda = new Float32Array(n);
  for (let i = 0; i < n; i++) beda[i] = terang[i] - buram[i];
  const garis = buramKotak(beda, gw, gh, 1);
  for (let i = 0; i < n; i++) {
    garis[i] = (0.35 + 0.65 * jepit(garis[i] * 16)) * (0.4 + 0.6 * jepit(0.5 + (buram[i] - rata2) * 4));
  }
  return garis;
}

/** Buram kotak terpisah (mendatar lalu tegak) dengan jari-jari r piksel. */
function buramKotak(v, w, h, r) {
  const a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let s = 0, n = 0;
      for (let k = Math.max(0, i - r); k <= Math.min(w - 1, i + r); k++) { s += v[j * w + k]; n++; }
      a[j * w + i] = s / n;
    }
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let s = 0, n = 0;
      for (let k = Math.max(0, j - r); k <= Math.min(h - 1, j + r); k++) { s += a[k * w + i]; n++; }
      b[j * w + i] = s / n;
    }
  }
  return b;
}

// ---------- kilau ----------

/** Sprite kecil (dibuat sekali): titik lembut dan bintang empat sudut per warna. */
const sprite = {};
function ambilSprite(jenis, warna) {
  const kunci = jenis + warna;
  if (sprite[kunci]) return sprite[kunci];
  const n = 64, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const h = n / 2, w = WARNA_KILAU[warna];
  if (jenis === 'titik') {
    const gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gr.addColorStop(0.35, rgba(w, 1));
    gr.addColorStop(0.6, rgba(w, 0.55));
    gr.addColorStop(1, rgba(w, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, n, n);
  } else {
    g.translate(h, h);
    g.beginPath();
    const R = h * 0.98, q = h * 0.1;
    g.moveTo(0, -R);
    g.quadraticCurveTo(q, -q, R, 0);
    g.quadraticCurveTo(q, q, 0, R);
    g.quadraticCurveTo(-q, q, -R, 0);
    g.quadraticCurveTo(-q, -q, 0, -R);
    g.closePath();
    g.fillStyle = rgba(w, 1);
    g.fill();
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.28);
    gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = gr;
    g.fillRect(-h, -h, n, n);
  }
  sprite[kunci] = c;
  return c;
}

function taburan(ctx, t, g, titik, kuat, waktu) {
  if (kuat <= 0.01 || !titik.length) return;
  // arah jaring: segitiga yang membelakangi kamera (pipi yang menjauh saat menoleh) disembunyikan
  const ref = Math.sign((t[526] - t[66]) * (t[305] - t[67]) - (t[527] - t[67]) * (t[304] - t[66])) || 1;
  const s2 = g.s * g.s;
  ctx.save();
  for (const p of titik) {
    const ax = t[p.a * 2], ay = t[p.a * 2 + 1], bx = t[p.b * 2], by = t[p.b * 2 + 1], cx = t[p.c * 2], cy = t[p.c * 2 + 1];
    const luas = ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
    if (Math.sign(luas) * ref !== p.arah) continue;
    const tampak = Math.min(1, Math.max(0, (Math.abs(luas) / s2 / p.luas) * 1.6 - 0.3));
    if (tampak <= 0.02) continue;
    const x = ax * p.w + bx * p.u + cx * p.v, y = ay * p.w + by * p.u + cy * p.v;
    const kelip = 0.5 + 0.5 * Math.sin(waktu * p.laju + p.fase);
    const r = p.ukuran * g.s * (p.bintang ? 1.7 + 0.6 * kelip : 0.8 + 0.25 * kelip);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(1, kuat * (0.4 + 0.6 * kelip) * tampak);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(x, y);
    ctx.rotate(g.sudut + p.putar);
    ctx.drawImage(ambilSprite(p.bintang ? 'bintang' : 'titik', p.warna), -r, -r, r * 2, r * 2);
  }
  ctx.restore();
}

// ---------- lidah anak anjing ----------

const lidahKeadaan = new Map();

/**
 * Seberapa terbuka mulut, 0..1: yang terbesar dari blendshape jawOpen dan celah bibir dalam (13-14) dibanding
 * lebar mulut (61-291). Tawa lebar sering hanya memberi jawOpen 0,1 walau mulutnya jelas terbuka; senyum bergigi
 * memberi celah/lebar sekitar 0,15, tawa 0,35 ke atas.
 */
export function bukaMulut(w) {
  const t = w.t;
  const celah = Math.hypot(t[26] - t[28], t[27] - t[29]);
  const lebar = Math.hypot(t[582] - t[122], t[583] - t[123]) || 1;
  return Math.max(w.jawOpen || 0, (celah / lebar - 0.18) / 0.3);
}

/** Lidah keluar kalau mulut terbuka (ambang ganda supaya tidak berkedip), masuk-keluar dengan sedikit pegas. */
function lidahDari(w, waktu, beku) {
  const BUKA = 0.3, TUTUP = 0.16, buka = bukaMulut(w);
  if (beku) return buka > (BUKA + TUTUP) / 2 ? 1 : 0;
  let s = lidahKeadaan.get(w.id);
  if (!s) { s = { v: 0, mau: 0, waktu }; lidahKeadaan.set(w.id, s); }
  if (buka > BUKA) s.mau = 1;
  else if (buka < TUTUP) s.mau = 0;
  const dt = Math.min(0.1, Math.max(0, waktu - s.waktu));
  s.waktu = waktu;
  s.v += (s.mau - s.v) * (1 - Math.exp(-dt / 0.085));
  if (lidahKeadaan.size > 8) lidahKeadaan.delete(lidahKeadaan.keys().next().value);
  const v = s.v;
  return v >= 0.999 ? 1 : 1 - Math.pow(1 - v, 3); // keluar cepat, melambat di ujung
}

// ---------- bantu uji: titik jaring di atas wajah ----------

export function gambarTitik(ctx, wajah, nomor = []) {
  ctx.save();
  for (const w of wajah) {
    const t = w.t;
    ctx.fillStyle = 'rgba(0, 255, 120, 0.8)';
    for (let i = 0; i < t.length / 2; i++) ctx.fillRect(t[i * 2] - 1, t[i * 2 + 1] - 1, 2, 2);
    ctx.font = '600 11px system-ui';
    ctx.fillStyle = '#ff0';
    for (const i of nomor) ctx.fillText(String(i), t[i * 2] + 2, t[i * 2 + 1] - 2);
  }
  ctx.restore();
}
