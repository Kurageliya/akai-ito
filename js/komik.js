// Gambar dunia komik di layar aplikasi (bukan di strip): panel bergaris cokelat dengan warna tiap orang,
// celah miring di antara dua panel, dan benang merah bersimpul yang menyeberangi celah itu.
// Semua fungsi menghasilkan teks SVG dalam piksel layar; pemanggil mengukur elemennya sendiri.

export const WARNA = { kiri: '#FBEFD5', kanan: '#F8D3CF', garis: '#5A2A27', merah: '#D63A2B' };
const TEBAL = 2.5;
const SETENGAH = TEBAL / 2;

const f = v => Math.round(v * 10) / 10;

/** Pasang isi ke <svg> seukuran w×h piksel. */
export function pasang(svg, w, h, isi) {
  svg.setAttribute('width', f(w));
  svg.setAttribute('height', f(h));
  svg.setAttribute('viewBox', `0 0 ${f(w)} ${f(h)}`);
  svg.innerHTML = isi;
}

/** Jalur poligon tertutup dengan sudut dibulatkan r px (paling banyak setengah panjang sisinya). */
export function poligon(titik, r = 6) {
  const n = titik.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const [x, y] = titik[i], [px, py] = titik[(i + n - 1) % n], [nx, ny] = titik[(i + 1) % n];
    const l1 = Math.hypot(px - x, py - y) || 1, l2 = Math.hypot(nx - x, ny - y) || 1;
    const r1 = Math.min(r, l1 / 2), r2 = Math.min(r, l2 / 2);
    const ax = x + ((px - x) * r1) / l1, ay = y + ((py - y) * r1) / l1;
    const bx = x + ((nx - x) * r2) / l2, by = y + ((ny - y) * r2) / l2;
    d += `${i ? 'L' : 'M'}${f(ax)} ${f(ay)}Q${f(x)} ${f(y)} ${f(bx)} ${f(by)}`;
  }
  return `${d}Z`;
}

/**
 * Satu panel. isi: warna atau null (tanpa isi, misalnya di atas video). putus: garis putus-putus
 * untuk panel yang masih kosong. dalam: kotak putus-putus di dalam panel (tempat foto yang belum ada).
 */
export function panel(titik, isi, { r = 6, putus = false, dalam = 0 } = {}) {
  const d = poligon(titik, r);
  let s = isi ? `<path d="${d}" fill="${isi}"/>` : '';
  if (dalam) s += `<path d="${poligon(susut(titik, dalam), 3)}" fill="none" stroke="${WARNA.garis}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 5"/>`;
  s += `<path d="${d}" fill="none" stroke="${WARNA.garis}" stroke-width="${TEBAL}" stroke-linejoin="round"${putus ? ' stroke-dasharray="9 6"' : ''}/>`;
  return s;
}

/** Poligon cembung yang menyusut ke dalam sejauh d px (dipakai untuk kotak putus-putus di dalam panel). */
function susut(titik, d) {
  const n = titik.length;
  const cx = titik.reduce((t, p) => t + p[0], 0) / n, cy = titik.reduce((t, p) => t + p[1], 0) / n;
  // geser tiap sisi ke dalam, lalu potongkan sisi-sisi yang bersebelahan
  const sisi = titik.map((p, i) => {
    const q = titik[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
    let nx = -dy / l, ny = dx / l;
    if ((cx - p[0]) * nx + (cy - p[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return [[p[0] + nx * d, p[1] + ny * d], [q[0] + nx * d, q[1] + ny * d]];
  });
  return sisi.map((s, i) => potong(sisi[(i + n - 1) % n], s));
}

function potong([[x1, y1], [x2, y2]], [[x3, y3], [x4, y4]]) {
  const p = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(p) < 1e-6) return [x2, y2];
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / p;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}

/** Kotak w×h dengan garis tetap di dalam elemen. */
export const kotak = (w, h) => [[SETENGAH, SETENGAH], [w - SETENGAH, SETENGAH], [w - SETENGAH, h - SETENGAH], [SETENGAH, h - SETENGAH]];

/**
 * Dua panel berdampingan dipisah celah miring: tengah celah di atas pada xAtas, di bawah bergeser `miring` px ke kiri.
 * Hasil: { kiri, kanan } (titik poligon) dan tengah(y) = x tengah celah pada ketinggian y.
 */
export function duaPanel(w, h, xAtas, miring, celah = 14) {
  const i = SETENGAH, c = celah / 2;
  return {
    kiri: [[i, i], [xAtas - c, i], [xAtas - c - miring, h - i], [i, h - i]],
    kanan: [[xAtas + c, i], [w - i, i], [w - i, h - i], [xAtas + c - miring, h - i]],
    tengah: y => xAtas - (miring * y) / h,
  };
}

/* ---------- benang merah ---------- */

const GARIS_BENANG = `fill="none" stroke="${WARNA.merah}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
// simpul yang sama dengan simpul di strip: lingkar dan dua ujung, satuan 44×14, pusat (22, 7)
const SIMPUL = 'M17 7c0-6 9-7 10-2s-4 5-8 3M21 9q-2 3-4 4M24 9q2 3 4 4';

/** Simpul berpusat di (cx, cy); k = skala (1 = 44×14 px). */
export function simpul(cx, cy, k = 1.4) {
  return `<path d="${SIMPUL}" transform="translate(${f(cx - 22 * k)} ${f(cy - 7 * k)}) scale(${k})" ${GARIS_BENANG} stroke-width="${f(2.6 / k)}"/>`;
}

/** Benang dari a ke b, melendut `lendut` px. */
export function benang(ax, ay, bx, by, lendut = 6) {
  const dx = bx - ax;
  return `<path d="M${f(ax)} ${f(ay)}C${f(ax + dx * 0.35)} ${f(ay + lendut)} ${f(bx - dx * 0.35)} ${f(by + lendut)} ${f(bx)} ${f(by)}" ${GARIS_BENANG}/>`;
}

/** Benang dari a ke b yang diikat satu simpul di (cx, cy). */
export function benangSimpul(ax, ay, cx, cy, bx, by, k = 1.4, lendut = 6) {
  return benang(ax, ay, cx - 5 * k, cy, lendut) + benang(cx + 5 * k, cy, bx, by, lendut) + simpul(cx, cy, k);
}

/** Ujung benang yang lepas: dari (ax, ay) ke (bx, by), lalu menjuntai ke bawah. arah: 1 ke kanan, -1 ke kiri. */
export function benangLepas(ax, ay, bx, by, arah = 1, k = 1) {
  const a = arah;
  return `<path d="M${f(ax)} ${f(ay)}C${f(ax + (bx - ax) * 0.5)} ${f(ay + 4 * k)} ${f(bx - 6 * a * k)} ${f(by - 4 * k)} ${f(bx)} ${f(by)}`
    + `c${f(4 * a * k)} ${f(14 * k)} ${f(-3 * a * k)} ${f(26 * k)} ${f(3 * a * k)} ${f(40 * k)}s${f(10 * a * k)} ${f(10 * k)} ${f(7 * a * k)} ${f(20 * k)}" ${GARIS_BENANG}/>`;
}

/** Path mentah (untuk benang yang bentuknya khusus). */
export const jalurBenang = d => `<path d="${d}" ${GARIS_BENANG}/>`;
