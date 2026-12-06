// Alur layar Akai Ito, tanpa server (KONSEP.md bagian 7, "Alur layar"):
// Sendiri: DEPAN → KAMERA ×N → HIAS → HASIL      (kamera ditolak → UNGGAH → HIAS)
// Berdua:  DEPAN → SIAPA → KAMERA(kiri) ×N → GANTIAN → KAMERA(kanan, foto kiri di samping) ×N → HIAS → HASIL
// Dari HIAS: ketuk satu foto → KAMERA (satu pose itu) → HIAS
// Beda HP: DEPAN → SIAPA → RUANG ─(pasangan masuk)→ KAMERA serentak/gantian ─(dua kolom penuh)→ HIAS → HASIL
//          link WhatsApp atau kode → MASUK → RUANG (kolom yang kosong)
import { BENTUK, posePerOrang } from './bentuk.js';
import { TEMPLATE, LABEL_TEKS, cariTemplate, cocokUntuk } from './template/index.js';
import { renderStrip, siapkanHuruf, isi, isianSesi, teksBawaan } from './render.js';
import { FILTER_PILIHAN, NAMA_FILTER } from './filter.js';
import { acakPoseBerdua, acakPoseSendiri } from './pose.js';
import { KOTA } from './kota.js';
import { muatAtur, simpanAtur } from './atur.js';
import { bisaKamera, kameraNyala, bukaKamera, tutupKamera, ambilBingkai, ambilDariBerkas } from './kamera.js';
import { kanvasStrip, kanvas4R, keBlob, unduh, bagikan, bisaBagikan, namaBerkas } from './simpan.js';
import { muatFirebase, sdkTermuat } from './firebase.js';
import * as R from './ruang.js';

const atur = muatAtur();
const $ = id => document.getElementById(id);
const $$ = (sel, akar = document) => [...akar.querySelectorAll(sel)];
const tunggu = ms => new Promise(r => setTimeout(r, ms));
const video = $('kam-video');

let layar = 'depan';
let sesi = null;          // sesi foto yang sedang berjalan (KONSEP 7, "Sesi")
let stripTerakhir = null; // sesi yang sudah jadi strip, untuk tab Hasil

/* ================= bantuan umum ================= */

const PAKAI_BAR = ['depan', 'template', 'album', 'atur'];

function tampil(nama) {
  layar = nama;
  $$('[data-layar]').forEach(el => { el.hidden = el.dataset.layar !== nama; });
  $('bar').hidden = !PAKAI_BAR.includes(nama);
  $$('#bar [data-tab]').forEach(b => {
    b.classList.toggle('aktif', b.dataset.tab === nama);
    if (b.dataset.tab === nama) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
}

function setAktif(el, aktif) {
  el.classList.toggle('aktif', aktif);
  el.setAttribute('aria-pressed', String(aktif));
}

const namaKiri = () => atur.namaKiri.trim();
const namaKanan = () => atur.namaKanan.trim();
const bentukPilihan = () => (atur.mode === 'berdua' ? atur.bentukBerdua : atur.bentukSendiri);

/** Template terakhir kalau cocok dengan bentuk ini; kalau tidak, Kraft atau yang pertama cocok. */
function templateUntuk(bentukId) {
  const daftar = cocokUntuk(bentukId);
  return daftar.find(t => t.id === atur.template) || daftar.find(t => t.id === 'kraft') || daftar[0];
}

/** Sesi tanpa foto, untuk gambar kecil template di Beranda dan tab Template. */
function sesiContoh(bentukId) {
  const orang = [{ nama: namaKiri(), kota: atur.kotaKiri, foto: [] }];
  if (BENTUK[bentukId].berdua) orang.push({ nama: namaKanan(), kota: atur.kotaKanan, foto: [] });
  return { mode: atur.mode, bentuk: bentukId, teks: {}, filter: null, orang };
}

/** Gambar strip ke kanvas berukuran w×h px CSS (tajam di layar retina). opsi diteruskan ke renderStrip. */
function gambarKeKanvas(kanvas, w, h, bentuk, template, s, opsi) {
  const [W, H] = bentuk.kanvas;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  kanvas.width = Math.max(1, Math.round(w * dpr));
  kanvas.height = Math.max(1, Math.round(h * dpr));
  kanvas.style.width = `${w}px`;
  kanvas.style.height = `${h}px`;
  const ctx = kanvas.getContext('2d');
  ctx.setTransform(kanvas.width / W, 0, 0, kanvas.height / H, 0, 0);
  return renderStrip(ctx, bentuk, template, s, opsi);
}

/** Strip kecil setinggi `tinggi` px, dibatasi lebar `lebarMaks`. */
function gambarKecil(kanvas, bentuk, template, s, tinggi, lebarMaks = Infinity) {
  const [W, H] = bentuk.kanvas;
  let h = tinggi, w = (h * W) / H;
  if (w > lebarMaks) { w = lebarMaks; h = (w * H) / W; }
  return gambarKeKanvas(kanvas, w, h, bentuk, template, s);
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
  };
}

/* ================= 1. Beranda ================= */

function gambarDepan() {
  const berdua = atur.mode === 'berdua';
  const n1 = namaKiri(), n2 = namaKanan();
  $('depan-sapa').textContent = berdua
    ? (n1 && n2 ? `Hai, ${n1} & ${n2}` : 'Hai, kalian berdua')
    : (n1 ? `Hai, ${n1}` : 'Hai, kamu');
  const ava = $('depan-ava');
  ava.replaceChildren(...(berdua ? [n1, n2] : [n1]).filter(Boolean).map(n => {
    const s = document.createElement('span');
    s.textContent = n[0].toLocaleUpperCase('id-ID');
    return s;
  }));
  $$('#depan-mode button').forEach(b => setAktif(b, b.dataset.mode === atur.mode));
  $('depan-jumlah').hidden = !berdua;
  $('depan-cara').hidden = !berdua;
  $('depan-bentuk').hidden = berdua;

  const bentukId = bentukPilihan(), b = BENTUK[bentukId];
  $$('[data-layar="depan"] [data-bentuk]').forEach(el => setAktif(el, el.dataset.bentuk === bentukId));
  $('depan-cara-ket').textContent = n1 && n2 ? `${n1} dulu, lalu HP dikasih ke ${n2}` : 'Kolom kiri dulu, lalu HP dikasih ke pasangan';
  $$('#depan-cara [data-cara]').forEach(el => setAktif(el, el.dataset.cara === atur.cara));
  const dia = atur.sisiSaya === 'kanan' ? n1 : n2;
  $('depan-beda-ket').textContent = `Kirim kode ke ${dia || 'pasangan'} lewat WhatsApp`;
  $('depan-punya-kode').hidden = atur.cara !== 'beda-hp';

  const t = templateUntuk(bentukId);
  $('depan-tpl-nama').textContent = t.nama;
  $('depan-tpl-ket').textContent = atur.template === t.id ? (berdua ? 'Terakhir kalian pakai' : 'Terakhir kamu pakai') : 'Bisa diganti setelah foto';
  gambarKecil($('depan-tpl-mini'), b, t, sesiContoh(bentukId), 66, 66);

  $('depan-mulai').textContent = berdua ? 'Mulai foto berdua' : 'Mulai foto';
  $('depan-catatan').hidden = berdua;
  $('depan-catatan').textContent = `${posePerOrang(b)} foto, hitung mundur ${atur.hitung} detik${atur.otomatis ? '' : ', jepret manual'}`;
}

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
$('depan-ganti').addEventListener('click', () => keTemplate(true));
$('depan-mulai').addEventListener('click', () => {
  if (atur.mode === 'berdua') { keSiapa(); return; }
  sesi = buatSesi();
  mulaiFoto();
});

/* ================= Siapa di mana ================= */

const ISIAN_SIAPA = { 'nama-kiri': 'namaKiri', 'kota-kiri': 'kotaKiri', 'nama-kanan': 'namaKanan', 'kota-kanan': 'kotaKanan' };

function keSiapa() {
  for (const [id, k] of Object.entries(ISIAN_SIAPA)) $(id).value = atur[k];
  gambarSiapa();
  tampil('siapa');
}

let siapaSibuk = false, galatSiapa = '';

function gambarSiapa() {
  const n1 = namaKiri(), n2 = namaKanan();
  $('siapa-denah').innerHTML = '<span></span>'.repeat(BENTUK[atur.bentukBerdua].baris * 2);
  const beda = atur.cara === 'beda-hp';
  $('siapa-saya').hidden = !beda;
  if (beda) {
    // beda HP: cukup namamu sendiri; pasangan mengisi atau membetulkan namanya waktu masuk lewat link
    const saya = atur.sisiSaya, namaSaya = saya === 'kiri' ? n1 : n2, namaDia = saya === 'kiri' ? n2 : n1;
    $$('#siapa-saya [data-sisi]').forEach(b => {
      b.textContent = (b.dataset.sisi === 'kiri' ? n1 : n2) || `Kolom ${b.dataset.sisi}`;
      setAktif(b, b.dataset.sisi === saya);
    });
    $('siapa-denah-teks').textContent = `${namaSaya || 'Kamu'} di kolom ${saya}, ${namaDia || 'pasanganmu'} masuk lewat link dan mengisi kolom ${R.lawan(saya)}. Nama kota dipakai untuk jarak dan jam di template.`;
    $('siapa-mulai').textContent = siapaSibuk ? 'Membuat ruang...' : 'Buat ruang';
    $('siapa-mulai').disabled = !namaSaya || siapaSibuk;
    $('siapa-catatan').textContent = galatSiapa || 'Isi namamu dulu';
    $('siapa-catatan').hidden = !galatSiapa && !!namaSaya;
    return;
  }
  $('siapa-denah-teks').textContent = `${n1 || 'Orang pertama'} mengisi kolom kiri, ${n2 || 'pasangannya'} kolom kanan. Nama kota dipakai untuk jarak dan jam di template.`;
  const siap = !!(n1 && n2);
  $('siapa-mulai').textContent = n1 ? `Mulai, ${n1} dulu` : 'Mulai';
  $('siapa-mulai').disabled = !siap;
  $('siapa-catatan').textContent = 'Isi nama dua-duanya dulu';
  $('siapa-catatan').hidden = siap;
}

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
  keSiapa();
});
$$('#siapa-saya [data-sisi]').forEach(b => b.addEventListener('click', () => {
  atur.sisiSaya = b.dataset.sisi;
  simpanAtur(atur);
  gambarSiapa();
}));
$$('[data-ke="depan"]').forEach(b => b.addEventListener('click', () => { galatSiapa = ''; gambarDepan(); tampil('depan'); }));
$('siapa-mulai').addEventListener('click', () => {
  if (atur.cara === 'beda-hp') { buatRuangBaru(); return; }
  if (!namaKiri() || !namaKanan()) return;
  sesi = buatSesi();
  mulaiFoto();
});

/* ================= 2. Kamera ================= */

// serentak (beda HP): jepretnya mengikuti jadwal bersama di ruang, bukan hitung mundur HP ini
const bilik = { antrean: [], i: 0, lanjut: null, batal: null, id: 0, status: 'diam', ide: '', serentak: false, target: 0, pesan: '', minta: null };
const sekarang = () => bilik.antrean[bilik.i];
const cerminAktif = () => atur.cermin && atur.kamera === 'user';
const kotakAktif = () => (sesi.mode === 'berdua' ? $('kam-langsung') : $('kam-kotak'));

/** Foto semua pose dari awal: berdua, orang kiri dulu lalu gantian. */
function mulaiFoto() {
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  const antrean = Array.from({ length: n }, (_, i) => ({ orang: 0, idx: i }));
  keKamera(antrean, sesi.mode === 'berdua' ? keGantian : keHias, null);
}

async function keKamera(antrean, lanjut, batal, serentak = false) {
  Object.assign(bilik, { antrean, i: 0, lanjut, batal, status: 'diam', serentak, target: 0, pesan: '' });
  bilik.id++;
  $('kam-rana').disabled = serentak;
  if (!bisaKamera()) {
    keUnggah('Browser ini tidak bisa membuka kamera. Pilih foto dari galeri saja, satu per pose.');
    return;
  }
  aturLayarKamera();
  tampil('kamera');
  perbaruiKamera();
  if (!kameraNyala()) {
    try {
      await bukaKamera(video, atur.kamera);
    } catch (e) {
      const pesan = e?.name === 'NotAllowedError' ? 'Izin kamera ditolak.'
        : e?.name === 'NotFoundError' ? 'Kamera tidak ditemukan.' : 'Kamera tidak bisa dibuka.';
      keUnggah(`${pesan} Pilih foto dari galeri saja, satu per pose.`);
      return;
    }
  }
  video.classList.toggle('cermin', cerminAktif());
  ukurKotak();
  siapkanPose();
}

function aturLayarKamera() {
  const el = document.querySelector('.kamera-layar');
  const berdua = sesi.mode === 'berdua';
  el.classList.toggle('berdua', berdua);
  el.classList.toggle('tanpa-pose', !atur.idePose);
  el.style.setProperty('--rasio', String(BENTUK[sesi.bentuk].rasio));
  const wadah = berdua ? $('kam-langsung') : $('kam-bidik');
  wadah.prepend(video);
  wadah.append($('kam-hitung'));
  $('kam-hitung').textContent = '';
}

/** Kotak terang = bagian yang masuk strip, sesuai rasio kotak foto bentuk ini. */
function ukurKotak() {
  if (!sesi || sesi.mode !== 'sendiri') return;
  const wadah = $('kam-bidik'), r = BENTUK[sesi.bentuk].rasio;
  let w = wadah.clientWidth * 0.92, h = w / r;
  if (h > wadah.clientHeight * 0.92) { h = wadah.clientHeight * 0.92; w = h * r; }
  $('kam-kotak').style.width = `${w}px`;
  $('kam-kotak').style.height = `${h}px`;
}
new ResizeObserver(ukurKotak).observe($('kam-bidik'));

/** Judul, ide pose, foto pasangan, dan benang kemajuan untuk pose sekarang. */
function perbaruiKamera() {
  const s = sekarang();
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  if (sesi.mode === 'berdua') {
    if (s) {
      const o = sesi.orang[s.orang], pasangan = sesi.orang[1 - s.orang];
      $('kam-giliran').querySelector('b').textContent = bilik.serentak ? `${o.nama} & ${pasangan.nama || 'pasanganmu'}` : `Giliran ${o.nama}`;
      $('kam-giliran').querySelector('span').textContent = `Foto ${s.idx + 1} dari ${n}`;
      const p = sesi.pose[s.idx];
      $('kam-kartu-pose').querySelector('b').textContent = p.nama;
      $('kam-kartu-pose').querySelector('span').textContent = isi(s.orang === 0 ? p.kiri : p.kanan, { pasangan: pasangan.nama || 'pasanganmu' });
      // foto pasangan di baris yang sama menempel di sisi garis tengah; serentak: foto pasangan
      // yang terakhir masuk (baris yang baru dijepret bareng) sampai baris ini ikut dia jepret
      let f = pasangan.foto[s.idx];
      for (let j = s.idx - 1; bilik.serentak && !f && j >= 0; j--) f = pasangan.foto[j];
      $('kam-baris').classList.toggle('intip-kanan', s.orang === 0);
      $('kam-intip').hidden = !f;
      if (f) $('kam-intip').src = urlFoto(f);
      $('kam-intip-nama').textContent = pasangan.nama;
    }
    gambarKemajuanBerdua(s, n);
  } else {
    if (s) $('kam-judul').textContent = bilik.antrean.length === 1 && n > 1 ? `Ulang foto ${s.idx + 1}` : `Foto ${s.idx + 1} dari ${n}`;
    $('kam-ide').textContent = s && atur.idePose ? `Coba: ${bilik.ide}` : '';
    gambarBenangMaju(n, s);
  }
  $('kam-ket').textContent = atur.otomatis ? 'Jepret otomatis, atau tekan tombol merah' : 'Tekan tombol merah untuk mulai hitung mundur';
}

/** Benang berombak di atas kamera: satu simpul tiap foto selesai, ujung lepas di posisi sekarang. */
function gambarBenangMaju(n, s) {
  const foto = sesi.orang[0].foto;
  const W = 316, seg = W / n;
  const yDi = x => { const j = Math.min(n - 1, Math.floor(x / seg)), t = x / seg - j; return 12 + ((j % 2 ? 20 : 4) - 12) * 2 * t * (1 - t); };
  let d = 'M0 12';
  for (let j = 0; j < n; j++) d += ` Q ${(j + 0.5) * seg} ${j % 2 ? 20 : 4} ${(j + 1) * seg} 12`;
  const kini = s ? s.idx : n;
  const lewat = s ? (kini + 0.42) * seg : W;
  let isiSvg = `<path class="jalur" d="${d}"/><path class="lewat" pathLength="${W}" stroke-dasharray="${lewat} ${W * 2}" d="${d}"/>`;
  foto.forEach((f, j) => {
    if (!f || j === kini) return;
    const x = (j + 0.5) * seg, y = yDi(x);
    isiSvg += `<path class="simpul" d="M${x - 8.5} ${y + 1} c4 -9 16 -9 15 0 s -12 7 -11 0 9 -6 13 0"/>`;
  });
  if (s) isiSvg += `<path class="ujung" d="M${lewat - 1} ${yDi(lewat) - 0.4} c 4 1, 7 -2, 5 -5 s -5 0 -3 3"/>`;
  $('kam-maju').innerHTML = isiSvg;
}

/** Strip kecil dua kolom: kotak yang sudah terisi, kotak sekarang bergaris terang. */
function gambarKemajuanBerdua(s, n) {
  const grid = $('kam-grid');
  grid.replaceChildren();
  for (let r = 0; r < n; r++) {
    for (let o = 0; o < 2; o++) {
      const span = document.createElement('span');
      const kini = s && s.orang === o && s.idx === r;
      const f = sesi.orang[o].foto[r];
      if (f && !kini) span.style.backgroundImage = `url(${urlFoto(f)})`;
      if (kini) span.className = 'kini';
      grid.append(span);
    }
  }
  if (bilik.serentak) { $('kam-kemajuan-teks').textContent = bilik.pesan; return; }
  if (!s) return;
  const o = sesi.orang[s.orang], p = sesi.orang[1 - s.orang];
  const k = p.foto.filter(Boolean).length, namaP = p.nama || 'Pasanganmu';
  $('kam-kemajuan-teks').textContent = bilik.antrean.length === 1 ? `Ulang foto ${s.idx + 1} punya ${o.nama}.`
    : bedaHp() ? (k === n ? `Kolom ${namaP} sudah penuh.` : `${namaP} sudah foto ${k} dari ${n}.`)
    : s.orang === 1 ? `Kolom ${p.nama} sudah penuh. Tinggal kolom ${o.nama}.`
    : `Habis ini giliran ${p.nama}.`;
}

function siapkanPose() {
  bilik.status = 'diam';
  const id = ++bilik.id;
  if (bilik.serentak) { bilik.target = 0; langkahSerentak(); return; }
  if (sesi.mode === 'sendiri') bilik.ide = acakPoseSendiri(bilik.ide);
  perbaruiKamera();
  if (atur.otomatis) {
    const jeda = bilik.i === 0 ? 1200 : atur.jedaAntarPose * 1000;
    setTimeout(() => { if (id === bilik.id && layar === 'kamera') hitungMundur(); }, jeda);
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
  const foto = ambilBingkai(video, kotakAktif(), cerminAktif());
  const kilat = $('kam-kilat');
  kilat.classList.remove('nyala');
  void kilat.offsetWidth;
  kilat.classList.add('nyala');
  sesi.orang[s.orang].foto[s.idx] = foto;
  sesi.waktu ||= new Date();
  kirimFotoku(s.idx, foto);
  bilik.i++;
  perbaruiKamera(); // simpul untuk foto ini langsung terikat
  await tunggu(450);
  if (layar !== 'kamera') return;
  if (bilik.serentak) { bilik.status = 'diam'; langkahSerentak(); }
  else if (bilik.i >= bilik.antrean.length) bilik.lanjut();
  else siapkanPose();
}

$('kam-rana').addEventListener('click', () => {
  if (bilik.serentak || bilik.status === 'jepret' || !kameraNyala()) return;
  if (bilik.status === 'hitung' || atur.otomatis) jepret();
  else hitungMundur();
});
$('kam-ide').addEventListener('click', () => {
  bilik.ide = acakPoseSendiri(bilik.ide);
  $('kam-ide').textContent = `Coba: ${bilik.ide}`;
});
$('kam-batal').addEventListener('click', () => {
  bilik.id++;
  bilik.status = 'diam';
  $('kam-hitung').textContent = '';
  if (bilik.batal) { bilik.batal(); return; }
  tutupKamera(video);
  sesi = null;
  gambarDepan();
  tampil('depan');
});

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
  siapkanPose();
}
$('kam-balik').addEventListener('click', balikKamera);
$('kam-balik-atas').addEventListener('click', balikKamera);

/* ================= Gantian ================= */

function keGantian() {
  const [a, b] = sesi.orang;
  const denah = $('gantian-denah');
  denah.style.setProperty('--rasio', String(BENTUK[sesi.bentuk].rasio));
  denah.replaceChildren(...a.foto.flatMap(f => {
    const kiri = document.createElement('span'), kanan = document.createElement('span');
    if (f) kiri.style.backgroundImage = `url(${urlFoto(f)})`;
    return [kiri, kanan];
  }));
  $('gantian-judul').textContent = `Sekarang giliran ${b.nama}`;
  $('gantian-teks').textContent = `Kasih HP ke ${b.nama}. Foto ${a.nama} nanti ada di samping kamera, jadi posenya bisa disambung di benang merah.`;
  $('gantian-mulai').textContent = `Mulai giliran ${b.nama}`;
  tampil('gantian');
}

$('gantian-mulai').addEventListener('click', () => {
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  keKamera(Array.from({ length: n }, (_, i) => ({ orang: 1, idx: i })), keHias, null);
});

/* ================= Unggah dari galeri ================= */

let slotDipilih = null;

/** Urutan isi: semua pose orang kiri dulu, lalu orang kanan. Beda HP: hanya kolom sendiri. */
function semuaSlot() {
  const n = posePerOrang(BENTUK[sesi.bentuk]);
  return sesi.orang.flatMap((o, oi) => Array.from({ length: n }, (_, i) => ({ orang: oi, idx: i })))
    .filter(s => !bedaHp() || s.orang === sesi.saya);
}

function keUnggah(pesan) {
  tutupKamera(video);
  sesi.tanpaKamera = true;
  $('unggah-ket').textContent = pesan;
  gambarUnggah();
  tampil('unggah');
}

function gambarUnggah() {
  const b = BENTUK[sesi.bentuk], berdua = sesi.mode === 'berdua', n = posePerOrang(b);
  const wadah = $('unggah-slot');
  wadah.style.setProperty('--kol', berdua ? 2 : b.kolom);
  wadah.style.setProperty('--rasio', String(b.rasio));
  wadah.replaceChildren();
  if (berdua) {
    sesi.orang.forEach(o => {
      const d = document.createElement('div');
      d.className = 'nama-kol';
      d.textContent = o.nama;
      wadah.append(d);
    });
  }
  const urut = berdua
    ? Array.from({ length: n }, (_, r) => [{ orang: 0, idx: r }, { orang: 1, idx: r }]).flat()
    : Array.from({ length: n }, (_, i) => ({ orang: 0, idx: i }));
  for (const s of urut) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const f = sesi.orang[s.orang].foto[s.idx];
    const siapa = berdua ? ` ${sesi.orang[s.orang].nama}` : '';
    if (bedaHp() && s.orang !== sesi.saya) { // kolom pasangan: hanya dilihat, diisi dari HP-nya
      btn.disabled = true;
      if (f) { btn.classList.add('terisi'); btn.style.backgroundImage = `url(${urlFoto(f)})`; }
      btn.setAttribute('aria-label', `Foto ${s.idx + 1}${siapa}`);
      wadah.append(btn);
      continue;
    }
    if (f) {
      btn.classList.add('terisi');
      btn.style.backgroundImage = `url(${urlFoto(f)})`;
      btn.setAttribute('aria-label', `Ganti foto ${s.idx + 1}${siapa}`);
    } else {
      btn.textContent = '+';
      btn.setAttribute('aria-label', `Pilih foto ${s.idx + 1}${siapa}`);
    }
    btn.addEventListener('click', () => { slotDipilih = s; $('unggah-input-satu').click(); });
    wadah.append(btn);
  }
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
  kirimFotoku(slotDipilih.idx, foto);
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
  gambarUnggah();
});
$('unggah-kembali').addEventListener('click', () => {
  if (bedaHp()) { keRuang(); return; }
  sesi = null; gambarDepan(); tampil('depan');
});
$('unggah-lanjut').addEventListener('click', () => (bedaHp() ? setelahKolomku() : keHias()));

/* ================= 3. Hias ================= */

let tabHias = 'tema';
let tataHias = null;
let antreGambar = 0;

async function keHias() {
  tutupKamera(video);
  $('hias-pratinjau').querySelector('small').textContent = bedaHp()
    ? 'Ketuk fotomu untuk mengulang pose itu saja' : 'Ketuk satu foto untuk mengulang pose itu saja';
  tampil('hias');
  await gambarHias();
}

async function gambarHias() {
  await siapkanHuruf(cariTemplate(sesi.tema));
  gambarPratinjau();
  gambarBaki();
}

function gambarPratinjau() {
  if (!sesi) return;
  tataHias = gambarMuat($('hias-kanvas'), $('hias-ruang'), BENTUK[sesi.bentuk], cariTemplate(sesi.tema), sesi);
}

function jadwalPratinjau() {
  cancelAnimationFrame(antreGambar);
  antreGambar = requestAnimationFrame(gambarPratinjau);
}

function pilihTemplate(id) {
  const t = cariTemplate(id);
  sesi.tema = t.id;
  sesi.filter = t.foto?.filter || 'asli';
  atur.template = t.id;
  simpanAtur(atur);
  ubahRuangSegera({ tema: sesi.tema, filter: sesi.filter });
  gambarHias();
}

function gambarBaki() {
  $$('#hias-tab button').forEach(btn => setAktif(btn, btn.dataset.tab === tabHias));
  const baki = $('hias-baki');
  baki.replaceChildren();
  if (tabHias === 'tulisan') { gambarTulisan(baki); return; }
  const b = BENTUK[sesi.bentuk];
  const wadah = document.createElement('div');
  wadah.className = 'baki';
  baki.append(wadah);
  // Isi baki: tema = semua template yang cocok; filter = tiga filter umum + filter khas template (Gim: 4 hijau).
  const t = cariTemplate(sesi.tema);
  const isiBaki = tabHias === 'tema'
    ? cocokUntuk(sesi.bentuk).map(x => ({ label: x.nama, aktif: x.id === sesi.tema, s: { ...sesi, filter: x.foto?.filter || 'asli' }, t: x, pilih: () => pilihTemplate(x.id) }))
    : [...new Set([...FILTER_PILIHAN, t.foto?.filter || 'asli'])].map(f => ({ label: NAMA_FILTER[f] || f, aktif: f === sesi.filter, s: { ...sesi, filter: f }, t,
      pilih: () => { sesi.filter = f; ubahRuangSegera({ filter: f }); gambarPratinjau(); gambarBaki(); } }));
  // Sampai 4 pilihan: gambar kecil dikecilkan supaya semuanya muat. Lebih dari itu: digeser, dengan
  // pinggir kanan memudar selama masih ada yang tersembunyi.
  const muat = isiBaki.length <= 4;
  const ruang = wadah.clientWidth - 24 - 12 * (isiBaki.length - 1);
  const lebarMaks = muat && ruang > 0 ? Math.min(92, ruang / isiBaki.length) : 92;
  wadah.style.setProperty('--label', `${Math.floor(lebarMaks)}px`); // label dibungkus selebar gambar kecilnya
  let tombolAktif = null;
  for (const p of isiBaki) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const c = document.createElement('canvas'), label = document.createElement('span');
    label.textContent = p.label;
    btn.append(c, label);
    setAktif(btn, p.aktif);
    btn.addEventListener('click', p.pilih);
    wadah.append(btn);
    gambarKecil(c, b, p.t, p.s, 102, lebarMaks);
    if (p.aktif) tombolAktif = btn;
  }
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
  const isian = (label, nilai, ubah) => {
    const d = document.createElement('div'), l = document.createElement('label'), inp = document.createElement('input');
    inp.className = 'isian';
    inp.id = `tulisan-${wadah.querySelectorAll('input').length}`;
    inp.maxLength = 60;
    inp.autocomplete = 'off';
    inp.value = nilai;
    l.htmlFor = inp.id;
    l.textContent = label;
    inp.addEventListener('input', () => { ubah(inp.value); jadwalPratinjau(); });
    d.append(l, inp);
    return d;
  };
  if (sesi.mode === 'berdua') {
    const dua = document.createElement('div');
    dua.className = 'dua';
    wadah.append(dua);
    sesi.orang.forEach((o, i) => dua.append(isian(i ? 'Nama kanan' : 'Nama kiri', o.nama, v => {
      o.nama = v;
      tulisRuangNanti(`orang.${o.sisi}.nama`, v);
    })));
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
    p.textContent = 'Template ini tidak punya tulisan yang bisa diubah.';
    wadah.append(p);
  }
  baki.append(wadah);
}

$$('#hias-tab button').forEach(btn => btn.addEventListener('click', () => {
  tabHias = btn.dataset.tab;
  gambarBaki();
}));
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
$('hias-ulang').addEventListener('click', () => {
  if (bedaHp()) { // beda HP: ulang kolom sendiri saja, fotonya diganti satu per satu
    if (!confirm('Ulang semua fotomu dari awal?')) return;
    if (sesi.tanpaKamera) { keUnggah('Pilih fotomu lagi dari galeri, satu per pose.'); return; }
    keKamera(sesi.orang[sesi.saya].foto.map((_, i) => ({ orang: sesi.saya, idx: i })), keHias, keHias);
    return;
  }
  if (!confirm('Ulang semua foto dari awal?')) return;
  sesi.orang.forEach(o => o.foto.fill(null));
  sesi.waktu = null;
  if (sesi.tanpaKamera) keUnggah('Pilih foto lagi dari galeri, satu per pose.');
  else mulaiFoto();
});
$('hias-simpan').addEventListener('click', keHasil);
new ResizeObserver(() => { if (layar === 'hias') gambarPratinjau(); }).observe($('hias-ruang'));

/* ================= 4. Hasil ================= */

let blobHasil = null; // disiapkan begitu layar Hasil terbuka, supaya Bagikan tidak menunggu

async function keHasil() {
  stripTerakhir = sesi;
  const b = BENTUK[sesi.bentuk], t = cariTemplate(sesi.tema);
  $('hasil-kirim').textContent = bisaBagikan() ? 'Kirim ke WhatsApp' : 'Bagikan';
  $('hasil-catatan').textContent = '';
  await siapkanHuruf(t); // sebelum layar tampil, supaya strip tidak sempat terlihat diam sebelum naik
  tampil('hasil');
  gambarHasil(true);
  blobHasil = kanvasStrip(b, t, sesi).then(keBlob);
  if (bedaHp()) selesaiDiRuang();
}

/*
 * Animasi layar Hasil (sekali, sekitar 2 detik): strip naik dari bawah layar sambil fotonya "jadi"
 * seperti kertas foto. Di atas strip ada kanvas kedua, strip yang sama dengan foto pucat, yang memudar.
 * Hanya transform dan opacity (CSS di layar.css), tidak menghalangi tombol. Kurangi gerak: langsung tampil.
 */
const kurangGerak = matchMedia('(prefers-reduced-motion: reduce)');
const layarHasil = document.querySelector('[data-layar=hasil]');

function gambarHasil(muncul) {
  const s = stripTerakhir, b = BENTUK[s.bentuk], t = cariTemplate(s.tema);
  const naik = $('hasil-naik'), pucat = $('hasil-pucat');
  gambarMuat($('hasil-kanvas'), $('hasil-tampil'), b, t, s);
  if (muncul) {
    naik.classList.remove('muncul');
    layarHasil.classList.remove('naik-jalan');
    pucat.hidden = kurangGerak.matches;
    if (!kurangGerak.matches) {
      void naik.offsetWidth; // mulai ulang animasinya
      naik.classList.add('muncul');
      layarHasil.classList.add('naik-jalan');
    }
  }
  if (!pucat.hidden) gambarMuat(pucat, $('hasil-tampil'), b, t, s, { pucat: true });
}

$('hasil-naik').addEventListener('animationend', e => {
  if (e.animationName === 'naik') layarHasil.classList.remove('naik-jalan');
  if (e.animationName === 'jadi') $('hasil-pucat').hidden = true;
});

const catatanHasil = teks => { $('hasil-catatan').textContent = teks; };

$('hasil-simpan').addEventListener('click', async () => {
  unduh(await blobHasil, namaBerkas());
  catatanHasil('Strip tersimpan di galeri atau folder unduhan.');
});
$('hasil-kirim').addEventListener('click', async () => {
  const hasil = await bagikan(await blobHasil, namaBerkas());
  if (hasil === 'diunduh') catatanHasil('Browser ini belum bisa berbagi langsung, jadi stripnya diunduh.');
});
$('hasil-4r').addEventListener('click', async () => {
  const s = stripTerakhir;
  unduh(await keBlob(await kanvas4R(BENTUK[s.bentuk], cariTemplate(s.tema), s)), namaBerkas('-4r'));
  catatanHasil('Versi cetak 4R (10×15 cm) tersimpan.');
});
$('hasil-lagi').addEventListener('click', () => { lepasRuang(); sesi = null; gambarDepan(); tampil('depan'); });
new ResizeObserver(() => { if (layar === 'hasil') gambarHasil(false); }).observe($('hasil-tampil'));

/* ================= Tab Template ================= */

let templateDariGanti = false;

function keTemplate(dariGanti) {
  templateDariGanti = dariGanti;
  gambarTemplate();
  tampil('template');
}

function gambarTemplate() {
  const bentukId = bentukPilihan(), b = BENTUK[bentukId], aktif = templateUntuk(bentukId);
  $('template-ket').textContent = `Untuk ${atur.mode === 'berdua' ? `berdua, ${b.nama}` : b.nama}. Template bisa diganti lagi setelah foto.`;
  const daftar = $('template-daftar');
  daftar.replaceChildren();
  for (const t of TEMPLATE) {
    const cocok = t.cocok.includes(bentukId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tpl-baris';
    const c = document.createElement('canvas'), teks = document.createElement('span');
    const nama = document.createElement('b'), ket = document.createElement('span');
    nama.textContent = t.nama;
    ket.textContent = cocok ? t.ket : `Belum bisa untuk ${b.nama}`;
    teks.append(nama, ket);
    btn.append(document.createElement('i'), c, teks);
    setAktif(btn, t.id === aktif.id);
    if (!cocok) { btn.classList.add('mati'); btn.setAttribute('aria-disabled', 'true'); }
    btn.addEventListener('click', () => {
      if (!cocok) return;
      atur.template = t.id;
      simpanAtur(atur);
      if (templateDariGanti) { gambarDepan(); tampil('depan'); } else gambarTemplate();
    });
    daftar.append(btn);
    gambarKecil(c, b, t, sesiContoh(bentukId), 64, 56);
  }
}

/* ================= Tab Hasil ================= */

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
  album.className = 'album';
  judul.textContent = 'Strip terakhir';
  ket.textContent = `${t.nama}, ${b.nama}. Hilang kalau halaman ditutup, jadi simpan dulu.`;
  buka.type = 'button';
  buka.className = 'tombol-garis';
  buka.textContent = 'Buka';
  buka.addEventListener('click', () => { sesi = stripTerakhir; keHasil(); });
  teks.append(judul, ket, buka);
  album.append(c, teks);
  wadah.append(album);
  gambarKecil(c, b, t, s, 120, 100);
}

/* ================= Tab Atur ================= */

const ISIAN_ATUR = { 'atur-nama-kiri': 'namaKiri', 'atur-kota-kiri': 'kotaKiri', 'atur-nama-kanan': 'namaKanan', 'atur-kota-kanan': 'kotaKanan' };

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

$$('[data-layar="atur"] .saklar[data-atur] button').forEach(b => b.addEventListener('click', () => {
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
const SISI = ['kiri', 'kanan'];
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
  if (kodeDariLink() !== null) history.replaceState(null, '', location.pathname + location.search);
}

function sesiDariRuang(kode, d, sisi) {
  const n = posePerOrang(BENTUK[d.bentuk]);
  return {
    mode: 'berdua', bentuk: d.bentuk, tema: d.tema, filter: d.filter || 'asli', teks: { ...(d.teks || {}) },
    cara: 'beda-hp',
    orang: SISI.map(s => ({ nama: d.orang?.[s]?.nama || '', kota: d.orang?.[s]?.kota || '', sisi: s, foto: Array(n).fill(null) })),
    pose: d.pose, waktu: null, ruang: kode, tanpaKamera: false, saya: SISI.indexOf(sisi),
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
  simpanKodeRuang(kode);
  history.replaceState(null, '', `${location.pathname}${location.search}#ruang=${kode}`);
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
    if (tabHias === 'tulisan' && $('hias-baki').contains(document.activeElement)) siapkanHuruf(cariTemplate(sesi.tema)).then(gambarPratinjau);
    else gambarHias();
  } else if (layar === 'hasil' && stripTerakhir === sesi) {
    gambarHasil(false);
    blobHasil = kanvasStrip(BENTUK[sesi.bentuk], cariTemplate(sesi.tema), sesi).then(keBlob);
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

/* ---- layar ruang (mockup D) ---- */

let ruangSibuk = false;

function keRuang() {
  tutupKamera(video);
  bilik.id++;
  if (penuh(0) && penuh(1)) { keHias(); return; }
  gambarRuang();
  tampil('ruang');
}

function gambarRuang() {
  const d = ruang.data, n = posePerOrang(BENTUK[sesi.bentuk]);
  const kode = R.tampilKode(ruang.kode), tautan = `${location.origin}/#ruang=${ruang.kode}`;
  $('ruang-kode').textContent = kode;
  $('ruang-wa').href = `https://wa.me/?text=${encodeURIComponent(`Yuk foto berdua di Akai Ito! Buka link ini: ${tautan}\nKode ruang: ${kode}`)}`;
  const hadir = new Set(Object.values(d.anggota || {}));
  $('ruang-hadir').replaceChildren(...SISI.map((s, i) => {
    const o = sesi.orang[i], li = document.createElement('li');
    const ava = document.createElement('span'), teks = document.createElement('span'), status = document.createElement('span');
    const nama = document.createElement('b'), ket = document.createElement('small');
    ava.className = 'ava';
    ava.textContent = (o.nama || (i === sesi.saya ? 'K' : 'P'))[0].toLocaleUpperCase('id-ID');
    nama.textContent = i === sesi.saya ? `${o.nama || 'Kamu'} (kamu)` : o.nama || 'Pasanganmu';
    ket.textContent = `Kolom ${s}${o.kota ? `, ${o.kota}` : ''}`;
    const k = o.foto.filter(Boolean).length;
    const [label, siap] = !hadir.has(s) ? ['Belum masuk', false]
      : !d.dimulai ? ['Siap', true]
      : k === n ? ['Selesai', true] : [`${k} dari ${n} foto`, false];
    status.className = `status ${siap ? 'siap' : 'tunggu'}`;
    status.textContent = label;
    teks.append(nama, ket);
    li.append(ava, teks, status);
    return li;
  }));
  const serentak = d.cara === 'serentak';
  $$('#ruang-cara button').forEach(b => { setAktif(b, b.dataset.cara === d.cara); b.disabled = !!d.dimulai; });
  $('ruang-cara-ket').textContent = serentak
    ? 'Hitung mundurnya jalan bareng di dua HP. Tiap habis jepret, foto pasangan langsung muncul.'
    : 'Masing-masing foto kolomnya sendiri, kapan saja. Foto pasangan muncul di samping kamera.';
  const namaDia = sesi.orang[1 - sesi.saya].nama || 'pasanganmu';
  const adaFotoku = sesi.orang[sesi.saya].foto.some(Boolean);
  const catatan = hadir.size < 2 ? `Tunggu ${namaDia} masuk dulu`
    : penuh(sesi.saya) ? `Kolommu sudah penuh. Tunggu ${namaDia} selesai foto.` : '';
  const btn = $('ruang-mulai');
  btn.textContent = ruangSibuk ? 'Menyiapkan...'
    : serentak ? (d.dimulai ? 'Lanjut foto bareng' : 'Mulai bareng')
    : adaFotoku ? 'Lanjut giliranku' : 'Mulai giliranku';
  btn.disabled = !!catatan || ruangSibuk;
  $('ruang-catatan').textContent = catatan;
  $('ruang-catatan').hidden = !catatan;
}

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

$('ruang-kembali').addEventListener('click', () => {
  if (!ruang) return;
  const kode = R.tampilKode(ruang.kode);
  if (Object.keys(ruang.data.anggota || {}).length < 2) {
    if (!confirm(`Tutup ruang ini? Kode ${kode} tidak bisa dipakai lagi.`)) return;
    R.hapusRuang(ruang.kode).catch(e => console.warn('tutup ruang:', e));
  } else if (!confirm(`Keluar dari ruang? Kamu bisa masuk lagi dengan kode ${kode}.`)) return;
  lepasRuang();
  sesi = null;
  gambarDepan();
  tampil('depan');
});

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
  tahan('Menyamakan hitung mundur...');
  if (bilik.minta === r) return;
  bilik.minta = r;
  R.mintaJadwal(ruang.kode, r, jamServer, jedaSerentak(r))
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
    const h = await R.gabung(kode, { nama, kota });
    masuk.sibuk = false;
    if (h.status === 'anggota') await masukKeRuang(kode, h.sisi, h.data);
    else aturMasuk('galat', h.status);
  } catch (e) {
    console.warn('gabung:', e);
    masuk.sibuk = false;
    if (layar === 'masuk') aturMasuk('galat', 'putus');
  }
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
      history.replaceState(null, '', `${location.pathname}${location.search}#ruang=${masuk.kode}`);
      location.reload();
    } else if (masuk.galat === 'putus' && masuk.kode) periksaRuang(masuk.kode);
    else if (masuk.galat === 'ditutup') { gambarDepan(); tampil('depan'); }
    else { $('masuk-kode').value = ''; aturMasuk('ketik'); }
  }
});
$('masuk-kembali').addEventListener('click', () => {
  masuk.kode = null;
  if (!ruang) hapusLinkRuang();
  gambarDepan();
  tampil('depan');
});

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

/* ================= bar bawah dan mulai ================= */

$$('#bar [data-tab]').forEach(b => b.addEventListener('click', () => {
  const tab = b.dataset.tab;
  if (tab === 'template') { keTemplate(false); return; }
  if (tab === 'depan') gambarDepan();
  else if (tab === 'album') gambarAlbum();
  else gambarAtur();
  tampil(tab);
}));

async function mulai() {
  $('daftar-kota').replaceChildren(...KOTA.map(k => new Option(k.nama)));
  await Promise.all(TEMPLATE.map(siapkanHuruf));
  gambarDepan();
  tampil('depan');
  // link ruang dari WhatsApp, atau ruang yang belum selesai di HP ini
  const kode = kodeDariLink();
  if (kode) keMasuk(kode);
  else lanjutkanRuangTersimpan();
}
mulai();
