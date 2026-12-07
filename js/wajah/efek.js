// Efek wajah langsung di kanvas: video sudah digambar, lalu efek di atasnya, per wajah.
// Tanpa ctx.filter (tidak bisa diandalkan di Safari iPhone). Kabur = diperkecil lalu diperbesar lagi,
// tepi lembut = topeng kecil yang diperbesar, ditambah gradasi radial dan mode campur (soft-light, screen, multiply).

import { OVAL, MATA_33, MATA_263, ALIS_33, ALIS_263, BIBIR_LUAR, BIBIR_DALAM, PIPI, xy, rata, ukurWajah, poligon, jalur } from './titik.js';
import { SEGITIGA_PIPI, SEGITIGA_HIDUNG, SEGITIGA_BINTIK } from './jangkar.js';
import { gambarAnjing } from './anjing.js';

export const EFEK = [
  { id: 'asli', label: 'Asli' },
  { id: 'cerah', label: 'Wajah cerah' },
  { id: 'merona', label: 'Pipi merona' },
  { id: 'kilau', label: 'Kilau' },
  { id: 'bintik', label: 'Bintik manis' },
  { id: 'persik', label: 'Persik' },
  { id: 'anjing', label: 'Anak anjing' },
];

/**
 * Gambar efek untuk semua wajah.
 * wajah: [{ id, t: Float32Array [x0, y0, ...] piksel kanvas, jawOpen }], kekuatan: 0..1, waktu: detik (kelip),
 * opsi.beku: true untuk foto (lidah langsung mengikuti mulut, tanpa animasi).
 */
export function gambarEfek(ctx, wajah, efek, kekuatan, waktu, opsi = {}) {
  if (efek === 'asli' || !wajah.length) return;
  const k = Math.max(0, Math.min(1, kekuatan));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const w of wajah) {
    const t = w.t, g = ukurWajah(t);
    if (g.s < 24) continue; // terlalu kecil untuk dihias
    switch (efek) {
      case 'cerah':
        kulit(ctx, t, g, 0.9 * k, k);
        break;
      case 'merona':
        kulit(ctx, t, g, 0.45 * k, 0.55 * k);
        perona(ctx, t, g, MERONA, k);
        break;
      case 'kilau':
        kulit(ctx, t, g, 0.4 * k, 0.5 * k);
        perona(ctx, t, g, MERAH_MUDA, 0.6 * k);
        taburan(ctx, t, g, KILAU, 0.45 + 0.55 * k, waktu);
        break;
      case 'bintik':
        kulit(ctx, t, g, 0.35 * k, 0.45 * k);
        perona(ctx, t, g, PERSIK, 0.65 * k);
        taburan(ctx, t, g, BINTIK, k, waktu);
        break;
      case 'persik':
        kulit(ctx, t, g, 0.5 * k, 0.55 * k);
        perona(ctx, t, g, PERSIK, k);
        bibir(ctx, t, g, k);
        break;
      case 'anjing':
        taburan(ctx, t, g, KILAU_ANJING, 0.4 + 0.6 * k, waktu);
        gambarAnjing(ctx, g, t, lidahDari(w, waktu, opsi.beku));
        break;
    }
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

// ---------- kulit: halus + cerah ----------

/** Ukuran potongan topeng kulit. keras: untuk mengambil warna kulit; lembut: tepinya masuk ke dalam kulit. */
const TOPENG = {
  keras: { oval: 0.95, mata: 1.2, alis: 1.25, bibir: 1.12 },
  lembut: { oval: 0.9, mata: 1.45, alis: 1.45, bibir: 1.28 },
};

/** Path kulit wajah: oval dikurangi mata, alis, dan bibir (isi dengan 'evenodd'). */
function jalurKulit(c, t, ukuran, ox, oy, k) {
  const u = TOPENG[ukuran];
  c.beginPath();
  jalur(c, poligon(t, OVAL, u.oval, rata(t, [1, 6, 168])), ox, oy, k);
  for (const m of [MATA_33, MATA_263]) jalur(c, poligon(t, m, u.mata), ox, oy, k);
  for (const a of [ALIS_33, ALIS_263]) jalur(c, poligon(t, a, u.alis), ox, oy, k);
  jalur(c, poligon(t, BIBIR_LUAR, u.bibir), ox, oy, k);
}

/**
 * Kulit lebih halus (pori samar, mata/alis/bibir tetap tajam) dan sedikit lebih terang-hangat.
 * Kabur dihitung dari kulit saja: piksel bukan kulit dibuat transparan dulu, dan karena kanvas menyimpan warna
 * dikali alfa, rata-rata saat diperkecil hanya mengambil warna kulit (tidak ada bayangan gelap di sekitar mata).
 */
function kulit(ctx, t, g, halus, cerah) {
  if (halus <= 0.01 && cerah <= 0.01) return;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const [x0, y0, bw, bh] = kotak(t, OVAL, g.s * 0.04, W, H);
  if (bw < 8 || bh < 8) return;
  const r = Math.min(0.5, 320 / Math.max(bw, bh));
  const w2 = Math.ceil(bw * r), h2 = Math.ceil(bh * r);

  // topeng lembut, kecil sekali lalu diperbesar = tepi bergradasi (sekitar 3% lebar wajah)
  const km = Math.min(1, 1 / (g.s * 0.03));
  const wm = Math.max(4, Math.ceil(bw * km)), hm = Math.max(4, Math.ceil(bh * km));
  const [M, mg] = kanvas('topeng', wm, hm);
  mg.fillStyle = '#fff';
  jalurKulit(mg, t, 'lembut', x0, y0, km);
  mg.fill('evenodd');

  if (halus > 0.01) {
    const [S, sg] = kanvas('kulit', w2, h2);
    sg.drawImage(ctx.canvas, x0, y0, bw, bh, 0, 0, w2, h2);
    sg.globalCompositeOperation = 'destination-in';
    sg.fillStyle = '#fff';
    jalurKulit(sg, t, 'keras', x0, y0, r);
    sg.fill('evenodd');
    // kabur sekitar 2,2% lebar wajah: dua kali diperkecil, dua kali diperbesar
    const kb = Math.min(1, 1 / (g.s * 0.022));
    const w4 = Math.max(2, Math.round(bw * kb)), h4 = Math.max(2, Math.round(bh * kb));
    const w3 = Math.min(w2, w4 * 2), h3 = Math.min(h2, h4 * 2);
    const [A, ag] = kanvas('kabur-a', w3, h3);
    ag.drawImage(S, 0, 0, w2, h2, 0, 0, w3, h3);
    const [B, bg] = kanvas('kabur-b', w4, h4);
    bg.drawImage(A, 0, 0, w3, h3, 0, 0, w4, h4);
    ag.clearRect(0, 0, A.width, A.height);
    ag.drawImage(B, 0, 0, w4, h4, 0, 0, w3, h3);
    sg.globalCompositeOperation = 'copy';
    sg.drawImage(A, 0, 0, w3, h3, 0, 0, w2, h2);
    sg.globalCompositeOperation = 'destination-in';
    sg.drawImage(M, 0, 0, wm, hm, 0, 0, w2, h2);
    ctx.globalAlpha = Math.min(1, halus);
    ctx.drawImage(S, 0, 0, w2, h2, x0, y0, bw, bh);
  }

  if (cerah > 0.01) {
    // terang-hangat: lapisan putih kekuningan lewat topeng lembut, soft-light untuk cahaya, screen untuk mengangkat
    const [L, lg] = kanvas('cahaya', w2, h2);
    lg.drawImage(M, 0, 0, wm, hm, 0, 0, w2, h2);
    lg.globalCompositeOperation = 'source-in';
    lg.fillStyle = '#FFE8DA';
    lg.fillRect(0, 0, w2, h2);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = Math.min(1, cerah * 0.75);
    ctx.drawImage(L, 0, 0, w2, h2, x0, y0, bw, bh);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(1, cerah * 0.16);
    ctx.drawImage(L, 0, 0, w2, h2, x0, y0, bw, bh);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// ---------- perona pipi ----------

/** Warna perona: multiply memberi warna di kulit, soft-light menambah segar. */
const MERONA = { kali: [246, 158, 160], lunak: [255, 118, 124], ukuran: 1 };
const MERAH_MUDA = { kali: [248, 172, 176], lunak: [255, 132, 146], ukuran: 0.95 };
const PERSIK = { kali: [248, 160, 128], lunak: [255, 128, 92], ukuran: 1 };

const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

/**
 * Perona di tulang pipi, diukur dari mata di sisi itu: pusat di bawah mata agak ke luar, lonjong, sumbu panjangnya
 * condong naik ke pelipis. Lebarnya mengikuti lebar mata (menyempit di pipi yang menjauh), tingginya lebar wajah.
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
    for (const [mode, w, a] of [['multiply', warna.kali, 0.58], ['soft-light', warna.lunak, 0.4]]) {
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

// ---------- bibir (persik) ----------

/** Bibir bergradasi ala Korea: pekat di tengah, memudar ke sudut; mulut (bibir dalam) tidak diwarnai. */
function bibir(ctx, t, g, kuat) {
  if (kuat <= 0.01) return;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const [x0, y0, bw, bh] = kotak(t, BIBIR_LUAR, g.s * 0.03, W, H);
  if (bw < 4 || bh < 4) return;
  // digambar di kanvas sepertiga lalu diperbesar: tepi bibir jadi lembut
  const r = Math.min(1, 1 / (g.s * 0.006));
  const w2 = Math.max(4, Math.ceil(bw * r)), h2 = Math.max(4, Math.ceil(bh * r));
  const [L, lg] = kanvas('bibir', w2, h2);
  const [mx, my] = rata(t, [13, 14]);
  const lebarMulut = Math.hypot(t[291 * 2] - t[61 * 2], t[291 * 2 + 1] - t[61 * 2 + 1]);
  const tinggiBibir = Math.hypot(t[17 * 2] - t[0], t[17 * 2 + 1] - t[1]);
  // path dibuat dulu tanpa transformasi; gradasinya lonjong seukuran mulut (pekat di garis mulut,
  // memudar ke tepi luar bibir dan ke sudut), mengikuti miring kepala
  lg.beginPath();
  jalur(lg, poligon(t, BIBIR_LUAR, 1.0), x0, y0, r);
  jalur(lg, poligon(t, BIBIR_DALAM, 1.04), x0, y0, r);
  const rx = lebarMulut * 0.56 * r, ry = Math.max(tinggiBibir * 0.62, lebarMulut * 0.16) * r;
  lg.setTransform(1, 0, 0, 1, 0, 0);
  lg.translate((mx - x0) * r, (my - y0) * r);
  lg.rotate(g.sudut);
  lg.scale(1, ry / rx);
  const gr = lg.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, 'rgba(226, 80, 96, 1)');
  gr.addColorStop(0.45, 'rgba(230, 96, 106, 0.8)');
  gr.addColorStop(0.8, 'rgba(236, 130, 132, 0.35)');
  gr.addColorStop(1, 'rgba(240, 150, 150, 0.12)');
  lg.fillStyle = gr;
  lg.fill('evenodd');
  lg.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = Math.min(1, 0.5 * kuat);
  ctx.drawImage(L, 0, 0, w2, h2, x0, y0, bw, bh);
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = Math.min(1, 0.55 * kuat);
  ctx.drawImage(L, 0, 0, w2, h2, x0, y0, bw, bh);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// ---------- taburan: kilau dan bintik, menempel di segitiga jaring wajah ----------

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

const KILAU = {
  jenis: 'kilau',
  titik: [
    ...buatTaburan(SEGITIGA_PIPI, 34, 11, sifatKilau(1)),
    ...buatTaburan(SEGITIGA_HIDUNG, 9, 23, sifatKilau(0.85)),
  ],
};
const KILAU_ANJING = { jenis: 'kilau', titik: buatTaburan(SEGITIGA_PIPI, 16, 37, sifatKilau(0.9)) };
const sifatBintik = (acak) => ({
  ukuran: 0.006 + acak() * acak() * 0.009,
  pekat: 0.3 + acak() * 0.7,
  lonjong: 0.7 + acak() * 0.3,
  putar: acak() * Math.PI,
});
const BINTIK = {
  jenis: 'bintik',
  titik: [...buatTaburan(SEGITIGA_BINTIK, 36, 5, sifatBintik), ...buatTaburan(SEGITIGA_HIDUNG, 12, 17, sifatBintik)],
};

/** Sprite kecil (dibuat sekali): titik lembut dan bintang empat sudut per warna. */
const sprite = {};
function ambilSprite(jenis, warna) {
  const kunci = jenis + warna;
  if (sprite[kunci]) return sprite[kunci];
  const n = 64, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const h = n / 2;
  if (jenis === 'bintik') {
    const gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, 'rgba(138, 84, 54, 1)');
    gr.addColorStop(0.45, 'rgba(146, 90, 60, 0.75)');
    gr.addColorStop(1, 'rgba(150, 94, 64, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, n, n);
  } else if (jenis === 'titik') {
    const w = WARNA_KILAU[warna];
    const gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gr.addColorStop(0.35, rgba(w, 1));
    gr.addColorStop(0.6, rgba(w, 0.55));
    gr.addColorStop(1, rgba(w, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, n, n);
  } else {
    const w = WARNA_KILAU[warna];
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

function taburan(ctx, t, g, set, kuat, waktu) {
  if (kuat <= 0.01 || !set.titik.length) return;
  // arah jaring: segitiga yang membelakangi kamera (pipi yang menjauh saat menoleh) disembunyikan
  const ref = Math.sign((t[526] - t[66]) * (t[305] - t[67]) - (t[527] - t[67]) * (t[304] - t[66])) || 1;
  const s2 = g.s * g.s;
  ctx.save();
  for (const p of set.titik) {
    const ax = t[p.a * 2], ay = t[p.a * 2 + 1], bx = t[p.b * 2], by = t[p.b * 2 + 1], cx = t[p.c * 2], cy = t[p.c * 2 + 1];
    const luas = ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
    if (Math.sign(luas) * ref !== p.arah) continue;
    const tampak = Math.min(1, Math.max(0, (Math.abs(luas) / s2 / p.luas) * 1.6 - 0.3));
    if (tampak <= 0.02) continue;
    const x = ax * p.w + bx * p.u + cx * p.v, y = ay * p.w + by * p.u + cy * p.v;
    if (set.jenis === 'bintik') {
      const r = p.ukuran * g.s;
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = Math.min(1, kuat * p.pekat * 0.5 * tampak);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(x, y);
      ctx.rotate(g.sudut + p.putar);
      ctx.scale(1, p.lonjong);
      ctx.drawImage(ambilSprite('bintik', 0), -r, -r, r * 2, r * 2);
    } else {
      const kelip = 0.5 + 0.5 * Math.sin(waktu * p.laju + p.fase);
      const r = p.ukuran * g.s * (p.bintang ? 1.7 + 0.6 * kelip : 0.8 + 0.25 * kelip);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(1, kuat * (0.4 + 0.6 * kelip) * tampak);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(x, y);
      ctx.rotate(g.sudut + p.putar);
      ctx.drawImage(ambilSprite(p.bintang ? 'bintang' : 'titik', p.warna), -r, -r, r * 2, r * 2);
    }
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
