// Bulu mata palsu: satu pita bulu mata (gambar dari Gemini) dilenturkan mengikuti kelopak atas, irisan demi irisan,
// jadi ikut lengkung kelopak, kedip, dan miring kepala. Di gambar, ujung luar (helai panjang) ada di kiri dan ujung
// dalam di kanan, pas untuk mata di kiri layar; untuk mata di kanan layar pita otomatis tercermin, karena kelopak
// selalu dibaca dari sudut luar ke sudut dalam. Pitanya sendiri (garis hitam di pangkal) menjadi garis mata tipis.
// Kalau gambar gagal dimuat, pita digambar sendiri sekali (helai bergerombol, meruncing, makin panjang ke luar) dengan
// garis dasar yang sama, lalu dipakai dengan cara yang sama.
//
// Pita disimpan sebagai "tinta": latar putih pekat, bulu gelap. Irisan digambar ke kanvas kerja putih dengan 'darken'
// (yang tergelap menang), jadi irisan yang sedikit bertumpuk tidak menggelap dan tidak ada garis sambungan, lalu kanvas
// kerja dikalikan ('multiply') ke layar: putih tidak mengubah apa pun, bulu menggelapkan kulit di bawahnya.

import { KELOPAK, KELOPAK_BAWAH } from './titik.js';
import { acakBenih, kanvasKerja, kanvasBaru, muatPotongan, jepit, buatRantai, pilihTingkat } from './bantu.js';

/**
 * Satu baris per pita. berkas: di aset/ar/bulu-mata/, w/h: ukuran gambar.
 * dasar: tepi bawah pita (piksel pekat terbawah tiap kolom, dihaluskan; titik pertama ditarik sepanjang lengkung
 * karena ujung pita terpotong miring), pecahan 0..1, dari ujung luar ke ujung dalam. Titik pertama ditaruh di sudut
 * luar mata, titik terakhir di sudut dalam; helai di luar rentang itu (ekor ujung luar) memanjang melewati sudut mata.
 * tinggi: helai tertinggi di atas garis dasar (piksel gambar); panjang: tinggi helai itu di layar dibanding lebar mata
 * (bulu mata asli kira-kira 0,25-0,35 lebar mata di ujung luar, makin pendek ke dalam). lapis: gambar ditumpuk berapa
 * kali di tinta (2 = helai yang sangat halus ikut pekat).
 */
export const PITA_BULU = {
  natural: {
    berkas: 'natural.webp', w: 900, h: 392, tinggi: 310, panjang: 0.28, lapis: 2,
    dasar: [[0.195, 0.95], [0.252, 0.854], [0.328, 0.727], [0.404, 0.643], [0.48, 0.596], [0.557, 0.579],
      [0.632, 0.59], [0.709, 0.631], [0.784, 0.702], [0.861, 0.822], [0.937, 0.985]],
  },
  tebal: {
    berkas: 'tebal.webp', w: 900, h: 401, tinggi: 329, panjang: 0.32, lapis: 1,
    dasar: [[0.245, 0.97], [0.297, 0.874], [0.368, 0.741], [0.439, 0.66], [0.51, 0.615], [0.581, 0.601],
      [0.652, 0.612], [0.723, 0.654], [0.794, 0.728], [0.866, 0.844], [0.937, 0.997]],
  },
};

/** Tinta dibuat setengah ukuran gambar: masih lebih rapat dari bulu mata di layar, lebih ringan diperkecil. */
const SKALA_TINTA = 0.5;
const IRISAN = 20;

const gambar = {};
const tinta = {};
let janji = null;

export function siapkanBulu() {
  if (!janji) {
    janji = muatPotongan('bulu-mata', PITA_BULU, gambar).then(() => {
      // tinta dan rantai perkecilannya dibuat sekarang, bukan saat bulu mata pertama digambar
      for (const k in tinta) delete tinta[k];
      for (const jenis in PITA_BULU) ambilTinta(jenis);
    });
  }
  return janji;
}

/** Berapa pita yang memakai gambar asli (untuk statistik uji). */
export function jumlahGambarBulu() {
  return Object.keys(gambar).length;
}

function ambilTinta(jenis) {
  const sumber = gambar[jenis] ? 'gambar' : 'buatan';
  const ada = tinta[jenis];
  if (ada && ada.sumber === sumber) return ada;
  const p = PITA_BULU[jenis];
  const w = Math.round(p.w * SKALA_TINTA), h = Math.round(p.h * SKALA_TINTA);
  const [c, g] = kanvasBaru(w, h);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const dasar = p.dasar.map(([x, y]) => [x * w, y * h]);
  if (gambar[jenis]) for (let i = 0; i < p.lapis; i++) g.drawImage(gambar[jenis], 0, 0, w, h);
  else pitaBuatan(g, dasar, jenis === 'tebal', w, p.tinggi * SKALA_TINTA);
  // panjang busur garis dasar, untuk memetakan kolom gambar ke tempat di kelopak
  const busur = [0];
  for (let i = 1; i < dasar.length; i++) busur.push(busur[i - 1] + Math.hypot(dasar[i][0] - dasar[i - 1][0], dasar[i][1] - dasar[i - 1][1]));
  buatRantai(c); // pita digambar jauh lebih kecil dari tintanya: tanpa rantai, helai yang bersilang pecah jadi titik
  return (tinta[jenis] = {
    sumber, c, w, h, dasar, busur, total: busur[busur.length - 1], tinggi: p.tinggi * SKALA_TINTA, panjang: p.panjang,
  });
}

/** Titik di garis dasar pita pada kolom x (piksel tinta), dengan panjang busurnya; di luar ujung diperpanjang lurus. */
function diDasar(tn, x) {
  const d = tn.dasar, n = d.length;
  let j = 1;
  if (x >= d[n - 1][0]) j = n - 1;
  else if (x > d[0][0]) while (j < n - 1 && d[j][0] < x) j++;
  const a = d[j - 1], b = d[j], f = (x - a[0]) / (b[0] - a[0] || 1);
  return { x, y: a[1] + (b[1] - a[1]) * f, s: tn.busur[j - 1] + (tn.busur[j] - tn.busur[j - 1]) * f };
}

/** Titik di kelopak pada u (0 = sudut luar, 1 = sudut dalam, menurut panjang busur); di luar 0..1 diperpanjang lurus. */
function diKelopak(P, busur, u) {
  const L = busur[busur.length - 1], s = u * L, n = P.length;
  let j = 1;
  if (s >= L) j = n - 1;
  else if (s > 0) while (j < n - 1 && busur[j] < s) j++;
  const a = P[j - 1], b = P[j], f = (s - busur[j - 1]) / (busur[j] - busur[j - 1] || 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/**
 * Bulu mata kedua mata satu wajah. jenis: 'natural' | 'tebal'; kuat 0..1 (sudah dikali geser kekuatan): menentukan
 * kepekatan (kuat^0,6) dan sedikit panjang helai.
 */
/** irisan: jumlah irisan rangka per pita (lebih sedikit saat HP lambat, lihat uji.js MUTU). */
export function gambarBulu(ctx, t, g, jenis, kuat, irisan = IRISAN) {
  if (kuat <= 0.01) return;
  const tn = ambilTinta(jenis);
  for (let m = 0; m < 2; m++) pita(ctx, t, g, tn, m, kuat, irisan);
}

function pita(ctx, t, g, tn, m, kuat, irisan) {
  // garis bukaan mata atas (bukan lipatan kelopak): pangkal pita menempel tepat di atas putih mata
  const P = KELOPAK[m].map(i => [t[i * 2], t[i * 2 + 1]]);
  const busur = [0];
  for (let i = 1; i < P.length; i++) busur.push(busur[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const Lk = busur[busur.length - 1];
  const ew = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]);
  if (ew < 8 || Lk < 8) return;
  const ax = -g.ey[0], ay = -g.ey[1]; // atas wajah

  // mata menutup: helai memendek (dari depan bulu mata yang turun bersama kelopak tampak lebih pendek)
  const ia = KELOPAK[m][4], ib = KELOPAK_BAWAH[m][4];
  const buka = Math.hypot(t[ia * 2] - t[ib * 2], t[ia * 2 + 1] - t[ib * 2 + 1]) / ew;
  const kedip = jepit((buka - 0.04) / 0.16);
  // tinggi helai mengikuti lebar mata, bukan panjang pita: helai tidak menjulang ke alis, kelopak tetap terlihat
  const sy = ((tn.panjang * ew) / tn.tinggi) * (0.6 + 0.4 * kedip) * (0.8 + 0.2 * kuat);

  // rangka: di tiap titik garis dasar tinta (irisan + 1 titik) dibuat garis tegak lurus dasar (arah naik helai di
  // gambar), lalu garis itu dipetakan ke layar: titik dasar ke kelopak, naik tegak lurus kelopak ke atas dan dimiringkan
  // ke arah sudut luar (makin ke luar makin condong, seperti bulu mata yang dilentikkan). Tiap irisan di antara dua garis
  // dibelah dua segitiga; segitiga bersebelahan berbagi titik sudut, jadi gambar menyambung tanpa patah di batas irisan
  // (helai yang melintasi batas tidak terputus-putus jadi titik).
  const naik = tn.h, turun = tn.h * 0.1; // panjang garis di tinta di atas dan di bawah dasar
  const langkah = tn.w / irisan;
  const kolom = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, skala = 0;
  for (let j = 0; j <= irisan; j++) {
    const D = diDasar(tn, langkah * j), u = D.s / tn.total;
    // arah naik di tinta: tegak lurus garis dasar yang dihaluskan
    const Dp = diDasar(tn, D.x + langkah), Dm = diDasar(tn, D.x - langkah);
    let tx = Dp.x - Dm.x, ty = Dp.y - Dm.y;
    const lt = Math.hypot(tx, ty) || 1;
    tx /= lt; ty /= lt;
    const nx = ty, ny = -tx;
    const L = diKelopak(P, busur, u);
    // arah kelopak dihaluskan (beda garis bersebelahan kecil); T menunjuk ke sudut dalam, jadi -T ke sudut luar
    const h1 = diKelopak(P, busur, u + 0.08), h0 = diKelopak(P, busur, u - 0.08);
    let Tx = h1[0] - h0[0], Ty = h1[1] - h0[1];
    const lT = Math.hypot(Tx, Ty) || 1;
    Tx /= lT; Ty /= lT;
    let Nx = -Ty, Ny = Tx;
    if (Nx * ax + Ny * ay < 0) { Nx = -Nx; Ny = -Ny; }
    const miring = 0.45 * Math.pow(jepit(1 - u), 1.5);
    Nx = (Nx - miring * Tx) * sy; Ny = (Ny - miring * Ty) * sy;
    kolom.push({
      L,
      tAtas: [D.x + nx * naik, D.y + ny * naik], tBawah: [D.x - nx * turun, D.y - ny * turun],
      atas: [L[0] + Nx * naik, L[1] + Ny * naik], bawah: [L[0] - Nx * turun, L[1] - Ny * turun],
    });
    skala = Math.max(skala, Math.hypot(Nx, Ny));
    if (j > 0) skala = Math.max(skala, Math.hypot(L[0] - kolom[j - 1].L[0], L[1] - kolom[j - 1].L[1]) / Math.hypot(D.x - kolom[j - 1].tx, D.y - kolom[j - 1].ty));
    kolom[j].tx = D.x; kolom[j].ty = D.y;
    for (const [X, Y] of [kolom[j].atas, kolom[j].bawah]) {
      if (X < x0) x0 = X; if (X > x1) x1 = X;
      if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
  }
  const W = ctx.canvas.width, H = ctx.canvas.height;
  x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2);
  x1 = Math.min(W, Math.ceil(x1) + 2); y1 = Math.min(H, Math.ceil(y1) + 2);
  const bw = x1 - x0, bh = y1 - y0;
  if (bw < 2 || bh < 2) return;

  const [K, kg] = kanvasKerja('bulu', bw, bh);
  kg.fillStyle = '#fff';
  kg.fillRect(0, 0, bw, bh);
  kg.globalCompositeOperation = 'darken';
  // tingkat rantai perkecilan yang paling dekat ukuran pita di layar
  const lv = pilihTingkat(tn.c, skala * tn.w);
  const geser = p => [p[0] - x0, p[1] - y0];
  for (let j = 0; j < irisan; j++) {
    const a = kolom[j], b = kolom[j + 1];
    segitiga(kg, lv, [a.tAtas, b.tAtas, b.tBawah], [geser(a.atas), geser(b.atas), geser(b.bawah)]);
    segitiga(kg, lv, [a.tAtas, b.tBawah, a.tBawah], [geser(a.atas), geser(b.bawah), geser(a.bawah)]);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = jepit(Math.pow(kuat, 0.6));
  ctx.drawImage(K, 0, 0, bw, bh, x0, y0, bw, bh);
  ctx.restore();
}

/**
 * Satu segitiga tinta (s: tiga titik, koordinat tinta) ke segitiga di kanvas kerja (d), dari tingkat rantai lv. Segitiga
 * di layar diperbesar sedikit dari titik pusat dalamnya (tepi bergeser sekitar 0,75 piksel ke luar), jadi tepi yang
 * dibagi dua segitiga tertutup penuh dan tidak ada garis terang di sambungan; di dekat tepi itu pemetaan kedua segitiga
 * sama, jadi tumpangannya tidak tampak.
 */
function segitiga(kg, lv, s, d) {
  const [x0, y0] = [s[0][0] * lv.fx, s[0][1] * lv.fy], [xa, ya] = [s[1][0] * lv.fx, s[1][1] * lv.fy];
  const [xb, yb] = [s[2][0] * lv.fx, s[2][1] * lv.fy];
  const [u0, v0] = d[0], [u1, v1] = d[1], [u2, v2] = d[2];
  const det = (xa - x0) * (yb - y0) - (xb - x0) * (ya - y0);
  if (Math.abs(det) < 1e-6) return;
  const a = ((u1 - u0) * (yb - y0) - (u2 - u0) * (ya - y0)) / det;
  const c = ((u2 - u0) * (xa - x0) - (u1 - u0) * (xb - x0)) / det;
  const b = ((v1 - v0) * (yb - y0) - (v2 - v0) * (ya - y0)) / det;
  const dd = ((v2 - v0) * (xa - x0) - (v1 - v0) * (xb - x0)) / det;
  // diperbesar dari pusat dalam (incenter) supaya tiap tepi bergeser 0,75 piksel
  const p = Math.hypot(u2 - u1, v2 - v1), q = Math.hypot(u2 - u0, v2 - v0), r = Math.hypot(u1 - u0, v1 - v0);
  const keliling = p + q + r, luas = Math.abs((u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)) / 2;
  if (keliling < 1e-6 || luas < 1e-6) return;
  const ix = (p * u0 + q * u1 + r * u2) / keliling, iy = (p * v0 + q * v1 + r * v2) / keliling;
  const k = 1 + 0.75 / ((2 * luas) / keliling);
  kg.save();
  kg.setTransform(1, 0, 0, 1, 0, 0);
  kg.beginPath();
  for (const [u, v] of d) kg.lineTo(ix + (u - ix) * k, iy + (v - iy) * k);
  kg.closePath();
  kg.clip();
  kg.setTransform(a, b, c, dd, u0 - a * x0 - c * y0, v0 - b * x0 - dd * y0);
  // hanya kolom tinta di sekitar segitiga ini
  const sa = Math.max(0, Math.min(x0, xa, xb) - 2), sb = Math.min(lv.w, Math.max(x0, xa, xb) + 2);
  if (sb > sa) kg.drawImage(lv.c, sa, 0, sb - sa, lv.h, sa, 0, sb - sa, lv.h);
  kg.restore();
}

// ---------- pita buatan (cadangan kalau gambar gagal dimuat) ----------

/**
 * Helai di sepanjang garis dasar (tinta: x dari ujung luar ke ujung dalam, y ke bawah). Bergerombol tiga-empat
 * helai yang ujungnya saling mendekat (seperti maskara), meruncing, sedikit melengkung, makin panjang dan makin condong
 * ke luar di ujung luar; pangkalnya ditutup garis pita yang gelap. tinggi: tinggi helai gambar asli yang digantikan
 * (piksel tinta), supaya panjang di layar sama.
 */
function pitaBuatan(g, dasar, tebal, w, tinggi) {
  const acak = acakBenih(tebal ? 5 : 3);
  const busur = [0];
  for (let i = 1; i < dasar.length; i++) busur.push(busur[i - 1] + Math.hypot(dasar[i][0] - dasar[i - 1][0], dasar[i][1] - dasar[i - 1][1]));
  const total = busur[busur.length - 1];
  const di = v => {
    const s = v * total;
    let j = 1;
    while (j < dasar.length - 1 && busur[j] < s) j++;
    const a = dasar[j - 1], b = dasar[j], f = (s - busur[j - 1]) / (busur[j] - busur[j - 1] || 1);
    const tx = (b[0] - a[0]) / (busur[j] - busur[j - 1] || 1), ty = (b[1] - a[1]) / (busur[j] - busur[j - 1] || 1);
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tx, ty, nx: ty, ny: -tx };
  };
  const N = tebal ? 64 : 46, rumpun = tebal ? 4 : 3, kumpul = tebal ? 0.45 : 0.25;
  const Lmax = tinggi * 0.85, lebar = (tebal ? 4.2 : 3.2) * (w / 450);
  g.fillStyle = `rgba(14, 10, 10, ${tebal ? 0.95 : 0.88})`;
  let ujungRumpun = null;
  for (let i = 0; i < N; i++) {
    const v = Math.min(0.995, Math.max(0.005, (i + 0.5 + (acak() - 0.5) * 0.8) / N));
    const q = di(v), luar = 1 - v;
    const L = Lmax * (0.3 + 0.7 * Math.pow(luar, 0.8)) * (0.85 + 0.3 * acak());
    const sudut = -0.1 + 0.85 * Math.pow(luar, 1.5); // condong ke luar (ke -tangen)
    const arah = s => [q.nx * Math.cos(s) - q.tx * Math.sin(s), q.ny * Math.cos(s) - q.ty * Math.sin(s)];
    const [d0x, d0y] = arah(sudut - 0.2), [d1x, d1y] = arah(sudut);
    let ux = q.x + d1x * L, uy = q.y + d1y * L;
    if (i % rumpun === 0 || !ujungRumpun) ujungRumpun = [ux, uy];
    else { ux += (ujungRumpun[0] - ux) * kumpul; uy += (ujungRumpun[1] - uy) * kumpul; }
    const kx = q.x + d0x * L * 0.5, ky = q.y + d0y * L * 0.5;
    const tb = lebar * (0.8 + 0.4 * acak()), sx = -d0y * tb * 0.5, sy = d0x * tb * 0.5;
    g.beginPath();
    g.moveTo(q.x + sx, q.y + sy);
    g.quadraticCurveTo(kx + sx * 0.4, ky + sy * 0.4, ux, uy);
    g.quadraticCurveTo(kx - sx * 0.4, ky - sy * 0.4, q.x - sx, q.y - sy);
    g.closePath();
    g.fill();
  }
  // garis pita di pangkal: tebal di luar, menipis ke dalam
  g.beginPath();
  const atas = [], bawah = [];
  for (let i = 0; i <= 20; i++) {
    const v = i / 20, q = di(v), tb = (tebal ? 7 : 5) * (w / 450) * (1 - 0.6 * v);
    atas.push([q.x + q.nx * tb * 0.6, q.y + q.ny * tb * 0.6]);
    bawah.push([q.x - q.nx * tb * 0.4, q.y - q.ny * tb * 0.4]);
  }
  g.moveTo(...atas[0]);
  for (const p of atas.slice(1)) g.lineTo(...p);
  for (const p of bawah.reverse()) g.lineTo(...p);
  g.closePath();
  g.fillStyle = 'rgba(14, 10, 10, 0.9)';
  g.fill();
}
