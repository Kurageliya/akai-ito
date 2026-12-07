// Efek wajah: resep tiap efek. Bagian `rias` diolah WebGL untuk seluruh layar (rias.js: kulit halus, warna, cahaya),
// lalu hiasan kecil digambar di kanvas 2D di atasnya, per wajah: perona, warna bibir, garis mata dan bulu mata,
// kilau, anak anjing. Hiasan tanpa ctx.filter (tidak bisa diandalkan di Safari iPhone): tepi lembut = gambar kecil
// yang diperbesar, gradasi radial, dan mode campur (color, soft-light).

import { KELOPAK, BIBIR_LUAR, BIBIR_DALAM, PIPI, xy, rata, ukurWajah, poligon, jalur } from './titik.js';
import { SEGITIGA_PIPI, SEGITIGA_HIDUNG } from './jangkar.js';
import { gambarAnjing } from './anjing.js';
import { RIAS_NETRAL } from './rias.js';

export const EFEK = [
  { id: 'asli', label: 'Asli' },
  { id: 'halus', label: 'Halus' },
  { id: 'lentik', label: 'Lentik' },
  { id: 'merona', label: 'Merona' },
  { id: 'sejuk', label: 'Sejuk' },
  { id: 'kilau', label: 'Kilau' },
  { id: 'anjing', label: 'Anak anjing' },
];

const jepit = v => Math.max(0, Math.min(1, v));

// ---------- warna hiasan ----------

/** rona: warna untuk mode 'color' (memberi rona tanpa menggelapkan), lunak: untuk soft-light (segar). */
const PERONA_TIPIS = { rona: [232, 132, 142], lunak: [255, 146, 154], ukuran: 1 };
const PERONA_MERONA = { rona: [232, 118, 136], lunak: [255, 126, 142], ukuran: 1.05 };
const BIBIR_ALAMI = { rona: [222, 116, 128], lunak: [240, 128, 140] };
const BIBIR_MERONA = { rona: [222, 94, 116], lunak: [244, 112, 134] };
const BIBIR_MERAH = { rona: [204, 62, 84], lunak: [230, 82, 100] };

// ---------- kilau: titik dan bintang kecil yang menempel di segitiga jaring wajah ----------

function acakBenih(benih) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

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
 * Satu baris per efek. rias: bagian WebGL, kuatRias: pengali kekuatannya; bulu: bulu mata dan garis mata;
 * perona dan bibir: { warna, kuat }; kilau: { titik, dasar } (dasar = terlihat walau kekuatan 0); anjing: stiker.
 * Geser kekuatan (0..100, bawaan 60) mengalikan semuanya.
 */
export const RESEP = {
  asli: {},
  halus: { rias: RIAS_HALUS },
  lentik: {
    rias: RIAS_HALUS, bulu: 1,
    perona: { warna: PERONA_TIPIS, kuat: 0.35 },
    bibir: { warna: BIBIR_ALAMI, kuat: 0.6 },
  },
  merona: {
    rias: RIAS_MERONA, bulu: 0.85,
    perona: { warna: PERONA_MERONA, kuat: 0.85 },
    bibir: { warna: BIBIR_MERONA, kuat: 0.8 },
  },
  sejuk: {
    rias: RIAS_SEJUK, bulu: 0.85,
    perona: { warna: PERONA_TIPIS, kuat: 0.3 },
    bibir: { warna: BIBIR_MERAH, kuat: 0.8 },
  },
  kilau: {
    rias: RIAS_MERONA, kuatRias: 0.6, bulu: 0.6,
    perona: { warna: PERONA_MERONA, kuat: 0.6 },
    bibir: { warna: BIBIR_MERONA, kuat: 0.5 },
    kilau: { titik: KILAU, dasar: 0.45 },
  },
  anjing: { rias: RIAS_HALUS, kuatRias: 0.4, kilau: { titik: KILAU_ANJING, dasar: 0.4 }, anjing: true },
};

/** Nilai rias WebGL untuk efek dan kekuatan ini (0..1), atau null kalau efek ini tanpa rias. */
export function riasUntuk(efek, kekuatan) {
  const r = RESEP[efek];
  if (!r?.rias) return null;
  const k = jepit(kekuatan) * (r.kuatRias ?? 1);
  const hasil = {};
  for (const [kunci, netral] of Object.entries(RIAS_NETRAL)) {
    const mau = r.rias[kunci] ?? netral;
    hasil[kunci] = Array.isArray(netral) ? netral.map((v, i) => v + (mau[i] - v) * k) : netral + (mau - netral) * k;
  }
  return hasil;
}

// ---------- hiasan 2D ----------

/**
 * Gambar hiasan untuk semua wajah (warna seluruh layar dan kulit halus sudah dari rias.js).
 * wajah: [{ id, t: Float32Array [x0, y0, ...] piksel kanvas, jawOpen }], kekuatan: 0..1, waktu: detik (kelip),
 * opsi.beku: true untuk foto (lidah langsung mengikuti mulut, tanpa animasi).
 */
export function gambarEfek(ctx, wajah, efek, kekuatan, waktu, opsi = {}) {
  const r = RESEP[efek];
  if (!r || !wajah.length) return;
  const k = jepit(kekuatan);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const w of wajah) {
    const t = w.t, g = ukurWajah(t);
    if (g.s < 24) continue; // terlalu kecil untuk dihias
    if (r.perona) perona(ctx, t, g, r.perona.warna, r.perona.kuat * k);
    if (r.bibir) bibir(ctx, t, g, r.bibir.warna, r.bibir.kuat * k);
    if (r.bulu) buluMata(ctx, t, g, r.bulu * k);
    if (r.kilau) taburan(ctx, t, g, r.kilau.titik, r.kilau.dasar + (1 - r.kilau.dasar) * k, waktu);
    if (r.anjing) gambarAnjing(ctx, g, t, lidahDari(w, waktu, opsi.beku));
  }
  ctx.restore();
}

// ---------- kanvas kerja (dipakai ulang, hanya membesar) ----------

const kerja = {};
function kanvas(nama, w, h) {
  let c = kerja[nama];
  if (!c) c = kerja[nama] = document.createElement('canvas');
  if (c.width < w || c.height < h) {
    c.width = Math.max(c.width, Math.ceil(w / 32) * 32);
    c.height = Math.max(c.height, Math.ceil(h / 32) * 32);
  }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return [c, g];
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

const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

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
 * Warna bibir: topeng bibir (luar dikurangi mulut) digambar kecil lalu diperbesar, jadi tepinya memudar tanpa garis;
 * warnanya lebih pekat di tengah. 'color' mengganti rona bibir tanpa menggelapkannya, soft-light menambah segar.
 */
function bibir(ctx, t, g, warna, kuat) {
  if (kuat <= 0.01) return;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const [x0, y0, bw, bh] = kotak(t, BIBIR_LUAR, g.s * 0.04, W, H);
  if (bw < 4 || bh < 4) return;
  const r = Math.min(1, 1 / (g.s * 0.022)); // tepi memudar sekitar 2% lebar wajah
  const w2 = Math.max(4, Math.ceil(bw * r)), h2 = Math.max(4, Math.ceil(bh * r));
  const [M, mg] = kanvas('bibir-topeng', w2, h2);
  mg.fillStyle = '#fff';
  mg.beginPath();
  jalur(mg, poligon(t, BIBIR_LUAR, 1.0), x0, y0, r);
  jalur(mg, poligon(t, BIBIR_DALAM, 1.05), x0, y0, r);
  mg.fill('evenodd');

  const [mx, my] = rata(t, [13, 14]);
  const lebarMulut = Math.hypot(t[291 * 2] - t[61 * 2], t[291 * 2 + 1] - t[61 * 2 + 1]);
  const tinggiBibir = Math.hypot(t[17 * 2] - t[0], t[17 * 2 + 1] - t[1]);
  const rx = lebarMulut * 0.6, ry = Math.max(tinggiBibir * 0.7, lebarMulut * 0.2);
  // satu lapis per mode: topeng yang sama diisi gradasi lonjong (pekat di tengah mulut, memudar ke tepi)
  for (const [nama, mode, w, a] of [['bibir-rona', 'color', warna.rona, 0.34], ['bibir-lunak', 'soft-light', warna.lunak, 0.42]]) {
    const [L, lg] = kanvas(nama, bw, bh);
    lg.drawImage(M, 0, 0, w2, h2, 0, 0, bw, bh);
    lg.globalCompositeOperation = 'source-in';
    lg.translate(mx - x0, my - y0);
    lg.rotate(g.sudut);
    lg.scale(1, ry / rx);
    const gr = lg.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, rgba(w, 1));
    gr.addColorStop(0.5, rgba(w, 0.75));
    gr.addColorStop(1, rgba(w, 0.15));
    lg.fillStyle = gr;
    lg.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = jepit(a * kuat);
    ctx.drawImage(L, 0, 0, bw, bh, x0, y0, bw, bh);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// ---------- bulu mata dan garis mata ----------

const JUMLAH_BULU = 16; // per mata, di dua pertiga luar kelopak
const ACAK_BULU = (() => {
  const a = acakBenih(71);
  return Array.from({ length: JUMLAH_BULU }, () => [a(), a(), a()]);
})();

/** Titik di garis kelopak pada u (0 = sudut luar, 1 = sudut dalam), dengan arah ke luar sepanjang garis. */
function diKelopak(p, panjang, u) {
  const s = u * panjang[panjang.length - 1];
  let j = 1;
  while (j < panjang.length - 1 && panjang[j] < s) j++;
  const a = p[j - 1], b = p[j], f = (s - panjang[j - 1]) / (panjang[j] - panjang[j - 1] || 1);
  const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, lx: dx / d, ly: dy / d };
}

/**
 * Garis bulu mata: tipis dan lembut sepanjang kelopak atas, menebal ke sudut luar dengan ujung kecil melewatinya.
 * Bulu mata: goresan pendek melengkung dan meruncing di dua pertiga luar, mengarah ke atas dan ke luar, makin panjang
 * ke sudut luar, coklat kehitaman agak tembus. Semua ukuran dari lebar mata itu sendiri (menyempit kalau menoleh).
 */
function buluMata(ctx, t, g, kuat) {
  if (kuat <= 0.01) return;
  const ax = -g.ey[0], ay = -g.ey[1]; // atas wajah
  for (const daftar of KELOPAK) {
    const p = daftar.map(i => [t[i * 2], t[i * 2 + 1]]);
    const ew = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]);
    if (ew < 10) continue;
    const panjang = [0];
    for (let i = 1; i < p.length; i++) panjang.push(panjang[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    // tegak lurus garis kelopak, ke arah atas wajah
    const normal = q => {
      let nx = -q.ly, ny = q.lx;
      if (nx * ax + ny * ay < 0) { nx = -nx; ny = -ny; }
      return [nx, ny];
    };

    // garis bulu mata
    const atas = [], bawah = [];
    for (let i = 0; i <= 12; i++) {
      const u = 0.9 * (1 - i / 12); // dari dekat sudut dalam ke sudut luar
      const q = diKelopak(p, panjang, u), [nx, ny] = normal(q);
      const tb = ew * (0.005 + (0.016 + 0.008 * kuat) * Math.pow(1 - u / 0.9, 1.3));
      atas.push([q.x + nx * tb, q.y + ny * tb]);
      bawah.push([q.x - nx * ew * 0.003, q.y - ny * ew * 0.003]);
    }
    const ujung = diKelopak(p, panjang, 0), sayap = ew * (0.05 + 0.04 * kuat);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(28, 18, 16, ${0.3 + 0.35 * kuat})`;
    ctx.shadowColor = `rgba(28, 18, 16, ${0.3 * kuat})`;
    ctx.shadowBlur = Math.max(1, ew * 0.03);
    ctx.beginPath();
    ctx.moveTo(...atas[0]);
    for (const q of atas.slice(1)) ctx.lineTo(...q);
    ctx.lineTo(ujung.x + (ujung.lx * 0.9 + ax * 0.45) * sayap, ujung.y + (ujung.ly * 0.9 + ay * 0.45) * sayap);
    for (const q of bawah.reverse()) ctx.lineTo(...q);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // bulu mata
    const akar = Math.max(0.8, ew * 0.022);
    ctx.beginPath();
    for (let i = 0; i < JUMLAH_BULU; i++) {
      const [r1, r2, r3] = ACAK_BULU[i];
      const u = 0.02 + 0.74 * (i + 0.15 + 0.7 * r1) / JUMLAH_BULU;
      const luar = 1 - u / 0.76; // 1 di sudut luar, 0 di ujung dalam bulu
      const q = diKelopak(p, panjang, u), [nx, ny] = normal(q);
      const L = ew * (0.035 + 0.085 * Math.pow(luar, 1.4)) * (0.75 + 0.5 * r2) * (0.85 + 0.15 * kuat);
      const condong = 0.15 + 0.85 * Math.pow(luar, 1.2) + (r3 - 0.5) * 0.2;
      let d0x = nx + q.lx * condong, d0y = ny + q.ly * condong;
      const d0 = Math.hypot(d0x, d0y) || 1;
      d0x /= d0; d0y /= d0;
      // ujung melengkung ke atas
      let d1x = d0x + ax * 0.6 + q.lx * 0.1 * luar, d1y = d0y + ay * 0.6 + q.ly * 0.1 * luar;
      const d1 = Math.hypot(d1x, d1y) || 1;
      d1x /= d1; d1y /= d1;
      const x0 = q.x, y0 = q.y;
      const kx = x0 + d0x * L * 0.55, ky = y0 + d0y * L * 0.55;
      const ux = kx + d1x * L * 0.5, uy = ky + d1y * L * 0.5;
      const sx = -d0y * akar * 0.5, sy = d0x * akar * 0.5;
      ctx.moveTo(x0 + sx, y0 + sy);
      ctx.quadraticCurveTo(kx + sx * 0.4, ky + sy * 0.4, ux, uy);
      ctx.quadraticCurveTo(kx - sx * 0.4, ky - sy * 0.4, x0 - sx, y0 - sy);
      ctx.closePath();
    }
    // sedikit kabur supaya terbaca sebagai bulu, bukan garis gambar
    ctx.save();
    ctx.shadowColor = `rgba(22, 14, 12, ${0.25 + 0.3 * kuat})`;
    ctx.shadowBlur = Math.max(0.8, ew * 0.012);
    ctx.fillStyle = `rgba(22, 14, 12, ${0.22 + 0.33 * kuat})`;
    ctx.fill();
    ctx.restore();
  }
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
