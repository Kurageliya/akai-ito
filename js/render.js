// Satu renderer untuk pratinjau, file simpan, dan versi 4R:
// renderStrip(ctx, bentuk, template, sesi) menggambar dalam satuan kanvas bentuk
// (600×1800, 1200×1800, ...). Pemanggil cukup mengatur skala ctx untuk ukuran lain.
import { BENTUK, posePerOrang } from './bentuk.js';
import { terapkanFilter } from './filter.js';
import { infoKota, jarakKm, teksJarak, jamDi, zonaDi, tanggalDi } from './kota.js';
import { letakElemen, gambarElemen, gayaKolom, kotakTeks, kotakKanvas, gambarUbin } from './elemen.js';

export const MERAH = '#D63A2B';
const PENGGANTI = '#C9BBAE'; // kotak foto yang belum terisi (gambar kecil di Beranda)
const PUCAT = 'rgba(247,241,230,.8)'; // foto yang belum "jadi" (awal animasi layar Hasil)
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

/** {nama1} {nama2} {kota1} {kota2} {jarak} {jam1} {jam2} {zona1} {zona2} {tanggal} (+ {tanggalAngka} {namaHari} {jumlah}) */
export function isianSesi(sesi) {
  const [a, b] = sesi.orang;
  const k1 = infoKota(a?.kota), k2 = infoKota(b ? b.kota : a?.kota);
  const w = sesi.waktu || new Date();
  const tgl = tanggalDi(w, k1.tz);
  const bentuk = BENTUK[sesi.bentuk];
  return {
    nama1: (a?.nama || '').trim(), nama2: (b?.nama || '').trim(),
    kota1: (a?.kota || '').trim(), kota2: (b?.kota || '').trim(),
    jarak: b && k1.lat != null && k2.lat != null ? teksJarak(jarakKm(k1, k2)) : '',
    jam1: jamDi(w, k1.tz), jam2: jamDi(w, k2.tz),
    zona1: zonaDi(w, k1), zona2: zonaDi(w, k2),
    tanggal: tgl.panjang, tanggalAngka: tgl.angka, namaHari: tgl.hari,
    jumlah: bentuk ? String(posePerOrang(bentuk)) : '', // foto per orang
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

/** Template plus penyesuaian untuk bentuk ini (template.khusus[idBentuk]), digabung dangkal. */
export function templateBentuk(template, bentuk) {
  const id = Object.keys(BENTUK).find(k => BENTUK[k] === bentuk);
  const k = id && template.khusus?.[id];
  return k ? { ...template, ...k } : template;
}

/* ---------- tata letak ---------- */

const pasang = v => (Array.isArray(v) ? v : [v ?? 0, v ?? 0]);
const perMode = (v, mode) => (v && typeof v === 'object' ? v[mode] : v) || 0;

/**
 * Hitung kotak foto dari kanvas + pinggir template; sisa bawah jadi kaki.
 * 'grid': satu lembar. 'kolom': tiap kolom punya kartu sendiri (tiket, arcade, Y2K).
 * Skala: 'lembar' = kanvas/1200, 'kolom' = lebar satu kolom/600.
 * pinggir: [atas, samping] atau [atas, samping, bawah] (bawah hanya untuk 'kolom').
 */
export function hitungTata(bentuk, t, mode) {
  const [W, H] = bentuk.kanvas;
  const { kolom, baris, rasio } = bentuk;
  const berdua = !!bentuk.berdua;
  const s = t.skala === 'kolom' ? W / kolom / 600 : W / 1200;
  const pg = pasang(t.pinggir).map(v => v * s);
  const [pA, pS] = pg, pB = pg[2] ?? pA;
  const [gx, gy] = pasang(t.celah).map(v => v * s);
  const kepalaH = perMode(t.kepala?.tinggi, mode) * s;
  const kakiH = perMode(t.kaki?.tinggi, mode) * s;
  const tata = { W, H, s, panel: [], sel: [], kolomX: [] };
  // bingkai [atas, kanan, bawah, kiri] dipasang di luar foto, jadi foto tetap sesuai rasio bentuk
  const bl = Array.isArray(t.foto?.bingkai?.tebal) ? t.foto.bingkai.tebal.map(v => v * s) : null;
  const tinggiSel = w => (bl ? (w - bl[1] - bl[3]) / rasio + bl[0] + bl[2] : w / rasio);
  const lebarSel = h => (bl ? (h - bl[0] - bl[2]) * rasio + bl[1] + bl[3] : h * rasio);

  if (t.susunan === 'kolom') {
    const kw = (W - 2 * pS - (kolom - 1) * gx) / kolom;
    const [kA, kS, kB] = t.kartu.pinggir.map(v => v * s);
    for (let i = 0; i < kolom; i++) {
      const kartu = { x: pS + i * (kw + gx), y: pA, w: kw, h: H - pA - pB };
      const kepala = { x: kartu.x + kS, y: kartu.y + kA, w: kw - 2 * kS, h: kepalaH };
      const kaki = { x: kepala.x, y: kartu.y + kartu.h - kB - kakiH, w: kepala.w, h: kakiH };
      const atas = kepala.y + kepalaH, ruang = kaki.y - atas;
      let cw = Math.min((t.foto?.lebar ?? Infinity) * s, kepala.w), ch = tinggiSel(cw);
      if (baris * ch + (baris - 1) * gy > ruang) { ch = (ruang - (baris - 1) * gy) / baris; cw = lebarSel(ch); }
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

  let cw = (W - 2 * pS - (kolom - 1) * gx) / kolom, ch = tinggiSel(cw);
  const ruang = H - pA - kepalaH - kakiH;
  if (baris * ch + (baris - 1) * gy > ruang) { ch = (ruang - (baris - 1) * gy) / baris; cw = lebarSel(ch); }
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

/**
 * opsi.pucat: foto digambar pucat seperti kertas foto yang belum jadi (layar Hasil). opsi.kecil: gambar elemen versi
 * kecil (strip kecil, lihat SKALA_KECIL di elemen.js).
 */
export function renderStrip(ctx, bentuk, template, sesi, opsi = {}) {
  const t = templateBentuk(template, bentuk);
  const mode = bentuk.berdua ? 'berdua' : 'sendiri';
  const tata = hitungTata(bentuk, t, mode);
  const data = dataStrip(t, sesi, mode);
  const { W, H, s } = tata;
  const filter = sesi.filter || t.foto?.filter || 'asli';
  const miring = t.foto?.miring;
  tata.sel.forEach((sel, i) => { sel.i = i; sel.putar = miring ? miring[i % miring.length] : 0; });
  if (t.foto?.miringAcak) { // tiap foto miring acak ± miringAcak derajat, dari benih sesi
    const r = acak(benihDari(`${sesi.benih >>> 0}/${t.id}/miring`));
    tata.sel.forEach(sel => { sel.putar = (2 * r() - 1) * t.foto.miringAcak; });
  }
  const lapisan = (t.lapisan || []).filter(l => !l.mode || l.mode === mode);
  const isiLapisan = { tata, data, s, t, mode };

  ctx.save();
  if (t.gayaKolom) latarKolom(ctx, t, tata, bentuk, sesi.benih, opsi.kecil);
  else {
    ctx.fillStyle = t.latar.warna;
    ctx.fillRect(0, 0, W, H);
    if (t.latar.pola) POLA[t.latar.pola]?.(ctx, W, H, s, t.latar, sesi.benih, opsi.kecil);
  }
  if (t.kartu) tata.panel.forEach(p => gambarKartu(ctx, p.kartu, t, s));
  // lapisan "belakang" digambar di bawah foto (mesin arcade, jendela, karcis), sisanya di atas
  gambarLapisan(ctx, lapisan.filter(l => l.belakang), isiLapisan);
  // elemen (elemen.js): 'bawah' di bawah foto, 'atas' di atas foto tapi di bawah semua tulisan
  if (t.elemen) {
    const biasa = lapisan.filter(l => l.di !== 'elemen'), menempel = lapisan.filter(l => l.di === 'elemen');
    tata.elemen = letakElemen(t, tata, bentuk, zonaTulisan(biasa, isiLapisan),
      el => zonaTulisan(menempel.filter(l => l.elemen === el.dasar), { ...isiLapisan, elemen: [el] }), opsi.kecil);
    gambarElemen(ctx, tata.elemen.letak, 'bawah');
  }
  tata.sel.forEach(sel => gambarSel(ctx, sel, t, s, sesi.orang[sel.orang]?.foto?.[sel.idx], filter, opsi.pucat, sesi.benih));
  if (tata.elemen) gambarElemen(ctx, tata.elemen.letak, 'atas');
  gambarLapisan(ctx, lapisan.filter(l => !l.belakang), isiLapisan);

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

function gambarLapisan(ctx, daftar, { tata, data, s, t, mode }) {
  const { W, H } = tata;
  for (const l of daftar) {
    const gambar = LAPISAN[l.jenis];
    if (!gambar) continue;
    ctx.save();
    if (l.di === 'kanvas') gambar(ctx, l, { tata, data, s, t, mode, daerah: { x: 0, y: 0, w: W, h: H } });
    else if (l.di === 'foto') tata.sel.forEach(sel => gambar(ctx, warnaiKolom(l, t, sel.orang), { tata, data, s, t, mode, sel }));
    else if (l.di === 'elemen') { // di dalam elemen bernama l.elemen (balon awan Coretan), ikut miring bersama gambarnya
      for (const el of tata.elemen?.letak || []) {
        if (el.dasar !== l.elemen) continue;
        ctx.save();
        ctx.translate(el.x, el.y);
        if (el.putar) ctx.rotate(el.putar * Math.PI / 180);
        gambar(ctx, warnaiKolom(l, t, el.kolom), { tata, s, t, mode, daerah: kotakTeks(el),
          data: el.kolom == null ? data : dataPanel(data, { orang: el.kolom }, el.kolom) });
        ctx.restore();
      }
    } else {
      tata.panel.forEach((p, i) => gambar(ctx, warnaiKolom(l, t, p.orang), { tata, s, t, mode, panel: p, ke: i, daerah: p[l.di], data: dataPanel(data, p, i) }));
    }
    ctx.restore();
  }
}

/** Warna tulisan di kolom k: gayaKolom[k].warna memetakan warna asli ke warna di kolom itu (Coretan: kolom papan kapur). */
const warnaKolom = (t, k, w) => (k == null ? w : gayaKolom(t, k).warna?.[w] ?? w);

/** Lapisan dengan warna kolom k (warna, alas, dan warna tiap baris tumpukan). Tanpa peta warna: lapisan itu sendiri. */
function warnaiKolom(l, t, k) {
  if (k == null || !gayaKolom(t, k).warna) return l;
  const w = v => warnaKolom(t, k, v);
  return { ...l, warna: w(l.warna), alas: w(l.alas), ...(l.baris && { baris: l.baris.map(b => ({ ...b, warna: w(b.warna) })) }) };
}

/** Isian per kartu: {ke} (1, 2, ...); susunan kolom juga {nama} {kota} {jam} {zona} {kursi} milik orang di kartu itu. */
function dataPanel(data, panel, i) {
  const ke = String(i + 1);
  if (panel.orang == null) return { ...data, ke };
  const n = panel.orang + 1;
  return { ...data, ke, nama: data['nama' + n], kota: data['kota' + n], jam: data['jam' + n], zona: data['zona' + n],
    kursi: String(i + 1).padStart(2, '0') };
}

function lingkaran(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Jalur persegi bersudut bulat; r angka atau [kiri-atas, kanan-atas, kanan-bawah, kiri-bawah]. */
function jalurBulat(ctx, x, y, w, h, r) {
  const [a, b, c, d] = (Array.isArray(r) ? r : [r, r, r, r]).map(v => Math.min(v, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + a, y);
  ctx.arcTo(x + w, y, x + w, y + h, b);
  ctx.arcTo(x + w, y + h, x, y + h, c);
  ctx.arcTo(x, y + h, x, y, d);
  ctx.arcTo(x, y, x + w, y, a);
  ctx.closePath();
}

/** Pinggir timbul atau cekung ala jendela komputer jadul: atas-kiri satu warna, bawah-kanan warna lain. */
function bevel(ctx, x, y, w, h, t, atasKiri, bawahKanan) {
  ctx.fillStyle = atasKiri;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - t, y + t); ctx.lineTo(x + t, y + t);
  ctx.lineTo(x + t, y + h - t); ctx.lineTo(x, y + h); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = bawahKanan;
  ctx.beginPath();
  ctx.moveTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x + t, y + h - t);
  ctx.lineTo(x + w - t, y + h - t); ctx.lineTo(x + w - t, y + t); ctx.closePath();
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

// Jendela foto bentuk awan (Awan), dari tema.html: lingkaran dalam kotak 100×75, direntang ke kotak foto.
const AWAN = [[24, 38, 20], [45, 25, 21], [68, 28, 19], [84, 44, 15], [66, 56, 17], [40, 56, 17], [16, 53, 13]];
function jalurAwan(x, y, w, h) {
  const p = new Path2D(), sx = w / 100, sy = h / 75;
  for (const [cx, cy, r] of AWAN) {
    p.moveTo(x + (cx + r) * sx, y + cy * sy);
    p.ellipse(x + cx * sx, y + cy * sy, r * sx, r * sy, 0, 0, Math.PI * 2);
  }
  p.rect(x + 16 * sx, y + 32 * sy, 70 * sx, 30 * sy);
  return p;
}

function gambarSel(ctx, sel, t, s, foto, filter, pucat, benih) {
  if (t.foto?.bingkai?.gaya === 'coret') { selCoret(ctx, sel, t, s, foto, filter, pucat, benih); return; }
  ctx.save();
  putarSel(ctx, sel);
  let { x, y, w, h } = sel;
  const b = t.foto?.bingkai, awan = t.foto?.bentuk === 'awan';
  if (b) {
    const tb = Array.isArray(b.tebal) ? b.tebal.map(v => v * s) : Array(4).fill(b.tebal * s);
    if (b.bayang) { ctx.fillStyle = b.bayang.warna; ctx.fillRect(x, y + b.bayang.y * s, w, h); }
    if (b.gaya === 'cekung') bevel(ctx, x, y, w, h, tb[0], b.gelap, b.terang);
    else if (b.warna) {
      ctx.fillStyle = b.warna;
      if (awan) ctx.fill(jalurAwan(x, y, w, h)); else ctx.fillRect(x, y, w, h);
    }
    x += tb[3]; y += tb[0]; w -= tb[1] + tb[3]; h -= tb[0] + tb[2];
  }
  if (awan) ctx.clip(jalurAwan(x, y, w, h));
  isiFoto(ctx, x, y, w, h, foto, filter, pucat);
  ctx.restore();
}

/** Foto (atau kotak pengganti) di kotak x, y, w, h, lalu lapisan pucat kalau perlu. */
function isiFoto(ctx, x, y, w, h, foto, filter, pucat) {
  if (foto) {
    const m = ctx.getTransform(), sk = Math.hypot(m.a, m.b);
    ctx.drawImage(fotoSiap(foto, Math.max(1, Math.round(w * sk)), Math.max(1, Math.round(h * sk)), filter), x, y, w, h);
  } else {
    ctx.fillStyle = PENGGANTI;
    ctx.fillRect(x, y, w, h);
  }
  if (pucat) {
    ctx.fillStyle = PUCAT;
    ctx.fillRect(x, y, w, h);
  }
}

/**
 * Bingkai coretan tangan (Coretan): garis tinta bergelombang selebar lebarGaris di pinggir luar kotak foto, alas
 * (kertas putih) di antara garis dan foto. Tanpa alas, garisnya menempel ke foto. kapur: garis digores tiga kali
 * tipis-tipis seperti kapur. Warna dan alas bisa beda per kolom (gayaKolom[k].bingkai); goyangnya dari benih sesi.
 */
function selCoret(ctx, sel, t, s, foto, filter, pucat, benih) {
  const b = { ...t.foto.bingkai, ...gayaKolom(t, sel.orang).bingkai };
  const tb = (Array.isArray(b.tebal) ? b.tebal : Array(4).fill(b.tebal)).map(v => v * s), lg = b.lebarGaris * s;
  const { x, y, w, h } = sel;
  const fx = x + tb[3], fy = y + tb[0], fw = w - tb[1] - tb[3], fh = h - tb[0] - tb[2];
  const garis = b.alas ? { x: x + lg / 2, y: y + lg / 2, w: w - lg, h: h - lg } : { x: fx - lg / 2, y: fy - lg / 2, w: fw + lg, h: fh + lg };
  const r = acak(benihDari(`${benih >>> 0}/${t.id}/bingkai/${sel.i}`));
  ctx.save();
  putarSel(ctx, sel);
  if (b.alas) {
    ctx.fillStyle = b.alas;
    ctx.fillRect(garis.x, garis.y, garis.w, garis.h);
  }
  isiFoto(ctx, fx, fy, fw, fh, foto, filter, pucat);
  ctx.strokeStyle = b.garis;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (b.kapur) { // tiga goresan dengan goyang sendiri-sendiri: tebal, sedang, tipis
    for (const [tebal, alfa] of [[0.62, 0.9], [0.45, 0.75], [0.3, 0.6]]) {
      ctx.globalAlpha = alfa;
      ctx.lineWidth = lg * tebal;
      ctx.stroke(jalurCoret(garis, r, s, 1.3));
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.lineWidth = lg;
    ctx.stroke(jalurCoret(garis, r, s, 1.1));
  }
  ctx.restore();
}

/** Persegi coretan tangan: empat garis sendiri-sendiri yang sedikit bergelombang dan kelewatan di sudutnya. */
function jalurCoret({ x, y, w, h }, r, s, goyang) {
  const p = new Path2D();
  for (const [x0, y0, x1, y1] of [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]]) {
    const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    const lebih0 = (1 + 4 * r()) * s, lebih1 = (1 + 4 * r()) * s; // kelewatan di dua ujung
    const a0 = (2 * r() - 1) * goyang * s, a1 = (2 * r() - 1) * goyang * s; // ujung bergeser tegak lurus garis
    const gel = (0.5 + r()) * goyang * s, fase = r() * 2 * Math.PI, putaran = 1 + 2 * r();
    const n = Math.max(3, Math.round(len / (24 * s))), titik = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, d = -lebih0 + f * (len + lebih0 + lebih1);
      const o = a0 + (a1 - a0) * f + gel * Math.sin(fase + f * putaran * Math.PI) + (r() - 0.5) * 0.5 * s;
      titik.push([x0 + ux * d - uy * o, y0 + uy * d + ux * o]);
    }
    p.moveTo(...titik[0]);
    for (let i = 1; i < titik.length - 1; i++) {
      const [ax, ay] = titik[i], [bx, by] = titik[i + 1];
      p.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
    }
    p.lineTo(...titik[titik.length - 1]);
  }
  return p;
}

function gambarKartu(ctx, k, t, s) {
  const kt = t.kartu;
  if (!kt.warna) return; // kartunya digambar lapisan sendiri (mesin arcade, jendela)
  if (kt.garis) { // garis tipis di sekeliling kartu
    const g = SKALA_SVG * s;
    ctx.fillStyle = kt.garis;
    ctx.fillRect(k.x - g, k.y - g, k.w + 2 * g, k.h + 2 * g);
  }
  ctx.fillStyle = kt.warna;
  ctx.fillRect(k.x, k.y, k.w, k.h);
  const g = kt.gerigi;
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

// sesi.benih: angka acak satu sesi, tetap waktu template diganti (beda HP: dari kode ruang). Pola acak template
// (petak grid-coret, miring foto, goyang bingkai coret) diturunkan darinya, jadi Hias, PNG, dan 4R sama.

/** Benih untuk sesi baru. */
export const benihBaru = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Benih dari teks (FNV-1a 32 bit): kode ruang beda HP, atau benih sesi + nama bagian. */
export function benihDari(teks) {
  let h = 0x811C9DC5;
  for (const c of String(teks)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Ubin serat kertas/kain: bintik halus satu warna dengan alfa acak. */
function buatUbin([r0, g0, b0], kuat, benih) {
  const N = 256, G = 32, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  const r = acak(benih);
  const kasar = Array.from({ length: G * G }, r);
  const v = (i, j) => kasar[(j % G) * G + (i % G)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = x / 8, gy = y / 8, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const halus = v(x0, y0) * (1 - fx) * (1 - fy) + v(x0 + 1, y0) * fx * (1 - fy) + v(x0, y0 + 1) * (1 - fx) * fy + v(x0 + 1, y0 + 1) * fx * fy;
      const n = 0.55 * halus + 0.45 * r();
      const i = (y * N + x) * 4;
      img.data[i] = r0; img.data[i + 1] = g0; img.data[i + 2] = b0;
      img.data[i + 3] = Math.round(n * n * kuat * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

const UBIN = {};
function isiUbin(ctx, W, H, nama, warna, kuat, benih) {
  UBIN[nama] ||= buatUbin(warna, kuat, benih);
  ctx.save();
  ctx.fillStyle = ctx.createPattern(UBIN[nama], 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// Hati 7×6 piksel (latar Y2K, skor Gim).
const HATI_PIKSEL = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function jalurHatiPiksel(ctx, x, y, p) {
  HATI_PIKSEL.forEach((b, j) => [...b].forEach((c, i) => { if (c === 'X') ctx.rect(x + i * p, y + j * p, p, p); }));
}

const POLA = {
  kraft: (ctx, W, H) => isiUbin(ctx, W, H, 'kraft', [82, 51, 20], 0.42, 7),
  marun: (ctx, W, H) => isiUbin(ctx, W, H, 'marun', [31, 5, 10], 0.6, 11),
  /** bintik berselang (Renda): baris tiap setengah jarak, baris ganjil bergeser setengah jarak */
  polkadot(ctx, W, H, s, l) {
    const j = l.jarak * s, r = l.r * s;
    ctx.fillStyle = l.bintik;
    ctx.beginPath();
    for (let y = 0, b = 0; y < H + j; y += j / 2, b++) {
      for (let x = b % 2 ? j / 2 : 0; x < W + j; x += j) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
    }
    ctx.fill();
  },
  /** hati piksel putih berulang (Jendela Y2K) */
  'hati-piksel'(ctx, W, H, s, l) {
    const u = l.ubin * s;
    ctx.fillStyle = l.hati;
    ctx.beginPath();
    for (let y = 0; y < H; y += u) for (let x = 0; x < W; x += u) jalurHatiPiksel(ctx, x + l.geser * s, y + l.geser * s, l.piksel * s);
    ctx.fill();
  },
  /**
   * Kertas berpetak coretan tangan (Coretan): petak selebar l.kotak, garisnya sedikit bergoyang; sebagian petak
   * (peluang l.peluang) diisi salah satu warna l.isi. Pilihan petak dan goyangnya dari benih sesi.
   */
  'grid-coret'(ctx, W, H, s, l, benih) {
    const q = l.kotak * s, nx = Math.ceil(W / q), ny = Math.ceil(H / q), r = acak(benihDari(`${benih >>> 0}/petak`));
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        if (r() >= l.peluang) continue;
        ctx.fillStyle = l.isi[Math.floor(r() * l.isi.length)];
        ctx.fillRect(i * q, j * q, q, q);
      }
    }
    const goyang = 0.9 * s, langkah = q / 2;
    const garis = (n, panjang, titik) => {
      for (let i = 1; i <= n; i++) {
        const fase = r() * 2 * Math.PI, gel = (0.4 + 0.6 * r()) * goyang;
        for (let d = 0; d <= panjang + langkah; d += langkah) {
          const [x, y] = titik(i * q + gel * Math.sin(fase + d / (3 * q)) + (r() - 0.5) * 0.5 * goyang, d);
          if (d) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
      }
    };
    ctx.strokeStyle = l.garis;
    ctx.lineWidth = l.tebal * s;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    garis(nx, H, (a, d) => [a, d]);
    garis(ny, W, (a, d) => [d, a]);
    ctx.stroke();
  },
  /** papan tulis hitam dengan debu kapur halus (Coretan, kolom kanan) */
  'papan-kapur': (ctx, W, H) => isiUbin(ctx, W, H, 'kapur', [236, 232, 222], 0.16, 17),
  /**
   * ubin gambar l.gambar (dimuat elemen.js; strip kecil: l.gambarKecil kalau ada) selebar l.ubin; selagi belum ada atau
   * gagal dimuat: pola l.cadangan
   */
  tekstur(ctx, W, H, s, l, benih, kecil) {
    const img = gambarUbin(l, kecil);
    if (!img) { POLA[l.cadangan]?.(ctx, W, H, s, l, benih); return; }
    const k = (l.ubin * s) / img.naturalWidth, pola = ctx.createPattern(img, 'repeat');
    pola.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
    ctx.fillStyle = pola;
    ctx.fillRect(0, 0, W, H);
  },
};

/** Latar per kolom (gayaKolom): strip berdua dibelah dua di tengah, tiap kolom latarnya sendiri; strip sendiri = kiri. */
function latarKolom(ctx, t, { W, H, s }, bentuk, benih, kecil) {
  const n = bentuk.berdua ? 2 : 1, w = W / n;
  ctx.fillStyle = (gayaKolom(t, 0).latar || t.latar).warna; // satu warna dulu, supaya belahannya tidak tembus waktu diperkecil
  ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < n; k++) {
    const l = gayaKolom(t, k).latar || t.latar;
    ctx.save();
    ctx.beginPath();
    ctx.rect(k * w, 0, w, H);
    ctx.clip();
    ctx.translate(k * w, 0);
    ctx.fillStyle = l.warna;
    ctx.fillRect(0, 0, w, H);
    if (l.pola) POLA[l.pola]?.(ctx, w, H, s, l, benih, kecil);
    ctx.restore();
  }
}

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
  ctx.globalAlpha = 1;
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

// Simbol yang tidak ada di subset latin huruf template; digambar sendiri, kira-kira selebar satu angka.
const SIMBOL = /([▸♥□])/;
// hati piksel lebih lebar dari satu angka, jadi diberi ruang sendiri supaya tiga hati tidak menempel
const lebarSimbol = (ctx, c) => Math.max(ctx.measureText('0').width, c === '♥' ? 0.62 * ukuranHuruf(ctx) : 0);
const ukuranHuruf = ctx => Number(/([\d.]+)px/.exec(ctx.font)?.[1] || 16);

function lebarTeks(ctx, teks) {
  if (!SIMBOL.test(teks)) return ctx.measureText(teks).width;
  return teks.split(SIMBOL).reduce((w, b) => w + (!b ? 0 : SIMBOL.test(b) ? lebarSimbol(ctx, b) : ctx.measureText(b).width), 0);
}

/** fillText yang juga menggambar ▸ ♥ □ (textBaseline 'middle'). */
function isiTeks(ctx, teks, x, y) {
  if (!SIMBOL.test(teks)) { ctx.fillText(teks, x, y); return; }
  const w = lebarTeks(ctx, teks), rata = ctx.textAlign;
  let kx = rata === 'center' ? x - w / 2 : rata === 'right' || rata === 'end' ? x - w : x;
  const uk = ukuranHuruf(ctx);
  ctx.save();
  ctx.textAlign = 'left';
  for (const b of teks.split(SIMBOL)) {
    if (!b) continue;
    if (SIMBOL.test(b)) { const sw = lebarSimbol(ctx, b); gambarSimbol(ctx, b, kx + sw / 2, y, uk); kx += sw; } else { ctx.fillText(b, kx, y); kx += ctx.measureText(b).width; }
  }
  ctx.restore();
}

function gambarSimbol(ctx, c, cx, cy, uk) {
  if (c === '▸') {
    const h = uk * 0.34, w = h * 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, cy - h / 2); ctx.lineTo(cx + w / 2, cy); ctx.lineTo(cx - w / 2, cy + h / 2);
    ctx.closePath();
    ctx.fill();
  } else if (c === '♥') {
    const p = uk * 0.075;
    ctx.beginPath();
    jalurHatiPiksel(ctx, cx - 3.5 * p, cy - 3.2 * p, p);
    ctx.fill();
  } else if (c === '□') {
    const w = uk * 0.36;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = uk * 0.07;
    ctx.strokeRect(cx - w / 2, cy - w / 2, w, w);
    ctx.restore();
  }
}

/** Pecah teks jadi baris yang muat; null kalau tidak muat (huruf perlu dikecilkan). */
function susunBaris(ctx, teks, maks, maksBaris, seimbang) {
  const hasil = [];
  for (const paragraf of teks.split('\n')) {
    if (lebarTeks(ctx, paragraf) <= maks) { hasil.push(paragraf); continue; }
    let baris = '';
    for (const k of paragraf.split(' ').filter(Boolean)) {
      if (lebarTeks(ctx, k) > maks) return null;
      const coba = baris ? `${baris} ${k}` : k;
      if (lebarTeks(ctx, coba) <= maks) baris = coba;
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
      const w = Math.max(lebarTeks(ctx, a), lebarTeks(ctx, b));
      if (w <= maks && w < lebar) { lebar = w; terbaik = [a, b]; }
    }
    if (terbaik) return terbaik;
  }
  return hasil;
}

/** Tulis teks di dalam daerah. x: 'kiri'|'tengah'|'kanan'|angka, y: 'tengah'|angka (atas blok). */
function tulis(ctx, l, teks, daerah, s) {
  const t = susunTulis(ctx, l, teks, daerah, s);
  if (!t) return;
  ctx.fillStyle = l.warna;
  ctx.textAlign = t.rata;
  ctx.textBaseline = 'middle';
  t.baris.forEach((b, i) => isiTeks(ctx, b, t.x, t.atas + t.lh * (i + 0.5)));
}

/** Letak teks tulis(): baris, ukuran huruf (sudah diatur di ctx), tinggi baris, atas blok, x, dan rata; null kalau kosong. */
function susunTulis(ctx, l, teks, daerah, s) {
  teks = (teks || '').trim();
  if (!teks) return null;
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
  return { baris, uk, lh, atas, x, rata };
}

/**
 * Tumpukan baris: { isi, huruf, ukuran, warna, garis, maksBaris, alfa, jarak } atau
 * { nama: true, ikat, ... } = dua nama diikat satu simpul. Baris dengan `mode` lain dilewati.
 * Huruf tiap baris dikecilkan sampai muat selebar `maks`.
 */
function ukurTumpuk(ctx, daftar, data, s, maks, mode) {
  const baris = [];
  for (const b of daftar) {
    if (b.mode && b.mode !== mode) continue;
    let uk = b.ukuran * s;
    if (b.nama) {
      const besar = v => (b.besar ? v.toLocaleUpperCase('id-ID') : v);
      const n1 = besar(data.nama1), n2 = besar(data.nama2), ikatW = b.ikat * s;
      let kiri = 0, kanan = 0, sela = 0;
      for (let i = 0; i < 40; i++) {
        aturHuruf(ctx, b, uk);
        sela = (b.sela ?? 0.15) * uk;
        kiri = ctx.measureText(n1).width + sela + ikatW / 2;
        kanan = ctx.measureText(n2).width + sela + ikatW / 2;
        if ((b.rata === 'kiri' ? kiri + kanan : 2 * Math.max(kiri, kanan)) <= maks) break;
        uk *= 0.94;
      }
      baris.push({ b, uk, nama: [n1, n2], ikatW, sela, kiri, kanan,
        w: b.rata === 'kiri' ? kiri + kanan : 2 * Math.max(kiri, kanan), h: uk * (b.garis || 1) });
    } else {
      const teks = isi(b.isi, data);
      if (!teks) continue;
      let susun = null;
      for (let i = 0; i < 40 && !susun; i++) {
        aturHuruf(ctx, b, uk);
        susun = susunBaris(ctx, b.besar ? teks.toLocaleUpperCase('id-ID') : teks, maks, b.maksBaris || 1);
        if (!susun) uk *= 0.94;
      }
      susun ||= [teks];
      aturHuruf(ctx, b, uk);
      baris.push({ b, uk, teks: susun, w: Math.max(...susun.map(t => lebarTeks(ctx, t))), h: uk * (b.garis || 1) * susun.length });
    }
  }
  const h = baris.reduce((a, r, i) => a + r.h + (i ? (r.b.jarak || 0) * s : 0), 0);
  return { baris, h, w: Math.max(0, ...baris.map(r => r.w)) };
}

/** Gambar tumpukan dari ukurTumpuk; rata 'tengah' di cx (simpul tepat di cx) atau 'kiri' mulai dari cx. */
function gambarTumpuk(ctx, info, cx, atas, s, rata = 'tengah') {
  let y = atas;
  info.baris.forEach((r, i) => {
    if (i) y += (r.b.jarak || 0) * s;
    aturHuruf(ctx, r.b, r.uk);
    ctx.fillStyle = r.b.warna;
    ctx.globalAlpha = r.b.alfa ?? 1;
    ctx.textBaseline = 'middle';
    if (r.nama) {
      const ty = y + r.h / 2 + (r.b.geserIkat || 0) * r.uk;
      const kx = rata === 'kiri' ? cx + r.kiri : cx;
      ctx.textAlign = 'right';
      ctx.fillText(r.nama[0], kx - r.ikatW / 2 - r.sela, y + r.h / 2);
      ctx.textAlign = 'left';
      ctx.fillText(r.nama[1], kx + r.ikatW / 2 + r.sela, y + r.h / 2);
      gambarIkat(ctx, kx, ty, r.ikatW, SKALA_SVG * s);
    } else {
      const lh = r.uk * (r.b.garis || 1);
      ctx.textAlign = rata === 'kiri' ? 'left' : 'center';
      r.teks.forEach((t, j) => isiTeks(ctx, t, cx, y + lh * (j + 0.5)));
    }
    y += r.h;
  });
  ctx.globalAlpha = 1;
}

/** Titik di dalam daerah: x (dari kiri) | dariKanan | x: 'tengah', y (dari atas) | dariBawah. */
function titik(l, d, s) {
  const x = l.dariKanan != null ? d.x + d.w - l.dariKanan * s : l.x === 'tengah' ? d.x + d.w / 2 : d.x + (l.x || 0) * s;
  const y = l.dariBawah != null ? d.y + d.h - l.dariBawah * s : d.y + (l.y || 0) * s;
  return [x, y];
}

/* ---------- lapisan ---------- */

/** Dua nama, kiri rata kanan dan kanan rata kiri, diikat satu simpul tepat di garis tengah. */
function duaNama(ctx, l, isiLapisan) {
  const { n1, n2, y, cx, ikatW, sela, bawah } = susunDuaNama(ctx, l, isiLapisan), { s } = isiLapisan;
  ctx.fillStyle = l.warna;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillText(n1, cx - ikatW / 2 - sela, y);
  ctx.textAlign = 'left';
  ctx.fillText(n2, cx + ikatW / 2 + sela, y);
  gambarIkat(ctx, cx, y, ikatW, SKALA_SVG * s);
  if (bawah) tulis(ctx, bawah.l, bawah.teks, bawah.daerah, s);
}

/** Letak duaNama(): dua nama (huruf sudah diatur di ctx), garis tengahnya, simpul, dan baris bawah kalau muat. */
function susunDuaNama(ctx, l, { daerah, data, s, tata }) {
  const cx = tata.W / 2, ikatW = l.ikat * s;
  let uk = l.ukuran * s;
  aturHuruf(ctx, l, uk);
  const n1 = l.besar ? data.nama1.toLocaleUpperCase('id-ID') : data.nama1;
  const n2 = l.besar ? data.nama2.toLocaleUpperCase('id-ID') : data.nama2;
  const sela = 0.15 * uk, ruang = cx - daerah.x - ikatW / 2 - sela;
  const lebar = Math.max(ctx.measureText(n1).width, ctx.measureText(n2).width);
  if (lebar > ruang) { uk *= ruang / lebar; aturHuruf(ctx, l, uk); }
  const sub = l.bawah ? isi(l.bawah.isi, data) : '';
  const ukSub = l.bawah ? Math.min(l.bawah.ukuran * s, uk) : 0;
  const jarak = 0.3 * uk;
  const muat = sub && daerah.h >= (uk + jarak + ukSub) * 1.3;
  const total = muat ? uk + jarak + ukSub : uk;
  const y = daerah.y + (daerah.h - total) / 2 + uk / 2;
  const bawah = muat ? { teks: sub, l: { ...l, besar: false, ...l.bawah, ukuran: ukSub / s, x: 'tengah', y: 'tengah' },
    daerah: { x: daerah.x, y: y + uk / 2 + jarak, w: daerah.w, h: ukSub } } : null;
  return { n1, n2, uk, y, cx, ikatW, sela, bawah };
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

/**
 * Teks di tiap kartu (susunan kolom), sejajar tengah fotonya: nama di bawah strip (Kamera instan, Klise 8 foto)
 * atau di papan nama (Arcade). Berdua: dua teksnya diikat satu simpul tepat di garis tengah, melintasi celah.
 */
function namaKolom(ctx, l, { tata, data, s, t, mode }) {
  const ujung = [];
  let y = 0;
  tata.panel.forEach((p, i) => {
    let tx = isi(l.isi, dataPanel(data, p, i));
    if (l.besar) tx = tx.toLocaleUpperCase('id-ID');
    const d = p[l.dari || 'kaki'];
    y = d.y + (l.y != null ? l.y * s : d.h / 2);
    const cx = p.grid.x + p.grid.w / 2;
    let uk = l.ukuran * s;
    aturHuruf(ctx, l, uk);
    let w = lebarTeks(ctx, tx);
    const maks = p.kartu.w * (l.maksLebar || 0.9);
    if (w > maks) { uk *= maks / w; aturHuruf(ctx, l, uk); w = maks; }
    ctx.fillStyle = warnaKolom(t, p.orang, l.warna);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    isiTeks(ctx, tx, cx, y);
    ujung.push([cx - w / 2, cx + w / 2]);
  });
  if (mode !== 'berdua' || ujung.length < 2) return;
  const cx = tata.W / 2, sela = (l.sela ?? 0.3) * l.ukuran * s;
  const w = Math.min(l.ikat * s, 2 * (Math.min(cx - ujung[0][1], ujung[1][0] - cx) - sela));
  if (w > 30 * s) gambarIkat(ctx, cx, y + (l.geserIkat || 0) * s, w, SKALA_SVG * s);
}

/** Tumpukan teks di daerah: di tengah, mulai dari y, atau menempel bawah (dariBawah). */
function tumpuk(ctx, l, isiLapisan) {
  const { info, cx, atas } = susunTumpuk(ctx, l, isiLapisan);
  gambarTumpuk(ctx, info, cx, atas, isiLapisan.s);
}

/** Ukuran dan letak lapisan tumpuk: { info (ukurTumpuk), cx, atas }. */
function susunTumpuk(ctx, l, { daerah, data, s, mode }) {
  const maks = l.maksLebar ? Math.min(l.maksLebar * s, daerah.w) : daerah.w;
  const info = ukurTumpuk(ctx, l.baris, data, s, maks, mode);
  const atas = l.dariBawah != null ? daerah.y + daerah.h - l.dariBawah * s - info.h
    : l.y != null ? daerah.y + l.y * s : daerah.y + (daerah.h - info.h) / 2;
  return { info, cx: daerah.x + daerah.w / 2, atas };
}

/** Label bulat (Renda): kertas lonjong selebar isinya, di tengah daerah. */
function labelBulat(ctx, l, { daerah, data, s, mode }) {
  const [pa, ps, pb] = l.pad.map(v => v * s);
  const info = ukurTumpuk(ctx, l.baris, data, s, Math.min(l.maksLebar * s, daerah.w) - 2 * ps, mode);
  if (!info.baris.length) return;
  const w = info.w + 2 * ps, h = info.h + pa + pb;
  const cx = daerah.x + daerah.w / 2, atas = daerah.y + (daerah.h - h) / 2;
  ctx.fillStyle = l.warna;
  jalurBulat(ctx, cx - w / 2, atas, w, h, h / 2);
  ctx.fill();
  gambarTumpuk(ctx, info, cx, atas + pa, s);
}

/** Catatan kertas sobek yang agak miring (Scrapbook marun), menempel di bawah kanvas. */
function catatan(ctx, l, { daerah, data, s, mode, tata }) {
  const lebar = Math.min(l.lebar * s, tata.W * 0.86), u = SKALA_SVG * s;
  const [pa, ps, pb] = l.pad.map(v => v * s);
  const info = ukurTumpuk(ctx, l.baris, data, s, lebar - 2 * ps, mode);
  const h = info.h + pa + pb;
  const [cx, bawah] = titik(l, daerah, s);
  ctx.translate(cx, bawah - h / 2);
  ctx.rotate(l.putar * Math.PI / 180);
  const n = 12, x0 = -lebar / 2, y0 = -h / 2;
  ctx.beginPath(); // pinggir atas dan bawah sobek, seperti sobek(12) di tema.html
  for (let i = 0; i <= n; i++) ctx.lineTo(x0 + (i / n) * lebar, y0 + ((i % 2 ? 0 : 5) + (i * 37) % 3) * u);
  for (let i = n; i >= 0; i--) ctx.lineTo(x0 + (i / n) * lebar, y0 + h - ((i % 2 ? 4 : 0) + (i * 53) % 3) * u);
  ctx.closePath();
  ctx.fillStyle = l.warna;
  ctx.fill();
  gambarTumpuk(ctx, info, 0, y0 + pa, s);
}

/** Piringan hitam (Scrapbook marun); titik = pusat. */
function piringan(ctx, l, { daerah, s }) {
  const [cx, cy] = titik(l, daerah, s), r = l.r * s, k = r / 58;
  ctx.fillStyle = '#161214';
  lingkaran(ctx, cx, cy, r);
  ctx.strokeStyle = '#2E282B';
  ctx.lineWidth = 0.9 * k;
  for (const g of [51, 46, 41, 36, 31]) { ctx.beginPath(); ctx.arc(cx, cy, g * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#D2A657';
  lingkaran(ctx, cx, cy, 19 * k);
  ctx.fillStyle = '#5B1A22';
  lingkaran(ctx, cx, cy, 2.5 * k);
}

/** Segel lilin (Scrapbook marun): pinggir tidak rata, cincin, dan hati timbul; titik = pusat. */
function segel(ctx, l, { daerah, s }) {
  const [cx, cy] = titik(l, daerah, s), k = (l.ukuran * s) / 50;
  ctx.translate(cx - 25 * k, cy - 25 * k);
  ctx.scale(k, k);
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * Math.PI, r = 21.5 + ((i * 7) % 5) * 0.5 + (i % 2 ? 1.3 : 0);
    ctx.lineTo(25 + r * Math.cos(a), 25 + r * Math.sin(a));
  }
  ctx.closePath();
  ctx.fillStyle = '#A3242F';
  ctx.fill();
  ctx.strokeStyle = '#7D1622';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(25, 25, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7D1622';
  ctx.fill(new Path2D('M25 32 C 16 25, 18 17, 25 21 C 32 17, 34 25, 25 32 Z'));
}

/** Renda putih di pinggir kiri dan kanan kanvas (Renda dan pita). */
function renda(ctx, l, { daerah: d, s }) {
  const k = (l.lebar * s) / 30; // ubin 30×22 satuan SVG
  for (const kanan of [false, true]) {
    ctx.save();
    if (kanan) ctx.translate(d.x + d.w - l.lebar * s, d.y);
    else { ctx.translate(d.x + l.lebar * s, d.y); ctx.scale(-1, 1); }
    ctx.scale(k, k);
    const kain = new Path2D(), lubang = new Path2D();
    for (let y = 0; y < d.h / k; y += 22) {
      kain.moveTo(30, y); kain.lineTo(12, y); kain.arc(12, y + 11, 11, -Math.PI / 2, Math.PI / 2, true);
      kain.lineTo(30, y + 22); kain.closePath();
      for (const [cx, cy, r] of [[12, 11, 3], [22, 5, 1.6], [22, 17, 1.6], [27, 11, 1.6]]) {
        lubang.moveTo(cx + r, y + cy); lubang.arc(cx, y + cy, r, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = l.warna;
    ctx.fill(kain);
    ctx.fillStyle = l.lubang;
    ctx.fill(lubang);
    ctx.restore();
  }
}

/* Jendela Y2K: bingkai abu timbul, bar judul pink, tombol kecil. u = 1 piksel tema.html. */
function barJudul(ctx, l, x, y, w, judul, tombol, u) {
  ctx.fillStyle = l.bar;
  ctx.fillRect(x, y, w, 18 * u);
  let bx = x + w - 2 * u - 13 * u;
  for (let i = tombol.length - 1; i >= 0; i--, bx -= 15 * u) {
    const by = y + 3 * u;
    ctx.fillStyle = l.warna;
    ctx.fillRect(bx, by, 13 * u, 12 * u);
    bevel(ctx, bx, by, 13 * u, 12 * u, u, '#fff', '#7D7D7D');
    ctx.fillStyle = '#222';
    const t = tombol[i];
    if (t === '_') ctx.fillRect(bx + 3.5 * u, by + 7.5 * u, 6 * u, 1.3 * u);
    else if (t === 'x') {
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.2 * u;
      ctx.beginPath();
      ctx.moveTo(bx + 4.5 * u, by + 3.5 * u); ctx.lineTo(bx + 8.5 * u, by + 7.5 * u);
      ctx.moveTo(bx + 8.5 * u, by + 3.5 * u); ctx.lineTo(bx + 4.5 * u, by + 7.5 * u);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.1 * u;
      ctx.strokeRect(bx + 4 * u, by + 3 * u, 5 * u, 5 * u);
    }
  }
  const maks = bx + 15 * u - 6 * u - (x + 5 * u);
  let uk = 15 * u;
  aturHuruf(ctx, { huruf: 'VT323' }, uk);
  const lw = ctx.measureText(judul).width;
  if (lw > maks) { uk *= maks / lw; aturHuruf(ctx, { huruf: 'VT323' }, uk); }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(judul, x + 5 * u, y + 9.5 * u);
}

function jendela(ctx, l, { daerah: k, data, s }) {
  const u = SKALA_SVG * s;
  ctx.fillStyle = l.warna;
  ctx.fillRect(k.x, k.y, k.w, k.h);
  bevel(ctx, k.x, k.y, k.w, k.h, 2 * u, '#fff', '#7D7D7D');
  barJudul(ctx, l, k.x + 4 * u, k.y + 4 * u, k.w - 8 * u, isi(l.judul, data).toLocaleLowerCase('id-ID'), ['_', '□', 'x'], u);
}

/** Kotak dialog "Mengirim rindu..." di bawah jendela-jendela Y2K, dengan dua nama dan bar kemajuan. */
function dialog(ctx, l, { tata, data, s, mode }) {
  const u = SKALA_SVG * s;
  const a = tata.panel[0].kartu, b = tata.panel[tata.panel.length - 1].kartu;
  const w = Math.min(l.lebar * s, (b.x + b.w - a.x) * 0.92);
  const x = tata.W / 2 - w / 2, y = a.y + a.h + l.jarak * s;
  const h = 75.5 * u;
  ctx.fillStyle = l.warna;
  ctx.fillRect(x, y, w, h);
  bevel(ctx, x, y, w, h, 2 * u, '#fff', '#7D7D7D');
  barJudul(ctx, l, x + 4 * u, y + 4 * u, w - 8 * u, isi(l.judul, data), ['x'], u);
  const kiri = x + 12 * u, lebarIsi = w - 24 * u, atas = y + 28 * u;
  const info = ukurTumpuk(ctx, l.baris, data, s, lebarIsi, mode);
  gambarTumpuk(ctx, info, kiri, atas, s, 'kiri');
  // bar kemajuan 99%
  const py = atas + 16.5 * u + 5 * u;
  aturHuruf(ctx, { huruf: 'VT323' }, 15 * u);
  const persen = '99%', pw = ctx.measureText(persen).width;
  const bw = lebarIsi - pw - 6 * u;
  bevel(ctx, kiri, py, bw, 14 * u, 2 * u, '#7D7D7D', '#fff');
  ctx.fillStyle = '#fff';
  ctx.fillRect(kiri + 2 * u, py + 2 * u, bw - 4 * u, 10 * u);
  ctx.fillStyle = l.bar;
  const isiW = (bw - 6 * u) * 0.96;
  for (let bx = 0; bx < isiW; bx += 10 * u) ctx.fillRect(kiri + 3 * u + bx, py + 3 * u, Math.min(8 * u, isiW - bx), 8 * u);
  ctx.fillStyle = '#222';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(persen, kiri + bw + 6 * u, py + 7 * u);
}

/** Lantai kotak-kotak di bawah kanvas (Arcade). */
function lantai(ctx, l, { daerah: d, s }) {
  const h = l.tinggi * s, q = l.kotak * s, y0 = d.y + d.h - h;
  ctx.globalAlpha = l.alfa ?? 1;
  ctx.fillStyle = l.warna;
  ctx.beginPath();
  for (let y = 0, r = 0; y < h; y += q, r++) {
    for (let x = r % 2 ? 0 : q; x < d.w; x += 2 * q) ctx.rect(d.x + x, y0 + y, q, Math.min(q, h - y));
  }
  ctx.fill();
}

/**
 * Satu mesin arcade per kartu: papan nama, badan, layar di sekeliling foto, panel tombol, kaki. kendali: false: tuas dan
 * tombol di panel tidak digambar (diganti gambar elemen).
 */
function mesinArcade(ctx, l, { panel: p, ke, s }) {
  const u = SKALA_SVG * s, [c, c2] = l.warna[ke % l.warna.length];
  const k = p.kartu, g = p.grid, mq = 36 * u;
  ctx.fillStyle = c;
  jalurBulat(ctx, k.x, k.y, k.w, mq + 2 * u, [12 * u, 12 * u, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#141414';
  jalurBulat(ctx, k.x + 4 * u, k.y + 4 * u, k.w - 8 * u, mq - 4 * u, [8 * u, 8 * u, 0, 0]);
  ctx.fill();
  const layar = { x: g.x - 6 * u, y: g.y - 6 * u, w: g.w + 12 * u, h: g.h + 12 * u };
  const badanB = layar.y + layar.h + 10 * u;
  ctx.fillStyle = c;
  ctx.fillRect(k.x, k.y + mq, k.w, badanB - k.y - mq);
  ctx.fillStyle = '#111';
  jalurBulat(ctx, layar.x, layar.y, layar.w, layar.h, 6 * u);
  ctx.fill();
  // panel tombol (trapesium, sedikit lebih lebar dari badan)
  const px = k.x - 6 * u, pw = k.w + 12 * u, ph = 38 * u, py = badanB;
  ctx.fillStyle = c2;
  ctx.beginPath();
  ctx.moveTo(px + pw * 0.05, py); ctx.lineTo(px + pw * 0.95, py); ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(k.x + 6 * u, py + ph, k.w - 12 * u, 14 * u); // kaki
  if (l.kendali === false) return;
  // tuas
  const jx = px + 30 * u, jy = py + 2 * u;
  ctx.fillStyle = '#141414';
  ctx.fillRect(jx + 9 * u, jy + 12 * u, 4 * u, 16 * u);
  ctx.fillStyle = '#E5483B';
  lingkaran(ctx, jx + 11 * u, jy + 10 * u, 8 * u);
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  // dua tombol bulat
  const ty = py + 20.5 * u;
  [['#F7C744', px + pw - 28 * u - 26.5 * u], ['#FBF7EE', px + pw - 28 * u - 6.5 * u]].forEach(([w, tx]) => {
    ctx.fillStyle = '#141414';
    lingkaran(ctx, tx, ty, 6.5 * u);
    ctx.fillStyle = w;
    lingkaran(ctx, tx, ty, 4.5 * u);
  });
}

/** Lubang film di dua sisi tiap kartu (Klise 35 mm); ubin 10×16 dari mockup. */
function lubangFilm(ctx, l, { daerah: k, s }) {
  const w = l.lebar * s, t = w * 1.6, dari = l.dariTepi * s;
  ctx.fillStyle = l.warna;
  for (const x of [k.x + dari, k.x + k.w - dari - w]) {
    for (let y = k.y; y < k.y + k.h; y += t) {
      jalurBulat(ctx, x + w * 0.15, y + t * 0.25, w * 0.7, t * 0.5, w * 0.16);
      ctx.fill();
    }
  }
}

/** Karcis di belakang tiap foto: kertas bersudut bulat, takik di dua sisi, sobekan bernomor (Karcis). */
function karcis(ctx, l, { sel, s, t }) {
  const { x, y, w, h } = sel;
  ctx.save();
  ctx.fillStyle = l.warna;
  jalurBulat(ctx, x, y, w, h, l.sudut * s);
  ctx.fill();
  ctx.fillStyle = t.latar.warna;
  lingkaran(ctx, x, y + h / 2, l.takik * s);
  lingkaran(ctx, x + w, y + h / 2, l.takik * s);
  const gx = x + l.sobek * s;
  ctx.strokeStyle = l.tinta;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = l.tebalGaris * s;
  ctx.setLineDash([3 * l.tebalGaris * s, 2 * l.tebalGaris * s]);
  ctx.beginPath();
  ctx.moveTo(gx, y + h * 0.08); ctx.lineTo(gx, y + h * 0.92);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.translate(x + (l.sobek * s) / 2, y + h / 2);
  ctx.rotate(-Math.PI / 2);
  let uk = l.ukuran * s;
  const teks = `No. ${String(l.mulai + sel.i).padStart(4, '0')}`;
  aturHuruf(ctx, { huruf: 'VT323' }, uk);
  const tw = ctx.measureText(teks).width;
  if (tw > h * 0.8) { uk *= (h * 0.8) / tw; aturHuruf(ctx, { huruf: 'VT323' }, uk); }
  ctx.fillStyle = l.tinta;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(teks, 0, 0);
  ctx.restore();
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

/** Foto ini diberi selotip? Foto pertama saja (pertama), atau foto yang (baris + kolom) genap mulai baris dariBaris. */
const adaSelotip = (l, sel) => (l.pertama ? !sel.i : !((sel.baris + sel.kolom) % 2) && sel.baris >= (l.dariBaris || 0));

/** Selotip di atas foto yang dipilih adaSelotip; ikut miring bersama fotonya. */
function selotip(ctx, l, { sel, s }) {
  if (!adaSelotip(l, sel)) return;
  const w = sel.w * l.lebar, h = l.tinggi * s;
  ctx.save();
  putarSel(ctx, sel);
  ctx.translate(sel.x + sel.w * l.kiri + w / 2, sel.y - l.naik * s + h / 2);
  ctx.rotate(l.putar[sel.baris % l.putar.length] * Math.PI / 180);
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

/** Lapisan di: 'foto' yang hanya di satu foto: l.foto = foto ke berapa di kolom orangnya (negatif dari bawah), l.orang = kolom. */
function fotoIni(l, sel, tata) {
  if (l.orang != null && sel.orang !== l.orang) return false;
  if (l.foto == null) return true;
  const n = tata.sel.filter(c => c.orang === sel.orang).length;
  return sel.idx === (l.foto < 0 ? n + l.foto : l.foto);
}

/** Pusat label tag: jangkar di kotak foto + geser x, y (satuan template). */
const titikTag = (l, sel, s) => [sel.x + l.jangkar[0] * sel.w + (l.x || 0) * s, sel.y + l.jangkar[1] * sel.h + (l.y || 0) * s];

/**
 * Label kecil miring di pinggir satu foto (Coretan: tanggal putih di kertas hitam). pisah: spasi di isinya diganti
 * ini ("06 12 26" jadi "06.12.26"). pad: [atas-bawah, kiri-kanan].
 */
function tag(ctx, l, { sel, tata, data, s }) {
  if (!fotoIni(l, sel, tata)) return;
  let teks = isi(l.isi, data);
  if (l.pisah) teks = teks.replace(/\s+/g, l.pisah);
  if (!teks) return;
  const uk = l.ukuran * s, [pa, ps] = l.pad.map(v => v * s);
  aturHuruf(ctx, l, uk);
  const w = ctx.measureText(teks).width + 2 * ps, h = uk + 2 * pa, [x, y] = titikTag(l, sel, s);
  ctx.translate(x, y);
  ctx.rotate((l.putar || 0) * Math.PI / 180);
  ctx.fillStyle = l.alas;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = l.warna;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(teks, 0, 0);
}

const LAPISAN = {
  teks: (ctx, l, { daerah, data, s }) => tulis(ctx, l, isi(l.isi, data), daerah, s),
  garis: (ctx, l, { daerah, s }) => { ctx.fillStyle = l.warna; ctx.fillRect(daerah.x, daerah.y + l.y * s, daerah.w, l.tebal * s); },
  'dua-nama': duaNama,
  'kepala-kolom': kepalaKolom,
  'nama-kolom': namaKolom,
  'kolom-teks': kolomTeks,
  tumpuk,
  'label-bulat': labelBulat,
  catatan,
  piringan,
  segel,
  renda,
  jendela,
  dialog,
  lantai,
  'mesin-arcade': mesinArcade,
  'lubang-film': lubangFilm,
  karcis,
  selotip,
  barcode,
  'info-tiket': infoTiket,
  'ikat-lubang': ikatLubang,
  tag,
};

/* ---------- zona tulisan ---------- */
// Kotak tulisan dan hiasan lapisan yang tidak boleh ditutup elemen 'atas' (elemen.js). Bawaannya tulisan diukur dari
// ukuran hurufnya yang penuh dan selebar daerahnya, bukan dari isinya, supaya elemen tidak berpindah waktu nama diketik
// di Hias. zona: 'huruf' (teks, dua-nama, tumpuk): kotak huruf yang benar-benar ditulis, untuk tulisan yang boleh
// dikelilingi elemen; elemen di dekatnya bisa bergeser kalau tulisannya diganti. Baru jenis lapisan yang dipakai template
// berelemen (Coretan, Scrapbook marun, Klasik, Klise 35 mm, Kraft, Renda dan pita, Tiket teater, Koran, Kamera instan,
// Awan, Karcis, Jendela Y2K, Arcade, Gim jadul) yang punya zona; lapisan lain boleh ditimpa, jadi template berelemen
// yang memakai lapisan lain perlu menambah zonanya di sini.

const kotak = (x, y, w, h) => ({ x, y, w, h });

/** Tinggi tumpukan baris (ukurTumpuk) kalau semua baris terisi penuh dengan huruf ukuran asli. */
function tinggiTumpuk(daftar, s, mode) {
  return daftar.filter(b => !b.mode || b.mode === mode)
    .reduce((h, b, i) => h + b.ukuran * s * (b.garis || 1) * (b.nama ? 1 : b.maksBaris || 1) + (i ? (b.jarak || 0) * s : 0), 0);
}

/** Pita tulisan selebar daerah, setinggi h mulai dari y, ditambah ruang untuk huruf yang menjulur. */
const pitaTeks = (d, y, h, uk) => kotak(d.x, y - 0.25 * uk, d.w, h + 0.5 * uk);

let ctxUkur = null; // kanvas kecil untuk mengukur huruf (zona 'huruf')
const kanvasUkur = () => (ctxUkur ||= document.createElement('canvas').getContext('2d'));

/** Kotak huruf satu baris teks yang ditulis rata `rata` di x, garis tengahnya di y (huruf sudah diatur di ctx). */
function kotakHuruf(ctx, teks, x, y, rata, uk) {
  ctx.textBaseline = 'middle';
  const w = lebarTeks(ctx, teks), m = ctx.measureText(teks), p = 0.06 * uk;
  const kiri = rata === 'center' ? x - w / 2 : rata === 'right' ? x - w : x;
  return kotak(kiri - p, y - m.actualBoundingBoxAscent - p, w + 2 * p, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2 * p);
}

/** Kotak huruf tiap baris yang ditulis tulis(). */
function hurufTulis(ctx, l, teks, d, s) {
  const t = susunTulis(ctx, l, teks, d, s);
  return t ? t.baris.map((b, i) => kotakHuruf(ctx, b, t.x, t.atas + t.lh * (i + 0.5), t.rata, t.uk)) : [];
}

/** Satu kotak dari nama kiri sampai nama kanan, simpulnya (di ikY) ikut (huruf sudah diatur di ctx). */
function kotakDuaNama(ctx, [n1, n2], cx, y, ikatW, sela, uk, ikY, s) {
  const a = kotakHuruf(ctx, n1, cx - ikatW / 2 - sela, y, 'right', uk);
  const b = kotakHuruf(ctx, n2, cx + ikatW / 2 + sela, y, 'left', uk);
  const ik = 9 * SKALA_SVG * s; // simpul
  const atas = Math.min(a.y, b.y, ikY - ik), bawah = Math.max(a.y + a.h, b.y + b.h, ikY + ik);
  return kotak(a.x, atas, b.x + b.w - a.x, bawah - atas);
}

/** Kotak huruf tiap baris lapisan tumpuk (dua nama: satu kotak dengan simpulnya). */
function hurufTumpuk(ctx, l, isiLapisan) {
  const s = isiLapisan.s, { info, cx, atas } = susunTumpuk(ctx, l, isiLapisan), hasil = [];
  let y = atas;
  info.baris.forEach((r, i) => {
    if (i) y += (r.b.jarak || 0) * s;
    aturHuruf(ctx, r.b, r.uk);
    if (r.nama) {
      hasil.push(kotakDuaNama(ctx, r.nama, cx, y + r.h / 2, r.ikatW, r.sela, r.uk, y + r.h / 2 + (r.b.geserIkat || 0) * r.uk, s));
    } else {
      const lh = r.uk * (r.b.garis || 1);
      r.teks.forEach((t, j) => hasil.push(kotakHuruf(ctx, t, cx, y + lh * (j + 0.5), 'center', r.uk)));
    }
    y += r.h;
  });
  return hasil;
}

const ZONA = {
  teks(l, { daerah: d, s, data }) {
    // zona: 'huruf': kotak huruf yang benar-benar ditulis, per baris (tulisan yang boleh dikelilingi elemen, seperti
    // lingkaran spidol di judul Koran); elemen di dekatnya bisa bergeser kalau tulisannya diganti
    if (l.zona === 'huruf') return hurufTulis(kanvasUkur(), l, isi(l.isi, data), d, s);
    const uk = l.ukuran * s, h = uk * (l.garis || 1) * (l.maksBaris || 1);
    const y = l.y === 'tengah' || l.y == null ? d.y + (d.h - h) / 2
      : d.y + l.y * s + (l.kotakTinggi ? (l.kotakTinggi * s - h) / 2 : 0);
    return [pitaTeks(d, y, h, uk)];
  },
  'dua-nama'(l, isiLapisan) {
    const { daerah: d, s } = isiLapisan;
    if (l.zona === 'huruf') { // dua nama dan simpulnya selebar yang ditulis, lalu baris bawahnya
      const ctx = kanvasUkur(), n = susunDuaNama(ctx, l, isiLapisan);
      return [kotakDuaNama(ctx, [n.n1, n.n2], n.cx, n.y, n.ikatW, n.sela, n.uk, n.y, s),
        ...(n.bawah ? hurufTulis(ctx, n.bawah.l, n.bawah.teks, n.bawah.daerah, s) : [])];
    }
    const uk = l.ukuran * s, sub = l.bawah ? Math.min(l.bawah.ukuran * s, uk) : 0;
    const h = sub && d.h >= (1.3 * uk + sub) * 1.3 ? 1.3 * uk + sub : uk;
    return [pitaTeks(d, d.y + (d.h - h) / 2, h, uk)];
  },
  'nama-kolom': (l, { tata, s }) => tata.panel.map(p => {
    const d = p[l.dari || 'kaki'], uk = l.ukuran * s, y = d.y + (l.y != null ? l.y * s : d.h / 2);
    const w = p.kartu.w * (l.maksLebar || 0.9);
    return kotak(p.grid.x + p.grid.w / 2 - w / 2, y - 0.75 * uk, w, 1.5 * uk);
  }),
  tumpuk(l, isiLapisan) {
    const { daerah: d, s, mode } = isiLapisan;
    if (l.zona === 'huruf') return hurufTumpuk(kanvasUkur(), l, isiLapisan);
    const h = tinggiTumpuk(l.baris, s, mode), w = l.maksLebar ? Math.min(l.maksLebar * s, d.w) : d.w;
    const y = l.dariBawah != null ? d.y + d.h - l.dariBawah * s - h : l.y != null ? d.y + l.y * s : d.y + (d.h - h) / 2;
    return [pitaTeks({ x: d.x + (d.w - w) / 2, w }, y, h, Math.max(...l.baris.map(b => b.ukuran)) * s)];
  },
  'label-bulat'(l, { daerah: d, s, mode }) {
    const [pa, , pb] = l.pad.map(v => v * s), h = tinggiTumpuk(l.baris, s, mode) + pa + pb, w = Math.min(l.maksLebar * s, d.w);
    return [kotak(d.x + (d.w - w) / 2, d.y + (d.h - h) / 2, w, h)];
  },
  catatan(l, { daerah: d, s, mode, tata }) {
    const w = Math.min(l.lebar * s, tata.W * 0.86), [pa, , pb] = l.pad.map(v => v * s);
    const h = tinggiTumpuk(l.baris, s, mode) + pa + pb, [cx, bawah] = titik(l, d, s), m = 0.04 * w; // m: kertasnya miring
    return [kotak(cx - w / 2 - m, bawah - h - m, w + 2 * m, h + 2 * m)];
  },
  'kepala-kolom'(l, { daerah: d, s, tata }) { // dua judul kolom dan simpulnya
    const kol = tata.kolomX, uk = l.ukuran * s, y = d.y + l.y * s;
    if (kol.length < 2) return [];
    return [kotak(kol[0].x, y - 0.75 * uk, kol[1].x + kol[1].w - kol[0].x, 1.5 * uk)];
  },
  'info-tiket': (l, { daerah: d, s }) => [kotak(d.x, d.y + l.y * s, d.w, l.tinggi * s)],
  barcode(l, { daerah: d, s }) {
    const w = l.lebar * s;
    return [kotak(d.x + (d.w - w) / 2, d.y + l.y * s, w, l.tinggi * s)];
  },
  'ikat-lubang'(l, { tata, s }) { // dua lubang pons, benang, dan simpulnya
    const [a, b] = tata.panel;
    if (!b) return [];
    const r = l.r * s, k = SKALA_SVG * s, y = a.kaki.y + l.y * s;
    const x0 = a.kartu.x + a.kartu.w - l.dariTepi * s, x1 = b.kartu.x + l.dariTepi * s;
    return [kotak(x0 - r, y - r, x1 - x0 + 2 * r, r + 15 * k)];
  },
  jendela(l, { daerah: k, s }) { // tulisan nama file di bar judul, sampai tombolnya (tombol boleh ditimpa)
    const u = SKALA_SVG * s, w = k.w - 8 * u;
    return [kotak(k.x + 4 * u, k.y + 4 * u, w - 47 * u, 18 * u)];
  },
  dialog(l, { tata, s }) { // seluruh kotak dialog
    const u = SKALA_SVG * s, a = tata.panel[0].kartu, b = tata.panel[tata.panel.length - 1].kartu;
    const w = Math.min(l.lebar * s, (b.x + b.w - a.x) * 0.92);
    return [kotak(tata.W / 2 - w / 2, a.y + a.h + l.jarak * s, w, 75.5 * u)];
  },
  karcis(l, { sel, s }) { // nomor tegak di sobekan tiap karcis (huruf monospace, jadi lebarnya sama untuk semua nomor)
    const ctx = kanvasUkur();
    let uk = l.ukuran * s;
    aturHuruf(ctx, { huruf: 'VT323' }, uk);
    let tw = ctx.measureText('No. 0000').width;
    if (tw > sel.h * 0.8) { uk *= (sel.h * 0.8) / tw; tw = sel.h * 0.8; }
    const p = 0.1 * uk, cx = sel.x + (l.sobek * s) / 2, cy = sel.y + sel.h / 2;
    return [kotak(cx - uk / 2 - p, cy - tw / 2 - p, uk + 2 * p, tw + 2 * p)];
  },
  selotip(l, { sel, s }) {
    if (!adaSelotip(l, sel)) return [];
    const w = sel.w * l.lebar, m = 0.08 * w; // m: selotipnya miring
    return [kotak(sel.x + sel.w * l.kiri - m, sel.y - l.naik * s - m, w + 2 * m, l.tinggi * s + 2 * m)];
  },
  tag(l, { sel, tata, s }) { // lebar dari huruf monospace (0,6 em) × panjang tanggal, lalu kotak luarnya setelah miring
    if (!fotoIni(l, sel, tata)) return [];
    const uk = l.ukuran * s, [pa, ps] = l.pad.map(v => v * s), w = 0.6 * uk * (l.panjang || 8) + 2 * ps, h = uk + 2 * pa;
    const [x, y] = titikTag(l, sel, s), a = Math.abs((l.putar || 0) * Math.PI / 180);
    const ax = (w * Math.cos(a) + h * Math.sin(a)) / 2, ay = (w * Math.sin(a) + h * Math.cos(a)) / 2;
    return [kotak(x - ax, y - ay, 2 * ax, 2 * ay)];
  },
};

/**
 * Semua zona tulisan dari lapisan strip ini, sama urutan dan daerahnya dengan gambarLapisan. Lapisan di: 'elemen'
 * memakai elemen yang sudah ditaruh (`elemen`, bawaan tata.elemen); daerahnya kotak tulisan elemen setelah miring.
 */
function zonaTulisan(daftar, { tata, data, s, t, mode, elemen = tata.elemen?.letak || [] }) {
  const { W, H } = tata, hasil = [];
  for (const l of daftar) {
    const zona = ZONA[l.jenis];
    if (!zona) continue;
    const isi = { tata, data, s, t, mode };
    if (l.di === 'kanvas') hasil.push(...zona(l, { ...isi, daerah: { x: 0, y: 0, w: W, h: H } }));
    else if (l.di === 'foto') tata.sel.forEach(sel => hasil.push(...zona(l, { ...isi, sel })));
    else if (l.di === 'elemen') {
      for (const el of elemen) if (el.dasar === l.elemen) hasil.push(...zona(l, { ...isi, daerah: kotakKanvas(el, kotakTeks(el)) }));
    } else tata.panel.forEach(p => hasil.push(...zona(l, { ...isi, panel: p, daerah: p[l.di] })));
  }
  return hasil;
}
