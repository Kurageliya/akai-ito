// Softlens: iris berwarna dengan guratan halus dan lingkar gelap tipis di tepinya, sedikit lebih besar dari iris asli
// (lensa "circle"), terselip di bawah kelopak seperti lensa sungguhan.
// - Bentuk: lingkaran, juga saat kepala menoleh: orang yang berswafoto menatap kamera, jadi irisnya tetap menghadap
//   kamera (titik iris pun tetap hampir bulat).
// - Bukaan mata: topeng dari garis kelopak titik wajah (atas dan bawah, jalur melengkung), dikali bagian gelap bingkai
//   video di dalamnya (iris dan pupil), jadi lensa hanya ada di iris yang benar-benar tampak dan terselip rapat di
//   bawah kelopak, juga saat titik kelopak meleset (mata menyipit karena tersenyum). Topeng digambar kecil lalu
//   diperbesar supaya tepinya lembut sekitar 1-2 piksel (ikut ukuran iris, jadi foto resolusi penuh sama lembutnya).
//   Tidak ada celah terang antara lensa dan kelopak, dan tidak ada tepi lurus: semua lapis dipotong topeng yang sama.
//   Hanya bingkai video kecil di sekitar mata yang dibaca (bukan kanvas), di tampilan langsung tiap beberapa bingkai.
// - Pusat iris digeser sedikit ke tengah bagian gelap itu (titik iris sering tertinggal di tengah mata saat melirik),
//   dan lensa memudar kalau iris yang tampak tinggal secuil (mata hampir terpejam karena tertawa).
// - Dua lapis per mata:
//   1. isi: 'screen' warna (cokelat, abu): iris tua jadi berwarna, pupil (lapis kosong di tengah) dan pantulan cahaya
//      yang sudah putih tidak berubah. Lensa hitam: 'soft-light' gelap bergurat, yang menggelapkan iris tetapi
//      membiarkan yang putih tetap putih, jadi pantulan cahaya dari video dan guratan iris asli tetap terlihat.
//   2. 'multiply' lingkar tepi dan bayang kelopak: cincin bulat tipis di tepi iris (putih mata di bawahnya ikut gelap,
//      jadi iris tampak lebih besar), hanya di bagian iris yang tidak tertutup kelopak; dan bayang kelopak atas yang
//      mengikuti lengkung kelopak (bukan pita lurus), memudar ke bawah.

import { KELOPAK, KELOPAK_BAWAH, IRIS } from './titik.js';
import { acakBenih, kanvasBaca, kanvasBaru, kanvasKerja, pilihTingkat, rgba, jepit } from './bantu.js';
import { catat, jam } from './profil.js';

/**
 * Semua jari-jari dalam pecahan jari-jari lensa (besar x iris asli). warna/terang/gelap: warna dasar dan guratan lapis
 * 'screen' (null = tanpa lapis warna), kuatWarna: kepekatannya, kalung: lingkar terang di sekitar pupil; gelapIris:
 * kepekatan lapis 'soft-light' gelap di iris (lensa hitam); tepi: warna lingkar tepi, kuatTepi: kepekatannya, cincin:
 * [mulai, puncak] lingkar tepi (habis di 1); besar: jari-jari lensa dibanding iris asli.
 */
export const LENSA = {
  cokelat: {
    warna: [136, 96, 64], terang: [184, 140, 96], gelap: [92, 62, 42], kalung: 0.3, kuatWarna: 0.72,
    tepi: [52, 34, 24], kuatTepi: 0.45, cincin: [0.76, 0.91], besar: 1.07,
  },
  abu: {
    warna: [150, 132, 112], terang: [188, 170, 148], gelap: [104, 90, 78], kalung: 0.16, kuatWarna: 0.72,
    tepi: [62, 52, 44], kuatTepi: 0.45, cincin: [0.76, 0.91], besar: 1.07,
  },
  hitam: {
    warna: null, gelapIris: 0.32,
    tepi: [16, 11, 10], kuatTepi: 0.8, cincin: [0.7, 0.9], besar: 1.08,
  },
};

/**
 * Warna bayang kelopak atas (lapis 'multiply'), kepekatan terbesarnya tepat di bawah garis kelopak, dan langkah
 * pudarnya ke bawah (pecahan jari-jari lensa).
 */
const BAYANG = [36, 24, 20];
const KUAT_BAYANG = 0.45;
const LANGKAH_BAYANG = [0.05, 0.16, 0.27, 0.38, 0.5];

const N = 192; // ukuran tekstur lensa
const tekstur = {};

/** Pupil bersih: hapus lembut bagian tengah tekstur (penuh sampai 0,24 jari-jari, habis di 0,4). */
function lubangPupil(g, h, R) {
  g.globalCompositeOperation = 'destination-out';
  const gp = g.createRadialGradient(h, h, 0, h, h, R * 0.4);
  gp.addColorStop(0, 'rgba(0, 0, 0, 1)');
  gp.addColorStop(0.6, 'rgba(0, 0, 0, 1)');
  gp.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = gp;
  g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = 'source-over';
}

/** Guratan iris: garis-garis dari dekat pupil ke luar, warna dan kepekatan dari `gaya(acak)`. */
function guratan(g, h, R, benih, jumlah, gaya) {
  const acak = acakBenih(benih);
  g.lineCap = 'round';
  for (let i = 0; i < jumlah; i++) {
    const a = (i / jumlah) * Math.PI * 2 + (acak() - 0.5) * 0.05;
    const r0 = R * (0.32 + 0.08 * acak()), r1 = R * (0.6 + 0.3 * acak());
    g.strokeStyle = gaya(acak);
    g.lineWidth = 0.7 + 1.1 * acak();
    g.beginPath();
    g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0);
    const b = a + (acak() - 0.5) * 0.06;
    g.lineTo(h + Math.cos(b) * r1, h + Math.sin(b) * r1);
    g.stroke();
  }
}

function buatTekstur(jenis) {
  if (tekstur[jenis]) return tekstur[jenis];
  const L = LENSA[jenis], h = N / 2, R = h - 1;

  // lingkar tepi untuk 'multiply': naik lembut dari cincin[0] ke puncak, turun lembut sampai tepi lensa
  const [cincin, gc] = kanvasBaru(N, N);
  const [c0, c1] = L.cincin;
  const gr = gc.createRadialGradient(h, h, 0, h, h, R);
  gr.addColorStop(c0, rgba(L.tepi, 0));
  gr.addColorStop((c0 + c1) / 2, rgba(L.tepi, L.kuatTepi * 0.5));
  gr.addColorStop(c1, rgba(L.tepi, L.kuatTepi));
  gr.addColorStop((c1 + 1) / 2, rgba(L.tepi, L.kuatTepi * 0.45));
  gr.addColorStop(1, rgba(L.tepi, 0));
  gc.fillStyle = gr;
  gc.fillRect(0, 0, N, N);

  // warna untuk 'screen': penuh di cincin iris, memudar ke tepi, kosong di pupil
  let warna = null;
  if (L.warna) {
    const [c, g] = kanvasBaru(N, N);
    const gd = g.createRadialGradient(h, h, 0, h, h, R);
    gd.addColorStop(0.24, rgba(L.warna, 0));
    gd.addColorStop(0.38, rgba(L.warna, L.kuatWarna));
    gd.addColorStop(0.8, rgba(L.warna, L.kuatWarna * 0.95));
    gd.addColorStop(0.93, rgba(L.warna, L.kuatWarna * 0.5));
    gd.addColorStop(1, rgba(L.warna, 0));
    g.fillStyle = gd;
    g.fillRect(0, 0, N, N);
    guratan(g, h, R, jenis.length * 97 + 13, 200,
      acak => rgba(acak() < 0.55 ? L.terang : L.gelap, 0.2 + 0.35 * acak()));
    // lingkar terang lembut di sekitar pupil (seperti "collarette" iris)
    const gk = g.createRadialGradient(h, h, R * 0.36, h, h, R * 0.6);
    gk.addColorStop(0, rgba(L.terang, 0));
    gk.addColorStop(0.4, rgba(L.terang, L.kalung));
    gk.addColorStop(1, rgba(L.terang, 0));
    g.fillStyle = gk;
    g.fillRect(0, 0, N, N);
    // bagian luar iris sedikit lebih tua
    const gt = g.createRadialGradient(h, h, R * 0.7, h, h, R * 0.95);
    gt.addColorStop(0, rgba(L.gelap, 0));
    gt.addColorStop(1, rgba(L.gelap, 0.35));
    g.fillStyle = gt;
    g.fillRect(0, 0, N, N);
    lubangPupil(g, h, R);
    warna = c;
  }

  // iris gelap untuk 'soft-light' (lensa hitam): dasar gelap dengan guratan lebih gelap dan sedikit lebih terang
  let gelap = null;
  if (L.gelapIris) {
    const [c, g] = kanvasBaru(N, N);
    const gd = g.createRadialGradient(h, h, 0, h, h, R);
    gd.addColorStop(0.24, rgba([10, 8, 8], 0));
    gd.addColorStop(0.38, rgba([10, 8, 8], L.gelapIris));
    gd.addColorStop(0.94, rgba([10, 8, 8], L.gelapIris));
    gd.addColorStop(1, rgba([10, 8, 8], 0));
    g.fillStyle = gd;
    g.fillRect(0, 0, N, N);
    guratan(g, h, R, 71, 180,
      acak => (acak() < 0.5 ? rgba([0, 0, 0], 0.25 + 0.35 * acak()) : rgba([176, 150, 136], 0.3 + 0.4 * acak())));
    lubangPupil(g, h, R);
    gelap = c;
  }
  return (tekstur[jenis] = { cincin, warna, gelap });
}

/**
 * Tampilan langsung: lensa (topeng, bayang, dan kedua lapisnya) dihitung ulang tiap sekian bingkai; di antaranya
 * lapis yang sudah jadi digambar lagi, digeser mengikuti pusat iris. Menghitung ulang (membaca bingkai video ke memori
 * biasa, topeng di CPU, beberapa kanvas kerja) jauh lebih mahal daripada menempel dua lapis, terutama di HP lambat.
 * Dihitung ulang juga kalau mata bergerak jauh, mengecil atau membesar, atau membuka-menutup. Foto selalu menghitung.
 */
const SELANG_LENSA = 3;
const lensaLalu = new WeakMap(); // per larik titik wajah (tetap sama untuk wajah yang sama di tampilan langsung)

/**
 * Lensa di kedua mata satu wajah. kuat 0..1 (sudah dikali geser kekuatan). opsi.peta, opsi.sumber: potongan dan
 * bingkai video kanvas ini (lacak.js petaCover), untuk melihat bagian iris yang benar-benar tampak; tanpa itu hanya
 * garis kelopak. opsi.beku: foto (selalu dihitung); opsi.selangBaca: hitung ulang tiap sekian bingkai (bawaan
 * SELANG_LENSA).
 */
export function gambarLensa(ctx, t, g, jenis, kuat, opsi = {}) {
  if (kuat <= 0.01 || !LENSA[jenis]) return;
  const L = LENSA[jenis], tx = buatTekstur(jenis);
  const alfa = jepit(Math.pow(kuat, 0.5));

  // mata yang terbuka: ukurannya dulu, supaya bingkai video dibaca sekali untuk kedua mata
  const mata = [];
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
    const pts = [...atas, ...bawah.slice(1, -1).reverse()].map(i => [t[i * 2], t[i * 2 + 1]]);
    const kotak = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of pts) {
      kotak[0] = Math.min(kotak[0], x); kotak[1] = Math.min(kotak[1], y);
      kotak[2] = Math.max(kotak[2], x); kotak[3] = Math.max(kotak[3], y);
    }
    // arah sepanjang garis mata dan ke bawah tegak lurus garis mata
    const ux = (dx - sx) / ew, uy = (dy - sy) / ew;
    mata.push({ m, atas, cx, cy, R, buka: buka / ew, pts, kotak, ux, uy, vx: -uy, vy: ux });
  }

  // lapis yang sudah jadi masih bisa dipakai: tempel lagi, digeser mengikuti pusat iris
  const lalu = opsi.beku ? null : lensaLalu.get(t);
  if (lalu && lalu.jenis === jenis && ++lalu.umur < (opsi.selangBaca || SELANG_LENSA) && masihCocok(lalu, mata)) {
    for (const e of mata) {
      const c = lalu.mata.find(x => x.m === e.m);
      for (const l of c.lapis) tempel(ctx, l, e.cx - c.lcx, e.cy - c.lcy, alfa * c.pudar);
    }
    return;
  }
  if (!mata.length) { lensaLalu.delete(t); return; }

  // satu kisi kecil untuk wajah ini: satu sel = f piksel kanvas = lebar tepi lembut saat diperbesar
  const f = Math.min(4, Math.max(0.8, (mata.reduce((s, e) => s + e.R, 0) / mata.length) * 0.11));
  const X0 = Math.floor(Math.min(...mata.map(e => e.kotak[0])) - 3 * f);
  const Y0 = Math.floor(Math.min(...mata.map(e => e.kotak[1])) - 3 * f);
  const MW = Math.ceil((Math.max(...mata.map(e => e.kotak[2])) + 3 * f - X0) / f) + 1;
  const MH = Math.ceil((Math.max(...mata.map(e => e.kotak[3])) + 3 * f - Y0) / f) + 1;
  const terang = opsi.peta && opsi.sumber ? terangVideo(X0, Y0, f, MW, MH, opsi) : null;

  const simpan = { jenis, umur: 0, mata: [] };
  for (const e of mata) {
    const { atas, ux, uy, vx, vy } = e;
    let { cx, cy, R } = e;
    // bagian kisi untuk mata ini
    const i0 = Math.max(0, Math.floor((e.kotak[0] - 3 * f - X0) / f));
    const j0 = Math.max(0, Math.floor((e.kotak[1] - 3 * f - Y0) / f));
    const mw = Math.min(MW, Math.ceil((e.kotak[2] + 3 * f - X0) / f) + 1) - i0;
    const mh = Math.min(MH, Math.ceil((e.kotak[3] + 3 * f - Y0) / f) + 1) - j0;
    const x0 = X0 + i0 * f, y0 = Y0 + j0 * f, bw = Math.ceil(mw * f), bh = Math.ceil(mh * f);
    const kelopak = petaKelopak(`lensa-kelopak-${e.m}`, e.pts, x0, y0, f, mw, mh);
    const gelap = terang ? bagianGelap(kelopak, terang.Y, MW, i0, j0, mw, mh) : null;
    if (gelap) {
      // titik iris bisa meleset ke tengah mata saat melirik atau menyipit: geser pusatnya sepanjang garis mata ke
      // tengah bagian gelap di sekitarnya (dua kali, jendela ikut bergeser), paling jauh 0,45 jari-jari
      for (let ulang = 0; ulang < 2; ulang++) {
        let jumlah = 0, bobot = 0;
        for (let j = 0, i = 0; j < mh; j++) {
          const qy = y0 + (j + 0.5) * f - cy;
          for (let c = 0; c < mw; c++, i++) {
            const w = kelopak[i] * gelap[i];
            if (w < 0.05) continue;
            const qx = x0 + (c + 0.5) * f - cx, du = qx * ux + qy * uy, dv = qx * vx + qy * vy;
            if (Math.abs(du) > 1.6 * R || Math.abs(dv) > 0.5 * R) continue;
            jumlah += w * du; bobot += w;
          }
        }
        if (bobot < 4) break;
        const geser = (e.cx - cx) * ux + (e.cy - cy) * uy + jumlah / bobot;
        const g2 = Math.max(-0.45 * R, Math.min(0.45 * R, geser));
        cx = e.cx + ux * g2; cy = e.cy + uy * g2;
      }
      // jari-jari iris dari bagian gelap: titik iris sering terlalu kecil (gambar buram, kepala menoleh). Dari pusat
      // ke kiri dan ke kanan sepanjang garis mata sampai putih mata (sisi yang habis di sudut mata tidak dipakai);
      // hanya membesar, paling besar 1,5 kali
      let Rb = R;
      for (const arah of [-1, 1]) {
        for (let s = 0.5 * R; s <= 1.6 * R; s += f / 2) {
          const c = Math.floor((cx + ux * arah * s - x0) / f), r = Math.floor((cy + uy * arah * s - y0) / f);
          if (c < 0 || r < 0 || c >= mw || r >= mh || kelopak[r * mw + c] < 0.5) break;
          if (gelap[r * mw + c] < 0.2) { Rb = Math.max(Rb, s); break; }
        }
      }
      R = Math.min(Rb, 1.5 * R);
    }
    const Rl = R * L.besar;
    // seberapa banyak iris yang tampak (di dalam lingkaran iris): lensa memudar kalau tinggal secuil (mata menyipit
    // karena tertawa) atau putih mata tak tampak: secuil warna di celah sempit terlihat seperti tempelan
    let tampak = 0, luas = 0;
    for (let j = 0, i = 0; j < mh; j++) {
      const qy = y0 + (j + 0.5) * f - cy;
      for (let c = 0; c < mw; c++, i++) {
        const qx = x0 + (c + 0.5) * f - cx;
        if (qx * qx + qy * qy > R * R) continue;
        luas++;
        tampak += kelopak[i] * (gelap ? gelap[i] : 1);
      }
    }
    let pudar = luas ? jepit((tampak / luas - 0.22) / 0.2) : 0;
    if (gelap && pudar > 0.01) pudar = Math.min(pudar, adaSklera(kelopak, gelap, terang.S, MW, i0, j0, mw, mh));
    const isian = { m: e.m, lcx: e.cx, lcy: e.cy, R: e.R, buka: e.buka, pudar, lapis: [] };
    simpan.mata.push(isian);
    if (pudar <= 0.01) continue;
    const inti = kanvasTopeng(`lensa-inti-${e.m}`, kelopak, gelap && lebarkan(gelap, mw, mh, 1, 1.5), mw, mh);
    const tepi = kanvasTopeng(`lensa-tepi-${e.m}`, kelopak, gelap && lebarkan(gelap, mw, mh, 2, 2.2), mw, mh);

    // bayang kelopak atas (kisi kecil juga): beberapa salinan daerah di atas garis kelopak, tiap salinan digeser lebih
    // jauh ke bawah, jadi gelapnya mengikuti lengkung kelopak dan memudar ke bawah; hanya di dalam lensa dan iris
    const [S, sg] = kanvasKerja('lensa-bayang', mw, mh);
    sg.setTransform(1 / f, 0, 0, 1 / f, -x0 / f, -y0 / f);
    sg.fillStyle = rgba(BAYANG, 1 - Math.pow(1 - KUAT_BAYANG, 1 / LANGKAH_BAYANG.length));
    const naik = 4 * Rl;
    for (const geser of LANGKAH_BAYANG) {
      const ox = vx * geser * Rl, oy = vy * geser * Rl;
      const garis = atas.map(i => [t[i * 2] + ox, t[i * 2 + 1] + oy]);
      const ujung = garis[garis.length - 1], pangkal = garis[0];
      sg.beginPath();
      kurva(sg, garis, false);
      sg.lineTo(ujung[0] - vx * naik, ujung[1] - vy * naik);
      sg.lineTo(pangkal[0] - vx * naik, pangkal[1] - vy * naik);
      sg.closePath();
      sg.fill();
    }
    sg.globalCompositeOperation = 'destination-in';
    sg.beginPath();
    sg.arc(cx, cy, Rl, 0, Math.PI * 2);
    sg.fill();
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.drawImage(inti, 0, 0);

    // satu lapis: tekstur lensa (ditambah bayang) di kanvas lapis mata ini, dipotong topeng, lalu dicampur ke ctx
    const lapis = (sumber, mode, bayang, topeng) => {
      const W = kanvasLapis(t, opsi.beku, `${e.m}-${isian.lapis.length}`, bw, bh), wg = W.getContext('2d');
      if (sumber) {
        const lv = pilihTingkat(sumber, 2 * Rl);
        const k = 2 / lv.w;
        wg.setTransform(Rl * k, 0, 0, Rl * k, cx - x0, cy - y0);
        wg.drawImage(lv.c, -lv.w / 2, -lv.h / 2);
        wg.setTransform(1, 0, 0, 1, 0, 0);
      }
      if (bayang) wg.drawImage(S, 0, 0, mw, mh, 0, 0, mw * f, mh * f);
      wg.globalCompositeOperation = 'destination-in';
      wg.drawImage(topeng, 0, 0, mw, mh, 0, 0, mw * f, mh * f);
      wg.globalCompositeOperation = 'source-over';
      const l = { c: W, mode, x0, y0, bw, bh };
      isian.lapis.push(l);
      tempel(ctx, l, 0, 0, alfa * pudar);
    };
    if (tx.warna) lapis(tx.warna, 'screen', false, inti);
    else lapis(tx.gelap, 'soft-light', false, inti);
    lapis(tx.cincin, 'multiply', true, tepi);
  }
  if (!opsi.beku) lensaLalu.set(t, simpan);
}

/** Lapis yang tersimpan masih cocok: mata yang sama, tidak bergeser jauh, ukuran dan bukaan hampir sama. */
function masihCocok(lalu, mata) {
  if (lalu.mata.length !== mata.length) return false;
  return mata.every(e => {
    const c = lalu.mata.find(x => x.m === e.m);
    return c && Math.hypot(e.cx - c.lcx, e.cy - c.lcy) < 0.5 * e.R && Math.abs(e.R - c.R) < 0.08 * c.R
      && Math.abs(e.buka - c.buka) < 0.06;
  });
}

/** Tempel satu lapis lensa (l: kanvas, mode campur, letak) ke ctx, digeser dx, dy. */
function tempel(ctx, l, dx, dy, alfa) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = l.mode;
  ctx.globalAlpha = alfa;
  ctx.drawImage(l.c, 0, 0, l.bw, l.bh, l.x0 + dx, l.y0 + dy, l.bw, l.bh);
  ctx.restore();
}

const kanvasPerWajah = new WeakMap();

/**
 * Kanvas lapis bernama milik wajah ini (disimpan antar bingkai untuk ditempel lagi), tepat w x h dan kosong. Foto
 * memakai kanvas baru, jadi tidak mengganggu simpanan tampilan langsung.
 */
function kanvasLapis(t, baru, nama, w, h) {
  if (baru) return kanvasBaru(w, h)[0];
  let semua = kanvasPerWajah.get(t);
  if (!semua) kanvasPerWajah.set(t, (semua = {}));
  let c = semua[nama];
  if (!c) c = semua[nama] = kanvasBaru(w, h)[0];
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else c.getContext('2d').clearRect(0, 0, w, h);
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  return c;
}

/**
 * Terang (Y, 0..1) dan kejenuhan warna (S, 0..1) bingkai video di kisi wajah (MW x MH sel, satu sel = f piksel kanvas,
 * mulai X0, Y0), dicermin dan dipotong seperti kanvas. Dipanggil hanya saat lensa dihitung ulang. Kalau wajah diubah
 * bentuknya (opsi.balik), tiap sel membaca video di tempat asalnya (mata yang membesar diambil dari mata yang lebih
 * kecil di video).
 */
function terangVideo(X0, Y0, f, MW, MH, opsi) {
  const t0 = jam();
  const p = opsi.peta, balik = opsi.balik;
  // daerah yang dibaca: kisi itu sendiri, atau kotak semua tempat asal sel-selnya
  let bx = X0, by = Y0, asal = null;
  let RW = MW, RH = MH;
  if (balik) {
    asal = new Float32Array(MW * MH * 2);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let j = 0, i = 0; j < MH; j++) {
      for (let c = 0; c < MW; c++, i++) {
        const [sx, sy] = balik(X0 + (c + 0.5) * f, Y0 + (j + 0.5) * f);
        asal[i * 2] = sx;
        asal[i * 2 + 1] = sy;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
    }
    bx = x0 - f;
    by = y0 - f;
    RW = Math.ceil((x1 + f - bx) / f) + 1;
    RH = Math.ceil((y1 + f - by) / f) + 1;
  }
  const bw = RW * f, bh = RH * f;
  const [, vg] = kanvasBaca('lensa-video', RW, RH);
  const vx = (p.cermin ? p.lebar - (bx + bw) : bx) / p.k + p.sx, vy = by / p.k + p.sy;
  vg.setTransform(p.cermin ? -1 : 1, 0, 0, 1, p.cermin ? RW : 0, 0);
  vg.drawImage(opsi.sumber, vx, vy, bw / p.k, bh / p.k, 0, 0, RW, RH);
  const v = vg.getImageData(0, 0, RW, RH).data;
  const Y = new Float32Array(MW * MH), S = new Float32Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) {
    let o = i;
    if (asal) {
      const c = Math.min(RW - 1, Math.max(0, Math.floor((asal[i * 2] - bx) / f)));
      const r = Math.min(RH - 1, Math.max(0, Math.floor((asal[i * 2 + 1] - by) / f)));
      o = r * RW + c;
    }
    const r = v[o * 4], g = v[o * 4 + 1], b = v[o * 4 + 2], hi = Math.max(r, g, b);
    Y[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    S[i] = hi ? (hi - Math.min(r, g, b)) / hi : 0;
  }
  catat('baca', jam() - t0);
  return { Y, S };
}

/** Bukaan mata (0..1 per sel) dari garis kelopak titik wajah (jalur halus lewat titik-titiknya), kisi mw x mh. */
function petaKelopak(nama, pts, x0, y0, f, mw, mh) {
  const [, kg] = kanvasBaca(nama, mw, mh);
  kg.setTransform(1 / f, 0, 0, 1 / f, -x0 / f, -y0 / f);
  kg.fillStyle = '#fff';
  kg.beginPath();
  kurva(kg, pts, true);
  kg.fill();
  const d = kg.getImageData(0, 0, mw, mh).data;
  const kelopak = new Float32Array(mw * mh);
  for (let i = 0; i < mw * mh; i++) kelopak[i] = d[i * 4 + 3] / 255;
  return kelopak;
}

/** Kanvas topeng mw x mh (alfa = kelopak x bobot) untuk memotong lapis lensa. */
function kanvasTopeng(nama, kelopak, bobot, mw, mh) {
  const [c, cg] = kanvasBaca(nama, mw, mh);
  const gambar = cg.createImageData(mw, mh), d = gambar.data;
  for (let i = 0; i < mw * mh; i++) {
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
    d[i * 4 + 3] = Math.round(255 * kelopak[i] * (bobot ? bobot[i] : 1));
  }
  cg.putImageData(gambar, 0, 0);
  return c;
}

/**
 * Bobot 0..1 per sel mata (mw x mh, mulai sel i0, j0 di kisi wajah selebar MW): seberapa gelap video di sel itu
 * (1 = iris atau pupil; bukan putih mata dan kulit). Titik kelopak bisa meleset saat mata menyipit (tersenyum): kelopak
 * bawahnya sering beberapa piksel di bawah kelopak sebenarnya, dan lensa jadi menempel di kulit; dengan bobot ini lensa
 * hanya ada di iris yang benar-benar tampak. Batasnya diukur dari isi bukaan mata sendiri (persentil terang), jadi ikut
 * terang-gelapnya foto. null kalau kontrasnya terlalu kecil (iris sangat terang atau gambar gelap gulita): pemanggil
 * memakai garis kelopak saja.
 */
function bagianGelap(kelopak, terang, MW, i0, j0, mw, mh) {
  const n = mw * mh, Y = new Float32Array(n), hitung = new Uint16Array(256);
  let isi = 0;
  for (let j = 0; j < mh; j++) {
    for (let i = 0; i < mw; i++) {
      const o = j * mw + i;
      Y[o] = terang[(j0 + j) * MW + i0 + i];
      if (kelopak[o] > 0.5) { hitung[Math.min(255, Math.floor(Y[o] * 256))]++; isi++; }
    }
  }
  if (isi < 12) return null;
  // persentil 8 dan 85 dari histogram terang isi bukaan mata
  const persentil = p => {
    const batas = isi * p;
    for (let k = 0, s = 0; k < 256; k++) if ((s += hitung[k]) > batas) return (k + 0.5) / 256;
    return 1;
  };
  const lo = persentil(0.08), hi = persentil(0.85);
  if (hi - lo < 0.1) return null;
  // gelap penuh di bawah 30% jarak lo..hi, habis di 60%
  const a = lo + 0.3 * (hi - lo), b = lo + 0.6 * (hi - lo);
  for (let i = 0; i < n; i++) Y[i] = jepit((b - Y[i]) / (b - a));
  return Y;
}

/**
 * Seberapa yakin putih mata tampak (0..1): bagian bukaan mata yang tidak gelap dan jauh lebih pucat (kurang jenuh
 * warnanya) dari kulit di sekitar mata. Mata yang hampir terpejam karena tertawa hanya menyisakan bulu mata dan kulit
 * kelopak di celahnya (titik kelopaknya sering masih terbuka lebar), jadi lensanya dihilangkan, bukan jadi tempelan
 * kecil di celah itu. Kulit yang hampir tak berwarna (cahaya redup, gambar hitam putih) tidak bisa dipakai
 * membandingkan: dianggap tampak.
 */
function adaSklera(kelopak, gelap, jenuh, MW, i0, j0, mw, mh) {
  const kulit = new Uint16Array(64);
  let nk = 0;
  for (let j = 0; j < mh; j++) {
    for (let i = 0; i < mw; i++) {
      if (kelopak[j * mw + i] >= 0.05) continue;
      kulit[Math.min(63, Math.floor(jenuh[(j0 + j) * MW + i0 + i] * 64))]++;
      nk++;
    }
  }
  if (nk < 8) return 1;
  let sk = 1;
  for (let k = 0, s = 0; k < 64; k++) if ((s += kulit[k]) > nk / 2) { sk = (k + 0.5) / 64; break; }
  if (sk < 0.12) return 1;
  let isi = 0, putih = 0;
  for (let j = 0; j < mh; j++) {
    for (let i = 0; i < mw; i++) {
      const o = j * mw + i;
      if (kelopak[o] <= 0.5) continue;
      isi++;
      if (gelap[o] < 0.3 && jenuh[(j0 + j) * MW + i0 + i] < 0.6 * sk) putih++;
    }
  }
  return isi ? jepit((putih / isi - 0.02) / 0.05) : 1;
}

/** Bobot diperlebar sedikit: buram kotak jari-jari r sel lalu dikali `kali` (dijepit 0..1). */
function lebarkan(v, w, h, r, kali) {
  const a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let s = 0, c = 0;
      for (let k = Math.max(0, i - r); k <= Math.min(w - 1, i + r); k++) { s += v[j * w + k]; c++; }
      a[j * w + i] = s / c;
    }
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let s = 0, c = 0;
      for (let k = Math.max(0, j - r); k <= Math.min(h - 1, j + r); k++) { s += a[k * w + i]; c++; }
      b[j * w + i] = jepit((s / c) * kali);
    }
  }
  return b;
}

/**
 * Jalur halus lewat titik-titik pts ([x, y]): kurva kuadrat dengan titik sudut sebagai kendali dan titik tengah antar
 * titik sebagai sambungan, jadi garis kelopak (9 titik) melengkung, bukan patah-patah. tutup: jalur melingkar.
 */
function kurva(g, pts, tutup) {
  const n = pts.length, tengah = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (tutup) {
    const awal = tengah(pts[n - 1], pts[0]);
    g.moveTo(awal[0], awal[1]);
    for (let i = 0; i < n; i++) {
      const m = tengah(pts[i], pts[(i + 1) % n]);
      g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    g.closePath();
    return;
  }
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n - 1; i++) {
    const m = tengah(pts[i], pts[i + 1]);
    g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  g.lineTo(pts[n - 1][0], pts[n - 1][1]);
}
