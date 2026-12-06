// Elemen: gambar besar (transparan) yang ditaruh template di tempat tertentu, tidak acak: kaki menjuntai dari pinggir
// foto, tangan masuk dari pinggir, benda di belakang tumpukan foto. Bagian yang keluar dari kanvas terpotong, jadi
// gambarnya tampak keluar dari bingkai. Gambar: aset/elemen/<id template>/<nama>.webp, sudah diperkecil ke ukuran
// terbesar yang pernah digambar di keluaran penuh (PNG dan 4R). Versi kecil untuk gambar kecil (pilihan template,
// Beranda, baki Hias): aset/elemen/<id>/kecil/<nama>.webp, SKALA_KECIL dari ukuran itu. Template seni piksel
// (formatElemen: 'png', Gim jadul) hanya punya satu ukuran, PNG. Tingginya mengikuti rasio gambarnya sendiri, jadi
// gambar boleh diganti tanpa mengubah kode.
//
// template.elemen (atau khusus[bentuk].elemen), satu benda per baris, digambar berurutan:
//   nama        nama gambar
//   z           'bawah': di atas latar, di bawah foto | 'atas': di atas foto, di bawah tulisan
//   di          acuan: 'kolom' (bawaan: kolom satu orang; strip sendiri = seluruh kanvas) | 'foto' | 'elemen' | 'kanvas'
//   foto        di: 'foto': foto ke berapa di kolom itu, 0 = paling atas, -1 = paling bawah
//   elemen      di: 'elemen': nama elemen di kolom yang sama yang ditaruh lebih dulu
//   datar       'kolom': arah mendatar diukur dari kolom, arah tegak tetap dari acuan `di`
//   orang       hanya di kolom orang ini (0 kiri, 1 kanan); tanpa ini di tiap kolom
//   jangkar     [fx, fy]: titik di kotak acuan, pecahan lebar dan tingginya; bawaan [0, 0]
//   x, y        geser dari jangkar, dikali lebar kolom (di: 'kanvas': lebar kanvas)
//   lebar       lebar gambar, dikali lebar kolom
//   tinggiMaks  batas tinggi, dikali lebar kolom: gambar yang lebih jangkung dikecilkan
//   tinggi      tinggi gambar, dikali lebar kolom: gambar diregangkan (hanya untuk gambar yang boleh berubah bentuk,
//               seperti lingkaran spidol); tanpa ini tingginya ikut rasio gambar
//   piksel      seni piksel: ukuran satu piksel seni di PNG. Satu piksel seni jadi bilangan bulat piksel kanvas, pojok
//               gambar tepat di piksel kanvas, digambar tanpa penghalusan; jangan diputar
//   titik       [px, py]: bagian gambar yang ditaruh di jangkar, pecahan gambar; bawaan [0.5, 0.5]; juga poros putar
//   putar       derajat searah jarum jam
//   cermin      gambar dibalik kiri-kanan
//   rasio       lebar/tinggi perkiraan selagi gambar belum dimuat atau tidak ada (tulisan di dalamnya tetap punya tempat)
//   teks        [x0, y0, x1, y1]: kotak tulisan di dalam gambar, pecahan, untuk lapisan { di: 'elemen', elemen: nama }
//   dorong      [dx, dy]: arah geser kalau letaknya melanggar aturan di bawah; [0, 0]: tidak bergeser (langsung dikecilkan)
//   lintasCelah elemen kolom ini boleh masuk ke celah tengah strip berdua: halaman yang tidak digunting (Koran), atau
//               elemen yang lebarnya sudah dijaga tetap di sisi garis guntingnya sendiri (kamera di Kamera instan)
//   mode        'sendiri' | 'berdua'
// Aturan: elemen 'atas' masuk ke foto paling jauh 18% dari pinggir foto terdekat (tidak pernah ke tengah foto, tempat
// wajah) dan tidak menimpa tulisan, tanggal, simpul, atau hiasan lapisan. Elemen kolom di strip berdua tidak masuk ke
// celah tengah. Yang melanggar digeser ke arah `dorong`, lalu dikecilkan; kalau tetap melanggar, tidak digambar.
// Elemen yang ditempeli tulisan atau elemen lain ditulis lebih dulu di daftar.
//
// template.gayaKolom: [kiri, kanan] untuk bentuk berdua; strip sendiri memakai yang kiri:
//   latar       latar kolom itu (format template.latar)
//   bingkai     ditimpakan ke foto.bingkai di kolom itu
//   warna       { warnaAsli: warnaDiKolomIni } untuk tulisan lapisan di kolom itu
//   cerminkan   true: susunan elemen kolom kiri dicerminkan (jangkar, geser, putar, gambar dibalik)
//   akhiran     ditambahkan ke nama gambar di kolom itu ('-kapur')
import { BENTUK } from './bentuk.js';

// Gambar kecil (strip yang digambar paling besar SKALA_KECIL dari ukuran penuhnya) cukup memakai versi kecil. Gambar
// kecil terbesar (Strip tadi, paling besar 150×110 px CSS) di layar 2x (DPR dibatasi 2 di app.js): 0,183 dari ukuran
// penuh, ditambah sedikit ruang.
export const SKALA_KECIL = 0.2;
const alamat = (t, nama, kecil) => (t.formatElemen === 'png' ? `aset/elemen/${t.id}/${nama}.png`
  : `aset/elemen/${t.id}/${kecil ? 'kecil/' : ''}${nama}.webp`);
const RAD = Math.PI / 180;
const BATAS_FOTO = 0.18; // seberapa jauh elemen 'atas' boleh masuk ke foto, dari pinggir terdekat

/** Gaya kolom k (kosong kalau template tidak punya). */
export const gayaKolom = (t, k) => t.gayaKolom?.[k] || {};

/** Satu baris elemen seperti yang digambar di kolom dengan gaya g: nama gambar dan, kalau dicerminkan, letaknya. */
function spekKolom(e, g) {
  if (!g.cerminkan && !g.akhiran) return e;
  const j = e.jangkar || [0, 0];
  return {
    ...e, dasar: e.nama, nama: e.nama + (g.akhiran || ''),
    ...(g.cerminkan && {
      jangkar: [1 - j[0], j[1]], x: -(e.x || 0), putar: -(e.putar || 0), cermin: !e.cermin,
      ...(e.dorong && { dorong: [-e.dorong[0], e.dorong[1]] }),
    }),
  };
}

/** Semua baris elemen strip ini, per kolom: [{ e, kolom }], kolom null = elemen kanvas. */
function daftar(t, bentuk) {
  const n = bentuk.berdua ? 2 : 1, mode = bentuk.berdua ? 'berdua' : 'sendiri', hasil = [];
  for (const e of t.elemen || []) {
    if (e.mode && e.mode !== mode) continue;
    if (e.di === 'kanvas') { hasil.push({ e, kolom: null }); continue; }
    for (let k = 0; k < n; k++) if (e.orang == null || e.orang === k) hasil.push({ e: spekKolom(e, gayaKolom(t, k)), kolom: k });
  }
  return hasil;
}

/* ---------- muat ---------- */

const GAMBAR = new Map(); // alamat → { img, siap, selesai, janji, titik }
const BATAS_MUAT = 10000; // ms; lewat dari itu dianggap gagal, supaya Hias tidak menunggu selamanya
const KISI = 32;

/**
 * Titik bagian gambar yang tidak transparan (kisi 32×32, -0,5..0,5 dari tengah), supaya aturan letak memeriksa
 * bentuk potongannya, bukan kotaknya yang diputar.
 */
function titikIsi(gambar) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = KISI;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(gambar, 0, 0, KISI, KISI);
    const d = g.getImageData(0, 0, KISI, KISI).data, titik = [];
    for (let y = 0; y < KISI; y++) {
      for (let x = 0; x < KISI; x++) if (d[(y * KISI + x) * 4 + 3] > 24) titik.push([(x + 0.5) / KISI - 0.5, (y + 0.5) / KISI - 0.5]);
    }
    return titik.length ? titik : null;
  } catch {
    return null; // tanpa titik: aturan letak dilewati
  }
}

/**
 * Muat satu gambar sekali saja (elemen dan ubin latar). Hasilnya (siap atau gagal) tetap selama halaman terbuka, jadi
 * Hias, PNG, dan 4R memakai gambar yang sama. Hasil: { img, siap, selesai, janji, titik }.
 */
function muatGambar(a) {
  let g = GAMBAR.get(a);
  if (!g) {
    const img = new Image();
    g = { img, siap: false, selesai: false };
    img.src = a;
    g.janji = Promise.race([img.decode().then(() => true, () => false), new Promise(ok => setTimeout(ok, BATAS_MUAT, false))])
      .then(siap => { g.siap = siap; g.titik = siap ? titikIsi(img) : null; g.selesai = true; });
    GAMBAR.set(a, g);
  }
  return g;
}

/** Gambar yang sudah pernah diminta (lihat muatGambar), tanpa mulai memuat. */
const cariGambar = a => GAMBAR.get(a);

/*
 * Ukuran asli dan titik isi tiap gambar elemen: aset/elemen/isi.json, { 'id/nama': [lebar, tinggi, kisi] } (kisi: 1024
 * bit titikIsi, base64), diukur dari gambar aslinya sebelum diperkecil dan dijadikan WebP. Letak elemen memakai ini,
 * jadi tidak berubah karena versi gambar yang dimuat (penuh atau kecil) atau kompresinya. Gambar yang tidak ada di sana
 * diukur dari gambarnya sendiri; kalau gambar diganti, hapus atau ukur ulang entrinya.
 */
let ISI = null, janjiIsi = null; // 'id/nama' → { w, h, titik }

/** Kisi titik isi dari isi.json jadi daftar titik, sama dengan hasil titikIsi. */
function bacaKisi(b64) {
  const s = atob(b64), titik = [];
  for (let i = 0; i < KISI * KISI; i++) {
    if (s.charCodeAt(i >> 3) & (1 << (i & 7))) titik.push([((i % KISI) + 0.5) / KISI - 0.5, (Math.floor(i / KISI) + 0.5) / KISI - 0.5]);
  }
  return titik.length ? titik : null;
}

/** Muat isi.json sekali; gagal atau lewat BATAS_MUAT: kosong, jadi letak diukur dari gambarnya sendiri. */
function muatIsi() {
  janjiIsi ||= Promise.race([fetch('aset/elemen/isi.json').then(r => (r.ok ? r.json() : null)).catch(() => null),
    new Promise(ok => setTimeout(ok, BATAS_MUAT, null))])
    .then(d => { ISI = new Map(Object.entries(d || {}).map(([k, [w, h, kisi]]) => [k, { w, h, titik: bacaKisi(kisi) }])); });
  return janjiIsi;
}

/** Gambar ubin latar: untuk strip kecil versi kecilnya (latar.gambarKecil) kalau ada. */
const alamatUbin = (l, kecil) => (kecil && l.gambarKecil) || l.gambar;

function alamatSemua(template, sesi, kecil) {
  const k = template.khusus?.[sesi?.bentuk], t = k ? { ...template, ...k } : template; // seperti templateBentuk
  const bentuk = BENTUK[sesi?.bentuk];
  const a = new Set(bentuk ? daftar(t, bentuk).map(d => alamat(t, d.e.nama, kecil)) : []);
  for (const l of [t.latar, ...(t.gayaKolom || []).map(g => g?.latar)]) if (l?.gambar) a.add(alamatUbin(l, kecil));
  return [...a];
}

/** Muat gambar elemen (kecil: versi kecil) dan ubin latar strip ini, seperti huruf ditunggu dulu. Yang gagal dilewati. */
export function siapkanElemen(template, sesi, kecil = false) {
  return Promise.all([muatIsi(), ...alamatSemua(template, sesi, kecil).map(a => muatGambar(a).janji)]);
}

/** Semua gambar elemen strip ini sudah selesai dimuat (atau gagal)? */
export function elemenSiap(template, sesi, kecil = false) {
  return ISI !== null && alamatSemua(template, sesi, kecil).every(a => cariGambar(a)?.selesai);
}

/**
 * Ubin latar (latar.gambar; kecil: latar.gambarKecil kalau ada) kalau sudah dimuat; null kalau belum atau gagal, jadi
 * pola cadangannya dipakai.
 */
export function gambarUbin(latar, kecil = false) {
  const g = cariGambar(alamatUbin(latar, kecil));
  return g?.siap ? g.img : null;
}

/* ---------- letak ---------- */

/** Kotak elemen yang sudah ditaruh, sebelum diputar (dipakai sebagai acuan elemen lain). */
function kotakElemen(el) {
  const [px, py] = el.titik;
  return { x: el.x - (el.cermin ? 1 - px : px) * el.w, y: el.y - py * el.h, w: el.w, h: el.h };
}

/** Kotak acuan dan satuan (lebar kolom) satu baris elemen di kolom k. */
function acuan(e, k, tata, n, sudah) {
  const { W, H } = tata;
  if (k == null) return { kotak: { x: 0, y: 0, w: W, h: H }, u: W };
  const kolom = { x: (k * W) / n, y: 0, w: W / n, h: H };
  let kotak = kolom;
  if (e.di === 'foto') {
    const sel = tata.sel.filter(c => c.orang === k).sort((a, b) => a.idx - b.idx);
    if (!sel.length) return null;
    const i = (e.foto || 0) < 0 ? sel.length + e.foto : e.foto || 0;
    kotak = sel[Math.max(0, Math.min(sel.length - 1, i))];
  } else if (e.di === 'elemen') {
    const a = sudah.find(s => s.kolom === k && s.dasar === e.elemen);
    if (!a) return null;
    kotak = kotakElemen(a);
  }
  if (e.datar === 'kolom') kotak = { x: kolom.x, y: kotak.y, w: kolom.w, h: kotak.h };
  return { kotak, u: kolom.w };
}

function taruh(t, e, k, tata, n, sudah, kecil) {
  const a = acuan(e, k, tata, n, sudah);
  if (!a) return null;
  const g = cariGambar(alamat(t, e.nama, kecil)), asli = ISI?.get(`${t.id}/${e.nama}`);
  const rasio = asli ? asli.w / asli.h : g?.siap ? g.img.naturalWidth / g.img.naturalHeight : e.rasio || 1;
  let w = e.lebar * a.u, h = e.tinggi ? e.tinggi * a.u : w / rasio;
  if (e.tinggiMaks && h > e.tinggiMaks * a.u) { h = e.tinggiMaks * a.u; w = h * rasio; }
  const [fx, fy] = e.jangkar || [0, 0];
  const el = {
    nama: e.nama, dasar: e.dasar || e.nama, kolom: k, z: e.z || 'bawah', spek: e, u: a.u, g: g?.siap ? g : null,
    isi: g?.siap ? asli?.titik || g.titik : null, // titik isi (aturan letak), hanya kalau gambarnya ada
    x: a.kotak.x + fx * a.kotak.w + (e.x || 0) * a.u, y: a.kotak.y + fy * a.kotak.h + (e.y || 0) * a.u,
    w, h, titik: e.titik || [0.5, 0.5], putar: e.putar || 0, cermin: !!e.cermin,
  };
  bulatkanPiksel(el);
  return el;
}

/** Seni piksel (spek.piksel): lebar dan tinggi dibulatkan supaya satu piksel seni = bilangan bulat piksel kanvas. */
function bulatkanPiksel(el) {
  const n = el.spek.piksel, img = el.g?.img;
  if (!n || !img) return;
  const p = Math.max(1, Math.round((el.w * n) / img.naturalWidth));
  el.w = (p * img.naturalWidth) / n;
  el.h = (p * img.naturalHeight) / n;
}

/** Ubah titik lokal elemen (relatif poros, sebelum dibalik dan diputar) ke kanvas. */
function keKanvas(el, lx, ly) {
  const c = Math.cos(el.putar * RAD), s = Math.sin(el.putar * RAD);
  if (el.cermin) lx = -lx;
  return [el.x + lx * c - ly * s, el.y + lx * s + ly * c];
}

/** Zona pertama yang ditimpa bagian gambar yang tidak transparan (titikIsi); null kalau aman. */
function melanggar(el, larang) {
  const titik = el.isi;
  if (!titik || !larang.length) return null;
  const [px, py] = el.titik, m = (0.5 * Math.max(el.w, el.h)) / KISI; // m: setengah petak kisi
  const isi = titik.map(([u, v]) => keKanvas(el, (u + 0.5 - px) * el.w, (v + 0.5 - py) * el.h));
  for (const z of larang) {
    if (z.dari === el) continue;
    for (const [x, y] of isi) if (x > z.x - m && x < z.x + z.w + m && y > z.y - m && y < z.y + z.h + m) return z;
  }
  return null;
}

/** Geser (lalu kecilkan) elemen sampai tidak melanggar; kalau tidak bisa, elemen dilewati. */
function amankan(el, larang) {
  const z = melanggar(el, larang);
  if (!z) return;
  let arah = el.spek.dorong;
  if (!arah) { // menjauh dari zona yang dilanggar
    const [cx, cy] = keKanvas(el, (0.5 - el.titik[0]) * el.w, (0.5 - el.titik[1]) * el.h);
    const dx = cx - (z.x + z.w / 2), dy = cy - (z.y + z.h / 2), d = Math.hypot(dx, dy) || 1;
    arah = [dx / d, dy / d];
  }
  const { x, y, w, h } = el;
  for (const kecil of [1, 0.85, 0.72]) {
    el.w = w * kecil;
    el.h = h * kecil;
    bulatkanPiksel(el);
    for (let i = kecil === 1 ? 1 : 0; i <= 20; i++) {
      el.x = x + arah[0] * i * 0.02 * el.u;
      el.y = y + arah[1] * i * 0.02 * el.u;
      if (!melanggar(el, larang)) { el.geser = [el.x - x, el.y - y]; el.kecil = kecil; return; }
    }
  }
  Object.assign(el, { x, y, w, h, lewat: true });
}

/** Celah di antara dua kolom strip berdua, dari foto ke foto: tempat benang merah dan simpulnya. */
function celahBerdua({ sel, W, H }) {
  if (!sel.some(c => c.orang === 1)) return null;
  const kanan = Math.max(...sel.filter(c => c.orang === 0).map(c => c.x + c.w));
  const kiri = Math.min(...sel.filter(c => c.orang === 1).map(c => c.x));
  return { x: kanan - 0.01 * W, y: 0, w: kiri - kanan + 0.02 * W, h: H };
}

/** Bagian foto yang tidak boleh ditimpa elemen 'atas': foto tanpa bingkai, dikurangi 18% di tiap sisi. */
function tengahFoto(sel, t, s) {
  const b = t.foto?.bingkai;
  const tb = !b ? [0, 0, 0, 0] : Array.isArray(b.tebal) ? b.tebal.map(v => v * s) : Array(4).fill(b.tebal * s);
  const w = sel.w - tb[1] - tb[3], h = sel.h - tb[0] - tb[2];
  return { x: sel.x + tb[3] + BATAS_FOTO * w, y: sel.y + tb[0] + BATAS_FOTO * h, w: (1 - 2 * BATAS_FOTO) * w, h: (1 - 2 * BATAS_FOTO) * h };
}

/**
 * Letak semua elemen strip ini dalam satuan kanvas, sudah diamankan. zona: kotak tulisan dan hiasan lapisan biasa;
 * zonaTeks(el): kotak tulisan lapisan yang menempel di elemen el; kecil: memakai versi kecil gambarnya (gambar kecil).
 * Hasil: { letak: [...], larang: [...] }.
 * Hanya bergantung pada template, bentuk, dan gambar yang dimuat, jadi Hias, PNG, dan 4R sama.
 */
export function letakElemen(t, tata, bentuk, zona, zonaTeks, kecil = false) {
  const n = bentuk.berdua ? 2 : 1;
  const tengah = tata.sel.map(c => tengahFoto(c, t, tata.s));
  const celah = bentuk.berdua ? celahBerdua(tata) : null;
  const tulisan = [...zona], letak = [];
  for (const { e, kolom } of daftar(t, bentuk)) {
    const el = taruh(t, e, kolom, tata, n, letak, kecil);
    if (!el) continue;
    const larang = el.z === 'atas' ? [...tengah, ...tulisan] : [];
    if (celah && kolom != null && !e.lintasCelah) larang.push(celah);
    amankan(el, larang);
    letak.push(el);
    for (const z of zonaTeks(el)) tulisan.push({ ...z, dari: el });
  }
  return { letak, larang: [...tengah, ...tulisan, ...(celah ? [celah] : [])] };
}

/** Kotak tulisan elemen (spek.teks) dalam koordinat elemen: poros di (0, 0), sebelum diputar, tidak dibalik. */
export function kotakTeks(el) {
  const [x0, y0, x1, y1] = el.spek.teks || [0, 0, 1, 1], [px, py] = el.titik;
  return { x: (el.cermin ? px - x1 : x0 - px) * el.w, y: (y0 - py) * el.h, w: (x1 - x0) * el.w, h: (y1 - y0) * el.h };
}

/** Kotak tegak di kanvas yang memuat kotak lokal k elemen el setelah diputar. */
export function kotakKanvas(el, k) {
  const c = Math.cos(el.putar * RAD), s = Math.sin(el.putar * RAD);
  const sudut = [[k.x, k.y], [k.x + k.w, k.y], [k.x, k.y + k.h], [k.x + k.w, k.y + k.h]].map(([x, y]) => [el.x + x * c - y * s, el.y + x * s + y * c]);
  const xs = sudut.map(p => p[0]), ys = sudut.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/* ---------- gambar ---------- */

/** Gambar elemen lapisan z ('bawah' atau 'atas'). Yang belum dimuat, gagal, atau dilewati tidak digambar. */
export function gambarElemen(ctx, letak, z) {
  for (const el of letak) {
    if (el.z !== z || el.lewat || !el.g) continue;
    ctx.save();
    if (el.spek.piksel) { // seni piksel: pojok kiri atas gambar tepat di piksel kanvas, tanpa penghalusan
      const kiri = el.x - (el.cermin ? 1 - el.titik[0] : el.titik[0]) * el.w, atas = el.y - el.titik[1] * el.h;
      ctx.translate(el.x + Math.round(kiri) - kiri, el.y + Math.round(atas) - atas);
      ctx.imageSmoothingEnabled = false;
    } else ctx.translate(el.x, el.y);
    if (el.putar) ctx.rotate(el.putar * RAD);
    if (el.cermin) ctx.scale(-1, 1);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(el.g.img, -el.titik[0] * el.w, -el.titik[1] * el.h, el.w, el.h);
    ctx.restore();
  }
}
