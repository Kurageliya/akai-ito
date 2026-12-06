// Satu renderer untuk pratinjau, file simpan, dan versi 4R:
// renderStrip(ctx, bentuk, template, sesi) menggambar dalam satuan kanvas bentuk
// (600×1800, 1200×1800, ...). Pemanggil cukup mengatur skala ctx untuk ukuran lain.
import { terapkanFilter } from './filter.js';
import { infoKota, jarakKm, teksJarak, jamDi, zonaDi, tanggalDi } from './kota.js';

export const MERAH = '#D63A2B';
const PENGGANTI = '#C9BBAE'; // kotak foto yang belum terisi (gambar kecil di Beranda)
const SKALA_SVG = 3.75;      // tema.html digambar 320 lebar = 4R 1200 lebar

/* ---------- huruf ---------- */

/** Tunggu huruf template siap sebelum menggambar. */
export function siapkanHuruf(template) {
  return Promise.all((template.huruf || []).map(f => document.fonts.load(f).catch(() => [])));
}

/* ---------- isian otomatis ---------- */

/** Ganti {kunci} dengan isinya. {a|b} = pakai a, kalau kosong pakai b. */
export function isi(teks, data) {
  return String(teks ?? '').replace(/\{([^}]+)\}/g, (_, k) => {
    for (const nama of k.split('|')) {
      const v = data[nama.trim()];
      if (v) return v;
    }
    return '';
  }).trim();
}

/** {nama1} {nama2} {kota1} {kota2} {jarak} {jam1} {jam2} {zona1} {zona2} {tanggal} (+ {tanggalAngka} {namaHari}) */
export function isianSesi(sesi) {
  const [a, b] = sesi.orang;
  const k1 = infoKota(a?.kota), k2 = infoKota(b ? b.kota : a?.kota);
  const w = sesi.waktu || new Date();
  const tgl = tanggalDi(w, k1.tz);
  return {
    nama1: (a?.nama || '').trim(), nama2: (b?.nama || '').trim(),
    kota1: (a?.kota || '').trim(), kota2: (b?.kota || '').trim(),
    jarak: b && k1.lat != null && k2.lat != null ? teksJarak(jarakKm(k1, k2)) : '',
    jam1: jamDi(w, k1.tz), jam2: jamDi(w, k2.tz),
    zona1: zonaDi(w, k1), zona2: zonaDi(w, k2),
    tanggal: tgl.panjang, tanggalAngka: tgl.angka, namaHari: tgl.hari,
  };
}

/** Isi bawaan satu teks bebas template; bisa beda untuk mode berdua dan sendiri. */
export function teksBawaan(template, kunci, mode) {
  const v = template.teksBebas?.[kunci];
  return v && typeof v === 'object' ? v[mode] : v;
}

/** Semua isian untuk satu strip: isian sesi + teks bebas template (yang diedit di Hias menang). */
export function dataStrip(template, sesi, mode) {
  const d = isianSesi(sesi);
  for (const k of Object.keys(template.teksBebas || {})) d[k] = isi(sesi.teks?.[k] ?? teksBawaan(template, k, mode), d);
  return d;
}

/* ---------- tata letak ---------- */

const pasang = v => (Array.isArray(v) ? v : [v ?? 0, v ?? 0]);
const perMode = (v, mode) => (v && typeof v === 'object' ? v[mode] : v) || 0;

/**
 * Hitung kotak foto dari kanvas + pinggir template; sisa bawah jadi kaki.
 * 'grid': satu lembar. 'kolom': tiap kolom punya kartu sendiri (tiket, arcade, Y2K).
 * Skala: 'lembar' = kanvas/1200, 'kolom' = lebar satu kolom/600.
 */
export function hitungTata(bentuk, t, mode) {
  const [W, H] = bentuk.kanvas;
  const { kolom, baris, rasio } = bentuk;
  const berdua = !!bentuk.berdua;
  const s = t.skala === 'kolom' ? W / kolom / 600 : W / 1200;
  const [pA, pS] = pasang(t.pinggir).map(v => v * s);
  const [gx, gy] = pasang(t.celah).map(v => v * s);
  const kepalaH = perMode(t.kepala?.tinggi, mode) * s;
  const kakiH = perMode(t.kaki?.tinggi, mode) * s;
  const tata = { W, H, s, panel: [], sel: [], kolomX: [] };

  if (t.susunan === 'kolom') {
    const kw = (W - 2 * pS - (kolom - 1) * gx) / kolom;
    const [kA, kS, kB] = t.kartu.pinggir.map(v => v * s);
    for (let i = 0; i < kolom; i++) {
      const kartu = { x: pS + i * (kw + gx), y: pA, w: kw, h: H - 2 * pA };
      const kepala = { x: kartu.x + kS, y: kartu.y + kA, w: kw - 2 * kS, h: kepalaH };
      const kaki = { x: kepala.x, y: kartu.y + kartu.h - kB - kakiH, w: kepala.w, h: kakiH };
      const atas = kepala.y + kepalaH, ruang = kaki.y - atas;
      let cw = Math.min((t.foto?.lebar ?? Infinity) * s, kepala.w), ch = cw / rasio;
      if (baris * ch + (baris - 1) * gy > ruang) { ch = (ruang - (baris - 1) * gy) / baris; cw = ch * rasio; }
      const x = kartu.x + (kw - cw) / 2;
      const orang = berdua ? i : 0;
      for (let r = 0; r < baris; r++) {
        tata.sel.push({ x, y: atas + r * (ch + gy), w: cw, h: ch, orang, idx: berdua ? r : i * baris + r, baris: r, kolom: i });
      }
      tata.panel.push({ kartu, kepala, kaki, orang, grid: { x, y: atas, w: cw, h: baris * ch + (baris - 1) * gy } });
      tata.kolomX.push({ x, w: cw });
    }
    return tata;
  }

  let cw = (W - 2 * pS - (kolom - 1) * gx) / kolom, ch = cw / rasio;
  const ruang = H - pA - kepalaH - kakiH;
  if (baris * ch + (baris - 1) * gy > ruang) { ch = (ruang - (baris - 1) * gy) / baris; cw = ch * rasio; }
  const gw = kolom * cw + (kolom - 1) * gx, gh = baris * ch + (baris - 1) * gy;
  const x0 = (W - gw) / 2, y0 = pA + kepalaH;
  for (let r = 0; r < baris; r++) {
    for (let c = 0; c < kolom; c++) {
      tata.sel.push({ x: x0 + c * (cw + gx), y: y0 + r * (ch + gy), w: cw, h: ch,
        orang: berdua ? c : 0, idx: berdua ? r : r * kolom + c, baris: r, kolom: c });
    }
  }
  for (let c = 0; c < kolom; c++) tata.kolomX.push({ x: x0 + c * (cw + gx), w: cw });
  tata.panel.push({
    kartu: { x: 0, y: 0, w: W, h: H }, orang: null,
    kepala: { x: pS, y: pA, w: W - 2 * pS, h: kepalaH },
    kaki: { x: pS, y: y0 + gh, w: W - 2 * pS, h: H - y0 - gh },
    grid: { x: x0, y: y0, w: gw, h: gh },
  });
  return tata;
}

/* ---------- gambar ---------- */

export function renderStrip(ctx, bentuk, template, sesi) {
  const t = template;
  const mode = bentuk.berdua ? 'berdua' : 'sendiri';
  const tata = hitungTata(bentuk, t, mode);
  const data = dataStrip(t, sesi, mode);
  const { W, H, s } = tata;
  const filter = sesi.filter || t.foto?.filter || 'asli';
  const miring = t.foto?.miring;
  tata.sel.forEach((sel, i) => { sel.putar = miring ? miring[i % 2] : 0; });

  ctx.save();
  ctx.fillStyle = t.latar.warna;
  ctx.fillRect(0, 0, W, H);
  if (t.latar.pola) POLA[t.latar.pola]?.(ctx, W, H);
  if (t.kartu) tata.panel.forEach(p => gambarKartu(ctx, p.kartu, t, s));
  tata.sel.forEach(sel => gambarSel(ctx, sel, t, s, sesi.orang[sel.orang]?.foto?.[sel.idx], filter));

  for (const l of t.lapisan || []) {
    if (l.mode && l.mode !== mode) continue;
    const gambar = LAPISAN[l.jenis];
    if (!gambar) continue;
    ctx.save();
    if (l.di === 'kanvas') gambar(ctx, l, { tata, data, s, t, daerah: { x: 0, y: 0, w: W, h: H } });
    else if (l.di === 'foto') tata.sel.forEach(sel => gambar(ctx, l, { tata, data, s, t, sel }));
    else tata.panel.forEach((p, i) => gambar(ctx, l, { tata, s, t, panel: p, daerah: p[l.di], data: dataPanel(data, p, i) }));
    ctx.restore();
  }

  if (t.latar.tepi) {
    const lw = 3 * s;
    ctx.strokeStyle = t.latar.tepi;
    ctx.lineWidth = lw;
    ctx.strokeRect(lw / 2, lw / 2, W - lw, H - lw);
  }
  if (bentuk.garisGunting && t.gunting !== false) garisGunting(ctx, tata);
  ctx.restore();
  return tata;
}

/** Isian per kartu (susunan kolom): {nama} {kota} {jam} {zona} {kursi} milik orang di kartu itu. */
function dataPanel(data, panel, i) {
  if (panel.orang == null) return data;
  const n = panel.orang + 1;
  return { ...data, nama: data['nama' + n], kota: data['kota' + n], jam: data['jam' + n], zona: data['zona' + n],
    kursi: String(i + 1).padStart(2, '0') };
}

function lingkaran(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function putarSel(ctx, sel) {
  if (!sel.putar) return;
  const cx = sel.x + sel.w / 2, cy = sel.y + sel.h / 2;
  ctx.translate(cx, cy);
  ctx.rotate(sel.putar * Math.PI / 180);
  ctx.translate(-cx, -cy);
}

/* foto: dipotong pas kotak (cover), difilter per piksel di ukuran piksel tujuan, disimpan sementara */
const SIAP = new WeakMap();

function fotoSiap(foto, pw, ph, filter) {
  let peta = SIAP.get(foto);
  if (!peta) SIAP.set(foto, (peta = new Map()));
  const kunci = `${pw}x${ph}:${filter}`;
  let c = peta.get(kunci);
  if (c) return c;
  if (peta.size > 24) peta.clear();
  c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  const g = c.getContext('2d', { willReadFrequently: filter !== 'asli' });
  const k = Math.max(pw / foto.width, ph / foto.height);
  const sw = pw / k, sh = ph / k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(foto, (foto.width - sw) / 2, (foto.height - sh) / 2, sw, sh, 0, 0, pw, ph);
  if (filter !== 'asli') g.putImageData(terapkanFilter(g.getImageData(0, 0, pw, ph), filter), 0, 0);
  peta.set(kunci, c);
  return c;
}

function gambarSel(ctx, sel, t, s, foto, filter) {
  ctx.save();
  putarSel(ctx, sel);
  let { x, y, w, h } = sel;
  const b = t.foto?.bingkai;
  if (b) {
    ctx.fillStyle = b.warna;
    ctx.fillRect(x, y, w, h);
    const tb = b.tebal * s;
    x += tb; y += tb; w -= 2 * tb; h -= 2 * tb;
  }
  if (foto) {
    const m = ctx.getTransform(), sk = Math.hypot(m.a, m.b);
    ctx.drawImage(fotoSiap(foto, Math.max(1, Math.round(w * sk)), Math.max(1, Math.round(h * sk)), filter), x, y, w, h);
  } else {
    ctx.fillStyle = PENGGANTI;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function gambarKartu(ctx, k, t, s) {
  ctx.fillStyle = t.kartu.warna;
  ctx.fillRect(k.x, k.y, k.w, k.h);
  const g = t.kartu.gerigi;
  if (!g) return;
  ctx.fillStyle = t.latar.warna; // pinggir bergerigi: setengah lingkaran digigit di dua sisi
  for (let y = k.y + g.jarak * s / 2; y < k.y + k.h; y += g.jarak * s) {
    lingkaran(ctx, k.x, y, g.r * s);
    lingkaran(ctx, k.x + k.w, y, g.r * s);
  }
}

/* latar bertekstur */
function acak(benih) {
  return () => {
    benih = (benih + 0x6D2B79F5) | 0;
    let t = Math.imul(benih ^ (benih >>> 15), 1 | benih);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let ubinKraft = null;
function buatUbinKraft() {
  const N = 256, G = 32, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  const r = acak(7);
  const kasar = Array.from({ length: G * G }, r);
  const v = (i, j) => kasar[(j % G) * G + (i % G)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = x / 8, gy = y / 8, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const halus = v(x0, y0) * (1 - fx) * (1 - fy) + v(x0 + 1, y0) * fx * (1 - fy) + v(x0, y0 + 1) * (1 - fx) * fy + v(x0 + 1, y0 + 1) * fx * fy;
      const n = 0.55 * halus + 0.45 * r();
      const i = (y * N + x) * 4;
      img.data[i] = 82; img.data[i + 1] = 51; img.data[i + 2] = 20;
      img.data[i + 3] = Math.round(n * n * 0.42 * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

const POLA = {
  kraft(ctx, W, H) {
    ubinKraft ||= buatUbinKraft();
    ctx.save();
    ctx.fillStyle = ctx.createPattern(ubinKraft, 'repeat');
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
};

/* ---------- benang merah ---------- */

// Simpul dan dua ujung lepas, sama dengan simpul() di docs/mockup (satuan SVG, garis 2).
const simpul = (c, y) => `M${c - 5} ${y} c 0 -7.5 10 -8.5 11.5 -2.5 s -5 6 -10 3.5 M${c - 1} ${y + 2.5} q -2 3.5 -5 5 M${c + 2.5} ${y + 2.5} q 2 3 5 4.5`;

function garisMerah(ctx) {
  ctx.strokeStyle = MERAH;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

/** Benang pendek dengan satu simpul di tengah (cx, cy), selebar `lebar` px; k = px per satuan SVG. */
function gambarIkat(ctx, cx, cy, lebar, k) {
  const w = lebar / k, c = w / 2;
  ctx.save();
  ctx.translate(cx - lebar / 2, cy);
  ctx.scale(k, k);
  garisMerah(ctx);
  ctx.stroke(new Path2D(`M1 0 C ${w * 0.22} 4, ${c - 13} 4, ${c - 5} 0 M${c + 4} 0 C ${c + 13} 4, ${w * 0.78} 4, ${w - 1} 0 ${simpul(c, 0)}`));
  ctx.restore();
}

function garisGunting(ctx, { W, H, s }) {
  const p = 28 * s;
  ctx.save();
  ctx.strokeStyle = 'rgba(42,35,32,.3)';
  ctx.lineWidth = 2 * s;
  ctx.setLineDash([7 * s, 6 * s]);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, p);
  ctx.moveTo(W / 2, H - p); ctx.lineTo(W / 2, H);
  ctx.stroke();
  ctx.restore();
}

/* ---------- teks ---------- */

function aturHuruf(ctx, l, uk) {
  ctx.font = `${l.tebal || 400} ${uk}px "${l.huruf}"`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(l.jarakHuruf || 0) * uk}px`;
}

/** Pecah teks jadi baris yang muat; null kalau tidak muat (huruf perlu dikecilkan). */
function susunBaris(ctx, teks, maks, maksBaris, seimbang) {
  const hasil = [];
  for (const paragraf of teks.split('\n')) {
    if (ctx.measureText(paragraf).width <= maks) { hasil.push(paragraf); continue; }
    let baris = '';
    for (const k of paragraf.split(' ').filter(Boolean)) {
      if (ctx.measureText(k).width > maks) return null;
      const coba = baris ? `${baris} ${k}` : k;
      if (ctx.measureText(coba).width <= maks) baris = coba;
      else { hasil.push(baris); baris = k; }
    }
    if (baris) hasil.push(baris);
  }
  if (hasil.length > maksBaris) return null;
  if (seimbang && hasil.length === 2 && !teks.includes('\n')) {
    const kata = teks.split(' ').filter(Boolean);
    let terbaik = null, lebar = Infinity;
    for (let i = 1; i < kata.length; i++) {
      const a = kata.slice(0, i).join(' '), b = kata.slice(i).join(' ');
      const w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (w <= maks && w < lebar) { lebar = w; terbaik = [a, b]; }
    }
    if (terbaik) return terbaik;
  }
  return hasil;
}

/** Tulis teks di dalam daerah. x: 'kiri'|'tengah'|'kanan'|angka, y: 'tengah'|angka (atas blok). */
function tulis(ctx, l, teks, daerah, s) {
  teks = (teks || '').trim();
  if (!teks) return;
  if (l.besar) teks = teks.toLocaleUpperCase('id-ID');
  const maks = l.maksLebar ? l.maksLebar * s : daerah.w;
  let uk = l.ukuran * s, baris = null;
  for (let i = 0; i < 40 && !baris; i++) {
    aturHuruf(ctx, l, uk);
    baris = susunBaris(ctx, teks, maks, l.maksBaris || 1, l.seimbang);
    if (!baris) uk *= 0.94;
  }
  baris ||= [teks];
  const lh = uk * (l.garis || 1), total = lh * baris.length;
  let atas;
  if (l.y === 'tengah' || l.y == null) atas = daerah.y + (daerah.h - total) / 2;
  else {
    atas = daerah.y + l.y * s;
    if (l.kotakTinggi) atas += (l.kotakTinggi * s - total) / 2;
  }
  let x = daerah.x + daerah.w / 2, rata = 'center';
  if (l.x === 'kiri') { x = daerah.x; rata = 'left'; }
  else if (l.x === 'kanan') { x = daerah.x + daerah.w; rata = 'right'; }
  else if (typeof l.x === 'number') { x = daerah.x + l.x * s; rata = 'left'; }
  ctx.fillStyle = l.warna;
  ctx.textAlign = rata;
  ctx.textBaseline = 'middle';
  baris.forEach((b, i) => ctx.fillText(b, x, atas + lh * (i + 0.5)));
}

/* ---------- lapisan ---------- */

/** Dua nama, kiri rata kanan dan kanan rata kiri, diikat satu simpul tepat di garis tengah. */
function duaNama(ctx, l, { daerah, data, s, tata }) {
  const cx = tata.W / 2, ikatW = l.ikat * s;
  let uk = l.ukuran * s;
  aturHuruf(ctx, l, uk);
  const sela = 0.15 * uk, ruang = cx - daerah.x - ikatW / 2 - sela;
  const lebar = Math.max(ctx.measureText(data.nama1).width, ctx.measureText(data.nama2).width);
  if (lebar > ruang) { uk *= ruang / lebar; aturHuruf(ctx, l, uk); }
  const sub = l.bawah ? isi(l.bawah.isi, data) : '';
  const ukSub = l.bawah ? Math.min(l.bawah.ukuran * s, uk) : 0;
  const jarak = 0.3 * uk;
  const muat = sub && daerah.h >= (uk + jarak + ukSub) * 1.3;
  const total = muat ? uk + jarak + ukSub : uk;
  const y = daerah.y + (daerah.h - total) / 2 + uk / 2;
  ctx.fillStyle = l.warna;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillText(data.nama1, cx - ikatW / 2 - sela, y);
  ctx.textAlign = 'left';
  ctx.fillText(data.nama2, cx + ikatW / 2 + sela, y);
  gambarIkat(ctx, cx, y, ikatW, SKALA_SVG * s);
  if (muat) {
    tulis(ctx, { ...l, ukuran: ukSub / s, x: 'tengah', y: 'tengah' }, sub,
      { x: daerah.x, y: y + uk / 2 + jarak, w: daerah.w, h: ukSub }, s);
  }
}

/** Judul di atas tiap kolom foto (Koran: dua kota), diikat simpul di garis tengah. */
function kepalaKolom(ctx, l, { daerah, data, s, tata }) {
  const kol = tata.kolomX;
  if (kol.length < 2) return;
  const y = daerah.y + l.y * s, uk = l.ukuran * s;
  ctx.fillStyle = l.warna;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const lebar = l.isi.map((v, i) => {
    const tx = isi(v, data).toLocaleUpperCase('id-ID');
    let u = uk;
    aturHuruf(ctx, l, u);
    let w = ctx.measureText(tx).width;
    if (w > kol[i].w) { u *= kol[i].w / w; aturHuruf(ctx, l, u); w = kol[i].w; }
    ctx.fillText(tx, kol[i].x + kol[i].w / 2, y);
    return w;
  });
  const cx = tata.W / 2, sela = 0.5 * uk;
  const kanan1 = kol[0].x + kol[0].w / 2 + lebar[0] / 2, kiri2 = kol[1].x + kol[1].w / 2 - lebar[1] / 2;
  const w = Math.min(l.ikat * s, 2 * (Math.min(cx - kanan1, kiri2 - cx) - sela));
  if (w > 30 * s) gambarIkat(ctx, cx, y, w, SKALA_SVG * s);
}

/** Kolom berita: garis abu berulang, di kaki dan (kalau cukup lebar) di samping foto. */
function kolomTeks(ctx, l, { daerah, s, tata, panel }) {
  const t = l.tebal * s, j = l.jarak * s, sela = l.celah * s;
  const garis = (x, y0, w, y1) => { for (let y = y0; y + t <= y1; y += j) ctx.fillRect(x, y, w, t); };
  ctx.fillStyle = l.warna;
  const y0 = daerah.y + l.atas * s, y1 = tata.H - l.bawah * s;
  const cw = (daerah.w - (l.kolom - 1) * sela) / l.kolom;
  if (y1 - y0 > j) for (let i = 0; i < l.kolom; i++) garis(daerah.x + i * (cw + sela), y0, cw, y1);
  if (l.samping) {
    const g = panel.grid, lebar = g.x - sela - daerah.x;
    if (lebar >= 150 * s) {
      garis(daerah.x, g.y, lebar, g.y + g.h);
      garis(g.x + g.w + sela, g.y, lebar, g.y + g.h);
    }
  }
}

/** Selotip di atas foto yang (baris + kolom) genap; ikut miring bersama fotonya. */
function selotip(ctx, l, { sel, s }) {
  if ((sel.baris + sel.kolom) % 2) return;
  const w = sel.w * l.lebar, h = l.tinggi * s;
  ctx.save();
  putarSel(ctx, sel);
  ctx.translate(sel.x + sel.w * l.kiri + w / 2, sel.y - l.naik * s + h / 2);
  ctx.rotate(l.putar[sel.baris % 2] * Math.PI / 180);
  ctx.fillStyle = l.warna;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function barcode(ctx, l, { daerah, s }) {
  const u = SKALA_SVG * s, w = l.lebar * s, x0 = daerah.x + (daerah.w - w) / 2, y = daerah.y + l.y * s, h = l.tinggi * s;
  ctx.fillStyle = l.warna;
  for (let p = 0; p * u < w; p += 10) {
    for (const [a, b] of [[0, 1], [3, 5], [6, 7]]) {
      const xa = x0 + (p + a) * u, xb = Math.min(x0 + (p + b) * u, x0 + w);
      if (xa < x0 + w) ctx.fillRect(xa, y, xb - xa, h);
    }
  }
}

/** Kotak info tiket: Baris | Kursi | Jam. */
function infoTiket(ctx, l, { daerah, data, s }) {
  const x = daerah.x, y = daerah.y + l.y * s, w = daerah.w, h = l.tinggi * s, lw = SKALA_SVG * s;
  const cw = w / l.isi.length;
  ctx.strokeStyle = l.warna;
  ctx.fillStyle = l.warna;
  ctx.lineWidth = lw;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
  for (let i = 1; i < l.isi.length; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * cw, y);
    ctx.lineTo(x + i * cw, y + h);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  l.isi.forEach(([label, nilai], i) => {
    const cx = x + cw * (i + 0.5);
    ctx.globalAlpha = 0.8;
    aturHuruf(ctx, l.label, l.label.ukuran * s);
    ctx.fillText(label, cx, y + 26 * s);
    ctx.globalAlpha = 1;
    aturHuruf(ctx, l.nilai, l.nilai.ukuran * s);
    ctx.fillText(isi(nilai, data), cx, y + 66 * s);
  });
}

/** Tiket teater berdua: lubang pons di samping barcode tiap tiket, diikat satu benang bersimpul. */
function ikatLubang(ctx, l, { tata, s, t }) {
  const [a, b] = tata.panel;
  if (!b) return;
  const y = a.kaki.y + l.y * s, r = l.r * s, k = SKALA_SVG * s;
  const x0 = a.kartu.x + a.kartu.w - l.dariTepi * s, x1 = b.kartu.x + l.dariTepi * s;
  ctx.fillStyle = t.latar.warna;
  lingkaran(ctx, x0, y, r);
  lingkaran(ctx, x1, y, r);
  const cx = tata.W / 2, ky = y + 6 * k;
  garisMerah(ctx);
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.bezierCurveTo(x0 + 5 * k, y + 5 * k, cx - 11 * k, ky + k, cx - 5 * k, ky);
  ctx.moveTo(cx + 4 * k, ky);
  ctx.bezierCurveTo(cx + 11 * k, ky + k, x1 - 5 * k, y + 5 * k, x1, y);
  ctx.stroke();
  ctx.translate(cx, ky);
  ctx.scale(k, k);
  ctx.lineWidth = 2;
  ctx.stroke(new Path2D(simpul(0, 0)));
}

const LAPISAN = {
  teks: (ctx, l, { daerah, data, s }) => tulis(ctx, l, isi(l.isi, data), daerah, s),
  garis: (ctx, l, { daerah, s }) => { ctx.fillStyle = l.warna; ctx.fillRect(daerah.x, daerah.y + l.y * s, daerah.w, l.tebal * s); },
  'dua-nama': duaNama,
  'kepala-kolom': kepalaKolom,
  'kolom-teks': kolomTeks,
  selotip,
  barcode,
  'info-tiket': infoTiket,
  'ikat-lubang': ikatLubang,
};
