// Kacamata: bingkai depan (gambar dari Gemini, lubang lensa kosong, tanpa gagang) dipasang di depan mata.
// Pusat dua lubang lensa (diukur dari alfa gambar: bagian transparan yang tidak tersambung ke tepi gambar) ditaruh di
// tengah kedua mata (tengah sudut-sudut mata, tidak ikut lirikan), sedikit dinaikkan seperti kacamata sungguhan.
// Miring ikut garis mata; tinggi bingkai ikut lebar wajah (tidak mengecil saat menoleh); tiap belahan (lensa kiri dan
// kanan, dibelah di tengah jembatan) melebar sejauh mata itu ke batang hidung, jadi saat menoleh belahan yang menjauh
// ikut menyempit dan bingkai sedikit memipih. Kalau gambar gagal dimuat, digambar bingkai vektor sederhana.

import { rata } from './titik.js';
import { kanvasBaru, muatPotongan } from './bantu.js';

/**
 * Satu baris per bingkai. berkas: di aset/ar/kacamata/, w/h: ukuran gambar, lensa: pusat lubang lensa kiri dan kanan
 * gambar (pecahan 0..1), naik: bingkai dinaikkan sejauh ini (lebar wajah) dari tengah mata, lebar: jarak dua pusat
 * lensa dibanding jarak dua mata (1 = tepat di tengah mata).
 */
export const BINGKAI = {
  hitam: { berkas: 'hitam.webp', w: 747, h: 302, lensa: [[0.2475, 0.5052], [0.7507, 0.5049]], naik: 0.025, lebar: 1.02 },
  emas: { berkas: 'emas.webp', w: 754, h: 314, lensa: [[0.2385, 0.4971], [0.7589, 0.4974]], naik: 0.015, lebar: 1 },
  hati: { berkas: 'hati.webp', w: 734, h: 310, lensa: [[0.241, 0.4684], [0.7581, 0.4686]], naik: 0.02, lebar: 1.02 },
};

/** Jarak dua tengah mata dibanding lebar wajah (titik.js ukurWajah: s) untuk wajah yang menghadap lurus. */
const RASIO_MATA = 0.45;

const gambar = {};
const cadangan = {};
let janji = null;

export function siapkanKacamata() {
  if (!janji) janji = muatPotongan('kacamata', BINGKAI, gambar);
  return janji;
}

export function jumlahGambarKacamata() {
  return Object.keys(gambar).length;
}

/** Kacamata untuk satu wajah. */
export function gambarKacamata(ctx, t, g, jenis) {
  const b = BINGKAI[jenis];
  if (!b) return;
  const img = gambar[jenis] || bingkaiCadangan(jenis);
  // tengah mata di kiri dan kanan layar
  let kiri = rata(t, [33, 133]), kanan = rata(t, [263, 362]);
  if ((kanan[0] - kiri[0]) * g.ex[0] + (kanan[1] - kiri[1]) * g.ex[1] < 0) [kiri, kanan] = [kanan, kiri];
  let ux = kanan[0] - kiri[0], uy = kanan[1] - kiri[1];
  const d = Math.hypot(ux, uy);
  if (d < 8) return;
  ux /= d; uy /= d;
  const vx = -uy, vy = ux; // ke bawah, tegak lurus garis mata
  // jembatan: batang hidung (168) diproyeksikan ke garis mata
  const f = Math.min(0.7, Math.max(0.3, ((t[336] - kiri[0]) * ux + (t[337] - kiri[1]) * uy) / d));
  const jarakKiri = d * f, jarakKanan = d * (1 - f);
  // ukuran gambar
  const aL = [b.lensa[0][0] * b.w, b.lensa[0][1] * b.h], aR = [b.lensa[1][0] * b.w, b.lensa[1][1] * b.h];
  const xj = (aL[0] + aR[0]) / 2;
  const sy = (g.s * RASIO_MATA * b.lebar) / (aR[0] - aL[0]);
  const lebarKiri = (jarakKiri * b.lebar) / (xj - aL[0]), lebarKanan = (jarakKanan * b.lebar) / (aR[0] - xj);
  const nx = -vx * b.naik * g.s, ny = -vy * b.naik * g.s;
  // pusat lensa ditaruh di tengah mata; dengan lebar != 1 pusatnya bergeser dari jembatan
  const jx = kiri[0] + ux * jarakKiri, jy = kiri[1] + uy * jarakKiri;

  ctx.save();
  for (const [sx, x0, x1] of [[lebarKiri, 0, xj + 1], [lebarKanan, xj - 1, b.w]]) {
    // titik jembatan di gambar (xj, aL[1]) -> titik jembatan di layar
    const a = ux * sx, bb = uy * sx, c = vx * sy, dd = vy * sy;
    ctx.setTransform(a, bb, c, dd, jx + nx - (a * xj + c * aL[1]), jy + ny - (bb * xj + dd * aL[1]));
    ctx.drawImage(img, x0, 0, x1 - x0, b.h, x0, 0, x1 - x0, b.h);
  }
  ctx.restore();
}

// ---------- bingkai vektor cadangan, seukuran dan sepusat dengan gambarnya ----------

function bingkaiCadangan(jenis) {
  if (cadangan[jenis]) return cadangan[jenis];
  const b = BINGKAI[jenis];
  const [c, g] = kanvasBaru(b.w, b.h);
  const r = b.h * 0.36;
  const pusat = b.lensa.map(([x, y]) => [x * b.w, y * b.h]);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (jenis === 'emas') {
    g.strokeStyle = '#C98E78';
    g.lineWidth = b.h * 0.025;
    for (const [x, y] of pusat) { g.beginPath(); g.arc(x, y, r * 1.18, 0, Math.PI * 2); g.stroke(); }
    g.beginPath();
    g.moveTo(pusat[0][0] + r * 1.1, pusat[0][1] - r * 0.4);
    g.quadraticCurveTo(b.w / 2, pusat[0][1] - r * 0.75, pusat[1][0] - r * 1.1, pusat[1][1] - r * 0.4);
    g.stroke();
  } else if (jenis === 'hati') {
    g.strokeStyle = '#F29BB6';
    g.lineWidth = b.h * 0.07;
    for (const [x, y] of pusat) {
      g.beginPath();
      for (let i = 0; i <= 64; i++) {
        const s = (i / 64) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(s), 3), hy = -(13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s));
        const px = x + hx * r * 0.075, py = y + (hy + 2) * r * 0.075;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }
    g.beginPath();
    g.moveTo(pusat[0][0] + r * 0.9, pusat[0][1] - r * 0.3);
    g.lineTo(pusat[1][0] - r * 0.9, pusat[1][1] - r * 0.3);
    g.stroke();
  } else {
    g.strokeStyle = '#141010';
    g.lineWidth = b.h * 0.08;
    for (const [x, y] of pusat) {
      g.beginPath();
      if (g.roundRect) g.roundRect(x - r * 1.25, y - r * 0.95, r * 2.5, r * 2, r * 0.6);
      else g.rect(x - r * 1.25, y - r * 0.95, r * 2.5, r * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(pusat[0][0] + r * 1.25, pusat[0][1] - r * 0.5);
    g.quadraticCurveTo(b.w / 2, pusat[0][1] - r * 0.8, pusat[1][0] - r * 1.25, pusat[1][1] - r * 0.5);
    g.stroke();
  }
  return (cadangan[jenis] = c);
}
