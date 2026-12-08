// Ubah bentuk wajah halus (seperti "liquify" filter kecantikan): mata sedikit membesar dan rahang bawah sedikit ditarik
// ke garis tengah wajah. Satu medan geser untuk keduanya, dipakai di dua tempat yang harus persis sama:
// - rias.js (WebGL): tiap piksel keluaran p mengambil warna video dari p + geser(p) (pemetaan balik, jadi tanpa
//   lubang);
// - hiasan (bulu mata, lensa, bibir, kacamata, ...): titik wajah dipindah ke tempatnya di gambar yang sudah diubah
//   (ubahTitik), jadi hiasan tetap tepat di mata yang membesar dan rahang yang menyempit.
// Semua dalam piksel kanvas tempat titik wajah t berada.
//
// Mata: pembesaran melingkar di pusat iris, a (0,06-0,08 pada kekuatan bawaan) di tengah, memudar mulus ke 0 di 1,2
//   kali lebar mata: geser(p) = -(p - c) a (1 - u^2)^2, u = |p - c| / r. Turunannya 0 di tepi, jadi alis dan bingkai
//   kacamata tidak bergelombang.
// Rahang: 6 titik kontur bawah tiap sisi (dari bawah tulang pipi sampai dekat dagu, terkuat di sudut rahang) ditarik
//   mendatar (sumbu wajah) ke garis tengah. Tiap titik membawa gauss lonjong yang sempit melintang kontur (0,07 lebar
//   wajah) dan lebih panjang sepanjang kontur, jadi hanya pita tipis di sekitar rahang yang ikut bergeser: garis lurus
//   di latar (kasur bermotif, tepi pintu) tidak ikut melengkung kecuali tepat di sebelah rahang. Saat menoleh tiap sisi
//   dihitung sendiri, sisi yang menjauh (tampak lebih sempit) lebih lemah.

import { KELOPAK, irisTerdekat } from './titik.js';

/** Titik kontur rahang tiap sisi (dari atas ke bawah) dan bobot tarikannya. */
const RAHANG = [[361, 288, 397, 365, 379, 378], [132, 58, 172, 136, 150, 149]];
const BOBOT_RAHANG = [0.5, 0.85, 1, 1, 0.85, 0.5];
/** Gauss rahang dalam lebar wajah: melintang kontur dan sepanjang kontur. */
const SIGMA_LINTANG = 0.07, SIGMA_SEPANJANG = 0.11;
/** Jari-jari pembesaran mata dibanding lebar mata. */
const JARI_MATA = 1.2;

/**
 * Medan geser untuk satu wajah dari titik t (piksel kanvas) dan g = ukurWajah(t). mataBesar: pembesaran di pusat mata
 * (0..0,12), tirus: tarikan rahang terbesar dalam lebar wajah (0..0,06). Hasil null kalau keduanya 0.
 */
export function hitungBentuk(t, g, mataBesar, tirus) {
  if (mataBesar <= 0.001 && tirus <= 0.0005) return null;
  const mata = [];
  if (mataBesar > 0.001) {
    for (const kel of KELOPAK) {
      const ax = t[kel[0] * 2], ay = t[kel[0] * 2 + 1], bx = t[kel[8] * 2], by = t[kel[8] * 2 + 1];
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      const iris = irisTerdekat(t, mx, my);
      mata.push([t[iris * 2], t[iris * 2 + 1], JARI_MATA * Math.hypot(bx - ax, by - ay), mataBesar]);
    }
  }
  const dagu = [];
  let kn = 0, kt = 0, kotak = null, batas = [0, 0];
  const [ex, ey] = [g.ex, g.ey];
  if (tirus > 0.0005) {
    // garis tengah: lewat batang hidung (168); setengah lebar tiap sisi untuk melemahkan sisi yang menjauh
    const mx = t[336], my = t[337];
    const sisiLebar = i => Math.abs((t[i * 2] - mx) * ex[0] + (t[i * 2 + 1] - my) * ex[1]);
    const lebar = [sisiLebar(454), sisiLebar(234)];
    const sl = SIGMA_LINTANG * g.s, ss = SIGMA_SEPANJANG * g.s;
    kn = 1 / (2 * sl * sl);
    kt = 1 / (2 * ss * ss);
    const geser = [];
    RAHANG.forEach((daftar, sisi) => {
      const kuatSisi = Math.pow(Math.min(1, lebar[sisi] / Math.max(lebar[0], lebar[1], 1)), 1.5);
      daftar.forEach((i, j) => {
        const x = t[i * 2], y = t[i * 2 + 1];
        const d = (x - mx) * ex[0] + (y - my) * ex[1];
        const m = -Math.sign(d) * tirus * g.s * BOBOT_RAHANG[j] * kuatSisi;
        geser.push([x, y, ex[0] * m, ex[1] * m]);
      });
    });
    // pusat gauss di tengah antara letak asli dan letak baru kontur; tiap geser dibagi jumlah gauss di titik itu,
    // supaya gauss yang bertumpuk tidak menarik lebih jauh dari yang diminta
    const pusat = geser.map(([x, y, gx, gy]) => [x + gx / 2, y + gy / 2]);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    geser.forEach(([, , gx, gy], i) => {
      const [px, py] = pusat[i];
      let jumlah = 0;
      for (const [qx, qy] of pusat) jumlah += gauss(px - qx, py - qy, ex, ey, kn, kt);
      dagu.push([px, py, gx / jumlah, gy / jumlah]);
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    });
    const tepi = 3 * Math.max(sl, ss);
    batas = [3 * sl, 3 * ss];
    kotak = [x0 - tepi, y0 - tepi, x1 + tepi, y1 + tepi];
  }
  return { mata, dagu, ex, ey, kn, kt, kotak, batas };
}

function gauss(dx, dy, ex, ey, kn, kt) {
  const dn = dx * ex[0] + dy * ex[1], dt = dx * ey[0] + dy * ey[1];
  return Math.exp(-dn * dn * kn - dt * dt * kt);
}

/** Geser di titik keluaran (x, y) dari semua wajah: warna di sana diambil dari (x + gx, y + gy). */
export function geserBentuk(daftar, x, y, keluar = [0, 0]) {
  let gx = 0, gy = 0;
  for (const b of daftar) {
    if (!b) continue;
    for (const [cx, cy, r, a] of b.mata) {
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      const u = 1 - d2 / (r * r), f = a * u * u;
      gx -= dx * f;
      gy -= dy * f;
    }
    const k = b.kotak;
    if (!k || x <= k[0] || x >= k[2] || y <= k[1] || y >= k[3]) continue;
    // gauss rahang; yang lebih dari 3 sigma jauhnya dilewati (sumbangannya di bawah 1%)
    const ex = b.ex[0], ey = b.ex[1], bn = b.batas[0], bt = b.batas[1];
    for (const [px, py, sx, sy] of b.dagu) {
      const dx = x - px, dy = y - py;
      const dn = dx * ex + dy * ey;
      if (dn > bn || dn < -bn) continue;
      const dt = dy * ex - dx * ey;
      if (dt > bt || dt < -bt) continue;
      const w = Math.exp(-dn * dn * b.kn - dt * dt * b.kt);
      gx -= sx * w;
      gy -= sy * w;
    }
  }
  keluar[0] = gx;
  keluar[1] = gy;
  return keluar;
}

/**
 * Titik wajah t (piksel kanvas, sebelum diubah) ke letaknya di gambar yang sudah diubah: cari p dengan
 * p + geser(p) = q lewat titik tetap (medannya halus dan kecil: satu langkah perbaikan sudah di bawah sepersepuluh
 * piksel). Titik di luar semua medan tidak berubah. Hasil di keluar.
 */
export function ubahTitik(t, daftar, keluar = new Float32Array(t.length)) {
  const d = [0, 0];
  for (let i = 0; i < t.length; i += 2) {
    const qx = t[i], qy = t[i + 1];
    geserBentuk(daftar, qx, qy, d);
    if (d[0] === 0 && d[1] === 0) {
      keluar[i] = qx;
      keluar[i + 1] = qy;
      continue;
    }
    geserBentuk(daftar, qx - d[0], qy - d[1], d);
    keluar[i] = qx - d[0];
    keluar[i + 1] = qy - d[1];
  }
  return keluar;
}
