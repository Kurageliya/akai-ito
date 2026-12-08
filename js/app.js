// Alur layar Akai Ito, tanpa server (KONSEP.md bagian 7, "Alur layar"):
// Sendiri: DEPAN → KAMERA ×N → HIAS → HASIL      (kamera ditolak → UNGGAH → HIAS)
// Berdua:  DEPAN → SIAPA → KAMERA(kiri) ×N → GANTIAN → KAMERA(kanan, foto kiri di samping) ×N → HIAS → HASIL
// Dari HIAS: ketuk satu foto → KAMERA (satu pose itu) → HIAS
// Beda HP: DEPAN → SIAPA → RUANG ─(pasangan masuk)→ KAMERA serentak/gantian ─(dua kolom penuh)→ HIAS → HASIL
//          link WhatsApp atau kode → MASUK → RUANG (kolom yang kosong)
// Tidak ada foto yang hilang tanpa ditanya: tombol Kembali HP berjalan di dalam aplikasi, Berhenti dan Ulang semua
// bertanya dulu, dan sesi yang belum jadi strip disimpan di IndexedDB (dimuat ulang: lanjut di Hias).
import { BENTUK, posePerOrang } from './bentuk.js';
import { TEMPLATE, LABEL_TEKS, cariTemplate, cocokUntuk } from './template/index.js';
import { renderStrip, siapkanHuruf, isi, isianSesi, teksBawaan, benihBaru, benihDari } from './render.js';
import { siapkanElemen, elemenSiap, SKALA_KECIL } from './elemen.js';
import { FILTER_PILIHAN, NAMA_FILTER } from './filter.js';
import { acakPoseBerdua, acakPoseSendiri } from './pose.js';
import { KOTA } from './kota.js';
import { muatAtur, simpanAtur } from './atur.js';
import { bisaKamera, kameraNyala, bukaKamera, tutupKamera, ambilBingkai, ambilDariBerkas } from './kamera.js';
import { kanvasStrip, kanvas4R, keBlob, bagikan, bisaBagikan, simpanGambar, namaBerkas } from './simpan.js';
import { muatFirebase, sdkTermuat } from './firebase.js';
import { tanya, lembarTerbuka, tutupLembar } from './lembar.js';
import { simpanSesi, muatSesi, hapusSesi } from './ingat.js';
import * as K from './komik.js';
import * as R from './ruang.js';

const atur = muatAtur();
const $ = id => document.getElementById(id);
const $$ = (sel, akar = document) => [...akar.querySelectorAll(sel)];
const tunggu = ms => new Promise(r => setTimeout(r, ms));
const video = $('kam-video');
const kurangGerak = matchMedia('(prefers-reduced-motion: reduce)');
const laptop = matchMedia('(min-width: 900px)');
const layarEl = nama => document.querySelector(`[data-layar="${nama}"]`);
const SISI = ['kiri', 'kanan'];

let layar = 'depan';
let sesi = null;          // sesi foto yang sedang berjalan (KONSEP 7, "Sesi")
let stripTerakhir = null; // sesi yang sudah jadi strip, untuk "Strip tadi"
let sesiTersimpan = null; // sesi yang belum jadi strip, bisa dilanjutkan dari Beranda

/* ================= bantuan umum ================= */

function tampil(nama) {
  layar = nama;
  if (nama !== 'kamera') efekKamera?.berhenti();
  // isian yang masih fokus di layar lama membuat keyboard HP tetap terbuka di layar baru (misalnya kamera)
  if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
  $$('[data-layar]').forEach(el => { el.hidden = el.dataset.layar !== nama; });
  catatRiwayat(nama);
  window.scrollTo(0, 0);
}

function setAktif(el, aktif) {
  el.classList.toggle('aktif', aktif);
  el.setAttribute('aria-pressed', String(aktif));
}

const namaKiri = () => atur.namaKiri.trim();
const namaKanan = () => atur.namaKanan.trim();
const bentukPilihan = () => (atur.mode === 'berdua' ? atur.bentukBerdua : atur.bentukSendiri);
/** Nama untuk ditampilkan. Kosong: "Kamu" untuk kolom HP ini (satu HP: kolom kiri), "Pasangan" untuk yang lain. */
const panggil = (nama, sisi, saya = 'kiri') => (nama || '').trim() || (sisi === saya ? 'Kamu' : 'Pasangan');
const namaOrang = o => panggil(o.nama, o.sisi, sesi?.saya != null ? SISI[sesi.saya] : 'kiri');
const adaFoto = s => !!s && s.orang.some(o => o.foto.some(Boolean));
const hitungFoto = s => s.orang.reduce((t, o) => t + o.foto.filter(Boolean).length, 0);

/** Template terakhir kalau cocok dengan bentuk ini; kalau tidak, Kraft atau yang pertama cocok. */
function templateUntuk(bentukId) {
  const daftar = cocokUntuk(bentukId);
  return daftar.find(t => t.id === atur.template) || daftar.find(t => t.id === 'kraft') || daftar[0];
}

// gambar kecil di Beranda dan pemilih tema: satu benih per halaman, jadi pola acaknya tidak berganti tiap digambar ulang
const BENIH_CONTOH = benihBaru();

/** Sesi tanpa foto, untuk gambar kecil template di Beranda dan pemilih tema. */
function sesiContoh(bentukId) {
  const orang = [{ nama: namaKiri(), kota: atur.kotaKiri, foto: [] }];
  if (BENTUK[bentukId].berdua) orang.push({ nama: namaKanan(), kota: atur.kotaKanan, foto: [] });
  return { mode: atur.mode, bentuk: bentukId, teks: {}, filter: null, orang, benih: BENIH_CONTOH };
}

/** Huruf dan gambar elemen template ini siap, sebelum strip digambar (seperti kanvasStrip di simpan.js). */
const siapkanStrip = (t, s) => Promise.all([siapkanHuruf(t), siapkanElemen(t, s)]);

/** Piksel kanvas strip per px CSS: kepadatan layar, paling besar 2. */
const dprKanvas = () => Math.min(window.devicePixelRatio || 1, 2);

/** Gambar strip ke kanvas berukuran w×h px CSS (tajam di layar retina). opsi diteruskan ke renderStrip. */
function gambarKeKanvas(kanvas, w, h, bentuk, template, s, opsi) {
  const [W, H] = bentuk.kanvas;
  const dpr = dprKanvas();
  kanvas.width = Math.max(1, Math.round(w * dpr));
  kanvas.height = Math.max(1, Math.round(h * dpr));
  kanvas.style.width = `${w}px`;
  kanvas.style.height = `${h}px`;
  const ctx = kanvas.getContext('2d');
  ctx.setTransform(kanvas.width / W, 0, 0, kanvas.height / H, 0, 0);
  return renderStrip(ctx, bentuk, template, s, opsi);
}

const GAMBAR_KECIL = new WeakMap(); // kanvas → cara menggambar isinya yang terakhir

/**
 * Strip kecil setinggi `tinggi` px, dibatasi lebar `lebarMaks`. Tidak menunggu gambar elemen: kalau belum dimuat,
 * strip digambar tanpa elemen dulu, lalu digambar ulang setelah siap (kalau kanvasnya belum dipakai gambar lain).
 * Strip yang cukup kecil memakai gambar elemen versi kecil (SKALA_KECIL), jadi pilihan template tidak memuat gambar
 * penuh semua template; yang lebih besar (pratinjau Beranda) memakai gambar penuh.
 */
function gambarKecil(kanvas, bentuk, template, s, tinggi, lebarMaks = Infinity) {
  const [W, H] = bentuk.kanvas;
  let h = tinggi, w = (h * W) / H;
  if (w > lebarMaks) { w = lebarMaks; h = (w * H) / W; }
  const kecil = (h * dprKanvas()) / H <= SKALA_KECIL;
  const gambar = () => gambarKeKanvas(kanvas, w, h, bentuk, template, s, { kecil });
  GAMBAR_KECIL.set(kanvas, gambar);
  if (!elemenSiap(template, s, kecil)) {
    siapkanElemen(template, s, kecil).then(() => { if (GAMBAR_KECIL.get(kanvas) === gambar && kanvas.isConnected) gambar(); });
  }
  return gambar();
}

/** Strip sebesar mungkin di dalam `wadah`. */
function gambarMuat(kanvas, wadah, bentuk, template, s, opsi) {
  const [W, H] = bentuk.kanvas;
  const k = Math.min(wadah.clientWidth / W, wadah.clientHeight / H);
  if (!(k > 0)) return null;
  return gambarKeKanvas(kanvas, W * k, H * k, bentuk, template, s, opsi);
}

const URL_FOTO = new WeakMap();
/** Foto (kanvas) sebagai URL gambar, untuk <img> dan latar kotak kecil. */
function urlFoto(f) {
  let u = URL_FOTO.get(f);
  if (!u) URL_FOTO.set(f, (u = f.toDataURL('image/jpeg', 0.82)));
  return u;
}

function buatSesi() {
  const berdua = atur.mode === 'berdua';
  const bentukId = bentukPilihan(), t = templateUntuk(bentukId);
  const n = posePerOrang(BENTUK[bentukId]);
  const orang = [{ nama: namaKiri(), kota: atur.kotaKiri.trim(), sisi: 'kiri', foto: Array(n).fill(null) }];
  if (berdua) orang.push({ nama: namaKanan(), kota: atur.kotaKanan.trim(), sisi: 'kanan', foto: Array(n).fill(null) });
  return {
    mode: atur.mode, bentuk: bentukId, tema: t.id, filter: t.foto?.filter || 'asli', teks: {},
    cara: 'satu-hp', orang, pose: berdua ? acakPoseBerdua(n) : [], waktu: null, ruang: null, tanpaKamera: false,
    benih: benihBaru(), // pola acak strip ini (petak, miring foto, goyang bingkai Coretan); tetap waktu template diganti
  };
}

/** Gambar ulang saat ukuran elemen berubah, hanya selama layarnya tampil. */
function amati(el, nama, gambar) {
  new ResizeObserver(() => { if (layar === nama) gambar(); }).observe(el);
}

/* ================= riwayat: tombol Kembali HP ================= */
// Riwayatnya dua lapis: akar (Beranda) dan satu entri untuk layar lain. Kembali dari layar mana pun mendarat
// di akar, lalu padaKembali() memutuskan artinya untuk layar itu: Hasil → Hias, Hias → Beranda (sesi tetap),
// Kamera → tanya dulu, Tema/Atur/Strip tadi → Beranda. Jadi tombol Kembali tidak pernah keluar situs di tengah sesi.

const AKAR = 'depan';
let akarDiSini = true; // entri akar milik dokumen ini (dimuat ulang di layar lain: tidak, entri akarnya dokumen lama)
let menujuAkar = false, antreRiwayat = null, jagaAkar = 0;

const diAkar = () => { const s = history.state; return !s?.layar || (s.layar === AKAR && !s.lembar); };

function catatRiwayat(nama) {
  if (menujuAkar) { antreRiwayat = nama; return; }
  if (nama !== AKAR) {
    if (diAkar()) history.pushState({ layar: nama }, '');
    else history.replaceState({ layar: nama }, '');
  } else if (diAkar() || !akarDiSini) {
    history.replaceState({ layar: AKAR }, '');
    akarDiSini = true;
  } else {
    turunKeAkar();
  }
}

function turunKeAkar() {
  menujuAkar = true;
  antreRiwayat = null;
  clearTimeout(jagaAkar);
  jagaAkar = setTimeout(sampaiAkar, 800); // jaga-jaga kalau popstate tidak datang
  history.back();
}

function sampaiAkar() {
  clearTimeout(jagaAkar);
  menujuAkar = false;
  if (!ruang && layar === AKAR) hapusLinkRuang(); // entri akar bisa masih membawa #ruang= dari link lama
  const n = antreRiwayat;
  antreRiwayat = null;
  if (n) catatRiwayat(n);
}

window.addEventListener('popstate', () => {
  if (menujuAkar) { sampaiAkar(); return; }
  padaKembali();
});

/** Tombol Kembali HP ditekan (sekarang di entri akar). */
function padaKembali() {
  if (!diAkar()) { // tombol Maju ke entri lama: abaikan, kembali ke akar
    if (layar === AKAR) turunKeAkar();
    return;
  }
  if (lembarTerbuka()) { // lembar tanya terbuka: Kembali = batal, tetap di layar ini
    tutupLembar();
    if (layar !== AKAR) catatRiwayat(layar);
    return;
  }
  switch (layar) {
    case AKAR: break;
    case 'hasil': keHias(); break;
    case 'hias': if (bedaHp()) { catatRiwayat('hias'); keluarRuang(); } else keDepan(); break;
    case 'kamera': case 'gantian': catatRiwayat(layar); mintaBerhenti(); break;
    case 'unggah': if (bedaHp()) keRuang(); else keDepan(); break;
    case 'ruang': catatRiwayat('ruang'); keluarRuang(); break;
    case 'masuk': masukKembali(); break;
    default: keDepan();
  }
}

/** Lembar tanya. Di Beranda lembarnya dapat entri riwayat sendiri, supaya tombol Kembali menutupnya. */
async function tanyaLembar(opsi) {
  if (layar === AKAR && diAkar()) history.pushState({ layar: AKAR, lembar: true }, '');
  const nilai = await tanya(opsi);
  if (history.state?.lembar) turunKeAkar();
  return nilai;
}

/* ================= sesi tersimpan (IndexedDB) ================= */
// Foto disimpan sebagai JPEG sekali per foto (blobnya diingat), jadi menyimpan ulang tidak mengompres ulang.

const JPEG = new WeakMap();
function blobFoto(c) {
  let j = JPEG.get(c);
  if (!j) JPEG.set(c, (j = new Promise(r => c.toBlob(r, 'image/jpeg', 0.92))));
  return j;
}
let antreIngat = Promise.resolve(), tundaIngat = 0, nomorIngat = 0;

/** Simpan sesi sekarang (sebentar lagi, atau segera). Beda HP tidak: ruangnya yang mengingat. */
function ingatSesi(segera = false) {
  const s = sesi;
  if (!s || s.ruang) return;
  clearTimeout(tundaIngat);
  const n = ++nomorIngat;
  const tulis = () => {
    antreIngat = antreIngat.then(async () => {
      if (n !== nomorIngat) return;
      if (!adaFoto(s)) { await hapusSesi(); return; }
      const data = await keDataSesi(s);
      if (n === nomorIngat) await simpanSesi(data);
    }).catch(e => console.warn('ingat sesi:', e));
  };
  if (segera) tulis(); else tundaIngat = setTimeout(tulis, 300);
}

/** Sesi selesai atau dibuang: hapus dari IndexedDB. */
function lupakanSesi() {
  clearTimeout(tundaIngat);
  nomorIngat++;
  sesiTersimpan = null;
  antreIngat = antreIngat.then(() => hapusSesi()).catch(e => console.warn('hapus sesi:', e));
}

async function keDataSesi(s) {
  return {
    versi: 1, mode: s.mode, bentuk: s.bentuk, tema: s.tema, filter: s.filter, teks: { ...s.teks }, cara: s.cara,
    pose: s.pose, waktu: s.waktu ? s.waktu.getTime() : null, tanpaKamera: !!s.tanpaKamera, benih: s.benih, disimpan: Date.now(),
    orang: await Promise.all(s.orang.map(async o => ({
      nama: o.nama, kota: o.kota, sisi: o.sisi, foto: await Promise.all(o.foto.map(f => (f ? blobFoto(f) : null))),
    }))),
  };
}

async function blobKeKanvas(blob) {
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close?.();
  JPEG.set(c, Promise.resolve(blob));
  return c;
}

async function dariDataSesi(d) {
  if (!d || d.versi !== 1 || !BENTUK[d.bentuk] || !Array.isArray(d.orang)) return null;
  const n = posePerOrang(BENTUK[d.bentuk]);
  const orang = await Promise.all(d.orang.map(async o => ({
    nama: o.nama || '', kota: o.kota || '', sisi: o.sisi,
    foto: await Promise.all(Array.from({ length: n }, (_, i) => (o.foto?.[i] ? blobKeKanvas(o.foto[i]).catch(() => null) : null))),
  })));
  return {
    mode: d.mode, bentuk: d.bentuk, tema: cariTemplate(d.tema).id, filter: d.filter || 'asli', teks: d.teks || {},
    cara: d.cara || 'satu-hp', orang, pose: d.pose || [], waktu: d.waktu ? new Date(d.waktu) : null, ruang: null,
    tanpaKamera: !!d.tanpaKamera, benih: Number.isInteger(d.benih) ? d.benih : benihBaru(), // sesi lama: belum punya benih
  };
}

/** Lanjutkan sesi yang tersimpan, di Hias. */
function lanjutkanSesi() {
  if (!sesiTersimpan) return;
  sesi = sesiTersimpan;
  sesiTersimpan = null;
  sesi.tersimpan = false;
  keHias();
}

/* ================= Beranda ================= */

function keDepan() {
  // sesi yang belum jadi strip tetap bisa dilanjutkan dari Beranda
  if (sesi && !sesi.ruang && adaFoto(sesi) && !sesi.tersimpan) {
    sesiTersimpan = sesi;
    ingatSesi(true);
  }
  tutupKamera(video);
  bilik.id++;
  sesi = null;
  gambarDepan();
  tampil('depan');
}

function gambarDepan() {
  const berdua = atur.mode === 'berdua';
  $$('#depan-mode button').forEach(b => setAktif(b, b.dataset.mode === atur.mode));
  $('depan-jumlah').hidden = !berdua;
  $('depan-cara-blok').hidden = !berdua;
  $('depan-bentuk').hidden = berdua;
  $('depan-tanya').textContent = berdua ? 'Hari ini foto berapa?' : 'Mau bentuk apa?';

  const bentukId = bentukPilihan(), b = BENTUK[bentukId];
  $$('[data-layar="depan"] [data-bentuk]').forEach(el => setAktif(el, el.dataset.bentuk === bentukId));
  $$('#depan-cara [data-cara]').forEach(el => setAktif(el, el.dataset.cara === atur.cara));
  $('depan-punya-kode').hidden = !berdua || atur.cara !== 'beda-hp';
  // beda HP: langkah berikutnya membuat ruang (kodenya muncul di sana), belum memotret
  $('depan-mulai').textContent = berdua && atur.cara === 'beda-hp' ? 'Buat ruang' : 'Mulai foto';

  const tag = (id, nama, kota) => {
    $(id).querySelector('b').textContent = nama;
    $(id).querySelector('span').textContent = kota;
  };
  const saya = berdua && atur.cara === 'beda-hp' ? atur.sisiSaya : 'kiri';
  tag('depan-tag-kiri', panggil(namaKiri(), 'kiri', saya), atur.kotaKiri.trim());
  tag('depan-tag-kanan', panggil(namaKanan(), 'kanan', saya), atur.kotaKanan.trim());

  const t = templateUntuk(bentukId);
  $('depan-tpl-nama').textContent = t.nama;
  gambarKecil($('depan-tpl-mini'), b, t, sesiContoh(bentukId), 40, 34);
  $('depan-catatan').hidden = berdua;
  $('depan-catatan').textContent = `${posePerOrang(b)} foto, hitung mundur ${atur.hitung} detik${atur.otomatis ? '' : ', jepret manual'}`;
  $('depan-album').hidden = !stripTerakhir;
  gambarLanjut();
  gambarHero();
}

function gambarLanjut() {
  const s = sesiTersimpan, ada = adaFoto(s);
  $('depan-lanjut').hidden = !ada;
  if (!ada) return;
  const b = BENTUK[s.bentuk], semua = posePerOrang(b) * s.orang.length;
  const nama = s.orang.map(o => o.nama.trim()).filter(Boolean).join(' & ');
  $('depan-lanjut-teks').textContent = `${hitungFoto(s)} dari ${semua} foto${nama ? `, ${nama}` : ''}`;
  gambarKecil($('depan-lanjut-kanvas'), b, cariTemplate(s.tema), s, 46, 40);
}

/**
 * Gambar kalian di dua panel miring (krem kiri, merah muda kanan) seperti mockup: gambarnya keluar dari bingkai atas,
 * dan tangan yang memegang benang ada tepat di celah. Sendiri: satu panel krem dengan contoh bentuk strip.
 */
function gambarHero() {
  const hero = $('depan-hero'), svg = $('depan-hero-svg');
  const w = hero.clientWidth, h = hero.clientHeight;
  if (!w || !h) return;
  const berdua = atur.mode === 'berdua';
  hero.classList.toggle('sendiri', !berdua);
  $('depan-pratinjau').hidden = berdua;
  if (!berdua) {
    K.pasang(svg, w, h, K.panel(K.kotak(w, h), K.WARNA.kiri));
    const id = atur.bentukSendiri;
    gambarKecil($('depan-pratinjau'), BENTUK[id], templateUntuk(id), sesiContoh(id), h - 48, w - 120);
    return;
  }
  const k = h / 360;
  const p = K.duaPanel(w, h, (w * 201) / 358, 30 * k);
  K.pasang(svg, w, h, K.panel(p.kiri, K.WARNA.kiri) + K.panel(p.kanan, K.WARNA.kanan));
  const img = $('depan-gambar'), gh = 452 * k, gw = (gh * 660) / 884;
  const atas = h + 12 * k - gh, yTangan = atas + 0.63 * gh;
  Object.assign(img.style, { width: `${gw}px`, height: `${gh}px`, bottom: `${-12 * k}px`, left: `${p.tengah(yTangan) - 0.55 * gw}px` });
}
amati($('depan-hero'), 'depan', gambarHero);

$$('#depan-mode button').forEach(b => b.addEventListener('click', () => {
  atur.mode = b.dataset.mode;
  simpanAtur(atur);
  gambarDepan();
}));
$$('[data-layar="depan"] [data-bentuk]').forEach(b => b.addEventListener('click', () => {
  const id = b.dataset.bentuk;
  if (BENTUK[id].berdua) atur.bentukBerdua = id; else atur.bentukSendiri = id;
  simpanAtur(atur);
  gambarDepan();
}));
$$('#depan-cara [data-cara]').forEach(b => b.addEventListener('click', () => {
  atur.cara = b.dataset.cara;
  simpanAtur(atur);
  gambarDepan();
  if (atur.cara === 'beda-hp') muatFirebase().catch(() => {}); // disiapkan dulu, supaya Buat ruang tidak menunggu
}));
$('depan-punya-kode').addEventListener('click', () => keMasuk(null));
$('depan-ganti').addEventListener('click', keTemplate);
$('depan-atur').addEventListener('click', keAtur);
$('depan-album').addEventListener('click', keAlbum);
$('depan-lanjut-buka').addEventListener('click', lanjutkanSesi);
$('depan-lanjut-buang').addEventListener('click', async () => {
  if (!sesiTersimpan) return;
  const p = await tanyaLembar({
    judul: 'Buang strip tadi?',
    teks: `${hitungFoto(sesiTersimpan)} foto di strip itu akan hilang.`,
    pilihan: [{ label: 'Simpan saja', nilai: null }, { label: 'Buang fotonya', nilai: 'buang', gaya: 'putih' }],
  });
  if (p !== 'buang') return;
  lupakanSesi();
  gambarDepan();
});
let mulaiDitekan = false;
$('depan-mulai').addEventListener('click', async () => {
  if (mulaiDitekan) return;
  siapkanEfek(); // efek wajah yang diingat mulai dimuat sekarang, supaya siap sebelum hitung mundur pertama
  mulaiDitekan = true;
  await sesiTerbaca; // halaman baru dibuka: strip yang belum jadi dibaca dulu (biasanya sudah), supaya tidak tertimpa
  mulaiDitekan = false;
  if (layar !== AKAR) return;
  if (adaFoto(sesiTersimpan)) {
    const p = await tanyaLembar({
      judul: 'Strip tadi belum jadi',
      teks: `${hitungFoto(sesiTersimpan)} foto tadi masih ada. Kalau mulai baru, foto itu hilang.`,
      pilihan: [{ label: 'Lanjutkan strip tadi', nilai: 'lanjut' }, { label: 'Mulai baru', nilai: 'baru', gaya: 'putih' }],
    });
    if (p === 'lanjut') { lanjutkanSesi(); return; }
    if (p !== 'baru') return;
    lupakanSesi();
    gambarDepan();
  }
  if (atur.mode === 'berdua') { keSiapa(); return; }
  sesi = buatSesi();
  mulaiFoto();
});

/* ================= Kenalan ================= */

const ISIAN_SIAPA = { 'nama-kiri': 'namaKiri', 'kota-kiri': 'kotaKiri', 'nama-kanan': 'namaKanan', 'kota-kanan': 'kotaKanan' };

function keSiapa() {
  for (const [id, k] of Object.entries(ISIAN_SIAPA)) $(id).value = atur[k];
  gambarSiapa();
  tampil('siapa');
  gambarKenalan();
}

let siapaSibuk = false, galatSiapa = '';

function gambarSiapa() {
  const n1 = namaKiri(), n2 = namaKanan();
  const beda = atur.cara === 'beda-hp';
  $('siapa-saya').hidden = !beda;
  $('siapa-tanya').textContent = beda ? 'Kamu yang mana?' : 'Siapa di kiri, siapa di kanan?';
  if (beda) {
    // beda HP: cukup namamu sendiri; pasangan mengisi atau membetulkan namanya waktu masuk lewat link
    const saya = atur.sisiSaya, namaSaya = saya === 'kiri' ? n1 : n2, namaDia = saya === 'kiri' ? n2 : n1;
    $$('#siapa-saya [data-sisi]').forEach(b => {
      b.textContent = (b.dataset.sisi === 'kiri' ? n1 : n2) || `Kolom ${b.dataset.sisi}`;
      setAktif(b, b.dataset.sisi === saya);
    });
    $('siapa-ket').textContent = `${namaSaya || 'Kamu'} di kolom ${saya}. ${namaDia || 'Pasanganmu'} masuk lewat link dan mengisi kolom ${R.lawan(saya)}. Kota dipakai tema yang menampilkan jarak.`;
    $('siapa-mulai').textContent = siapaSibuk ? 'Membuat ruang...' : 'Buat ruang';
    $('siapa-mulai').disabled = !namaSaya || siapaSibuk;
    $('siapa-catatan').textContent = galatSiapa || 'Isi namamu dulu';
    $('siapa-catatan').hidden = !galatSiapa && !!namaSaya;
    return;
  }
  $('siapa-ket').textContent = 'Nama dipakai di strip. Kota dipakai tema yang menampilkan jarak.';
  const siap = !!(n1 && n2);
  $('siapa-mulai').textContent = 'Lanjut';
  $('siapa-mulai').disabled = !siap;
  $('siapa-catatan').textContent = !n1 && !n2 ? 'Isi nama dua-duanya dulu' : `Isi nama ${n1 ? 'yang kanan' : 'yang kiri'} dulu`;
  $('siapa-catatan').hidden = siap;
}

/** Dua panel bertumpuk: krem (kiri) dengan sisi bawah miring, merah muda (kanan) dengan sisi atas miring, benang di celah. */
function gambarKenalan() {
  const wadah = $('siapa-panel'), a = wadah.querySelector('.orang.kiri'), b = wadah.querySelector('.orang.kanan');
  const w = wadah.clientWidth, h = wadah.clientHeight;
  if (!w || !h) return;
  const s = parseFloat(getComputedStyle(wadah).getPropertyValue('--miring')) || 34, i = 1.25;
  const aBawah = a.offsetTop + a.offsetHeight, bAtas = b.offsetTop;
  const A = [[i, i], [w - i, i], [w - i, aBawah - s - i], [i, aBawah - i]];
  const B = [[i, bAtas + s + i], [w - i, bAtas + i], [w - i, h - i], [i, h - i]];
  const yCelah = x => aBawah - (s * x) / w + (bAtas + s - aBawah) / 2;
  const cx = w * 0.48;
  K.pasang($('siapa-svg'), w, h, K.panel(A, K.WARNA.kiri) + K.panel(B, K.WARNA.kanan)
    + K.benangSimpul(40, yCelah(40) - 6, cx, yCelah(cx), w - 38, yCelah(w - 38) - 8, 1.4, 10));
}
amati($('siapa-panel'), 'siapa', gambarKenalan);

for (const [id, k] of Object.entries(ISIAN_SIAPA)) {
  $(id).addEventListener('input', () => {
    atur[k] = $(id).value;
    simpanAtur(atur);
    gambarSiapa();
  });
}
$('siapa-tukar').addEventListener('click', () => {
  [atur.namaKiri, atur.namaKanan] = [atur.namaKanan, atur.namaKiri];
  [atur.kotaKiri, atur.kotaKanan] = [atur.kotaKanan, atur.kotaKiri];
  atur.sisiSaya = R.lawan(atur.sisiSaya); // orangnya ikut pindah kolom
  simpanAtur(atur);
  for (const [id, k] of Object.entries(ISIAN_SIAPA)) $(id).value = atur[k];
  gambarSiapa();
});
$$('#siapa-saya [data-sisi]').forEach(b => b.addEventListener('click', () => {
  atur.sisiSaya = b.dataset.sisi;
  simpanAtur(atur);
  gambarSiapa();
}));
$$('[data-kembali]').forEach(b => b.addEventListener('click', () => { galatSiapa = ''; keDepan(); }));
$('siapa-mulai').addEventListener('click', () => {
  if (atur.cara === 'beda-hp') { buatRuangBaru(); return; }
  if (!namaKiri() || !namaKanan()) return;
  sesi = buatSesi();
  mulaiFoto();
});

/* ================= Kamera ================= */

// serentak (beda HP): jepretnya mengikuti jadwal bersama di ruang, bukan hitung mundur HP ini
const bilik = { antrean: [], i: 0, lanjut: null, batal: null, id: 0, status: 'diam', ide: '', serentak: false, target: 0, pesan: '', minta: null, sisi: 'kiri', menunggu: false };
const sekarang = () => bilik.antrean[bilik.i];
const cerminAktif = () => atur.cermin && atur.kamera === 'user';
const layarKamera = layarEl('kamera');

// efek wajah (wajah/kamera-efek.js): modulnya dimuat saat Mulai foto ditekan, ruang beda HP dibuka, atau kamera
// dibuka, dan efek yang diingat langsung mulai dimuat, supaya biasanya sudah siap sebelum hitung mundur pertama.
// Belum siap: hitung mundur ditahan ("Menyiapkan efek..."), paling lama BATAS_EFEK, lalu Asli. Asli = video biasa,
// pelacak tidak dimuat, tanpa kanvas dan tanpa putaran.
const BATAS_EFEK = 20000;
let efekKamera = null, efekJanji = null;
function siapkanEfek() {
  efekJanji ||= import('./wajah/kamera-efek.js')
    .then(m => {
      efekKamera = m.pasangEfekKamera({
        baki: $('kam-efek'), sel: $('kam-langsung'), video, cermin: cerminAktif,
        // pemuatan yang menahan halaman beberapa detik tidak boleh jatuh di tengah hitung mundur
        bolehBerat: () => layar !== 'kamera' || bilik.status !== 'hitung',
        padaMuat: efekBerubah,
      });
      efekKamera.siapkan();
      if (layar === 'kamera' && kameraNyala()) efekKamera.mulai();
    })
    .catch(e => {
      console.warn('Efek wajah tidak tersedia:', e?.message || e);
      $('kam-efek').hidden = true;
    });
  return efekJanji;
}

/** Efek mulai atau selesai dimuat: kabari ruang (beda HP) dan perbarui layar yang menunggunya. */
function efekBerubah() {
  kabarkanMuat();
  if (!sesi) return;
  if (layar === 'ruang' && ruang) gambarRuang();
  else if (layar === 'kamera') { if (bilik.serentak) langkahSerentak(); else perbaruiKamera(); }
}

/** Sebelum hitung mundur: efek yang dipilih belum siap? Tahan dulu. Hasil false kalau sementara itu pose berganti. */
async function tungguEfek(id) {
  if (!efekKamera) await siapkanEfek(); // baru saja Mulai: modulnya belum termuat
  if (efekKamera?.memuat()) {
    bilik.menunggu = true;
    perbaruiKamera();
    await efekKamera.tungguSiap(BATAS_EFEK);
    bilik.menunggu = false;
    if (layar === 'kamera' && sesi) perbaruiKamera();
  }
  return id === bilik.id && layar === 'kamera' && !lembarTerbuka();
}

/** Foto semua pose dari awal: berdua, orang kiri dulu lalu gantian. */
function mulaiFoto() {
  siapkanElemen(cariTemplate(sesi.tema), sesi); // dimuat selagi foto, supaya Hias tidak menunggu
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  const antrean = Array.from({ length: n }, (_, i) => ({ orang: 0, idx: i }));
  keKamera(antrean, sesi.mode === 'berdua' ? keGantian : keHias, null);
}

/** batal: dipanggil Berhenti kalau tidak ada foto yang hilang (ulang satu foto, beda HP). null: Berhenti bertanya dulu. */
async function keKamera(antrean, lanjut, batal, serentak = false) {
  Object.assign(bilik, { antrean, i: 0, lanjut, batal, status: 'diam', serentak, target: 0, pesan: '', menunggu: false });
  bilik.id++;
  $('kam-rana').disabled = serentak;
  if (!bisaKamera()) {
    keUnggah('Browser ini tidak bisa membuka kamera. Pilih foto dari galeri saja, satu per pose.', false);
    return;
  }
  aturLayarKamera();
  tampil('kamera');
  siapkanEfek();
  perbaruiKamera();
  if (!kameraNyala()) {
    try {
      await bukaKamera(video, atur.kamera);
    } catch (e) {
      if (layar !== 'kamera') return;
      const pesan = e?.name === 'NotAllowedError' ? 'Izin kamera ditolak.'
        : e?.name === 'NotFoundError' ? 'Kamera tidak ditemukan.' : 'Kamera tidak bisa dibuka.';
      keUnggah(`${pesan} Pilih foto dari galeri saja, satu per pose.`, true);
      return;
    }
    if (layar !== 'kamera') { tutupKamera(video); return; } // sudah berhenti selagi kamera dibuka
  }
  sesi.tanpaKamera = false;
  video.classList.toggle('cermin', cerminAktif());
  aturBidik();
  efekKamera?.mulai();
  siapkanPose();
}

function aturLayarKamera() {
  layarKamera.classList.toggle('sendiri', sesi.mode !== 'berdua');
  layarKamera.classList.toggle('tanpa-pose', !atur.idePose);
  $('kam-hitung').textContent = '';
}

/*
 * Jendela bidik. Panel kamera = kotak foto yang benar-benar diambil (rasio kotak bentuk ini), sebesar yang muat.
 * Berdua: kamera di kolom si pemotret, foto pasangan di baris yang sama di sebelahnya (kosong: panel putus-putus
 * warna pasangan), dipisah celah miring dengan benang bersimpul setinggi tangan. Di HP, kalau dua panel sama lebar
 * terlalu pendek, panel kamera dapat dua pertiga lebar dan foto pasangan diintip dari sisi celah.
 */
const CELAH = 14;
function aturBidik() {
  if (!sesi || layar !== 'kamera') return;
  const tengah = $('kam-tengah'), bidik = $('kam-bidik'), baris = $('kam-baris');
  const r = BENTUK[sesi.bentuk].rasio, berdua = sesi.mode === 'berdua', lebar = laptop.matches;
  let W, H;
  if (lebar) {
    bidik.style.height = '';
    const cs = getComputedStyle(bidik);
    W = bidik.clientWidth;
    H = bidik.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  } else {
    let lain = 0;
    for (const e of tengah.children) {
      if (e === bidik) continue;
      const cs = getComputedStyle(e);
      if (cs.display !== 'none') lain += e.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    }
    W = tengah.clientWidth;
    H = tengah.clientHeight - lain;
  }
  W = Math.max(W, 160);
  H = Math.max(H, 140);
  let wL, wP = 0, m = 0;
  if (!berdua) wL = Math.min(W, H * r);
  else {
    // intip: panel pasangan ~30% lebar (paling sedikit 96 px); panel kamera sisanya, ditambah lebar miringnya
    const sama = (W - CELAH) / 2, intip = !lebar && sama / r < H * 0.8;
    const lebarIntip = Math.max(96, (W - CELAH) * 0.3);
    wL = Math.min(intip ? (W - CELAH - lebarIntip) / (1 - 0.06 / r) : sama, H * r);
    m = Math.round((wL / r) * 0.06);
    wP = intip ? Math.min(wL, W - CELAH - wL + m) : wL + m;
  }
  const h = wL / r, total = berdua ? wL + wP + CELAH - m : wL;
  baris.style.width = `${total}px`;
  baris.style.height = `${h}px`;
  if (!lebar) bidik.style.height = `${h}px`;

  const L = $('kam-langsung'), P = $('kam-pasangan');
  const pasangSel = (el, x, w, titik) => {
    el.style.left = `${x}px`;
    el.style.width = `${w}px`;
    el.style.clipPath = `polygon(${titik.map(([a, b]) => `${a}px ${b}px`).join(',')})`;
  };
  let svg;
  if (!berdua) {
    pasangSel(L, 0, wL, [[0, 0], [wL, 0], [wL, h], [0, h]]);
    L.style.clipPath = 'inset(0 round 6px)';
    svg = K.panel(K.kotak(wL, h), null);
  } else {
    // kotak kiri [0, a], kotak kanan [b, total]; celah miring, bagian atas lebih ke kanan
    const kiriHidup = bilik.sisi === 'kiri', a = kiriHidup ? wL : wP, b = a + CELAH - m;
    const tKiri = [[0, 0], [a, 0], [a - m, h], [0, h]], tKanan = [[m, 0], [total - b, 0], [total - b, h], [0, h]];
    pasangSel(kiriHidup ? L : P, 0, a, tKiri);
    pasangSel(kiriHidup ? P : L, b, total - b, tKanan);
    const kosong = $('kam-intip').hidden;
    svg = K.panel(tKiri, null, { r: 3, dalam: !kiriHidup && kosong ? 10 : 0 })
      + K.panel(tKanan.map(([x, y]) => [x + b, y]), null, { r: 3, dalam: kiriHidup && kosong ? 10 : 0 });
    const y = h * 0.5, cx = a - m / 2 + CELAH / 2, k = Math.min(1.5, Math.max(1.1, h / 220));
    svg += K.benangSimpul(cx - 50 * k, y + 9 * k, cx, y, cx + 50 * k, y + 9 * k, k, -3 * k);
  }
  K.pasang($('kam-svg'), total, h, svg);
  $('kam-hitung').style.fontSize = `${Math.round(Math.min(120, h * (berdua ? 0.5 : 0.42)))}px`;
}
amati(layarKamera, 'kamera', aturBidik);

/** Satu foto yang sudah ada difoto lagi (dari Hias). Kotak yang masih kosong bukan ulang. */
const ulangSatu = s => !!s && bilik.antrean.length === 1 && !bilik.serentak && !!sesi.orang[s.orang].foto[s.idx];

/** Judul, ide pose, foto pasangan, dan simpul kemajuan untuk pose sekarang. */
function perbaruiKamera() {
  const s = sekarang();
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  const ulang = n > 1 && ulangSatu(s);
  if (sesi.mode === 'berdua') {
    if (s) {
      const o = sesi.orang[s.orang], pasangan = sesi.orang[1 - s.orang];
      bilik.sisi = SISI[s.orang];
      $('kam-judul').textContent = bilik.serentak ? `${namaOrang(o)} & ${namaOrang(pasangan)}` : `Giliran ${namaOrang(o)}`;
      $('kam-sub').textContent = ulang ? `Ulang foto ${s.idx + 1}` : `Foto ${s.idx + 1} dari ${n}`;
      const p = sesi.pose[s.idx];
      $('kam-pose-teks').textContent = p ? isi(s.orang === 0 ? p.kiri : p.kanan, { pasangan: namaOrang(pasangan) }) : '';
      // foto pasangan di baris yang sama; serentak: foto pasangan yang terakhir masuk sampai baris ini ikut dia jepret
      let f = pasangan.foto[s.idx];
      for (let j = s.idx - 1; bilik.serentak && !f && j >= 0; j--) f = pasangan.foto[j];
      const sisiP = SISI[1 - s.orang];
      $('kam-langsung').className = `sel langsung ${bilik.sisi}`;
      $('kam-pasangan').className = `sel pasangan ${sisiP}`;
      $('kam-intip').hidden = !f;
      if (f) $('kam-intip').src = urlFoto(f);
      $('kam-intip').style.objectPosition = s.orang === 0 ? 'left center' : 'right center'; // sisi celah yang terlihat
      $('kam-kosong').textContent = f ? '' : `Foto ${namaOrang(pasangan)} nanti di sini`;
      $('kam-intip-nama').textContent = namaOrang(pasangan);
      $('kam-intip-nama').className = `chip ${sisiP}`;
      $('kam-aku').className = `chip ${bilik.sisi}`;
    }
  } else {
    bilik.sisi = 'kiri';
    $('kam-langsung').className = 'sel langsung kiri';
    if (s) $('kam-judul').textContent = ulang ? `Ulang foto ${s.idx + 1}` : `Foto ${s.idx + 1} dari ${n}`;
    $('kam-sub').textContent = '';
    $('kam-pose-teks').textContent = s && atur.idePose ? `Coba: ${bilik.ide}` : '';
  }
  gambarMaju(s, n);
  $('kam-ket').textContent = teksKamera(s, n);
  aturBidik();
}

/** Satu simpul untuk tiap foto yang sudah, garis merah untuk yang sekarang, garis putus-putus untuk yang belum. */
function gambarMaju(s, n) {
  const oi = s ? s.orang : (bilik.antrean[0]?.orang ?? 0);
  const foto = sesi.orang[oi].foto, kini = s ? s.idx : -1;
  const wadah = $('kam-maju');
  wadah.classList.toggle('banyak', n > 6);
  wadah.replaceChildren(...foto.map((f, j) => {
    if (f && j !== kini) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 44 14');
      svg.innerHTML = '<use href="#simpul"/>';
      return svg;
    }
    const i = document.createElement('i');
    i.className = j === kini ? 'kini' : 'nanti';
    return i;
  }));
  const sudah = foto.filter((f, j) => f && j !== kini).length;
  wadah.setAttribute('aria-label', `${sudah} dari ${n} foto sudah${s ? `, sekarang foto ${s.idx + 1}` : ''}`);
}

function teksKamera(s, n) {
  if (bilik.menunggu) return 'Menyiapkan efek...';
  if (bilik.serentak) return bilik.pesan;
  const tombol = atur.otomatis ? 'Jepret otomatis, atau tekan tombol merah.' : 'Tekan tombol merah untuk mulai hitung mundur.';
  if (sesi.mode !== 'berdua' || !s) return tombol;
  const o = sesi.orang[s.orang], p = sesi.orang[1 - s.orang];
  const k = p.foto.filter(Boolean).length;
  if (ulangSatu(s)) return `Ulang foto ${s.idx + 1} punya ${namaOrang(o)}.`;
  if (bedaHp()) return k === n ? `Kolom ${namaOrang(p)} sudah penuh.` : `${namaOrang(p)} sudah foto ${k} dari ${n}.`;
  if (bilik.antrean.length === 1) return `Foto ${s.idx + 1} punya ${namaOrang(o)}.`;
  return s.orang === 1 ? `Kolom ${namaOrang(p)} sudah penuh. Tinggal kolom ${namaOrang(o)}.` : `Habis ini giliran ${namaOrang(p)}.`;
}

function siapkanPose(ideBaru = true) {
  bilik.status = 'diam';
  const id = ++bilik.id;
  if (bilik.serentak) { bilik.target = 0; langkahSerentak(); return; }
  if (sesi.mode === 'sendiri' && (ideBaru || !bilik.ide)) bilik.ide = acakPoseSendiri(bilik.ide);
  perbaruiKamera();
  if (atur.otomatis) {
    const jeda = bilik.i === 0 ? 1200 : atur.jedaAntarPose * 1000;
    setTimeout(async () => {
      if (id === bilik.id && layar === 'kamera' && !lembarTerbuka() && await tungguEfek(id)) hitungMundur();
    }, jeda);
  }
}

async function hitungMundur() {
  const id = ++bilik.id;
  bilik.status = 'hitung';
  for (let n = atur.hitung; n > 0; n--) {
    $('kam-hitung').textContent = n;
    await tunggu(1000);
    if (id !== bilik.id || layar !== 'kamera') return;
  }
  jepret();
}

async function jepret() {
  const s = sekarang();
  if (!s || !video.videoWidth) return;
  bilik.id++;
  bilik.status = 'jepret';
  $('kam-hitung').textContent = '';
  // efek wajah: bingkai ini dibekukan sekarang, efeknya digambar sesudah kilat mulai (kilat tidak menunggu)
  const beku = efekKamera?.bekukan();
  let foto = beku ? null : ambilBingkai(video, $('kam-langsung'), cerminAktif());
  const kilat = $('kam-kilat');
  kilat.classList.remove('nyala');
  void kilat.offsetWidth;
  kilat.classList.add('nyala');
  const jeda = tunggu(450); // dihitung dari kilat: foto efek dibuat di dalam jeda ini, pose berikutnya tidak mundur
  if (beku) {
    foto = await efekKamera.jadikan(beku, $('kam-langsung'));
    if (!sesi) return; // sesi dihentikan selagi foto dibuat
  }
  sesi.orang[s.orang].foto[s.idx] = foto;
  sesi.waktu ||= new Date();
  sesi.tersimpan = false;
  kirimFotoku(s.idx, foto);
  ingatSesi();
  bilik.i++;
  perbaruiKamera(); // simpul untuk foto ini langsung terikat
  await jeda;
  if (layar !== 'kamera') return;
  if (bilik.serentak) { bilik.status = 'diam'; langkahSerentak(); }
  else if (bilik.i >= bilik.antrean.length) bilik.lanjut();
  else siapkanPose();
}

/** Hentikan hitung mundur yang sedang jalan (lembar Berhenti terbuka). */
function jedaKamera() {
  bilik.id++;
  if (bilik.status !== 'jepret') bilik.status = 'diam';
  $('kam-hitung').textContent = '';
}

/** "3 foto Ayu dan 2 foto Bima", atau "2 foto" di mode sendiri. */
function teksHilang(s) {
  return s.orang.map(o => [o.foto.filter(Boolean).length, o]).filter(([k]) => k > 0)
    .map(([k, o]) => (s.mode === 'berdua' ? `${k} foto ${namaOrang(o)}` : `${k} foto`)).join(' dan ');
}

/**
 * Berhenti (tombol, Esc, atau tombol Kembali HP) di kamera atau layar serah HP. Ulang satu foto dan beda HP tidak
 * menghilangkan apa pun, jadi langsung kembali. Selain itu bertanya dulu, dengan "Lanjut foto" sebagai pilihan aman.
 */
async function mintaBerhenti() {
  if (lembarTerbuka() || !sesi) return;
  if (layar === 'kamera') {
    jedaKamera();
    if (bilik.batal) { tutupKamera(video); bilik.batal(); return; }
  }
  if (!adaFoto(sesi)) { berhentiSesi(); return; }
  const p = await tanyaLembar({
    judul: 'Berhenti foto?',
    teks: `${teksHilang(sesi)} akan hilang.`,
    pilihan: [
      { label: 'Lanjut foto', nilai: 'lanjut' },
      { label: 'Hias yang sudah ada', nilai: 'hias', gaya: 'putih' },
      { label: 'Berhenti dan hapus foto', nilai: 'hapus', gaya: 'tautan' },
    ],
    aman: 'lanjut',
  });
  if (p === 'hias') { keHias(); return; }
  if (p === 'hapus') { berhentiSesi(); return; }
  if (layar === 'kamera') {
    if (bilik.serentak) langkahSerentak(); else siapkanPose(false);
  }
}

function berhentiSesi() {
  tutupKamera(video);
  bilik.id++;
  sesi = null;
  lupakanSesi();
  gambarDepan();
  tampil('depan');
}

$('kam-rana').addEventListener('click', async () => {
  if (bilik.serentak || bilik.status === 'jepret' || bilik.menunggu || !kameraNyala()) return;
  // efek yang dipilih belum siap: tahan dulu (hitung mundur otomatis yang sedang ditunggu ikut batal), lalu lanjut.
  // Hitung mundur yang sudah jalan tidak ditahan: fotonya pakai efek kalau sudah siap, kalau belum foto biasa.
  if (bilik.status !== 'hitung' && (!efekKamera || efekKamera.memuat()) && !(await tungguEfek(++bilik.id))) return;
  if (bilik.status === 'hitung' || atur.otomatis) jepret();
  else hitungMundur();
});
$('kam-ide').addEventListener('click', () => {
  bilik.ide = acakPoseSendiri(bilik.ide);
  $('kam-pose-teks').textContent = `Coba: ${bilik.ide}`;
});
$('kam-berhenti').addEventListener('click', mintaBerhenti);

async function balikKamera() {
  const lama = atur.kamera;
  atur.kamera = lama === 'user' ? 'environment' : 'user';
  bilik.id++;
  $('kam-hitung').textContent = '';
  try {
    await bukaKamera(video, atur.kamera);
  } catch {
    atur.kamera = lama;
    await bukaKamera(video, lama).catch(() => {});
  }
  simpanAtur(atur);
  video.classList.toggle('cermin', cerminAktif());
  efekKamera?.berhenti(); // aliran kamera baru: putaran efek mulai lagi di video yang baru
  efekKamera?.mulai();
  siapkanPose(false);
}
$('kam-balik').addEventListener('click', balikKamera);

/* ================= Serah HP ================= */

function keGantian() {
  const [a, b] = sesi.orang;
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  $('gantian-judul').textContent = `Kasih HP ke ${namaOrang(b)}`;
  $('gantian-teks').textContent = `Kolom ${namaOrang(a)} sudah penuh. Sekarang giliran ${namaOrang(b)}.`;
  $('gantian-mulai').textContent = `Aku ${namaOrang(b)}, mulai`;
  $('gantian-ulang').textContent = `${namaOrang(a)} mau ulang foto dulu`;
  const kolom = (el, o) => {
    el.className = `serah-kol ${o.sisi}`;
    el.style.setProperty('--n', n);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `Kolom ${namaOrang(o)}: ${o.foto.filter(Boolean).length} dari ${n} foto`);
    el.replaceChildren(...o.foto.map(f => {
      const i = document.createElement('i');
      if (f) i.style.backgroundImage = `url(${urlFoto(f)})`; else i.className = 'kosong';
      return i;
    }));
  };
  kolom($('gantian-kiri'), a);
  kolom($('gantian-kanan'), b);
  tampil('gantian');
  gambarSerah();
  ingatSesi();
}

/** Benang dari kolom yang sudah penuh menjuntai ke kolom yang masih kosong, menunggu disambung. */
function gambarSerah() {
  const wadah = $('gantian-serah'), kiri = $('gantian-kiri');
  const w = wadah.clientWidth, h = wadah.clientHeight;
  if (!w || !h) return;
  const x = kiri.offsetLeft + kiri.offsetWidth, y = h * 0.5, k = Math.min(1.3, Math.max(0.8, h / 430));
  const d = `M${x - 20 * k} ${y}C${x} ${y + 6 * k} ${x + 8 * k} ${y + 18 * k} ${x + 12 * k} ${y + 36 * k}`
    + `c${4 * k} ${18 * k} ${-4 * k} ${34 * k} ${4 * k} ${52 * k}s${14 * k} ${14 * k} ${10 * k} ${26 * k}`;
  K.pasang($('gantian-svg'), w, h, K.jalurBenang(d));
}
amati($('gantian-serah'), 'gantian', gambarSerah);

$('gantian-mulai').addEventListener('click', () => {
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  keKamera(Array.from({ length: n }, (_, i) => ({ orang: 1, idx: i })), keHias, null);
});
$('gantian-ulang').addEventListener('click', () => {
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  // fotonya diganti satu per satu waktu dijepret; berhenti di tengah jalan tidak menghapus yang lama
  keKamera(Array.from({ length: n }, (_, i) => ({ orang: 0, idx: i })), keGantian, keGantian);
});
$('gantian-berhenti').addEventListener('click', mintaBerhenti);

/* ================= Unggah dari galeri ================= */

let slotDipilih = null;

/** Urutan isi: semua pose orang kiri dulu, lalu orang kanan. Beda HP: hanya kolom sendiri. */
function semuaSlot() {
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  return sesi.orang.flatMap((o, oi) => Array.from({ length: n }, (_, i) => ({ orang: oi, idx: i })))
    .filter(s => !bedaHp() || s.orang === sesi.saya);
}

/** bisaCoba: kamera ada tapi ditolak atau gagal dibuka, jadi tampilkan "Coba kamera lagi" dan caranya. */
function keUnggah(pesan, bisaCoba) {
  tutupKamera(video);
  sesi.tanpaKamera = true;
  $('unggah-ket').textContent = pesan;
  $('unggah-izin').hidden = !bisaCoba;
  gambarUnggah();
  tampil('unggah');
}

function gambarUnggah() {
  const b = BENTUK[sesi.bentuk], berdua = sesi.mode === 'berdua', n = posePerOrang(b);
  const wadah = $('unggah-slot');
  wadah.style.setProperty('--kol', berdua ? 2 : 1);
  wadah.replaceChildren();
  sesi.orang.forEach((o, oi) => {
    const kol = document.createElement('div'), isiKol = document.createElement('div');
    kol.className = `slot-kol ${o.sisi}`;
    isiKol.className = 'slot-isi';
    isiKol.style.setProperty('--dalam', berdua ? 1 : b.kolom);
    isiKol.style.setProperty('--rasio', String(b.rasio));
    if (berdua) {
      const chip = document.createElement('span');
      chip.className = 'chip putih';
      chip.textContent = namaOrang(o);
      kol.append(chip);
    }
    kol.append(isiKol);
    wadah.append(kol);
    for (let i = 0; i < n; i++) {
      const s = { orang: oi, idx: i }, f = o.foto[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      const siapa = berdua ? ` ${namaOrang(o)}` : '';
      if (f) { btn.classList.add('terisi'); btn.style.backgroundImage = `url(${urlFoto(f)})`; }
      if (bedaHp() && oi !== sesi.saya) { // kolom pasangan: hanya dilihat, diisi dari HP-nya
        btn.disabled = true;
        btn.setAttribute('aria-label', `Foto ${i + 1}${siapa}${f ? '' : ', belum ada'}`);
      } else {
        btn.setAttribute('aria-label', `${f ? 'Ganti' : 'Pilih'} foto ${i + 1}${siapa}`);
        if (!f) btn.innerHTML = '<svg aria-hidden="true"><use href="#i-tambah"/></svg>';
        btn.addEventListener('click', () => { slotDipilih = s; $('unggah-input-satu').click(); });
      }
      isiKol.append(btn);
    }
  });
  const kurang = semuaSlot().filter(s => !sesi.orang[s.orang].foto[s.idx]).length;
  $('unggah-lanjut').disabled = kurang > 0;
  $('unggah-catatan').textContent = kurang ? `Kurang ${kurang} foto` : '';
}

$('unggah-input-satu').addEventListener('change', async e => {
  const berkas = e.target.files[0];
  e.target.value = '';
  if (!berkas || !slotDipilih || !sesi) return;
  const foto = await ambilDariBerkas(berkas, BENTUK[sesi.bentuk].rasio);
  sesi.orang[slotDipilih.orang].foto[slotDipilih.idx] = foto;
  sesi.waktu ||= new Date();
  sesi.tersimpan = false;
  kirimFotoku(slotDipilih.idx, foto);
  ingatSesi();
  if (layar === 'hias') gambarHias(); else gambarUnggah();
});
$('unggah-banyak').addEventListener('click', () => $('unggah-input-banyak').click());
$('unggah-input-banyak').addEventListener('change', async e => {
  const daftar = [...e.target.files];
  e.target.value = '';
  const slot = semuaSlot();
  const kosong = slot.filter(s => !sesi.orang[s.orang].foto[s.idx]);
  const tujuan = kosong.length ? kosong : slot; // semua sudah terisi: ganti dari awal
  for (let i = 0; i < daftar.length && i < tujuan.length; i++) {
    const foto = await ambilDariBerkas(daftar[i], BENTUK[sesi.bentuk].rasio);
    sesi.orang[tujuan[i].orang].foto[tujuan[i].idx] = foto;
    kirimFotoku(tujuan[i].idx, foto);
  }
  sesi.waktu ||= new Date();
  sesi.tersimpan = false;
  ingatSesi();
  gambarUnggah();
});
$('unggah-kembali').addEventListener('click', () => (bedaHp() ? keRuang() : keDepan()));
$('unggah-lanjut').addEventListener('click', () => (bedaHp() ? setelahKolomku() : keHias()));
// kamera dicoba lagi: hanya pose yang belum terisi dari galeri
$('unggah-coba').addEventListener('click', () => {
  if (bilik.serentak) { keKamera(bilik.antrean, bilik.lanjut, bilik.batal, true); return; }
  const kosong = bilik.antrean.filter(s => !sesi.orang[s.orang].foto[s.idx]);
  if (kosong.length) keKamera(kosong, bilik.lanjut, bilik.batal);
  else bilik.lanjut();
});

/* ================= Hias ================= */

let tabHias = 'tema';
let tataHias = null;
let antreGambar = 0;
let fokusBaki = false;
let lebarBaki = 0;       // lebar baki waktu terakhir digambar; berubah (HP diputar): pilihan dihitung ulang
const SEL_MIN = 60;      // pilihan baki paling sempit; labelnya boleh 3 px ke celah, jadi "Scrapbook" (61 px) tetap utuh

async function keHias() {
  tutupKamera(video);
  bilik.id++;
  const pertama = !atur.petunjukHias; // "Ketuk foto untuk mengulangnya" cukup sekali
  $('hias-petunjuk').hidden = !pertama;
  $('hias-petunjuk').textContent = bedaHp() ? 'Ketuk fotomu untuk mengulangnya' : 'Ketuk foto untuk mengulangnya';
  if (pertama) { atur.petunjukHias = true; simpanAtur(atur); }
  tampil('hias');
  if (!sesi.tersimpan) ingatSesi(true);
  await gambarHias();
}

async function gambarHias() {
  await siapkanStrip(cariTemplate(sesi.tema), sesi);
  if (layar !== 'hias' || !sesi) return;
  gambarPratinjau();
  gambarBaki();
  const kosong = sesi.orang.reduce((t, o) => t + o.foto.filter(f => !f).length, 0);
  $('hias-simpan').disabled = kosong > 0;
  $('hias-catatan').hidden = !kosong;
  $('hias-catatan').textContent = kosong ? `Masih ada ${kosong} kotak kosong. Ketuk kotaknya untuk foto.` : '';
}

function gambarPratinjau() {
  if (!sesi) return;
  tataHias = gambarMuat($('hias-kanvas'), $('hias-ruang'), BENTUK[sesi.bentuk], cariTemplate(sesi.tema), sesi);
}

function jadwalPratinjau() {
  cancelAnimationFrame(antreGambar);
  antreGambar = requestAnimationFrame(gambarPratinjau);
}

/** Ada yang diubah di Hias: sesi belum tersimpan lagi. */
function hiasBerubah() {
  sesi.tersimpan = false;
  ingatSesi();
}

function pilihTemplate(id) {
  const t = cariTemplate(id);
  sesi.tema = t.id;
  sesi.filter = t.foto?.filter || 'asli';
  atur.template = t.id;
  simpanAtur(atur);
  ubahRuangSegera({ tema: sesi.tema, filter: sesi.filter });
  hiasBerubah();
  gambarHias();
}

function gambarBaki() {
  $$('#hias-tab button').forEach(btn => {
    const aktif = btn.dataset.tab === tabHias;
    btn.setAttribute('aria-selected', String(aktif));
    btn.tabIndex = aktif ? 0 : -1;
  });
  const baki = $('hias-baki');
  baki.setAttribute('aria-labelledby', `tab-${tabHias}`);
  baki.replaceChildren();
  if (tabHias === 'tulisan') { gambarTulisan(baki); return; }
  const b = BENTUK[sesi.bentuk];
  const wadah = document.createElement('div');
  wadah.className = 'baki';
  wadah.setAttribute('role', 'radiogroup');
  wadah.setAttribute('aria-label', tabHias === 'tema' ? 'Tema' : 'Filter');
  baki.append(wadah);
  // Isi baki: tema = semua template yang cocok; filter = tiga filter umum + filter khas template (Gim: 4 hijau).
  const t = cariTemplate(sesi.tema);
  const isiBaki = tabHias === 'tema'
    ? cocokUntuk(sesi.bentuk).map(x => ({ label: x.nama, aktif: x.id === sesi.tema, s: { ...sesi, filter: x.foto?.filter || 'asli' }, t: x, pilih: () => pilihTemplate(x.id) }))
    : [...new Set([...FILTER_PILIHAN, t.foto?.filter || 'asli'])].map(f => ({ label: NAMA_FILTER[f] || f, aktif: f === sesi.filter, s: { ...sesi, filter: f }, t,
      pilih: () => { sesi.filter = f; ubahRuangSegera({ filter: f }); hiasBerubah(); gambarPratinjau(); gambarBaki(); } }));
  // Semua pilihan selebar sama (--sel), jadi jarak antar gambar kecil rata walaupun panjang namanya beda; nama yang
  // panjang turun ke baris kedua. Sampai 4 pilihan: 72 px (atau selebar gambar kecilnya), dikecilkan supaya semuanya
  // muat. Lebih dari itu di HP: digeser, dan lebarnya dihitung dari lebar baki supaya kira-kira 4,5 pilihan kelihatan;
  // pilihan kelima mengintip separuh, jadi jelas barisnya bisa digeser. Paling sempit selebar gambar kecilnya atau
  // SEL_MIN. Pinggir kanan memudar selama masih ada yang tersembunyi.
  const [W, H] = b.kanvas;
  const lebarGambar = Math.min(92, (96 * W) / H);
  const muat = isiBaki.length <= 4;
  let sel = Math.max(72, lebarGambar);
  if (muat) {
    const ruang = wadah.clientWidth - 12 - 12 * (isiBaki.length - 1); // padding baki 6 + 6, jarak 12
    if (ruang > 0) sel = Math.min(sel, ruang / isiBaki.length);
  } else if (!laptop.matches && wadah.clientWidth > 0) {
    const pas = (wadah.clientWidth - 6 - 4 * 12) / 4.5; // padding kiri 6, 4 pilihan + 4 jarak + separuh pilihan
    sel = Math.min(92, Math.max(SEL_MIN, lebarGambar, pas));
  }
  sel = Math.floor(sel);
  wadah.style.setProperty('--sel', `${sel}px`);
  lebarBaki = baki.clientWidth;
  let tombolAktif = null;
  for (const p of isiBaki) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(p.aktif));
    btn.tabIndex = p.aktif ? 0 : -1;
    const c = document.createElement('canvas'), label = document.createElement('span');
    label.textContent = p.label;
    btn.append(c, label);
    btn.addEventListener('click', p.pilih);
    wadah.append(btn);
    gambarKecil(c, b, p.t, p.s, 96, sel);
    if (p.aktif) tombolAktif = btn;
  }
  if (fokusBaki) { fokusBaki = false; tombolAktif?.focus({ preventScroll: true }); }
  if (muat) return;
  wadah.classList.add('geser');
  const ujung = () => wadah.classList.toggle('ujung', wadah.scrollLeft + wadah.clientWidth >= wadah.scrollWidth - 4);
  wadah.addEventListener('scroll', ujung, { passive: true });
  if (tombolAktif) { // pilihan yang aktif digeser ke tengah, tanpa menggulir halaman
    const r = tombolAktif.getBoundingClientRect(), w = wadah.getBoundingClientRect();
    wadah.scrollLeft += r.left - w.left - (w.width - r.width) / 2;
  }
  ujung();
}

/** Tulisan: nama berdua (kalau ada salah ketik) dan teks bebas template. */
function gambarTulisan(baki) {
  const t = cariTemplate(sesi.tema), wadah = document.createElement('div');
  wadah.className = 'tulisan';
  const isian = (label, nilai, ubah, nama) => {
    const d = document.createElement('div'), l = document.createElement('label'), inp = document.createElement('input');
    inp.className = nama ? 'isian nama' : 'isian';
    inp.id = `tulisan-${wadah.querySelectorAll('input').length}`;
    inp.maxLength = 60;
    inp.autocomplete = 'off';
    inp.value = nilai;
    l.htmlFor = inp.id;
    l.textContent = label;
    inp.addEventListener('input', () => { ubah(inp.value); hiasBerubah(); jadwalPratinjau(); });
    d.append(l, inp);
    return d;
  };
  if (sesi.mode === 'berdua') {
    const dua = document.createElement('div');
    dua.className = 'dua';
    wadah.append(dua);
    sesi.orang.forEach((o, i) => dua.append(isian(i ? 'Nama di kanan' : 'Nama di kiri', o.nama, v => {
      o.nama = v;
      tulisRuangNanti(`orang.${o.sisi}.nama`, v);
    }, true)));
  }
  const data = isianSesi(sesi);
  for (const k of Object.keys(t.teksBebas || {})) {
    const bawaan = teksBawaan(t, k, sesi.mode);
    if (bawaan === undefined) continue; // teks ini hanya dipakai di mode lain
    const nilai = sesi.teks[k] ?? isi(bawaan, data);
    wadah.append(isian(LABEL_TEKS[k] || k, nilai, v => { sesi.teks[k] = v; tulisRuangNanti(`teks.${k}`, v); }));
  }
  if (!wadah.childElementCount) {
    const p = document.createElement('p');
    p.className = 'kosong-teks';
    p.textContent = 'Tema ini tidak punya tulisan yang bisa diubah.';
    wadah.append(p);
  }
  baki.append(wadah);
}

$$('#hias-tab button').forEach(btn => btn.addEventListener('click', () => {
  tabHias = btn.dataset.tab;
  gambarBaki();
}));
$('hias-tab').addEventListener('keydown', e => {
  const tab = $$('#hias-tab button'), i = tab.findIndex(b => b.dataset.tab === tabHias);
  const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
  if (j === null) return;
  e.preventDefault();
  const b = tab[(j + tab.length) % tab.length];
  b.click();
  b.focus();
});
// panah kiri/kanan memilih tema atau filter sebelah (laptop)
$('hias-baki').addEventListener('keydown', e => {
  const tombol = $$('.baki button', $('hias-baki'));
  if (!tombol.length || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const i = tombol.findIndex(b => b.getAttribute('aria-checked') === 'true');
  let j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : tombol.length - 1;
  j = (j + tombol.length) % tombol.length;
  e.preventDefault();
  fokusBaki = true;
  tombol[j].click();
});
$('hias-kanvas').addEventListener('click', e => {
  if (!tataHias) return;
  const r = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - r.left) * tataHias.W) / r.width, y = ((e.clientY - r.top) * tataHias.H) / r.height;
  const sel = tataHias.sel.find(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
  if (!sel) return;
  if (bedaHp() && sel.orang !== sesi.saya) return; // foto pasangan hanya bisa diulang dari HP-nya
  const s = { orang: sel.orang, idx: sel.idx };
  if (sesi.tanpaKamera) { slotDipilih = s; $('unggah-input-satu').click(); return; }
  keKamera([s], keHias, keHias);
});
$('hias-kembali').addEventListener('click', () => (bedaHp() ? keluarRuang() : keDepan()));
$('hias-ulang').addEventListener('click', async () => {
  if (bedaHp()) { // beda HP: ulang kolom sendiri saja, fotonya diganti satu per satu
    const p = await tanyaLembar({
      judul: 'Ulang semua fotomu?',
      teks: 'Kamu foto lagi dari awal. Foto lama diganti satu per satu waktu dijepret.',
      pilihan: [{ label: 'Ulang fotoku', nilai: 'ulang' }, { label: 'Batal', nilai: null, gaya: 'putih' }],
      fokus: null,
    });
    if (p !== 'ulang') return;
    if (sesi.tanpaKamera) { keUnggah('Pilih fotomu lagi dari galeri, satu per pose.', false); return; }
    keKamera(sesi.orang[sesi.saya].foto.map((_, i) => ({ orang: sesi.saya, idx: i })), keHias, keHias);
    return;
  }
  const p = await tanyaLembar({
    judul: 'Ulang semua foto?',
    teks: `${teksHilang(sesi)} akan dihapus, lalu foto lagi dari awal.`,
    pilihan: [{ label: 'Hapus dan ulang', nilai: 'ulang' }, { label: 'Batal', nilai: null, gaya: 'putih' }],
    fokus: null,
  });
  if (p !== 'ulang') return;
  sesi.orang.forEach(o => o.foto.fill(null));
  sesi.waktu = null;
  lupakanSesi();
  if (sesi.tanpaKamera) keUnggah('Pilih foto lagi dari galeri, satu per pose.', false);
  else mulaiFoto();
});
$('hias-simpan').addEventListener('click', keHasil);
amati($('hias-ruang'), 'hias', gambarPratinjau);
// lebar pilihan baki dihitung dari lebar baki: HP diputar atau jendela diubah, bakinya digambar ulang
amati($('hias-baki'), 'hias', () => {
  const w = $('hias-baki').clientWidth;
  if (sesi && tabHias !== 'tulisan' && w && w !== lebarBaki) gambarBaki();
});

/* ================= Hasil ================= */

let blobHasil = null; // disiapkan begitu layar Hasil terbuka, supaya Simpan dan Kirim tidak menunggu
let urlHasil = null;
const layarHasil = layarEl('hasil');
const TANGGAL = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

async function keHasil() {
  stripTerakhir = sesi;
  const s = sesi, t = cariTemplate(s.tema), berdua = s.mode === 'berdua';
  ['hasil-simpan', 'hasil-kirim', 'hasil-4r'].forEach(id => pulihkanTombol($(id)));
  $('hasil-kirim').textContent = bisaBagikan() ? 'Kirim ke WhatsApp' : 'Bagikan';
  $('hasil-catatan').textContent = '';
  const n1 = namaOrang(s.orang[0]), n2 = berdua ? namaOrang(s.orang[1]) : '';
  $('hasil-n1').textContent = berdua || s.orang[0].nama.trim() ? n1 : 'Stripmu';
  $('hasil-n2').textContent = n2;
  $('hasil-simpul').style.display = berdua ? '' : 'none';
  $('hasil-n2').hidden = !berdua;
  $('hasil-tanggal').textContent = TANGGAL.format(s.waktu || new Date());
  $('hasil-gambar').alt = berdua ? `Strip foto ${n1} dan ${n2}, tema ${t.nama}` : `Strip foto ${n1}, tema ${t.nama}`;
  await siapkanStrip(t, s); // sebelum layar tampil, supaya strip tidak sempat terlihat diam sebelum naik
  tampil('hasil');
  gambarHasil(true);
  buatGambarHasil();
  if (bedaHp()) selesaiDiRuang();
}

/*
 * Animasi layar Hasil (sekali, sekitar 2 detik): strip naik dari bawah layar sambil fotonya "jadi" seperti kertas
 * foto, lalu simpul di judul terikat. Hanya transform, opacity, dan garis simpul; tombol tetap bisa langsung ditekan.
 * Kurangi gerak: langsung tampil, simpulnya sudah terikat.
 */
function gambarHasil(muncul) {
  const s = stripTerakhir, b = BENTUK[s.bentuk], t = cariTemplate(s.tema);
  const naik = $('hasil-naik'), pucat = $('hasil-pucat'), kanvas = $('hasil-kanvas'), miring = kanvas.parentElement;
  gambarMuat(kanvas, miring, b, t, s);
  const img = $('hasil-gambar');
  img.style.width = kanvas.style.width;
  img.style.height = kanvas.style.height;
  if (muncul) {
    const simpul = $('hasil-simpul');
    naik.classList.remove('muncul');
    simpul.classList.remove('ikat');
    layarHasil.classList.remove('naik-jalan');
    pucat.hidden = kurangGerak.matches;
    if (!kurangGerak.matches) {
      void naik.offsetWidth; // mulai ulang animasinya
      naik.classList.add('muncul');
      simpul.classList.add('ikat');
      layarHasil.classList.add('naik-jalan');
    }
  }
  if (!pucat.hidden) gambarMuat(pucat, miring, b, t, s, { pucat: true });
}

/** Strip ukuran penuh sebagai <img> dari blob: bisa ditekan lama untuk disimpan di HP. */
function buatGambarHasil() {
  const s = stripTerakhir, img = $('hasil-gambar');
  img.hidden = true;
  const janji = kanvasStrip(BENTUK[s.bentuk], cariTemplate(s.tema), s).then(keBlob);
  blobHasil = janji;
  janji.then(async blob => {
    if (blobHasil !== janji) return;
    if (urlHasil) URL.revokeObjectURL(urlHasil);
    urlHasil = URL.createObjectURL(blob);
    img.src = urlHasil;
    try { await img.decode(); } catch { /* tetap pakai kanvas */ return; }
    if (blobHasil !== janji) return;
    img.hidden = false;
    $('hasil-kanvas').style.visibility = 'hidden';
  }).catch(e => console.warn('gambar hasil:', e));
  $('hasil-kanvas').style.visibility = '';
}

$('hasil-naik').addEventListener('animationend', e => {
  if (e.animationName === 'naik') layarHasil.classList.remove('naik-jalan');
  if (e.animationName === 'jadi') $('hasil-pucat').hidden = true;
});

const catatanHasil = teks => { $('hasil-catatan').textContent = teks; };

function pulihkanTombol(btn) {
  clearTimeout(btn._waktu);
  if (btn.dataset.label) btn.textContent = btn.dataset.label;
  delete btn.dataset.label;
}

/** Tombolnya sendiri jadi "Tersimpan ✓" selama 2 detik, hanya setelah benar-benar berhasil. */
function tandaiBerhasil(btn, teks) {
  if (!btn.dataset.label) btn.dataset.label = btn.textContent;
  btn.innerHTML = '';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<use href="#i-centang"/>';
  btn.append(teks, svg);
  clearTimeout(btn._waktu);
  btn._waktu = setTimeout(() => pulihkanTombol(btn), 2000);
}

/** Strip sudah disimpan atau dikirim: sesinya selesai, tidak perlu dilanjutkan dari Beranda. */
function sesiSelesai() {
  if (!stripTerakhir || stripTerakhir.ruang) return;
  stripTerakhir.tersimpan = true;
  if (sesi === stripTerakhir) lupakanSesi();
}

async function jalankanSekali(btn, kerja) {
  if (btn.dataset.sibuk) return;
  btn.dataset.sibuk = '1';
  try { await kerja(); } catch (e) { console.warn(e); catatanHasil('Belum berhasil. Coba lagi.'); } finally { delete btn.dataset.sibuk; }
}

$('hasil-simpan').addEventListener('click', e => jalankanSekali(e.currentTarget, async () => {
  const btn = $('hasil-simpan');
  const hasil = await simpanGambar(await blobHasil, namaBerkas());
  if (hasil === 'batal') return;
  tandaiBerhasil(btn, 'Tersimpan');
  sesiSelesai();
}));
$('hasil-kirim').addEventListener('click', e => jalankanSekali(e.currentTarget, async () => {
  const btn = $('hasil-kirim');
  const hasil = await bagikan(await blobHasil, namaBerkas());
  if (hasil === 'batal') return;
  if (hasil === 'diunduh') catatanHasil('Browser ini belum bisa berbagi langsung, jadi stripnya diunduh.');
  tandaiBerhasil(btn, hasil === 'diunduh' ? 'Tersimpan' : 'Terkirim');
  sesiSelesai();
}));
$('hasil-4r').addEventListener('click', e => jalankanSekali(e.currentTarget, async () => {
  const s = stripTerakhir, btn = $('hasil-4r');
  const hasil = await simpanGambar(await keBlob(await kanvas4R(BENTUK[s.bentuk], cariTemplate(s.tema), s)), namaBerkas('-4r'));
  if (hasil === 'batal') return;
  tandaiBerhasil(btn, 'Tersimpan');
  catatanHasil('Versi cetak 4R (10×15 cm) tersimpan.');
}));
$('hasil-kembali').addEventListener('click', keHias);
$('hasil-lagi').addEventListener('click', () => {
  lepasRuang();
  if (sesi && !sesi.ruang) lupakanSesi();
  sesi = null;
  gambarDepan();
  tampil('depan');
});
amati($('hasil-tampil'), 'hasil', () => gambarHasil(false));

/* ================= Tema strip ================= */

function keTemplate() {
  gambarTemplate();
  tampil('template');
}

function gambarTemplate() {
  const bentukId = bentukPilihan(), b = BENTUK[bentukId], aktif = templateUntuk(bentukId);
  $('template-ket').textContent = `Untuk ${atur.mode === 'berdua' ? `berdua, ${b.nama}` : b.nama}. Tema bisa diganti lagi setelah foto.`;
  const daftar = $('template-daftar');
  daftar.replaceChildren();
  for (const t of TEMPLATE) {
    const cocok = t.cocok.includes(bentukId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tema-pilih';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(t.id === aktif.id));
    const c = document.createElement('canvas'), nama = document.createElement('b'), ket = document.createElement('small');
    nama.textContent = t.nama;
    ket.textContent = cocok ? t.ket : `Belum bisa untuk ${b.nama}`;
    btn.append(c, nama, ket);
    if (!cocok) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', () => {
      if (!cocok) return;
      atur.template = t.id;
      simpanAtur(atur);
      gambarDepan();
      tampil('depan');
    });
    daftar.append(btn);
    gambarKecil(c, b, t, sesiContoh(bentukId), 132, 96);
  }
}

/* ================= Strip tadi ================= */

function keAlbum() {
  gambarAlbum();
  tampil('album');
}

function gambarAlbum() {
  const wadah = $('album-isi');
  wadah.replaceChildren();
  if (!stripTerakhir) {
    const p = document.createElement('p');
    p.className = 'kosong-teks';
    p.textContent = 'Belum ada strip. Strip yang kamu simpan masuk ke galeri atau folder unduhan HP.';
    wadah.append(p);
    return;
  }
  const s = stripTerakhir, b = BENTUK[s.bentuk], t = cariTemplate(s.tema);
  const album = document.createElement('div'), c = document.createElement('canvas'), teks = document.createElement('div');
  const judul = document.createElement('b'), ket = document.createElement('small'), buka = document.createElement('button');
  album.className = 'album panel';
  judul.textContent = s.orang.map(o => o.nama.trim()).filter(Boolean).join(' & ') || 'Strip terakhir';
  ket.textContent = `${t.nama}, ${b.nama}. Hilang kalau halaman ditutup, jadi simpan dulu.`;
  buka.type = 'button';
  buka.className = 'tombol putih sedang';
  buka.textContent = 'Buka';
  buka.addEventListener('click', () => { sesi = stripTerakhir; keHasil(); });
  teks.append(judul, ket, buka);
  album.append(c, teks);
  wadah.append(album);
  gambarKecil(c, b, t, s, 150, 110);
}

/* ================= Atur ================= */

const ISIAN_ATUR = { 'atur-nama-kiri': 'namaKiri', 'atur-kota-kiri': 'kotaKiri', 'atur-nama-kanan': 'namaKanan', 'atur-kota-kanan': 'kotaKanan' };

function keAtur() {
  gambarAtur();
  tampil('atur');
}

function gambarAtur() {
  $$('[data-layar="atur"] [data-atur]').forEach(el => {
    const k = el.dataset.atur;
    if (el.classList.contains('tuas')) el.setAttribute('aria-checked', String(!!atur[k]));
    else $$('button', el).forEach(b => setAktif(b, b.dataset.nilai === String(atur[k])));
  });
  $('atur-ket-jepret').textContent = atur.otomatis
    ? 'Hitung mundur jalan sendiri tiap pose. Tekan tombol merah untuk jepret lebih cepat.'
    : 'Tekan tombol merah tiap pose untuk mulai hitung mundur.';
  for (const [id, k] of Object.entries(ISIAN_ATUR)) if (document.activeElement !== $(id)) $(id).value = atur[k];
}

$$('[data-layar="atur"] .seg[data-atur] button').forEach(b => b.addEventListener('click', () => {
  const k = b.closest('[data-atur]').dataset.atur, v = b.dataset.nilai;
  atur[k] = k === 'hitung' ? Number(v) : k === 'otomatis' ? v === 'true' : v;
  simpanAtur(atur);
  gambarAtur();
}));
$$('[data-layar="atur"] .tuas').forEach(b => b.addEventListener('click', () => {
  atur[b.dataset.atur] = !atur[b.dataset.atur];
  simpanAtur(atur);
  gambarAtur();
}));
for (const [id, k] of Object.entries(ISIAN_ATUR)) {
  $(id).addEventListener('input', () => { atur[k] = $(id).value; simpanAtur(atur); });
}

/* ================= Beda HP: ruang Firestore ================= */
// Firebase baru dimuat di sini (Beda HP dipilih atau link ruang dibuka). Kode ruang diingat di HP dan di
// alamat (#ruang=KODE), uid Anonymous diingat Firebase, jadi refresh atau membuka link lagi melanjutkan ruangnya.

const KUNCI_RUANG = 'akai-ito:ruang';
// { kode, sisi, data, selisih (jam server − jam HP), pp, jamSiap, henti, tunda (tulisan yang belum dikirim), versi, diambil }
let ruang = null;

const bedaHp = () => !!(ruang && sesi && sesi.ruang === ruang.kode);
const jamServer = () => Date.now() + (ruang?.selisih || 0);
const penuh = oi => sesi.orang[oi].foto.every(Boolean);
/** Jeda sampai jepret serentak: hitung mundur pembuat ruang + 1 detik buat sampai ke HP pasangan (baris pertama +1 detik buka kamera). */
const jedaSerentak = baris => (Math.max(3, ruang.data.hitung || 3) + 1 + (baris === 0 ? 1 : 0)) * 1000;

function simpanKodeRuang(kode) {
  try {
    if (kode) localStorage.setItem(KUNCI_RUANG, kode); else localStorage.removeItem(KUNCI_RUANG);
  } catch {
    // mode privat: ruang tetap jalan, hanya tidak diingat setelah halaman ditutup
  }
}

function kodeDariLink() {
  const m = /^#ruang=([^&]*)/.exec(location.hash);
  if (!m) return null;
  try { return R.rapikanKode(decodeURIComponent(m[1])); } catch { return null; }
}

function hapusLinkRuang() {
  if (kodeDariLink() !== null) history.replaceState(history.state, '', location.pathname + location.search);
}

function sesiDariRuang(kode, d, sisi) {
  const n = posePerOrang(BENTUK[d.bentuk]);
  return {
    mode: 'berdua', bentuk: d.bentuk, tema: d.tema, filter: d.filter || 'asli', teks: { ...(d.teks || {}) },
    cara: 'beda-hp',
    orang: SISI.map(s => ({ nama: d.orang?.[s]?.nama || '', kota: d.orang?.[s]?.kota || '', sisi: s, foto: Array(n).fill(null) })),
    pose: d.pose, waktu: null, ruang: kode, tanpaKamera: false, saya: SISI.indexOf(sisi),
    benih: benihDari(kode), // dari kode ruang: dua HP dapat pola acak yang sama tanpa kolom baru di Firestore
  };
}

async function buatRuangBaru() {
  const sisi = atur.sisiSaya;
  if (siapaSibuk || !(sisi === 'kiri' ? namaKiri() : namaKanan())) return;
  siapaSibuk = true;
  galatSiapa = '';
  gambarSiapa();
  const bentukId = atur.bentukBerdua, t = templateUntuk(bentukId);
  const orang = {
    kiri: { nama: namaKiri(), kota: atur.kotaKiri.trim(), siap: sisi === 'kiri' },
    kanan: { nama: namaKanan(), kota: atur.kotaKanan.trim(), siap: sisi === 'kanan' },
  };
  try {
    await siapkanEfek();
    orang[sisi].muat = efekMemuat(); // pasangan tidak bisa mulai serentak selagi efek HP ini dimuat
    const { kode, data } = await R.buatRuang({
      sisi, orang, bentuk: bentukId, tema: t.id, filter: t.foto?.filter || 'asli',
      pose: acakPoseBerdua(posePerOrang(BENTUK[bentukId])), hitung: atur.hitung, cara: 'serentak',
    });
    siapaSibuk = false;
    await masukKeRuang(kode, sisi, data);
  } catch (e) {
    console.warn('buat ruang:', e);
    siapaSibuk = false;
    galatSiapa = 'Ruang belum bisa dibuat. Cek internet lalu coba lagi.';
    if (layar === 'siapa') gambarSiapa();
  }
}

/** Orang ini sudah anggota ruang: dengarkan ruang dan fotonya, ukur jam, lalu ke layar ruang. */
async function masukKeRuang(kode, sisi, data) {
  lepasRuang();
  const r = { kode, sisi, data, selisih: 0, pp: null, henti: null, tunda: new Map(), waktuTunda: 0, versi: {}, diambil: {} };
  ruang = r;
  sesi = sesiDariRuang(kode, data, sisi);
  // efek wajah yang diingat dimuat selagi di ruang; tanda "masih memuat" di ruang dibetulkan (bisa sisa kunjungan lalu)
  muatTertulis = !!data.orang?.[sisi]?.muat;
  siapkanEfek().then(kabarkanMuat);
  simpanKodeRuang(kode);
  history.replaceState(history.state, '', `${location.pathname}${location.search}#ruang=${kode}`);
  r.jamSiap = R.ukurJam(kode, sisi).then(h => {
    if (!h) throw new Error('jam server tidak terbaca');
    r.selisih = h.selisih;
    r.pp = h.pp;
    console.debug('[jam]', JSON.stringify(h));
  }).catch(e => console.warn('jam:', e)); // gagal: pakai jam HP apa adanya
  const henti = await R.pantau(kode, d => padaRuang(r, d), p => padaFoto(r, p));
  if (ruang !== r) { henti(); return; }
  r.henti = henti;
  keRuang();
}

// HP bangun dari tidur atau tersambung lagi: ruang dibaca langsung dari server, supaya layar ruang atau kamera tidak
// tertahan menunggu pendengar Firestore menyusul
function segarkanRuang() {
  const r = ruang;
  if (!r || document.hidden || !navigator.onLine || !bedaHp()) return;
  R.ambilRuang(r.kode).then(d => padaRuang(r, d)).catch(e => console.warn('segarkan ruang:', e?.code || e));
}
window.addEventListener('online', segarkanRuang);
document.addEventListener('visibilitychange', segarkanRuang);

function lepasRuang() {
  if (ruang) {
    kirimTunda(ruang);
    ruang.henti?.();
  }
  ruang = null;
  simpanKodeRuang(null);
  hapusLinkRuang();
}

const tandaStrip = d => JSON.stringify([d.tema, d.filter, d.teks, d.orang?.kiri?.nama, d.orang?.kiri?.kota, d.orang?.kanan?.nama, d.orang?.kanan?.kota]);

function padaRuang(r, d) {
  if (ruang !== r || !bedaHp()) return;
  if (!d) { ruangHilang(); return; }
  if (!Object.values(d.anggota || {}).includes(r.sisi)) return; // salinan lama dari sebelum HP ini bergabung
  const lama = r.data;
  r.data = d;
  // isi strip ikut ruang, kecuali tulisan yang baru diketik di HP ini dan belum terkirim
  SISI.forEach((s, i) => {
    if (!r.tunda.has(`orang.${s}.nama`)) sesi.orang[i].nama = d.orang?.[s]?.nama || '';
    sesi.orang[i].kota = d.orang?.[s]?.kota || '';
  });
  sesi.tema = d.tema;
  sesi.filter = d.filter || 'asli';
  for (const [k, v] of Object.entries(d.teks || {})) if (!r.tunda.has(`teks.${k}`)) sesi.teks[k] = v;
  if (layar === 'ruang') {
    // pasangan menekan Mulai bareng: HP ini ikut ke kamera
    if (!lama.dimulai && d.dimulai && d.cara === 'serentak' && !penuh(sesi.saya)) mulaiFotoBeda();
    else gambarRuang();
  } else if (layar === 'kamera') {
    if (bilik.serentak) langkahSerentak(); else perbaruiKamera();
  } else if (tandaStrip(lama) !== tandaStrip(d)) segarkanStrip();
}

/** Foto masuk dari ruang: foto pasangan (dan fotoku sendiri setelah refresh) dijadikan kanvas di sesi. */
async function padaFoto(r, daftar) {
  if (ruang !== r || !bedaHp()) return;
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  let berubah = false;
  await Promise.all(daftar.map(async p => {
    const m = /^(kiri|kanan)-(\d)$/.exec(p.id);
    if (!m || p.jenis === 'removed') return; // foto yang dihapus saat bersih-bersih tetap dipegang HP ini
    const oi = SISI.indexOf(m[1]), b = Number(m[2]);
    if (b >= n) return;
    if (p.diambil) r.diambil[p.id] = p.diambil;
    if (oi === sesi.saya && (p.menunggu || sesi.orang[oi].foto[b])) return; // fotoku: yang di HP ini yang dipakai
    const v = (r.versi[p.id] || 0) + 1;
    r.versi[p.id] = v;
    let kanvas;
    try { kanvas = await R.keKanvas(p.jpeg); } catch (e) { console.warn('foto rusak:', p.id, e); return; }
    if (ruang !== r || r.versi[p.id] !== v || !bedaHp()) return; // sudah ada versi yang lebih baru
    sesi.orang[oi].foto[b] = kanvas;
    berubah = true;
    console.debug('[terima]', p.id, p.jenis, p.jpeg.length, 'byte');
  }));
  if (ruang !== r || !bedaHp()) return;
  // jam di strip = jepretan pertama menurut server, sama di dua HP
  const waktu = Object.values(r.diambil);
  if (waktu.length && sesi.waktu?.getTime() !== Math.min(...waktu)) { sesi.waktu = new Date(Math.min(...waktu)); berubah = true; }
  if (!berubah) return;
  if (layar === 'kamera') { if (bilik.serentak) langkahSerentak(); else perbaruiKamera(); }
  else if (layar === 'ruang') { if (penuh(0) && penuh(1)) keHias(); else gambarRuang(); }
  else segarkanStrip();
}

/** Strip berubah dari HP pasangan: gambar ulang Hias, Hasil, atau Unggah. */
function segarkanStrip() {
  if (layar === 'hias') {
    // isian Tulisan yang sedang diketik tidak digambar ulang, supaya kursornya tidak loncat
    if (tabHias === 'tulisan' && $('hias-baki').contains(document.activeElement)) siapkanStrip(cariTemplate(sesi.tema), sesi).then(gambarPratinjau);
    else gambarHias();
  } else if (layar === 'hasil' && stripTerakhir === sesi) {
    gambarHasil(false);
    buatGambarHasil();
  } else if (layar === 'unggah') gambarUnggah();
}

/** Ruang hilang (dihapus atau kedaluwarsa). Strip yang sudah jadi tetap bisa disimpan. */
function ruangHilang() {
  const kode = ruang.kode;
  ruang.tunda.clear();
  lepasRuang();
  if (layar === 'hasil') return;
  if (layar === 'hias' && penuh(0) && penuh(1)) { sesi.ruang = null; return; }
  tutupKamera(video);
  bilik.id++;
  sesi = null;
  keMasuk(kode, 'ditutup');
}

/* ---- tulis ke ruang ---- */

function ubahRuangSegera(perubahan) {
  if (bedaHp()) R.ubahRuang(ruang.kode, perubahan).catch(e => console.warn('ubah ruang:', e));
}

/** Tulisan dikirim setelah berhenti mengetik sebentar. */
function tulisRuangNanti(kunci, nilai) {
  if (!bedaHp()) return;
  const r = ruang;
  r.tunda.set(kunci, nilai);
  clearTimeout(r.waktuTunda);
  r.waktuTunda = setTimeout(() => kirimTunda(r), 500);
}

function kirimTunda(r) {
  clearTimeout(r.waktuTunda);
  if (!r.tunda.size) return;
  const perubahan = Object.fromEntries(r.tunda);
  r.tunda.clear();
  R.ubahRuang(r.kode, perubahan).catch(e => console.warn('ubah ruang:', e));
}

/**
 * Tanda efek wajah HP ini masih dimuat (orang.<sisi>.muat), supaya serentak tidak dimulai atau dijadwalkan selagi
 * salah satu HP akan tertahan beberapa detik karena memuat efek.
 */
let muatTertulis = false;
const efekMemuat = () => !!efekKamera?.memuat(false);
function kabarkanMuat() {
  if (!bedaHp()) return;
  const m = efekMemuat();
  if (m === muatTertulis) return;
  muatTertulis = m;
  ubahRuangSegera({ [`orang.${ruang.sisi}.muat`]: m });
}

/** Foto kolomku dikirim ke ruang (dikompres JPEG). Firestore mengulang sendiri kalau internet putus sebentar. */
function kirimFotoku(idx, foto) {
  if (!bedaHp()) return;
  const r = ruang;
  R.kirimFoto(r.kode, r.sisi, idx, foto, r.data.kedaluwarsa)
    .then(byte => console.debug('[foto]', `${r.sisi}-${idx}`, byte, 'byte'))
    .catch(e => console.warn('kirim foto:', e));
}

/** Sampai di Hasil. Yang terakhir sampai menghapus foto dan ruangnya; strip tetap di HP masing-masing. */
function selesaiDiRuang() {
  const r = ruang;
  kirimTunda(r);
  R.tandaiSelesai(r.kode, r.sisi).then(dihapus => {
    console.debug('[selesai]', r.kode, dihapus ? 'ruang dihapus' : 'menunggu pasangan');
    if (dihapus && ruang === r) lepasRuang();
  }).catch(e => console.warn('selesai:', e));
}

/* ---- layar ruang ---- */

let ruangSibuk = false;

function keRuang() {
  tutupKamera(video);
  bilik.id++;
  if (penuh(0) && penuh(1)) { keHias(); return; }
  gambarRuang();
  tampil('ruang');
  gambarHadir();
}

function gambarRuang() {
  const d = ruang.data, n = posePerOrang(BENTUK[sesi.bentuk]);
  const kode = R.tampilKode(ruang.kode), tautan = `${location.origin}/#ruang=${ruang.kode}`;
  $('ruang-kode').textContent = kode;
  $('ruang-wa').href = `https://wa.me/?text=${encodeURIComponent(`Yuk foto berdua di Akai Ito! Buka link ini: ${tautan}\nKode ruang: ${kode}`)}`;
  const hadir = new Set(Object.values(d.anggota || {}));
  SISI.forEach((s, i) => {
    const o = sesi.orang[i], el = $(`ruang-${s}`);
    const k = o.foto.filter(Boolean).length;
    el.classList.toggle('absen', !hadir.has(s));
    el.querySelector('b').textContent = o.nama || (i === sesi.saya ? 'Kamu' : 'Pasanganmu');
    el.querySelector('small').textContent = [i === sesi.saya ? 'kamu' : '', o.kota].filter(Boolean).join(', ');
    el.querySelector('.chip').textContent = !hadir.has(s) ? 'Belum masuk'
      : !d.dimulai ? (i === sesi.saya ? 'Siap' : 'Sudah masuk')
      : k === n ? 'Selesai' : `${k} dari ${n} foto`;
  });
  const serentak = d.cara === 'serentak';
  $$('#ruang-cara button').forEach(b => { setAktif(b, b.dataset.cara === d.cara); b.disabled = !!d.dimulai; });
  $('ruang-cara-ket').textContent = serentak
    ? 'Hitung mundurnya jalan bareng di dua HP. Tiap habis jepret, foto pasangan langsung muncul.'
    : 'Masing-masing foto kolomnya sendiri, kapan saja. Foto pasangan muncul di samping kamera.';
  const namaDia = sesi.orang[1 - sesi.saya].nama || 'pasanganmu';
  $('ruang-tanya').textContent = hadir.size < 2 ? `Kirim kodenya ke ${namaDia}` : d.dimulai ? 'Lanjut fotonya, yuk' : 'Mau jepret gimana?';
  const adaFotoku = sesi.orang[sesi.saya].foto.some(Boolean);
  // serentak: belum bisa mulai selagi efek wajah salah satu HP dimuat (bekunya harus sebelum hitung mundur bersama)
  const muatKu = serentak && efekMemuat(), muatDia = serentak && !!d.orang?.[R.lawan(ruang.sisi)]?.muat;
  const catatan = hadir.size < 2 ? `Tunggu ${namaDia} masuk dulu`
    : penuh(sesi.saya) ? `Kolommu sudah penuh. Tunggu ${namaDia} selesai foto.`
    : muatKu ? 'Menyiapkan efek wajahmu...' : muatDia ? `${namaDia} masih menyiapkan efek wajah.` : '';
  if (muatKu && hadir.size === 2) efekKamera.tungguSiap(BATAS_EFEK); // lewat batas: Asli, lalu bisa mulai
  const btn = $('ruang-mulai');
  btn.textContent = ruangSibuk ? 'Menyiapkan...'
    : serentak ? (d.dimulai ? 'Lanjut foto bareng' : 'Mulai bareng')
    : adaFotoku ? 'Lanjut giliranku' : 'Mulai giliranku';
  btn.disabled = !!catatan || ruangSibuk;
  $('ruang-catatan').textContent = catatan;
  $('ruang-catatan').hidden = !catatan;
  gambarHadir();
}

/** Dua panel anggota (krem kiri, merah muda kanan). Benangnya tersambung hanya kalau dua-duanya sudah di ruang. */
function gambarHadir() {
  if (!ruang || !sesi) return;
  const wadah = $('ruang-hadir'), w = wadah.clientWidth, h = wadah.clientHeight;
  if (!w || !h) return;
  const hadir = new Set(Object.values(ruang.data.anggota || {}));
  const p = K.duaPanel(w, h, w * 0.53, 22);
  let svg = K.panel(p.kiri, K.WARNA.kiri, { putus: !hadir.has('kiri') }) + K.panel(p.kanan, K.WARNA.kanan, { putus: !hadir.has('kanan') });
  const y = hadir.size === 2 ? h * 0.66 : Math.min(h * 0.66, h - 70), cx = p.tengah(y); // ujung lepas menjuntai ±60 px
  if (hadir.size === 2) svg += K.benangSimpul(cx - 54, y + 10, cx, y, cx + 54, y + 10, 1.4, -4);
  else if (hadir.has('kiri')) svg += K.benangLepas(cx - 56, y + 8, cx - 6, y, 1);
  else if (hadir.has('kanan')) svg += K.benangLepas(cx + 56, y + 8, cx + 6, y, -1);
  K.pasang($('ruang-svg'), w, h, svg);
}
amati($('ruang-hadir'), 'ruang', gambarHadir);

/** Ke kamera untuk kolomku. Serentak: semua baris mengikuti jadwal bersama; gantian: pose yang belum ada. */
function mulaiFotoBeda() {
  const saya = sesi.saya, foto = sesi.orang[saya].foto;
  if (ruang.data.cara === 'serentak') {
    keKamera(foto.map((_, i) => ({ orang: saya, idx: i })), keHias, keRuang, true);
    return;
  }
  const kosong = foto.map((f, i) => ({ orang: saya, idx: i })).filter(s => !foto[s.idx]);
  if (!kosong.length) { setelahKolomku(); return; }
  keKamera(kosong, setelahKolomku, keRuang);
}

function setelahKolomku() {
  if (penuh(0) && penuh(1)) keHias(); else keRuang();
}

$$('#ruang-cara button').forEach(b => b.addEventListener('click', () => {
  if (!ruang || ruang.data.dimulai || ruang.data.cara === b.dataset.cara) return;
  ruang.data = { ...ruang.data, cara: b.dataset.cara }; // langsung terlihat; pasangan melihatnya lewat ruang
  gambarRuang();
  ubahRuangSegera({ cara: b.dataset.cara });
}));

$('ruang-mulai').addEventListener('click', async () => {
  if (!ruang || ruangSibuk) return;
  const r = ruang, d = r.data;
  if (d.cara === 'gantian' || d.dimulai) {
    if (!d.dimulai) ubahRuangSegera({ dimulai: true });
    mulaiFotoBeda();
    return;
  }
  // serentak: jadwal baris pertama ditulis ke ruang; dua HP (termasuk HP ini) masuk kamera begitu melihatnya
  ruangSibuk = true;
  gambarRuang();
  try {
    await r.jamSiap;
    await R.mulaiSerentak(r.kode, jamServer() + jedaSerentak(0));
  } catch (e) {
    console.warn('mulai serentak:', e);
  }
  ruangSibuk = false;
  if (layar === 'ruang' && ruang === r) gambarRuang();
});

/** Keluar dari ruang (Kembali di ruang atau di Hias beda HP). Ruang yang baru berisi satu orang ditutup. */
async function keluarRuang() {
  if (!ruang) return;
  const kode = R.tampilKode(ruang.kode), sendirian = Object.keys(ruang.data.anggota || {}).length < 2;
  const p = await tanyaLembar(sendirian
    ? { judul: 'Tutup ruang ini?', teks: `Kode ${kode} tidak bisa dipakai lagi.`, pilihan: [{ label: 'Tetap di ruang', nilai: null }, { label: 'Tutup ruang', nilai: 'keluar', gaya: 'putih' }] }
    : { judul: 'Keluar dari ruang?', teks: `Fotonya tetap di ruang. Kamu bisa masuk lagi dengan kode ${kode}.`, pilihan: [{ label: 'Tetap di ruang', nilai: null }, { label: 'Keluar', nilai: 'keluar', gaya: 'putih' }] });
  if (p !== 'keluar' || !ruang) return;
  if (sendirian) R.hapusRuang(ruang.kode).catch(e => console.warn('tutup ruang:', e));
  lepasRuang();
  sesi = null;
  gambarDepan();
  tampil('depan');
}
$('ruang-kembali').addEventListener('click', keluarRuang);

/* ---- serentak: dua HP jepret di detik yang sama ---- */

/**
 * Dipanggil setiap ada kabar dari ruang atau foto. Baris sekarang = foto pertama yang belum kupunya.
 * Baris dijepret kalau pasangan sudah punya semua baris sebelumnya; jadwalnya (mulaiBaris, mulaiPada)
 * ada di ruang. Jadwal belum ada atau sudah lewat (misalnya pasangan baru kembali): minta jadwal baru.
 */
function langkahSerentak() {
  if (layar !== 'kamera' || !bilik.serentak || !bedaHp() || bilik.status === 'jepret') return;
  const saya = sesi.saya, ku = sesi.orang[saya].foto, dia = sesi.orang[1 - saya].foto;
  const namaDia = sesi.orang[1 - saya].nama || 'pasanganmu';
  const tahan = pesan => { // belum ada yang dihitung mundur
    bilik.id++;
    bilik.status = 'diam';
    bilik.target = 0;
    bilik.pesan = pesan;
    $('kam-hitung').textContent = '';
    perbaruiKamera();
  };
  const r = ku.findIndex(f => !f);
  if (r < 0) {
    if (dia.every(Boolean)) { bilik.lanjut(); return; }
    bilik.i = ku.length;
    tahan(`Tunggu foto ${namaDia} sampai.`);
    return;
  }
  bilik.i = r;
  if (dia.slice(0, r).some(f => !f)) { tahan(`Tunggu foto ${namaDia} sampai.`); return; }
  const d = ruang.data, target = d.mulaiPada?.toMillis?.() ?? 0;
  if (d.mulaiBaris === r && target > jamServer() - 1500) {
    if (bilik.status === 'hitung' && bilik.target === target) { perbaruiKamera(); return; }
    bilik.pesan = `Jepret bareng ${namaDia}.`;
    hitungSerentak(target, r);
    return;
  }
  // efek wajah yang baru dipilih masih dimuat (di HP ini atau HP pasangan): jadwal berikutnya menunggu, supaya
  // bekunya pemuatan tidak jatuh di tengah hitung mundur bersama
  const muatKu = !!efekKamera?.memuat(), muatDia = !!d.orang?.[R.lawan(ruang.sisi)]?.muat;
  if (muatKu || muatDia) {
    tahan(muatKu ? 'Menyiapkan efek...' : `Tunggu ${namaDia} menyiapkan efek.`);
    if (muatKu) efekKamera.tungguSiap(BATAS_EFEK);
    return;
  }
  tahan('Menyamakan hitung mundur...');
  // jadwal ditulis satu HP saja, supaya dua HP tidak menulis bersamaan: HP kiri, kecuali HP ini yang tertinggal
  // (pasangan sudah punya foto baris ini, misalnya HP ini baru kembali ke kamera)
  if (saya !== 0 && !dia[r]) return;
  if (bilik.minta === r) return;
  bilik.minta = r;
  R.mintaJadwal(ruang.kode, r, jamServer() + jedaSerentak(r))
    .catch(e => console.warn('jadwal:', e))
    .finally(() => setTimeout(() => { bilik.minta = null; langkahSerentak(); }, 300));
}

/** Hitung mundur ke jam server `target`, dikoreksi selisih jam HP ini, lalu jepret. */
function hitungSerentak(target, baris) {
  const id = ++bilik.id;
  bilik.status = 'hitung';
  bilik.target = target;
  perbaruiKamera();
  const tik = () => {
    if (id !== bilik.id || layar !== 'kamera') return;
    const sisa = target - jamServer();
    if (sisa > 0) {
      $('kam-hitung').textContent = Math.ceil(sisa / 1000);
      setTimeout(tik, sisa % 1000 || 1000);
    } else if (video.videoWidth) {
      console.debug('[serentak]', JSON.stringify({ baris, sasaran: target - ruang.selisih, jepret: Date.now(), selisih: ruang.selisih, pp: ruang.pp }));
      jepret();
    } else if (sisa > -1500) setTimeout(tik, 50); // kamera belum siap: tunggu sebentar
    else { bilik.status = 'diam'; langkahSerentak(); }
  };
  tik();
}

/* ---- masuk ruang: lewat link atau kode ---- */

const GALAT_RUANG = {
  'tidak-ada': ['Ruangnya tidak ketemu', 'Cek lagi kodenya. Ruang juga hilang sendiri setelah strip kalian jadi.'],
  kedaluwarsa: ['Ruangnya sudah kedaluwarsa', 'Ruang cuma bertahan dua hari. Minta pasanganmu bikin ruang baru.'],
  penuh: ['Ruangnya sudah penuh', 'Dua kolom di ruang ini sudah dipakai. Kalau ini ruangmu, buka lagi dari HP yang tadi kamu pakai.'],
  putus: ['Belum bisa tersambung', 'Cek internetmu, lalu coba lagi.'],
  ditutup: ['Ruangnya sudah ditutup', 'Ruang ini sudah tidak ada. Bikin ruang baru dari Beranda kalau mau foto lagi.'],
};
const masuk = { kode: null, keadaan: 'ketik', galat: '', sibuk: false };

/** galat: langsung tampilkan pesan itu; tanpa kode: ketik kode dulu. */
function keMasuk(kode, galat) {
  siapkanEfek(); // efek wajah yang diingat dimuat selagi masuk ruang
  masuk.kode = kode || null;
  tampil('masuk');
  if (galat) aturMasuk('galat', galat);
  else if (kode) periksaRuang(kode);
  else { $('masuk-kode').value = ''; aturMasuk('ketik'); $('masuk-kode').focus(); }
}

function aturMasuk(keadaan, galat = '') {
  Object.assign(masuk, { keadaan, galat });
  $('masuk-ketik').hidden = keadaan !== 'ketik';
  $('masuk-ruang').hidden = !(keadaan === 'memuat' || keadaan === 'gabung');
  $('masuk-isian').hidden = keadaan !== 'gabung';
  $('masuk-galat').hidden = keadaan !== 'galat';
  $('masuk-tanya').textContent = keadaan === 'ketik' ? 'Kodenya berapa?'
    : keadaan === 'memuat' ? 'Sebentar, ruangnya dibuka'
    : keadaan === 'gabung' ? 'Siapa namamu?' : 'Ruangnya belum bisa dibuka';
  if (masuk.kode) $('masuk-kode-teks').textContent = R.tampilKode(masuk.kode);
  if (keadaan === 'galat') [$('masuk-galat-judul').textContent, $('masuk-galat-teks').textContent] = GALAT_RUANG[galat];
  gambarTombolMasuk();
}

function gambarTombolMasuk() {
  const btn = $('masuk-tombol'), k = masuk.keadaan;
  let label = 'Buka ruang', catatan = '', bisa = true;
  if (k === 'ketik') {
    bisa = R.POLA_KODE.test(R.rapikanKode($('masuk-kode').value));
    if (!bisa) catatan = 'Kodenya 6 huruf dan angka dari pasanganmu';
  } else if (k === 'memuat') { label = 'Membuka ruang...'; bisa = false; }
  else if (k === 'gabung') {
    label = masuk.sibuk ? 'Masuk...' : 'Masuk ruang';
    bisa = !!$('masuk-nama').value.trim() && !masuk.sibuk;
    if (!$('masuk-nama').value.trim()) catatan = 'Isi namamu dulu';
  } else label = masuk.galat === 'putus' ? 'Coba lagi' : masuk.galat === 'ditutup' ? 'Ke Beranda' : 'Masukkan kode lain';
  btn.textContent = label;
  btn.disabled = !bisa;
  $('masuk-catatan').textContent = catatan;
  $('masuk-catatan').hidden = !catatan;
}

async function periksaRuang(kode) {
  masuk.kode = kode;
  $('masuk-ajak').textContent = 'Membuka ruang...';
  aturMasuk('memuat');
  let h;
  try {
    h = await R.bukaRuang(kode);
  } catch (e) {
    console.warn('buka ruang:', e);
    if (masuk.kode === kode && layar === 'masuk') aturMasuk('galat', 'putus');
    return;
  }
  if (masuk.kode !== kode || layar !== 'masuk') return;
  if (h.status === 'anggota') {
    try { await masukKeRuang(kode, h.sisi, h.data); } catch (e) { console.warn(e); aturMasuk('galat', 'putus'); }
    return;
  }
  if (h.status !== 'bisa-gabung') { aturMasuk('galat', h.status); return; }
  const o = h.data.orang?.[h.sisi] || {}, pembuat = h.data.orang?.[R.lawan(h.sisi)]?.nama;
  $('masuk-ajak').textContent = `${pembuat || 'Pasanganmu'} mengajakmu foto berdua.`;
  $('masuk-sisi').textContent = `Kamu di kolom ${h.sisi}`;
  $('masuk-isian').className = `panel isian-panel ${h.sisi}`;
  $('masuk-nama').value = o.nama || '';
  $('masuk-kota').value = o.kota || '';
  aturMasuk('gabung');
}

async function gabungRuang() {
  const nama = $('masuk-nama').value.trim(), kota = $('masuk-kota').value.trim(), kode = masuk.kode;
  if (!nama || masuk.sibuk) return;
  masuk.sibuk = true;
  gambarTombolMasuk();
  try {
    await siapkanEfek();
    const h = await R.gabung(kode, { nama, kota, muat: efekMemuat() });
    masuk.sibuk = false;
    if (h.status === 'anggota') await masukKeRuang(kode, h.sisi, h.data);
    else aturMasuk('galat', h.status);
  } catch (e) {
    console.warn('gabung:', e);
    masuk.sibuk = false;
    if (layar === 'masuk') aturMasuk('galat', 'putus');
  }
}

function masukKembali() {
  masuk.kode = null;
  if (!ruang) hapusLinkRuang();
  gambarDepan();
  tampil('depan');
}

$('masuk-kode').addEventListener('input', gambarTombolMasuk);
$('masuk-kode').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('masuk-tombol').disabled) $('masuk-tombol').click(); });
$('masuk-nama').addEventListener('input', gambarTombolMasuk);
$('masuk-tombol').addEventListener('click', () => {
  const k = masuk.keadaan;
  if (k === 'ketik') periksaRuang(R.rapikanKode($('masuk-kode').value));
  else if (k === 'gabung') gabungRuang();
  else if (k === 'galat') {
    if (masuk.galat === 'putus' && masuk.kode && !sdkTermuat()) { // impor yang gagal bisa diingat browser
      history.replaceState(history.state, '', `${location.pathname}${location.search}#ruang=${masuk.kode}`);
      location.reload();
    } else if (masuk.galat === 'putus' && masuk.kode) periksaRuang(masuk.kode);
    else if (masuk.galat === 'ditutup') masukKembali();
    else { $('masuk-kode').value = ''; aturMasuk('ketik'); }
  }
});
$('masuk-kembali').addEventListener('click', masukKembali);

/** Ruang yang diingat HP ini (refresh, atau aplikasi dibuka lagi): lanjutkan kalau masih ada. */
async function lanjutkanRuangTersimpan() {
  let kode = null;
  try { kode = localStorage.getItem(KUNCI_RUANG); } catch { /* mode privat */ }
  if (!kode) return;
  try {
    const h = await R.bukaRuang(kode);
    if (h.status !== 'anggota') { simpanKodeRuang(null); return; }
    if (layar === 'depan' && !ruang) await masukKeRuang(kode, h.sisi, h.data);
  } catch (e) {
    console.warn('lanjutkan ruang:', e); // tanpa internet: dicoba lagi lain kali
  }
}

window.addEventListener('hashchange', () => {
  const kode = kodeDariLink();
  if (kode && kode !== ruang?.kode) keMasuk(kode);
});

/* ================= papan ketik (laptop) ================= */
// Kamera: Spasi = jepret, Esc = Berhenti (bertanya dulu). Lembar tanya punya Esc sendiri.
document.addEventListener('keydown', e => {
  if (lembarTerbuka() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape' && (layar === 'kamera' || layar === 'gantian')) { e.preventDefault(); mintaBerhenti(); return; }
  if (layar !== 'kamera' || e.repeat || (e.key !== ' ' && e.code !== 'Space')) return;
  const el = e.target;
  if (el.closest?.('input, textarea, select, [contenteditable]')) return;
  if (el.closest?.('button') && el !== $('kam-rana')) return; // Spasi di tombol lain menekan tombol itu
  e.preventDefault();
  $('kam-rana').click();
});

/* ================= mulai ================= */

// strip yang belum jadi dibaca segera, tanpa menunggu huruf; Mulai foto menunggu ini dulu
const sesiTerbaca = (async () => {
  try {
    const d = await dariDataSesi(await muatSesi());
    sesiTersimpan = adaFoto(d) ? d : null;
  } catch (e) {
    console.warn('muat sesi:', e); // IndexedDB tidak tersedia (mode privat lama): sesi hanya di memori
  }
})();

async function mulai() {
  $('daftar-kota').replaceChildren(...KOTA.map(k => new Option(k.nama)));
  const awal = history.state?.layar;
  akarDiSini = !awal || awal === AKAR;
  await Promise.all([...TEMPLATE.map(siapkanHuruf), sesiTerbaca]);
  // Beranda sudah bisa dipakai selagi halaman dimuat. Orangnya sudah pindah layar (misalnya langsung menekan Mulai
  // foto): jangan dipindah lagi ke Beranda, Hias, atau ruang. Beranda tetap digambar untuk nanti.
  if (layar !== AKAR || sesi || lembarTerbuka()) { gambarDepan(); return; }
  const kode = kodeDariLink();
  if (kode) { gambarDepan(); keMasuk(kode); return; } // link ruang dari WhatsApp
  // dimuat ulang (atau tab dibuang iPhone) di tengah sesi: lanjut di Hias
  if (sesiTersimpan && ['kamera', 'gantian', 'unggah', 'hias', 'hasil'].includes(awal)) lanjutkanSesi();
  else { gambarDepan(); tampil('depan'); }
  lanjutkanRuangTersimpan(); // ruang yang belum selesai di HP ini
}
mulai();
