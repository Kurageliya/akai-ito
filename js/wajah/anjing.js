// Efek "Anak anjing": telinga di kepala, hidung di ujung hidung, lidah keluar kalau mulut terbuka.
// Gambar dari aset/ar/anjing/*.webp; kalau gagal dimuat, digambar ulang dengan vektor sederhana di kotak yang sama.
// Semua letak dan ukuran ada di satu tabel di bawah: ganti gambar = ganti berkas, lalu sesuaikan `titik`.
// Cara memasang potongan (letak, pasang) juga dipakai efek Totol (totol.js).

import { rata, geser } from './titik.js';
import { muatPotongan, pilihTingkat } from './bantu.js';

/**
 * Satu baris per potongan.
 * jangkar: nomor titik wajah (dirata-rata), atau 'kepala' = tengah kepala setinggi dahi atas (titik 10), diukur dari
 * tepi wajah dekat telinga (234, 454) supaya tidak ikut bergeser ke depan saat kepala menoleh.
 * dx/dy: geseran dari jangkar (dx ke kanan layar dikali `sisi`, dy ke bawah wajah) dalam lebar wajah; untuk 'kepala',
 * dx adalah bagian dari setengah lebar wajah di sisi itu, jadi telinga di sisi yang menjauh ikut mendekat.
 * lebar: lebar gambar dalam lebar wajah, w/h: ukuran asli gambar, titik: bagian gambar (0..1) yang ditaruh tepat
 * di jangkar, putar: derajat tambahan (dicermin untuk sisi kanan).
 */
export const POTONGAN_ANJING = {
  telingaKiri: { berkas: 'telinga-kiri.webp', jangkar: 'kepala', sisi: -1, dx: 0.58, dy: -0.08, lebar: 0.58, w: 603, h: 640, titik: [0.93, 0.37], putar: -6 },
  telingaKanan: { berkas: 'telinga-kanan.webp', jangkar: 'kepala', sisi: 1, dx: 0.58, dy: -0.08, lebar: 0.58, w: 603, h: 640, titik: [0.07, 0.37], putar: -6 },
  hidung: { berkas: 'hidung.webp', jangkar: [1, 4], sisi: 0, dx: 0, dy: 0, lebar: 0.33, w: 378, h: 279, titik: [0.5, 0.55], putar: 0 },
  lidah: { berkas: 'lidah.webp', jangkar: [14], sisi: 0, dx: 0, dy: -0.012, lebar: 0.25, w: 337, h: 398, titik: [0.5, 0.02], putar: 0 },
};

const gambar = {};
let janji = null;

/** Muat semua gambar sekali. Selesai juga kalau ada yang gagal (yang gagal memakai vektor). */
export function siapkanAnjing() {
  if (!janji) janji = muatPotongan('anjing', POTONGAN_ANJING, gambar);
  return janji;
}

/** Status gambar untuk statistik: berapa yang pakai gambar asli. */
export function jumlahGambarAnjing() {
  return Object.keys(gambar).length;
}

/**
 * Pasang satu potongan di wajah. naik > 0: gambar digeser naik sejauh itu (piksel) dan dipotong di garis
 * jangkarnya, jadi hanya bagian di bawah jangkar yang terlihat (lidah yang keluar dari mulut).
 */
export function letak(g, t, p) {
  if (p.jangkar !== 'kepala') return geser(g, rata(t, p.jangkar), p.dx * (p.sisi || 1), p.dy);
  // tengah kepala: titik tengah 234-454, dinaikkan sepanjang sumbu wajah sampai setinggi titik 10
  const [ax, ay] = rata(t, [234, 454]);
  const naik = (t[20] - ax) * g.ey[0] + (t[21] - ay) * g.ey[1];
  const kx = ax + g.ey[0] * naik, ky = ay + g.ey[1] * naik;
  // setengah lebar wajah di sisi ini (tepi kiri layar = 454 kalau dicermin)
  const tepi = (p.sisi < 0) === g.cermin ? 454 : 234;
  const separuh = Math.abs((t[tepi * 2] - kx) * g.ex[0] + (t[tepi * 2 + 1] - ky) * g.ex[1]);
  const jx = p.sisi * p.dx * separuh;
  return [kx + g.ex[0] * jx + g.ey[0] * p.dy * g.s, ky + g.ex[1] * jx + g.ey[1] * p.dy * g.s];
}

function pasang(ctx, g, t, nama, gambarVektor, naik = null) {
  pasangPotongan(ctx, g, t, POTONGAN_ANJING[nama], gambar[nama], gambarVektor, naik);
}

/** Pasang potongan p (baris tabel seperti POTONGAN_ANJING) dengan gambar img, atau gambarVektor kalau img kosong. */
export function pasangPotongan(ctx, g, t, p, img, gambarVektor, naik = null) {
  const [x, y] = letak(g, t, p);
  const w = p.lebar * g.s, h = w * p.h / p.w;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(g.sudut + (p.putar * (p.sisi || 1) * Math.PI) / 180);
  if (naik !== null) {
    ctx.beginPath();
    ctx.rect(-w, 0, w * 2, h * 2);
    ctx.clip();
  }
  ctx.translate(-p.titik[0] * w, -p.titik[1] * h - (naik || 0));
  if (img) ctx.drawImage(pilihTingkat(img, w).c, 0, 0, w, h);
  else gambarVektor(ctx, w, h);
  ctx.restore();
}

/** lidah: 0 (masuk) .. 1 (keluar penuh). */
export function gambarAnjing(ctx, g, t, lidah) {
  pasang(ctx, g, t, 'telingaKiri', (c, w, h) => telingaVektor(c, w, h, false));
  pasang(ctx, g, t, 'telingaKanan', (c, w, h) => telingaVektor(c, w, h, true));
  if (lidah > 0.01) {
    const p = POTONGAN_ANJING.lidah;
    const h = p.lebar * g.s * p.h / p.w;
    pasang(ctx, g, t, 'lidah', lidahVektor, (1 - lidah) * h * 0.95);
  }
  pasang(ctx, g, t, 'hidung', hidungVektor);
}

// ---------- gambar vektor cadangan (kotak w x h, titik pasang sama dengan gambar aslinya) ----------

function telingaVektor(ctx, w, h, kanan) {
  ctx.save();
  if (kanan) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  // telinga kiri: pangkal lurus di kanan atas (0.93, 0.37), menjuntai ke kiri bawah
  const P = (x, y) => [x * w, y * h];
  ctx.beginPath();
  ctx.moveTo(...P(0.97, 0.31));
  ctx.bezierCurveTo(...P(0.9, 0.05), ...P(0.55, -0.02), ...P(0.35, 0.12));
  ctx.bezierCurveTo(...P(0.1, 0.3), ...P(0.0, 0.62), ...P(0.12, 0.92));
  ctx.bezierCurveTo(...P(0.2, 1.02), ...P(0.4, 0.98), ...P(0.5, 0.85));
  ctx.bezierCurveTo(...P(0.62, 0.68), ...P(0.68, 0.52), ...P(0.9, 0.43));
  ctx.closePath();
  ctx.fillStyle = '#F3DDBC';
  ctx.fill();
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.strokeStyle = '#C9A77A';
  ctx.stroke();
  // bulu karamel di dalam tepi krem
  ctx.beginPath();
  ctx.moveTo(...P(0.92, 0.32));
  ctx.bezierCurveTo(...P(0.86, 0.1), ...P(0.58, 0.05), ...P(0.4, 0.17));
  ctx.bezierCurveTo(...P(0.18, 0.33), ...P(0.1, 0.6), ...P(0.2, 0.84));
  ctx.bezierCurveTo(...P(0.27, 0.92), ...P(0.38, 0.88), ...P(0.45, 0.78));
  ctx.bezierCurveTo(...P(0.56, 0.62), ...P(0.64, 0.5), ...P(0.86, 0.41));
  ctx.closePath();
  ctx.fillStyle = '#C98A4B';
  ctx.fill();
  // telinga dalam merah muda dekat pangkal
  ctx.beginPath();
  ctx.moveTo(...P(0.9, 0.4));
  ctx.bezierCurveTo(...P(0.8, 0.3), ...P(0.72, 0.22), ...P(0.66, 0.24));
  ctx.bezierCurveTo(...P(0.64, 0.34), ...P(0.66, 0.44), ...P(0.68, 0.5));
  ctx.closePath();
  ctx.fillStyle = '#F2B8BE';
  ctx.fill();
  ctx.restore();
}

function hidungVektor(ctx, w, h) {
  const P = (x, y) => [x * w, y * h];
  ctx.beginPath();
  ctx.moveTo(...P(0.5, 0.16));
  ctx.bezierCurveTo(...P(0.62, 0.02), ...P(0.98, 0.04), ...P(0.98, 0.38));
  ctx.bezierCurveTo(...P(0.98, 0.66), ...P(0.68, 0.92), ...P(0.5, 0.96));
  ctx.bezierCurveTo(...P(0.32, 0.92), ...P(0.02, 0.66), ...P(0.02, 0.38));
  ctx.bezierCurveTo(...P(0.02, 0.04), ...P(0.38, 0.02), ...P(0.5, 0.16));
  ctx.closePath();
  const gr = ctx.createRadialGradient(w * 0.42, h * 0.3, 0, w * 0.5, h * 0.5, w * 0.6);
  gr.addColorStop(0, '#7A5047');
  gr.addColorStop(1, '#2E1B18');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 10, 8, 0.55)';
  for (const sx of [0.3, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(w * sx, h * 0.6, w * 0.08, h * 0.07, sx < 0.5 ? 0.5 : -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.24, w * 0.16, h * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
}

function lidahVektor(ctx, w, h) {
  const P = (x, y) => [x * w, y * h];
  ctx.beginPath();
  ctx.moveTo(...P(0.1, 0.02));
  ctx.lineTo(...P(0.9, 0.02));
  ctx.bezierCurveTo(...P(0.94, 0.4), ...P(0.98, 0.72), ...P(0.86, 0.88));
  ctx.bezierCurveTo(...P(0.72, 1.0), ...P(0.28, 1.0), ...P(0.14, 0.88));
  ctx.bezierCurveTo(...P(0.02, 0.72), ...P(0.06, 0.4), ...P(0.1, 0.02));
  ctx.closePath();
  ctx.fillStyle = '#F4A3AE';
  ctx.fill();
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.strokeStyle = '#D9808E';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...P(0.5, 0.06));
  ctx.lineTo(...P(0.5, 0.62));
  ctx.stroke();
}
