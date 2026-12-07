// Kacamata: bingkai depan (gambar dari Gemini, lubang lensa kosong) dipasang di wajah, ditambah gagang pendek yang
// digambar sendiri. Lebar luar bingkai hampir selebar wajah setinggi mata (`lebar` per bingkai, kali ukuran wajah s),
// jembatannya di batang hidung (titik 168 diproyeksikan ke garis mata), pusat lensa sedikit di bawah garis mata, jadi
// tepi atasnya sampai ke bawah alis dan lensanya lapang menampung mata. Miring ikut garis mata; tinggi bingkai ikut
// lebar wajah (tidak mengecil saat menoleh); tiap belahan (dibelah di tengah jembatan) selebar bagian mata di sisi itu
// dari batang hidung, jadi saat menoleh belahan yang menjauh ikut menyempit.
// Gagang: batang meruncing dari engsel (sudut atas luar bingkai) ke luar dan sedikit menurun ke arah telinga, hanya
// sebagian jalan, ujungnya membulat; digambar sebelum bingkai supaya engselnya tertutup bingkai. Saat menoleh, gagang di
// sisi yang menjauh memendek lalu hilang (tertutup kepala), gagang di sisi yang mendekat memanjang.
// Kalau gambar gagal dimuat, digambar bingkai vektor sederhana.

import { rata } from './titik.js';
import { kanvasBaru, muatPotongan, pilihTingkat, rgba, jepit } from './bantu.js';

/**
 * Satu baris per bingkai. berkas: di aset/ar/kacamata/, w/h: ukuran gambar. Semua posisi pecahan 0..1 gambar, diukur
 * dari alfa: lensa: pusat lubang lensa kiri dan kanan; luar: tepi kiri dan kanan bingkai; engsel: pangkal gagang kiri
 * dan kanan (di sudut atas luar, sedikit ke dalam supaya tertutup bingkai). lebar: ukuran bingkai, lebar luarnya
 * dibanding lebar wajah setinggi mata (satu angka per bingkai untuk disetel). turun: pusat lensa di bawah garis mata
 * sejauh ini (lebar wajah). gagang: warna batang, tepi (sisi bawah yang lebih gelap), kilap (0..1, kilau di sisi atas),
 * tebal (pecahan tinggi gambar, seperti tebal bingkai di engsel).
 */
export const BINGKAI = {
  hitam: {
    berkas: 'hitam.webp', w: 747, h: 302, lensa: [[0.2475, 0.5052], [0.7507, 0.5049]], luar: [0.0147, 0.9826],
    engsel: [[0.035, 0.15], [0.965, 0.15]], lebar: 0.97, turun: 0.03,
    gagang: { warna: [34, 32, 32], tepi: [14, 12, 12], kilap: 0.14, tebal: 0.085 },
  },
  emas: {
    berkas: 'emas.webp', w: 754, h: 314, lensa: [[0.2385, 0.4971], [0.7589, 0.4974]], luar: [0.0146, 0.9828],
    engsel: [[0.03, 0.425], [0.97, 0.425]], lebar: 0.97, turun: 0.05,
    gagang: { warna: [196, 150, 134], tepi: [146, 100, 86], kilap: 0.4, tebal: 0.03 },
  },
  hati: {
    berkas: 'hati.webp', w: 734, h: 310, lensa: [[0.241, 0.4684], [0.7581, 0.4686]], luar: [0.0163, 0.9823],
    engsel: [[0.035, 0.2], [0.965, 0.2]], lebar: 0.97, turun: 0.04,
    gagang: { warna: [238, 176, 182], tepi: [208, 126, 144], kilap: 0.55, tebal: 0.08 },
  },
};

/** Jarak dua tengah mata dibanding lebar wajah (titik.js ukurWajah: s) untuk wajah yang menghadap lurus. */
const RASIO_MATA = 0.45;
/**
 * Gagang: dari engsel ke luar, menurun SUDUT_GAGANG (radian) dari garis mata ke arah telinga, sepanjang PANJANG_GAGANG
 * (lebar wajah) untuk wajah yang menghadap lurus; tidak sampai ke telinga.
 */
const SUDUT_GAGANG = 0.21, PANJANG_GAGANG = 0.15;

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
  // jembatan: batang hidung (168) diproyeksikan ke garis mata, tetap di antara kedua mata
  const f = Math.min(0.7 * d, Math.max(0.3 * d, (t[336] - kiri[0]) * ux + (t[337] - kiri[1]) * uy));
  const jx = kiri[0] + ux * f, jy = kiri[1] + uy * f;
  // lebar luar bingkai: b.lebar kali lebar wajah, menyempit kalau jarak dua mata menyempit (menoleh); dibagi ke dua
  // belahan menurut jarak tiap mata ke batang hidung. Tepi wajah (234, 454) tidak dipakai untuk membagi: titik itu jauh
  // di belakang bidang mata, jadi sedikit menoleh saja sudah menggesernya jauh (belahan dekat jadi terlalu lebar).
  const lebarLuar = b.lebar * g.s * Math.min(1, d / (RASIO_MATA * g.s));
  const dKiri = lebarLuar * (f / d), dKanan = lebarLuar * (1 - f / d);

  // ukuran gambar; titik (x, y) gambar -> o + u * sx * (x - xj) + v * sy * (y - yj)
  const xl = b.luar[0] * b.w, xr = b.luar[1] * b.w;
  const xj = (b.lensa[0][0] + b.lensa[1][0]) / 2 * b.w, yj = (b.lensa[0][1] + b.lensa[1][1]) / 2 * b.h;
  const sy = (b.lebar * g.s) / (xr - xl);
  const sxKiri = dKiri / (xj - xl), sxKanan = dKanan / (xr - xj);
  const ox = jx + vx * b.turun * g.s, oy = jy + vy * b.turun * g.s;
  const peta = sx => [ux * sx, uy * sx, vx * sy, vy * sy, ox - ux * sx * xj - vx * sy * yj, oy - uy * sx * xj - vy * sy * yj];

  // gagang dulu, bingkai menutup pangkalnya
  const cos = Math.cos(SUDUT_GAGANG), sin = Math.sin(SUDUT_GAGANG);
  for (const [sx, dSisi, arah, engsel] of [[sxKiri, dKiri, -1, b.engsel[0]], [sxKanan, dKanan, 1, b.engsel[1]]]) {
    // sisi yang menjauh (belahannya menyempit) memendek lalu hilang di balik kepala; sisi yang mendekat memanjang
    const r = (2 * dSisi) / lebarLuar;
    const nampak = r < 1 ? jepit((r - 0.6) / 0.4) : 1 + 0.8 * Math.min(r - 1, 0.6);
    if (nampak < 0.05) continue;
    const [a, bb, c, dd, e, ff] = peta(sx);
    const ex = engsel[0] * b.w, ey = engsel[1] * b.h;
    const A = [a * ex + c * ey + e, bb * ex + dd * ey + ff];
    const L = PANJANG_GAGANG * g.s * nampak;
    const B = [A[0] + (ux * arah * cos + vx * sin) * L, A[1] + (uy * arah * cos + vy * sin) * L];
    gagang(ctx, A, B, b.gagang.tebal * b.h * sy, [-vx, -vy], b.gagang);
  }

  // bingkai dari tingkat rantai perkecilan yang paling dekat ukuran di layar (skala terbesar kedua belahan)
  const lv = pilihTingkat(img, Math.max(sxKiri, sxKanan, sy) * b.w);
  ctx.save();
  for (const [sx, x0, x1] of [[sxKiri, 0, xj + 1], [sxKanan, xj - 1, b.w]]) {
    const [a, bb, c, dd, e, ff] = peta(sx);
    ctx.setTransform(a / lv.fx, bb / lv.fx, c / lv.fy, dd / lv.fy, e, ff);
    ctx.drawImage(lv.c, x0 * lv.fx, 0, (x1 - x0) * lv.fx, lv.h, x0 * lv.fx, 0, (x1 - x0) * lv.fx, lv.h);
  }
  ctx.restore();
}

/**
 * Satu gagang: batang dari A ke B, setebal `tebal` di A dan menipis ke ujung yang membulat. atas: arah atas wajah,
 * untuk menaruh kilau di sisi atas dan bayang di sisi bawah.
 */
function gagang(ctx, A, B, tebal, atas, gg) {
  let dx = B[0] - A[0], dy = B[1] - A[1];
  const L = Math.hypot(dx, dy);
  if (L < 1 || tebal < 0.5) return;
  dx /= L; dy /= L;
  const nx = dy, ny = -dx; // diputar ke kanan dari arah batang: busur ujung lewat depan batang
  const t0 = Math.max(0.6, tebal / 2), t1 = Math.max(0.5, tebal * 0.36);
  const sisi = nx * atas[0] + ny * atas[1] >= 0 ? 1 : -1; // n mengarah ke atas wajah?
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.moveTo(A[0] + nx * t0, A[1] + ny * t0);
  ctx.lineTo(B[0] + nx * t1, B[1] + ny * t1);
  const sudut = Math.atan2(ny, nx);
  ctx.arc(B[0], B[1], t1, sudut, sudut + Math.PI, false);
  ctx.lineTo(A[0] - nx * t0, A[1] - ny * t0);
  ctx.closePath();
  // melintang batang: kilau di sisi atas, warna di tengah, lebih gelap di sisi bawah
  const terang = gg.warna.map(v => Math.round(v + (255 - v) * gg.kilap));
  const gr = ctx.createLinearGradient(A[0] + nx * t0 * sisi, A[1] + ny * t0 * sisi, A[0] - nx * t0 * sisi, A[1] - ny * t0 * sisi);
  gr.addColorStop(0, rgba(terang, 1));
  gr.addColorStop(0.4, rgba(gg.warna, 1));
  gr.addColorStop(1, rgba(gg.tepi, 1));
  ctx.fillStyle = gr;
  ctx.fill();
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
  // potongan dari tepi lensa (x0, y0) sampai engsel sisi i, supaya gagang tersambung ke bingkai
  const ujung = (i, x0, y0) => {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(b.engsel[i][0] * b.w, b.engsel[i][1] * b.h);
    g.stroke();
  };
  if (jenis === 'emas') {
    g.strokeStyle = '#C98E78';
    g.lineWidth = b.h * 0.025;
    for (const [x, y] of pusat) { g.beginPath(); g.arc(x, y, r * 1.18, 0, Math.PI * 2); g.stroke(); }
    pusat.forEach(([x, y], i) => {
      const ey = b.engsel[i][1] * b.h;
      const dx = Math.sqrt(Math.max(0, (r * 1.18) ** 2 - (ey - y) ** 2));
      ujung(i, i ? x + dx : x - dx, ey);
    });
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
    pusat.forEach(([x, y], i) => ujung(i, i ? x + r * 1.07 : x - r * 1.07, y - r * 0.5));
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
    pusat.forEach(([x, y], i) => ujung(i, i ? x + r : x - r, y - r * 0.95));
    g.beginPath();
    g.moveTo(pusat[0][0] + r * 1.25, pusat[0][1] - r * 0.5);
    g.quadraticCurveTo(b.w / 2, pusat[0][1] - r * 0.8, pusat[1][0] - r * 1.25, pusat[1][1] - r * 0.5);
    g.stroke();
  }
  return (cadangan[jenis] = c);
}
