// Softlens: iris berwarna dengan guratan halus dan lingkar gelap di tepinya, sedikit lebih besar dari iris asli
// (lensa "circle"), dipotong bukaan mata supaya kelopak menutupinya seperti lensa sungguhan.
// Dua lapis tanpa membaca piksel: 'multiply' untuk lingkar tepi (putih mata yang tertutup lensa ikut gelap, jadi iris
// tampak lebih besar), lalu 'screen' untuk warna: iris cokelat tua jadi berwarna, sedangkan pupil (lapis warna kosong
// di tengah) dan pantulan cahaya yang sudah putih tidak berubah.

import { KELOPAK, KELOPAK_BAWAH, IRIS } from './titik.js';
import { acakBenih, kanvasBaru, rgba, jepit } from './bantu.js';

/**
 * warna/terang/gelap: warna dasar dan guratan lapis 'screen' (null = tanpa lapis warna); tepi: warna lingkar luar,
 * kuatTepi: kepekatannya; gelapIris: lapis 'multiply' di seluruh cincin iris (lensa hitam); besar: jari-jari lensa
 * dibanding iris asli.
 */
export const LENSA = {
  cokelat: { warna: [122, 84, 54], terang: [168, 126, 84], gelap: [80, 52, 32], tepi: [50, 32, 20], kuatTepi: 0.8, besar: 1.1 },
  abu: { warna: [102, 108, 116], terang: [146, 152, 160], gelap: [70, 76, 84], tepi: [42, 46, 52], kuatTepi: 0.8, besar: 1.1 },
  hitam: { warna: null, tepi: [14, 10, 10], kuatTepi: 0.92, gelapIris: 0.45, besar: 1.14 },
};

const N = 192; // ukuran tekstur lensa
const tekstur = {};

function buatTekstur(jenis) {
  if (tekstur[jenis]) return tekstur[jenis];
  const L = LENSA[jenis], h = N / 2, R = h - 1;
  // lingkar tepi (dan iris gelap untuk lensa hitam), untuk 'multiply'
  const [cincin, gc] = kanvasBaru(N, N);
  const gr = gc.createRadialGradient(h, h, 0, h, h, R);
  if (L.gelapIris) {
    gr.addColorStop(0.36, rgba(L.tepi, 0));
    gr.addColorStop(0.52, rgba(L.tepi, L.gelapIris));
    gr.addColorStop(0.78, rgba(L.tepi, L.gelapIris + 0.1));
  } else gr.addColorStop(0.7, rgba(L.tepi, 0));
  gr.addColorStop(0.88, rgba(L.tepi, L.kuatTepi));
  gr.addColorStop(0.96, rgba(L.tepi, L.kuatTepi));
  gr.addColorStop(1, rgba(L.tepi, 0));
  gc.fillStyle = gr;
  gc.fillRect(0, 0, N, N);

  let warna = null;
  if (L.warna) {
    const [c, g] = kanvasBaru(N, N);
    // dasar: kosong di pupil, penuh di cincin iris, memudar di lingkar tepi
    const gd = g.createRadialGradient(h, h, 0, h, h, R);
    gd.addColorStop(0.3, rgba(L.warna, 0));
    gd.addColorStop(0.46, rgba(L.warna, 0.9));
    gd.addColorStop(0.78, rgba(L.warna, 0.85));
    gd.addColorStop(0.94, rgba(L.warna, 0.25));
    gd.addColorStop(1, rgba(L.warna, 0));
    g.fillStyle = gd;
    g.fillRect(0, 0, N, N);
    // guratan: garis-garis dari dalam ke luar, terang dan gelap bergantian acak
    const acak = acakBenih(jenis.length * 97 + 13);
    g.lineCap = 'round';
    for (let i = 0; i < 170; i++) {
      const a = (i / 170) * Math.PI * 2 + (acak() - 0.5) * 0.04;
      const r0 = R * (0.38 + 0.1 * acak()), r1 = R * (0.62 + 0.26 * acak());
      const terang = acak() < 0.55;
      g.strokeStyle = rgba(terang ? L.terang : L.gelap, 0.25 + 0.4 * acak());
      g.lineWidth = 0.8 + 1.2 * acak();
      g.beginPath();
      g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0);
      g.lineTo(h + Math.cos(a + (acak() - 0.5) * 0.05) * r1, h + Math.sin(a + (acak() - 0.5) * 0.05) * r1);
      g.stroke();
    }
    // cincin terang di sekitar pupil
    const gk = g.createRadialGradient(h, h, R * 0.34, h, h, R * 0.58);
    gk.addColorStop(0, rgba(L.terang, 0));
    gk.addColorStop(0.45, rgba(L.terang, 0.35));
    gk.addColorStop(1, rgba(L.terang, 0));
    g.fillStyle = gk;
    g.fillRect(0, 0, N, N);
    // pupil tetap bersih: hapus lembut bagian tengah
    g.globalCompositeOperation = 'destination-out';
    const gp = g.createRadialGradient(h, h, 0, h, h, R * 0.46);
    gp.addColorStop(0, 'rgba(0, 0, 0, 1)');
    gp.addColorStop(0.65, 'rgba(0, 0, 0, 1)');
    gp.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = gp;
    g.fillRect(0, 0, N, N);
    warna = c;
  }
  return (tekstur[jenis] = { cincin, warna });
}

/** Lensa di kedua mata satu wajah. kuat 0..1 (sudah dikali geser kekuatan). */
export function gambarLensa(ctx, t, g, jenis, kuat) {
  if (kuat <= 0.01 || !LENSA[jenis]) return;
  const L = LENSA[jenis], tx = buatTekstur(jenis);
  const alfa = jepit(Math.pow(kuat, 0.5));
  const ax = -g.ey[0], ay = -g.ey[1];
  for (let m = 0; m < 2; m++) {
    const atas = KELOPAK[m], bawah = KELOPAK_BAWAH[m];
    const sx = t[atas[0] * 2], sy = t[atas[0] * 2 + 1], dx = t[atas[8] * 2], dy = t[atas[8] * 2 + 1];
    const ew = Math.hypot(dx - sx, dy - sy);
    if (ew < 8) continue;
    const buka = Math.hypot(t[atas[4] * 2] - t[bawah[4] * 2], t[atas[4] * 2 + 1] - t[bawah[4] * 2 + 1]);
    if (buka < ew * 0.05) continue; // hampir terpejam
    // iris mata ini: pusat iris yang terdekat ke tengah sudut-sudut mata
    const mx = (sx + dx) / 2, my = (sy + dy) / 2;
    let iris = IRIS[0], jarak = Infinity;
    for (const i of IRIS) {
      const d = Math.hypot(t[i * 2] - mx, t[i * 2 + 1] - my);
      if (d < jarak) { jarak = d; iris = i; }
    }
    const cx = t[iris * 2], cy = t[iris * 2 + 1];
    let R = 0;
    for (let k = 1; k <= 4; k++) R += Math.hypot(t[(iris + k) * 2] - cx, t[(iris + k) * 2 + 1] - cy);
    R /= 4;
    if (R < 1.5) continue;
    const Rl = R * L.besar;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // bukaan mata (kelopak atas lalu bawah), sedikit dikecilkan ke tengah supaya lensa tidak naik ke tepi kelopak
    const pusatX = (mx + t[atas[4] * 2] + t[bawah[4] * 2]) / 3, pusatY = (my + t[atas[4] * 2 + 1] + t[bawah[4] * 2 + 1]) / 3;
    ctx.beginPath();
    const titikMata = [...atas, ...bawah.slice(1, -1).reverse()];
    titikMata.forEach((i, n) => {
      const x = pusatX + (t[i * 2] - pusatX) * 0.97, y = pusatY + (t[i * 2 + 1] - pusatY) * 0.94;
      if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = alfa;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(tx.cincin, cx - Rl, cy - Rl, Rl * 2, Rl * 2);
    if (tx.warna) {
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(tx.warna, cx - Rl, cy - Rl, Rl * 2, Rl * 2);
    }
    // bayang kelopak atas di bagian atas lensa
    ctx.globalCompositeOperation = 'multiply';
    const gb = ctx.createLinearGradient(cx + ax * Rl, cy + ay * Rl, cx, cy);
    gb.addColorStop(0, 'rgba(70, 52, 48, 0.45)');
    gb.addColorStop(1, 'rgba(70, 52, 48, 0)');
    ctx.fillStyle = gb;
    ctx.beginPath();
    ctx.arc(cx, cy, Rl, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
