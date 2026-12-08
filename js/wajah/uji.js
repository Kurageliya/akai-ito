// Halaman uji efek wajah: kamera depan, pelacak wajah, efek langsung, dan jepret resolusi penuh.
// Untuk mengecek di HP sungguhan apakah pelacakan lancar dan efek mana yang disukai. Belum ditautkan dari aplikasi.
// ?titik=1,10,152 menggambar titik jaring wajah (dan nomor titik yang disebut) untuk menyetel letak; ?titik=3d juga
// menggambar proyeksi model wajah kanonik lewat matriks pose (cek kamera kacamata 3D), galatnya di data-galat3d.
// ?efek=kilau memilih efek awal, ?varian=tebal pilihan awalnya.
// Efek: rias seluruh layar lewat WebGL (rias.js), lalu hiasan 2D di atasnya (efek.js). Tanpa WebGL hanya hiasan 2D.

import { bisaKamera, bukaKamera, tutupKamera } from '../kamera.js';
import { simpanGambar } from '../simpan.js';
import { muatPelacak, Penghalus, petaCover, gambarBingkai, keKanvas, nilaiBentuk } from './lacak.js';
import { EFEK, riasUntuk, gambarEfek, gambarTitik, bukaMulut, siapkanGambar, statusGambar } from './efek.js';
import { buatRias } from './rias.js';
import { titik3d } from './kacamata3d.js';

const $ = id => document.getElementById(id);
const akar = $('uji'), video = $('video'), kanvas = $('kanvas'), ctx = kanvas.getContext('2d');
const param = new URLSearchParams(location.search);
const TITIK = param.has('titik') ? param.get('titik').split(',').filter(s => /^\d+$/.test(s)).map(Number) : null;
const TITIK3D = !!param.get('titik')?.split(',').includes('3d');
const BATAS_LAMBAT = 35; // ms rata-rata; di atas ini deteksi tiap dua bingkai
// ?delegasi=CPU memaksa CPU (untuk membandingkan dengan GPU)
const DELEGASI = param.get('delegasi')?.toUpperCase() === 'CPU' ? ['CPU'] : ['GPU', 'CPU'];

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
    atas.push(p.delegasi, `muat ${angka(p.msMuat / 1000, 1)} dtk`, `deteksi ${angka(p.rataMs)} ms`);
    if (p.rataMs > BATAS_LAMBAT) atas.push('tiap 2 bingkai');
  } else if (k.memuat) atas.push('memuat pelacak');
  else if (akar.dataset.pelacak === 'gagal') atas.push('pelacak gagal');
  if (video.videoWidth) bawah.push(`${angka(k.fps)} fps`, `${video.videoWidth}×${video.videoHeight}`);
  if (p) bawah.push(`${k.wajah.length} wajah`);
  if (!rias) bawah.push('tanpa WebGL');
  else if (k.msRias) bawah.push(`rias ${angka(k.msRias, 1)} ms`);
  if (k.efek === 'anjing' && k.wajah.length) bawah.push(`mulut ${angka(k.mulut, 2)}`);
  const gambar = statusGambar(k.efek);
  if (gambar) bawah.push(gambar);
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
    const [p] = await Promise.all([muatPelacak({ jumlahWajah: 2, delegasi: DELEGASI }), siapkanGambar()]);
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
    akar.dataset.pelacak = 'gagal';
    pesan('Pelacak wajah berhenti', String(e2?.message || e2), null);
  }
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

function langkah() {
  if (!k.jalan) return;
  jadwal();
  if (!video.videoWidth || !k.ukuran.w) return;
  const ms = performance.now();
  ukurKanvas();
  const p = k.pelacak;
  if (p && !k.gantiCpu && akar.dataset.pelacak === 'siap') {
    const lewati = p.rataMs > BATAS_LAMBAT && k.bingkai % 2 === 1;
    if (!lewati) {
      try {
        const h = p.deteksi(video, ms);
        k.wajah = k.penghalus.perbarui(h, ms, video.videoHeight / video.videoWidth);
      } catch (e) {
        gagalDeteksi(e);
      }
    }
  }
  k.bingkai++;
  const peta = petaCover(video.videoWidth, video.videoHeight, kanvas.width, kanvas.height, true);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const wajah = k.wajah.map(w => {
    let t = k.kanvasTitik.get(w.id);
    if (!t) { t = new Float32Array(478 * 2); k.kanvasTitik.set(w.id, t); }
    return { id: w.id, jawOpen: w.jawOpen, t: keKanvas(w.n, peta, t), pose: w.pose };
  });
  if (k.kanvasTitik.size > 6) k.kanvasTitik.clear();
  // biaya rias diukur sesekali (menunggu GPU selesai memperlambat bingkai itu)
  const ukur = k.bingkai % 30 === 0, t0 = performance.now();
  const lewatGl = lukisBingkai(ctx, video, peta, wajah, ms / 1000);
  if (ukur) {
    if (lewatGl) rias.tunggu();
    k.msRias = lewatGl ? performance.now() - t0 : 0;
    akar.dataset.msRias = k.msRias.toFixed(1);
    if (lewatGl) akar.dataset.rias = 'webgl';
  }
  k.mulut = wajah[0] ? bukaMulut(wajah[0]) : 0;
  const t1 = performance.now();
  gambarEfek(ctx, wajah, k.efek, varianDari(k.efek), k.kekuatan, ms / 1000, { peta, sumber: video });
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
    k.hitung = 0;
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
}

/**
 * Bingkai video ke kanvas c (peta = potongan untuk kanvas itu): lewat rias WebGL kalau efeknya memakai rias,
 * kalau tidak (atau WebGL tidak ada) video apa adanya. Rias digambar seukuran potongan video, tidak lebih besar dari
 * kanvas, jadi biayanya mengikuti kamera, bukan layar; foto memakai jalur yang sama di ukuran penuh.
 * Hasil: true kalau lewat WebGL.
 */
function lukisBingkai(c, sumber, peta, wajah, waktu) {
  const r = riasUntuk(k.efek, varianDari(k.efek), k.kekuatan);
  if (rias && r) {
    const gw = Math.max(1, Math.min(peta.lebar, Math.round(peta.sw)));
    const gh = Math.max(1, Math.round((gw * peta.tinggi) / peta.lebar));
    const pg = petaCover(peta.vw, peta.vh, gw, gh, peta.cermin);
    if (rias.gambar(sumber, pg, wajah, gw / peta.lebar, r, waktu)) {
      c.drawImage(rias.canvas, 0, 0, gw, gh, 0, 0, peta.lebar, peta.tinggi);
      return true;
    }
    akar.dataset.rias = 'hilang';
  }
  gambarBingkai(c, sumber, peta);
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
  let h = { faceLandmarks: [], faceBlendshapes: [] };
  try { h = p.deteksi(mentah, performance.now()); } catch (e) { console.warn('Deteksi foto gagal:', e); }

  // potongan video yang sama dengan yang terlihat di layar, ukuran asli video
  const layar = petaCover(vw, vh, kanvas.width, kanvas.height, true);
  const lebar = Math.round(layar.sw), tinggi = Math.round(layar.sh);
  const foto = document.createElement('canvas');
  foto.width = lebar;
  foto.height = tinggi;
  const fctx = foto.getContext('2d');
  const peta = petaCover(vw, vh, lebar, tinggi, true);
  const wajah = h.faceLandmarks.map((lm, i) => ({
    id: `foto-${i}`, jawOpen: nilaiBentuk(h, i, 'jawOpen'), t: keKanvas(lm, peta),
    pose: h.facialTransformationMatrixes?.[i]?.data || null,
  }));
  lukisBingkai(fctx, mentah, peta, wajah, waktu);
  await siapkanGambar(k.efek);
  const varian = varianDari(k.efek);
  gambarEfek(fctx, wajah, k.efek, varian, k.kekuatan, waktu, { beku: true, peta, sumber: mentah });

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
