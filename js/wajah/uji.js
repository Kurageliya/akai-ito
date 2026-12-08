// Halaman uji efek wajah: kamera depan, pelacak wajah, efek langsung, dan jepret resolusi penuh.
// Untuk mengecek di HP sungguhan apakah pelacakan lancar dan efek mana yang disukai. Belum ditautkan dari aplikasi.
// ?titik=1,10,152 menggambar titik jaring wajah (dan nomor titik yang disebut) untuk menyetel letak; ?titik=3d juga
// menggambar proyeksi model wajah kanonik lewat matriks pose (cek kamera kacamata 3D), galatnya di data-galat3d.
// ?efek=kilau memilih efek awal, ?varian=tebal pilihan awalnya. ?prof=1 menambah baris biaya per tahap (median ms,
// profil.js) di statistik dan di data-prof. ?pekerja=0 memaksa deteksi di utas utama (untuk membandingkan).
// ?mutu=0..3 mengunci mutu tampilan (MUTU); tanpa itu mutu turun-naik sendiri mengikuti beban.
// Efek: rias seluruh layar lewat WebGL (rias.js), lalu hiasan 2D di atasnya (efek.js). Tanpa WebGL hanya hiasan 2D.
// Deteksi wajah jalan di Web Worker (pekerja.js): gambar digambar tiap bingkai video dengan titik terakhir (diramal
// sedikit ke depan), jadi deteksi yang lambat tidak membuat kamera tersendat. Statistik memisahkan fps gambar dan
// deteksi per detik.

import { bisaKamera, bukaKamera, tutupKamera } from '../kamera.js';
import { simpanGambar } from '../simpan.js';
import {
  muatPelacak, muatPelacakPekerja, Penghalus, petaCover, gambarBingkai, keKanvas, geserRamalan, titikWajah,
} from './lacak.js';
import { EFEK, riasUntuk, gambarEfek, gambarTitik, bukaMulut, siapkanGambar, statusGambar } from './efek.js';
import { buatRias } from './rias.js';
import { hitungBentuk, ubahTitik, geserBentuk } from './bentuk.js';
import { ukurWajah } from './titik.js';
import { titik3d } from './kacamata3d.js';
import { aktifkanProfil, catat, jam, selesaiBingkai, ringkasProfil } from './profil.js';

const $ = id => document.getElementById(id);
const akar = $('uji'), video = $('video'), kanvas = $('kanvas'), ctx = kanvas.getContext('2d');
const param = new URLSearchParams(location.search);
const TITIK = param.has('titik') ? param.get('titik').split(',').filter(s => /^\d+$/.test(s)).map(Number) : null;
const TITIK3D = !!param.get('titik')?.split(',').includes('3d');
const BATAS_LAMBAT = 35; // ms rata-rata; di atas ini deteksi tiap dua bingkai
// ?delegasi=CPU memaksa CPU (untuk membandingkan dengan GPU)
const DELEGASI = param.get('delegasi')?.toUpperCase() === 'CPU' ? ['CPU'] : ['GPU', 'CPU'];
const PROF = param.get('prof') === '1';
const PEKERJA = param.get('pekerja') !== '0';

/**
 * Mutu tampilan langsung, dari penuh (0) sampai paling ringan (3, untuk HP kelas Helio/Mali). Foto selalu MUTU[0].
 * skala: ukuran rias terhadap kanvas; ambil, halus, cahaya: kulit halus dan cahaya (rias.js); irisan: bulu mata;
 * selangBaca: baca video untuk lensa dan kilap tiap sekian bingkai; skala3d: kacamata 3D.
 */
const MUTU = [
  { skala: 1, ambil: 16, halus: 1, cahaya: true, irisan: 20, selangBaca: 3, skala3d: 1 },
  { skala: 0.85, ambil: 12, halus: 1, cahaya: true, irisan: 16, selangBaca: 4, skala3d: 0.85 },
  { skala: 0.7, ambil: 10, halus: 0.5, cahaya: true, irisan: 12, selangBaca: 6, skala3d: 0.7 },
  { skala: 0.55, ambil: 8, halus: 0.5, cahaya: false, irisan: 10, selangBaca: 8, skala3d: 0.55 },
];
const MUTU_KUNCI = param.has('mutu')
  ? Math.max(0, Math.min(MUTU.length - 1, Math.round(+param.get('mutu')) || 0))
  : null;
/** Batas beban utas utama (median ms per bingkai, satu detik) dan bingkai yang terlewat, untuk mengatur mutu. */
const BEBAN_BERAT = 18, BEBAN_RINGAN = 9, HILANG_BERAT = 0.15, HILANG_RINGAN = 0.08;
aktifkanProfil(PROF);

const k = {
  efek: EFEK.some(e => e.id === param.get('efek')) ? param.get('efek') : 'halus',
  varian: {},    // pilihan terakhir per efek (yang belum dipilih = pilihan pertama)
  kekuatan: 0.6,
  pelacak: null,
  memuat: false,
  gantiCpu: false,
  penghalus: new Penghalus(),
  wajah: [],
  kanvasTitik: new Map(),
  titikUbah: new Map(),  // titik sesudah ubah bentuk per wajah (larik tetap, supaya simpanan lensa dan kilap terpakai)
  jalan: false,
  bingkai: 0,
  tanpaWajahSejak: 0,
  fps: 0,
  hitung: 0,
  awalFps: 0,
  muatSejak: 0,
  ukuran: { w: 0, h: 0 },
  foto: null,
  memotret: false,
  mulut: 0,
  msRias: 0,     // biaya rias WebGL per bingkai (diukur tiap 30 bingkai, termasuk menunggu GPU)
  deteksiHitung: 0, // deteksi sejak hitungan fps terakhir
  fpsDeteksi: 0,
  mutu: MUTU_KUNCI ?? 0,
  beban: [],    // ms utas utama per bingkai (satu detik terakhir)
  berat: 0,     // detik berturut-turut yang terlalu berat / ringan
  ringan: 0,
  sajian: 0,    // presentedFrames video di hitungan terakhir (requestVideoFrameCallback)
  fpsPuncak: 0,
  hilang: 0,
  bebanMedian: 0,
};
if (TITIK || TITIK3D) window.__uji = k; // untuk alat uji

const rias = buatRias();
akar.dataset.rias = rias ? 'webgl' : 'tidak';

// ---------- pilihan efek dan kekuatan ----------

const baris = $('efek');
for (const e of EFEK) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.efek = e.id;
  b.setAttribute('role', 'radio');
  b.textContent = e.label;
  b.addEventListener('click', () => pilihEfek(e.id));
  baris.append(b);
}

function pilihEfek(id) {
  k.efek = id;
  for (const b of baris.children) b.setAttribute('aria-checked', String(b.dataset.efek === id));
  $('kekuatan').disabled = id === 'asli';
  akar.dataset.efek = id;
  isiVarian();
}

// pilihan kecil efek yang aktif (warna, bentuk), seperti bulatan di atas baris efek Instagram
const barisVarian = $('varian');
const varianDari = id => {
  const daftar = EFEK.find(e => e.id === id).varian;
  return daftar ? (daftar.some(v => v.id === k.varian[id]) ? k.varian[id] : daftar[0].id) : '';
};

function isiVarian() {
  const daftar = EFEK.find(e => e.id === k.efek).varian || [];
  barisVarian.replaceChildren(...daftar.map(v => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.varian = v.id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(v.id === varianDari(k.efek)));
    b.style.setProperty('--warna', v.warna);
    b.append(Object.assign(document.createElement('span'), { className: 'contoh' }), v.label);
    b.addEventListener('click', () => pilihVarian(v.id));
    return b;
  }));
  barisVarian.hidden = !daftar.length;
  akar.dataset.varian = varianDari(k.efek);
}

function pilihVarian(id) {
  k.varian[k.efek] = id;
  for (const b of barisVarian.children) b.setAttribute('aria-checked', String(b.dataset.varian === id));
  akar.dataset.varian = id;
}

if (param.has('varian')) k.varian[k.efek] = param.get('varian');
pilihEfek(k.efek);
baris.querySelector('[aria-checked="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });

const geser = $('kekuatan');
function aturKekuatan() {
  k.kekuatan = geser.value / 100;
  $('kekuatan-nilai').textContent = geser.value;
  geser.parentElement.style.setProperty('--isi', `${geser.value}%`);
}
geser.addEventListener('input', aturKekuatan);
aturKekuatan();

// ---------- pesan dan status ----------

function pesan(judul, teks, ulang) {
  $('pesan-judul').textContent = judul;
  $('pesan-teks').textContent = teks;
  const t = $('pesan-tombol');
  t.hidden = !ulang;
  t.onclick = ulang;
  $('pesan').hidden = false;
}
const tutupPesan = () => { $('pesan').hidden = true; };

let statusSekarang = '';
function status(teks) {
  if (teks === statusSekarang) return;
  statusSekarang = teks;
  $('status').textContent = teks;
  $('status').hidden = !teks;
}

const angka = (n, d = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d });

function perbaruiStatistik() {
  // dua baris tetap (pelacak, lalu video), supaya jendela bidik tidak berubah ukuran saat angkanya berganti
  const p = k.pelacak, atas = [], bawah = [];
  if (p) {
    atas.push(`${p.delegasi}${p.pekerja ? ' pekerja' : ''}`, `muat ${angka(p.msMuat / 1000, 1)} dtk`);
    atas.push(`deteksi ${angka(p.rataMs)} ms`);
    if (p.pekerja) atas.push(`${angka(k.fpsDeteksi)}/dtk`);
    else if (p.rataMs > BATAS_LAMBAT) atas.push('tiap 2 bingkai');
  } else if (k.memuat) atas.push('memuat pelacak');
  else if (akar.dataset.pelacak === 'gagal') atas.push('pelacak gagal');
  if (video.videoWidth) bawah.push(`${angka(k.fps)} fps`, `${video.videoWidth}×${video.videoHeight}`);
  if (p) bawah.push(`${k.wajah.length} wajah`);
  if (video.videoWidth) bawah.push(`mutu ${k.mutu}${MUTU_KUNCI != null ? ' terkunci' : ''}`);
  if (!rias) bawah.push('tanpa WebGL');
  else if (k.msRias) bawah.push(`rias ${angka(k.msRias, 1)} ms`);
  if (k.efek === 'anjing' && k.wajah.length) bawah.push(`mulut ${angka(k.mulut, 2)}`);
  const gambar = statusGambar(k.efek);
  if (gambar) bawah.push(gambar);
  if (PROF) {
    const r = ringkasProfil();
    const tahap = Object.entries(r).map(([n, [m]]) => `${n} ${angka(m, 1)}`);
    const isi = [`prof ${angka(k.fpsDeteksi)} det/dtk`, ...tahap].join(' · ');
    let baris = $('stat-prof');
    if (!baris) { baris = document.createElement('span'); baris.id = 'stat-prof'; $('statistik').append(baris); }
    baris.textContent = isi;
    akar.dataset.prof = JSON.stringify({
      fps: k.fps, fpsDeteksi: k.fpsDeteksi, mutu: k.mutu, hilang: k.hilang, beban: k.bebanMedian, ...r,
    });
  }
  $('stat-atas').textContent = atas.join(' · ') || ' ';
  $('stat-bawah').textContent = bawah.join(' · ') || ' ';
  akar.dataset.fps = Math.round(k.fps);
  if (p) akar.dataset.deteksi = Math.round(p.rataMs);
}
setInterval(perbaruiStatistik, 500);

const rana = $('rana');
const perbaruiRana = () => { rana.disabled = !(k.pelacak && k.jalan && video.videoWidth) || k.memotret; };

// ---------- kamera ----------

async function mulai() {
  tutupPesan();
  akar.dataset.status = 'membuka';
  if (!window.isSecureContext) {
    akar.dataset.status = 'tanpa-kamera';
    return pesan('Butuh alamat https', 'Kamera hanya bisa dibuka lewat https. Buka halaman ini dari alamat https.', null);
  }
  if (!bisaKamera()) {
    akar.dataset.status = 'tanpa-kamera';
    return pesan('Kamera tidak ditemukan', 'Browser ini tidak bisa membuka kamera.', null);
  }
  try {
    await bukaKamera(video, 'user');
  } catch (e) {
    return galatKamera(e);
  }
  akar.dataset.status = 'kamera';
  jalankan();
  muat();
}

function galatKamera(e) {
  const n = e?.name || '';
  if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') {
    akar.dataset.status = 'ditolak';
    pesan('Kamera belum diizinkan', 'Izinkan kamera untuk halaman ini di pengaturan browser (ikon gembok di samping alamat), lalu coba lagi.', mulai);
  } else if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') {
    akar.dataset.status = 'tanpa-kamera';
    pesan('Kamera tidak ditemukan', 'HP ini tidak punya kamera depan yang bisa dipakai browser.', mulai);
  } else if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') {
    akar.dataset.status = 'galat';
    pesan('Kamera sedang dipakai', 'Tutup aplikasi lain yang memakai kamera, lalu coba lagi.', mulai);
  } else {
    akar.dataset.status = 'galat';
    pesan('Kamera tidak bisa dibuka', `${n || 'Galat'}: ${e?.message || e}`, mulai);
  }
}

// ---------- pelacak ----------

async function muat() {
  if (k.pelacak || k.memuat) return;
  k.memuat = true;
  k.muatSejak = performance.now();
  akar.dataset.pelacak = 'memuat';
  const jam = setInterval(() => status(`Menyiapkan pelacak wajah... ${Math.floor((performance.now() - k.muatSejak) / 1000)} dtk`), 250);
  status('Menyiapkan pelacak wajah... 0 dtk');
  try {
    const [p] = await Promise.all([pilihPelacak(), siapkanGambar()]);
    k.pelacak = p;
    akar.dataset.pelacak = 'siap';
    akar.dataset.delegasi = p.delegasi;
    status('');
  } catch (e) {
    akar.dataset.pelacak = 'gagal';
    status('');
    console.error('Pelacak wajah gagal dimuat:', e);
    pesan('Pelacak wajah gagal dimuat', `${e?.message || e}. Periksa internet, lalu coba lagi.`, () => { tutupPesan(); muat(); });
  } finally {
    clearInterval(jam);
    k.memuat = false;
    perbaruiRana();
    perbaruiStatistik();
  }
}

/** Pelacak di pekerja kalau bisa (deteksi tidak menahan gambar), kalau tidak di utas utama. */
async function pilihPelacak() {
  const pilihan = { jumlahWajah: 2, delegasi: DELEGASI };
  if (PEKERJA) {
    try {
      return await muatPelacakPekerja(pilihan);
    } catch (e) {
      console.warn('Pelacak di pekerja tidak bisa dipakai, pakai utas utama:', e?.message || e);
    }
  }
  return muatPelacak(pilihan);
}

/** GPU kadang baru gagal saat deteksi pertama (bukan saat dibuat); pindah ke CPU sekali. */
async function gagalDeteksi(e) {
  const p = k.pelacak;
  console.warn(`Deteksi ${p.delegasi} gagal:`, e?.message || e);
  k.gantiCpu = true;
  try {
    if (!(await p.turunKeCpu())) throw e;
    akar.dataset.delegasi = p.delegasi;
    k.gantiCpu = false;
  } catch (e2) {
    pelacakBerhenti(e2?.message || e2);
  }
}

function pelacakBerhenti(galat) {
  if (akar.dataset.pelacak === 'gagal') return;
  akar.dataset.pelacak = 'gagal';
  pesan('Pelacak wajah berhenti', String(galat), null);
}

// ---------- putaran: tiap bingkai video baru ----------

const pakaiRvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

function jadwal() {
  if (!k.jalan) return;
  if (pakaiRvfc) video.requestVideoFrameCallback(langkah);
  else requestAnimationFrame(langkah);
}

function jalankan() {
  if (k.jalan) return;
  k.jalan = true;
  k.awalFps = performance.now();
  k.hitung = 0;
  jadwal();
}

function berhenti() {
  k.jalan = false;
}

new ResizeObserver(([e]) => {
  const r = e.contentRect;
  k.ukuran = { w: r.width, h: r.height };
}).observe(kanvas);

function ukurKanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(k.ukuran.w * dpr)), h = Math.max(1, Math.round(k.ukuran.h * dpr));
  if (kanvas.width !== w || kanvas.height !== h) { kanvas.width = w; kanvas.height = h; }
}

function langkah(_, meta) {
  if (!k.jalan) return;
  jadwal();
  if (!video.videoWidth || !k.ukuran.w) return;
  const ms = performance.now();
  ukurKanvas();
  const p = k.pelacak;
  const tDeteksi = jam();
  const rasio = video.videoHeight / video.videoWidth;
  if (p?.pekerja && akar.dataset.pelacak === 'siap') {
    // pekerja: bingkai ini dikirim kalau pekerja sedang kosong (tidak diantrekan), hasilnya dipakai begitu datang;
    // gambar tetap jalan tiap bingkai dengan titik terakhir
    if (!p.sibuk) {
      p.deteksi(video, ms).then(h => {
        if (p.galat) pelacakBerhenti(p.galat);
        k.wajah = k.penghalus.perbarui(h, ms, rasio);
        k.deteksiHitung++;
      }).catch(e => console.warn('Deteksi gagal:', e?.message || e));
    }
  } else if (p && !k.gantiCpu && akar.dataset.pelacak === 'siap') {
    const lewati = p.rataMs > BATAS_LAMBAT && k.bingkai % 2 === 1;
    if (!lewati) {
      try {
        const h = p.deteksi(video, ms);
        k.wajah = k.penghalus.perbarui(h, ms, rasio);
        k.deteksiHitung++;
      } catch (e) {
        gagalDeteksi(e);
      }
    }
  }
  catat('deteksi', jam() - tDeteksi);
  k.bingkai++;
  const peta = petaCover(video.videoWidth, video.videoHeight, kanvas.width, kanvas.height, true);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const wajah = k.wajah.map(w => {
    let t = k.kanvasTitik.get(w.id);
    if (!t) { t = new Float32Array(478 * 2); k.kanvasTitik.set(w.id, t); }
    return { id: w.id, jawOpen: w.jawOpen, t: keKanvas(w.n, peta, t, geserRamalan(w, ms)), pose: w.pose };
  });
  if (k.kanvasTitik.size > 6) { k.kanvasTitik.clear(); k.titikUbah.clear(); }
  const balik = ubahBentuk(wajah, riasUntuk(k.efek, varianDari(k.efek), k.kekuatan), k.titikUbah);
  const mutu = MUTU[k.mutu];
  // biaya rias termasuk GPU diukur sesekali, hanya di ?prof=1: menunggu GPU menahan bingkai itu, jadi di tampilan
  // biasa gambar tersendat tiap detik
  const ukur = PROF && k.bingkai % 30 === 0, t0 = performance.now();
  const lewatGl = lukisBingkai(ctx, video, peta, wajah, ms / 1000, mutu);
  if (ukur) {
    if (lewatGl) rias.tunggu();
    k.msRias = lewatGl ? performance.now() - t0 : 0;
    akar.dataset.msRias = k.msRias.toFixed(1);
    if (lewatGl) akar.dataset.rias = 'webgl';
  }
  k.mulut = wajah[0] ? bukaMulut(wajah[0]) : 0;
  const t1 = performance.now();
  gambarEfek(ctx, wajah, k.efek, varianDari(k.efek), k.kekuatan, ms / 1000, {
    peta, sumber: video, balik, irisan: mutu.irisan, selangBaca: mutu.selangBaca, skala3d: mutu.skala3d,
  });
  catat('hias', performance.now() - t1);
  if (ukur) akar.dataset.msHias = (performance.now() - t1).toFixed(1);
  if (TITIK) gambarTitik(ctx, wajah, TITIK);
  if (TITIK3D) {
    const galat = titik3d(ctx, wajah, peta);
    akar.dataset.galat3d = galat.map(g => [
      `mentah ${g.rata.toFixed(1)}/${g.maks.toFixed(1)}`, `kunci ${g.rataKunci.toFixed(1)}/${g.maksKunci.toFixed(1)}`,
      `fov ${g.fov} (${g.galatFov.toFixed(1)}; 63: ${g.galat63.toFixed(1)})`,
      `video px ${g.perTitik}`, `skala ${g.skala.toFixed(3)}`, `lebar ${g.lebar.toFixed(2)}`,
    ].join(' ')).join(' ; ');
  }

  k.hitung++;
  if (ms - k.awalFps >= 1000) {
    k.fps = (k.hitung * 1000) / (ms - k.awalFps);
    k.fpsDeteksi = (k.deteksiHitung * 1000) / (ms - k.awalFps);
    aturMutu(meta);
    k.hitung = 0;
    k.deteksiHitung = 0;
    k.awalFps = ms;
  }
  if (p && !k.memuat) {
    if (k.wajah.length) {
      k.tanpaWajahSejak = 0;
      status('');
    } else {
      if (!k.tanpaWajahSejak) k.tanpaWajahSejak = ms;
      if (ms - k.tanpaWajahSejak > 700) status('Wajahnya belum kelihatan, coba lebih dekat');
    }
  }
  akar.dataset.wajah = k.wajah.length;
  perbaruiRana();
  const beban = performance.now() - ms;
  k.beban.push(beban);
  if (k.beban.length > 60) k.beban.shift();
  catat('bingkai', beban);
  selesaiBingkai();
}

/**
 * Mutu turun satu tingkat kalau dua detik berturut-turut terlalu berat (utas utama lebih dari BEBAN_BERAT ms per
 * bingkai, atau lebih dari HILANG_BERAT bingkai video terlewat), naik satu tingkat kalau enam detik berturut-turut
 * ringan. Turun cepat dan naik pelan, jadi tidak bolak-balik. Bingkai terlewat: dari presentedFrames
 * (requestVideoFrameCallback), atau fps dibanding fps tertinggi yang pernah terlihat (kamera).
 */
function aturMutu(meta) {
  const urut = [...k.beban].sort((a, b) => a - b), beban = urut[urut.length >> 1] || 0;
  k.beban.length = 0;
  let hilang = 0;
  if (meta?.presentedFrames != null) {
    const disajikan = meta.presentedFrames - k.sajian;
    if (k.sajian && disajikan > 0) hilang = Math.max(0, 1 - k.hitung / disajikan);
    k.sajian = meta.presentedFrames;
  } else {
    k.fpsPuncak = Math.max(k.fpsPuncak, k.fps);
    if (k.fpsPuncak > 0) hilang = Math.max(0, 1 - k.fps / k.fpsPuncak);
  }
  k.bebanMedian = beban;
  k.hilang = hilang;
  if (MUTU_KUNCI != null || !k.wajah.length) return;
  k.berat = beban > BEBAN_BERAT || hilang > HILANG_BERAT ? k.berat + 1 : 0;
  k.ringan = beban < BEBAN_RINGAN && hilang < HILANG_RINGAN ? k.ringan + 1 : 0;
  if (k.berat >= 2 && k.mutu < MUTU.length - 1) {
    k.mutu++;
    k.berat = k.ringan = 0;
  } else if (k.ringan >= 6 && k.mutu > 0) {
    k.mutu--;
    k.berat = k.ringan = 0;
  }
}

/**
 * Ubah bentuk (bentuk.js) untuk nilai rias r: tiap wajah diberi medan gesernya (w.bentuk, dipakai rias.js), lalu
 * titiknya dipindah ke tempatnya di gambar yang sudah diubah (larik per wajah dari simpan, atau baru), supaya hiasan
 * tetap tepat di mata yang membesar dan rahang yang menyempit. Tanpa WebGL atau tanpa ubah bentuk: tidak berubah.
 * Hasil: fungsi balik (piksel kanvas yang tampil -> piksel sebelum diubah) untuk membaca video, atau null.
 */
function ubahBentuk(wajah, r, simpan = null) {
  if (!rias || !r || !(r.mataBesar > 0 || r.tirus > 0)) return null;
  const daftar = wajah.map(w => hitungBentuk(w.t, ukurWajah(w.t), r.mataBesar, r.tirus));
  if (!daftar.some(Boolean)) return null;
  wajah.forEach((w, i) => {
    w.bentuk = daftar[i];
    let t = simpan?.get(w.id);
    if (!t) { t = new Float32Array(w.t.length); simpan?.set(w.id, t); }
    w.t = ubahTitik(w.t, daftar, t);
  });
  const d = [0, 0];
  return (x, y) => {
    geserBentuk(daftar, x, y, d);
    return [x + d[0], y + d[1]];
  };
}

/**
 * Bingkai video ke kanvas c (peta = potongan untuk kanvas itu): lewat rias WebGL kalau efeknya memakai rias,
 * kalau tidak (atau WebGL tidak ada) video apa adanya. Rias digambar seukuran potongan video, tidak lebih besar dari
 * kanvas (kali mutu.skala saat HP lambat), jadi biayanya tidak ikut membesar dengan kamera; foto memakai jalur yang
 * sama di ukuran penuh dengan MUTU[0].
 * Hasil: true kalau lewat WebGL.
 */
function lukisBingkai(c, sumber, peta, wajah, waktu, mutu = MUTU[0]) {
  const r = riasUntuk(k.efek, varianDari(k.efek), k.kekuatan);
  if (rias && r) {
    const gw = Math.max(1, Math.round(Math.min(peta.lebar, peta.sw) * mutu.skala));
    const gh = Math.max(1, Math.round((gw * peta.tinggi) / peta.lebar));
    const pg = petaCover(peta.vw, peta.vh, gw, gh, peta.cermin);
    const t0 = jam();
    if (rias.gambar(sumber, pg, wajah, gw / peta.lebar, r, waktu, mutu)) {
      const t1 = jam();
      c.drawImage(rias.canvas, 0, 0, gw, gh, 0, 0, peta.lebar, peta.tinggi);
      catat('rias', t1 - t0);
      catat('tempel', jam() - t1);
      return true;
    }
    akar.dataset.rias = 'hilang';
  }
  const t0 = jam();
  gambarBingkai(c, sumber, peta);
  catat('tempel', jam() - t0);
  return false;
}

// ---------- jepret: bingkai yang sama, resolusi penuh ----------

rana.addEventListener('click', jepret);

async function jepret() {
  const p = k.pelacak;
  if (!p || !video.videoWidth || k.memotret) return;
  k.memotret = true;
  rana.disabled = true;
  try {
    await buatFoto(p);
  } finally {
    k.memotret = false;
  }
}

async function buatFoto(p) {
  const kilat = $('kilat');
  kilat.classList.remove('nyala');
  void kilat.offsetWidth;
  kilat.classList.add('nyala');

  // satu bingkai mentah (tidak dicermin, tidak dipotong) dideteksi ulang, jadi titiknya tepat untuk bingkai ini
  const vw = video.videoWidth, vh = video.videoHeight;
  const mentah = document.createElement('canvas');
  mentah.width = vw;
  mentah.height = vh;
  mentah.getContext('2d').drawImage(video, 0, 0, vw, vh);
  const waktu = performance.now() / 1000;
  let h = { jumlah: 0 };
  try { h = await p.deteksiSekali(mentah); } catch (e) { console.warn('Deteksi foto gagal:', e); }

  // potongan video yang sama dengan yang terlihat di layar, ukuran asli video
  const layar = petaCover(vw, vh, kanvas.width, kanvas.height, true);
  const lebar = Math.round(layar.sw), tinggi = Math.round(layar.sh);
  const foto = document.createElement('canvas');
  foto.width = lebar;
  foto.height = tinggi;
  const fctx = foto.getContext('2d');
  const peta = petaCover(vw, vh, lebar, tinggi, true);
  const wajah = Array.from({ length: h.jumlah }, (_, i) => ({
    id: `foto-${i}`, jawOpen: h.jaw[i], t: keKanvas(titikWajah(h, i), peta),
    pose: h.adaPose[i] ? h.pose.subarray(i * 16, i * 16 + 16) : null,
  }));
  const varian = varianDari(k.efek);
  const balik = ubahBentuk(wajah, riasUntuk(k.efek, varian, k.kekuatan));
  lukisBingkai(fctx, mentah, peta, wajah, waktu);
  await siapkanGambar(k.efek);
  gambarEfek(fctx, wajah, k.efek, varian, k.kekuatan, waktu, { beku: true, peta, sumber: mentah, balik });

  const blob = await new Promise(r => foto.toBlob(r, 'image/jpeg', 0.92));
  berhenti();
  if (k.foto) URL.revokeObjectURL(k.foto.url);
  k.foto = { blob, url: URL.createObjectURL(blob), efek: k.efek, varian };
  const img = $('hasil-gambar');
  img.src = k.foto.url;
  const e = EFEK.find(x => x.id === k.efek);
  const label = e.label + (varian ? ` ${e.varian.find(v => v.id === varian).label}` : '');
  img.alt = `Foto dengan efek ${label}`;
  $('hasil-info').textContent = `${lebar}×${tinggi} · ${wajah.length} wajah · ${label}${k.efek === 'asli' ? '' : ` · kekuatan ${Math.round(k.kekuatan * 100)}`}`;
  $('hasil-simpan').textContent = 'Simpan foto';
  akar.hidden = true;
  $('hasil').hidden = false;
}

$('hasil-simpan').addEventListener('click', async () => {
  if (!k.foto) return;
  const d = new Date(), dua = n => String(n).padStart(2, '0');
  const efek = k.foto.efek + (k.foto.varian ? `-${k.foto.varian}` : '');
  const nama = `akai-ito-wajah-${efek}-${dua(d.getHours())}${dua(d.getMinutes())}${dua(d.getSeconds())}.jpg`;
  const hasil = await simpanGambar(k.foto.blob, nama);
  if (hasil !== 'batal') $('hasil-simpan').textContent = 'Tersimpan';
});

$('hasil-lagi').addEventListener('click', () => {
  $('hasil').hidden = true;
  akar.hidden = false;
  jalankan();
});

// ---------- kamera dilepas saat halaman ditinggal ----------

addEventListener('pagehide', () => {
  berhenti();
  tutupKamera(video);
});
addEventListener('pageshow', e => {
  if (e.persisted) mulai();
});

mulai();
