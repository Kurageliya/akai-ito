// Efek "Totol" (dalmatian): telinga di kepala, moncong di hidung, dan masker kilau rapat di kulit wajah.
// Telinga dan moncong digambar di sini (gambar dari aset/ar/totol/*.webp, cara pasang sama dengan anak anjing);
// kilaunya digambar WebGL di rias.js (titik-titik halus di kulit wajah, memudar ke tepi, tidak di mata dan bibir).

import { muatPotongan } from './bantu.js';
import { pasangPotongan } from './anjing.js';

/**
 * Satu baris per potongan, arti kolomnya sama dengan POTONGAN_ANJING (anjing.js). Telinga kiri (dengan pita benang
 * merah) di kiri layar, pangkalnya tepi atas yang lurus; moncong: hidung hitamnya di ujung hidung (titik 1), bagian
 * putihnya menutup bawah hidung dan bibir atas, mulut tetap terlihat di bawahnya.
 */
export const POTONGAN_TOTOL = {
  telingaKiri: { berkas: 'telinga-kiri.webp', jangkar: 'kepala', sisi: -1, dx: 0.8, dy: -0.27, lebar: 0.4, w: 540, h: 743, titik: [0.8, 0.06], putar: 4 },
  telingaKanan: { berkas: 'telinga-kanan.webp', jangkar: 'kepala', sisi: 1, dx: 0.8, dy: -0.27, lebar: 0.4, w: 541, h: 725, titik: [0.2, 0.06], putar: 4 },
  moncong: { berkas: 'moncong.webp', jangkar: [1], sisi: 0, dx: 0, dy: -0.015, lebar: 0.42, w: 610, h: 416, titik: [0.5, 0.36], putar: 0 },
};

const gambar = {};
let janji = null;

export function siapkanTotol() {
  if (!janji) janji = muatPotongan('totol', POTONGAN_TOTOL, gambar);
  return janji;
}

export function jumlahGambarTotol() {
  return Object.keys(gambar).length;
}

export function gambarTotol(ctx, g, t) {
  const p = POTONGAN_TOTOL;
  pasangPotongan(ctx, g, t, p.telingaKiri, gambar.telingaKiri, (c, w, h) => telingaVektor(c, w, h, false));
  pasangPotongan(ctx, g, t, p.telingaKanan, gambar.telingaKanan, (c, w, h) => telingaVektor(c, w, h, true));
  pasangPotongan(ctx, g, t, p.moncong, gambar.moncong, moncongVektor);
}

// ---------- gambar vektor cadangan (kotak w x h, titik pasang sama dengan gambar aslinya) ----------

function bintik(ctx, w, h, daftar) {
  ctx.fillStyle = '#1E1A1A';
  for (const [x, y, r] of daftar) {
    ctx.beginPath();
    ctx.ellipse(x * w, y * h, r * w, r * w * 0.85, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function telingaVektor(ctx, w, h, kanan) {
  ctx.save();
  if (kanan) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  // telinga kiri: pangkal lurus di kanan atas (0.8, 0.06), menjuntai ke kiri bawah
  const P = (x, y) => [x * w, y * h];
  ctx.beginPath();
  ctx.moveTo(...P(0.98, 0.04));
  ctx.lineTo(...P(0.6, 0.06));
  ctx.bezierCurveTo(...P(0.25, 0.15), ...P(0.02, 0.45), ...P(0.1, 0.8));
  ctx.bezierCurveTo(...P(0.16, 1.0), ...P(0.42, 1.0), ...P(0.5, 0.86));
  ctx.bezierCurveTo(...P(0.66, 0.6), ...P(0.8, 0.4), ...P(0.98, 0.04));
  ctx.closePath();
  ctx.fillStyle = '#F7F5F2';
  ctx.fill();
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.strokeStyle = '#CFC8C0';
  ctx.stroke();
  bintik(ctx, w, h, [[0.35, 0.3, 0.06], [0.22, 0.55, 0.07], [0.42, 0.72, 0.05], [0.6, 0.45, 0.04]]);
  if (!kanan) {
    ctx.strokeStyle = '#C8323A';
    ctx.lineWidth = Math.max(1, w * 0.018);
    ctx.beginPath();
    ctx.ellipse(...P(0.62, 0.1), w * 0.06, w * 0.03, -0.5, 0, Math.PI * 2);
    ctx.ellipse(...P(0.74, 0.08), w * 0.06, w * 0.03, 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function moncongVektor(ctx, w, h) {
  const P = (x, y) => [x * w, y * h];
  ctx.beginPath();
  ctx.moveTo(...P(0.5, 0.1));
  ctx.bezierCurveTo(...P(0.85, 0.08), ...P(1.0, 0.5), ...P(0.9, 0.82));
  ctx.bezierCurveTo(...P(0.8, 1.0), ...P(0.6, 0.95), ...P(0.5, 0.86));
  ctx.bezierCurveTo(...P(0.4, 0.95), ...P(0.2, 1.0), ...P(0.1, 0.82));
  ctx.bezierCurveTo(...P(0.0, 0.5), ...P(0.15, 0.08), ...P(0.5, 0.1));
  ctx.closePath();
  ctx.fillStyle = '#F7F5F2';
  ctx.fill();
  ctx.lineWidth = Math.max(1, w * 0.01);
  ctx.strokeStyle = '#CFC8C0';
  ctx.stroke();
  bintik(ctx, w, h, [[0.25, 0.55, 0.012], [0.3, 0.68, 0.01], [0.72, 0.58, 0.012], [0.78, 0.7, 0.01]]);
  ctx.fillStyle = '#151212';
  ctx.beginPath();
  ctx.ellipse(...P(0.5, 0.38), w * 0.15, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(...P(0.55, 0.3), w * 0.04, h * 0.025, 0, 0, Math.PI * 2);
  ctx.fill();
}
