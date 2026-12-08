// Nomor titik wajah MediaPipe Face Landmarker (478 titik: 468 jaring + 10 iris) dan ukuran wajah
// yang dipakai semua efek. Sisi "33" = mata kanan orangnya (di layar kiri kalau tidak dicermin).

/** Tepi kelopak atas (garis tumbuh bulu mata), dari sudut luar ke sudut dalam, per mata. */
export const KELOPAK = [
  [33, 246, 161, 160, 159, 158, 157, 173, 133],
  [263, 466, 388, 387, 386, 385, 384, 398, 362],
];

/** Tepi kelopak bawah, urutan sama (sudut luar ke sudut dalam). Kelopak atas + bawah = bukaan mata. */
export const KELOPAK_BAWAH = [
  [33, 7, 163, 144, 145, 153, 154, 155, 133],
  [263, 249, 390, 373, 374, 380, 381, 382, 362],
];

/** Pusat iris; empat titik sesudahnya adalah tepi iris itu (468: 469-472, 473: 474-477). */
export const IRIS = [468, 473];

/** Pusat iris (468 atau 473) yang terdekat ke titik (x, y), misalnya tengah sudut-sudut satu mata. */
export function irisTerdekat(t, x, y) {
  const [a, b] = IRIS;
  return Math.hypot(t[b * 2] - x, t[b * 2 + 1] - y) < Math.hypot(t[a * 2] - x, t[a * 2 + 1] - y) ? b : a;
}

/** Bibir: tepi luar dan tepi dalam (mulut), masing-masing urut melingkar. */
export const BIBIR_LUAR = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
export const BIBIR_DALAM = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];

/**
 * Pipi per sisi diukur dari matanya sendiri: [sudut luar, sudut dalam]. Lebar mata ikut menyempit kalau kepala
 * menoleh, jadi perona di pipi yang menjauh ikut menyempit.
 */
export const PIPI = [{ mata: [33, 133] }, { mata: [263, 362] }];

/** Satu titik (x, y) dari larik piksel t = [x0, y0, x1, y1, ...]. */
export function xy(t, i) {
  return [t[i * 2], t[i * 2 + 1]];
}

/** Rata-rata beberapa titik. */
export function rata(t, daftar) {
  let x = 0, y = 0;
  for (const i of daftar) { x += t[i * 2]; y += t[i * 2 + 1]; }
  return [x / daftar.length, y / daftar.length];
}

/** Perbandingan lebar pipi-ke-pipi (234-454) dengan tinggi dahi-ke-dagu (10-152) wajah yang menghadap lurus. */
const RASIO_LEBAR_TINGGI = 0.86;

/**
 * Ukuran dan arah satu wajah di layar.
 * s: skala wajah (lebar pipi ke pipi, tidak mengecil kalau kepala menoleh), sudut: miring kepala (radian),
 * ex: sumbu kanan-layar wajah, ey: sumbu bawah wajah (tegak lurus garis mata), cermin: true kalau sisi 33 ada di kanan layar.
 */
export function ukurWajah(t) {
  const [ax, ay] = rata(t, [33, 133]), [bx, by] = rata(t, [263, 362]);
  let exx = bx - ax, exy = by - ay;
  const p = Math.hypot(exx, exy) || 1;
  exx /= p; exy /= p;
  // atas wajah: dari dagu ke dahi; sumbu x harus searah kanan-layar wajah yang tegak
  const upx = t[20] - t[304], upy = t[21] - t[305];
  let cermin = false;
  if (exx * upy - exy * upx > 0) { exx = -exx; exy = -exy; cermin = true; }
  const lebar = Math.hypot(t[908] - t[468], t[909] - t[469]);
  const tinggi = Math.hypot(upx, upy);
  const s = Math.max(lebar, tinggi * RASIO_LEBAR_TINGGI);
  return { s, lebar, tinggi, ex: [exx, exy], ey: [-exy, exx], sudut: Math.atan2(exy, exx), cermin };
}

/** Titik di sekitar `asal`, digeser dx, dy kali skala wajah sepanjang sumbu wajah. */
export function geser(g, asal, dx, dy) {
  return [asal[0] + (g.ex[0] * dx + g.ey[0] * dy) * g.s, asal[1] + (g.ex[1] * dx + g.ey[1] * dy) * g.s];
}

/** Poligon dari nomor titik, diperbesar/diperkecil `skala` kali terhadap titik beratnya sendiri. */
export function poligon(t, daftar, skala = 1, pusat = null) {
  const c = pusat || rata(t, daftar);
  return daftar.map(i => [c[0] + (t[i * 2] - c[0]) * skala, c[1] + (t[i * 2 + 1] - c[1]) * skala]);
}

/** Tambahkan poligon ke path yang sedang dibuat (geser -ox, -oy lalu kali k). */
export function jalur(ctx, pts, ox = 0, oy = 0, k = 1) {
  ctx.moveTo((pts[0][0] - ox) * k, (pts[0][1] - oy) * k);
  for (let i = 1; i < pts.length; i++) ctx.lineTo((pts[i][0] - ox) * k, (pts[i][1] - oy) * k);
  ctx.closePath();
}
