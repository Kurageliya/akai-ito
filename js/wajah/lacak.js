// Pelacak wajah: MediaPipe Face Landmarker, dimuat malas dari CDN (sekitar 19 MB pertama kali, lalu dari cache),
// deteksi per bingkai video, penghalusan titik (One Euro) supaya stiker tidak bergetar tapi tetap mengejar gerak
// cepat, dan pemetaan titik ke piksel kanvas (dipotong seperti object-fit: cover, bisa dicermin).

const VERSI = '1.2.3';
const DASAR = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSI}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

/** Jumlah titik per wajah (468 jaring + 10 iris). */
export const JUMLAH_TITIK = 478;

// MediaPipe menulis log info dan peringatan rutin lewat console, sebagian sebagai console.error
// ("I1207 ... gl_context.cc:408] GL version ...", "INFO: Created TensorFlow Lite XNNPACK delegate for CPU.").
// Baris itu bukan galat, jadi disaring; galat sungguhan (E..., F...) tetap tampil.
const LOG_RUTIN = /^(?:[IW]\d{4} \d\d:\d\d:\d\d\.\d+\s+\d+ [\w.]+:\d+\]|INFO: Created TensorFlow Lite|Graph successfully started running)/;
let saringan = false;
function saringLogRutin() {
  if (saringan) return;
  saringan = true;
  for (const nama of ['log', 'info', 'warn', 'error']) {
    const asli = console[nama];
    console[nama] = function (...a) {
      if (typeof a[0] === 'string' && LOG_RUTIN.test(a[0])) return;
      return asli.apply(this, a);
    };
  }
}

async function unduhModel() {
  const r = await fetch(MODEL);
  if (!r.ok) throw new Error(`model wajah tidak terunduh (HTTP ${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}

/**
 * Muat pelacak. Coba GPU dulu, kalau gagal dibuat pakai CPU.
 * Hasil: Pelacak dengan .delegasi ('GPU' | 'CPU') dan .msMuat.
 */
export async function muatPelacak({ jumlahWajah = 2, delegasi = ['GPU', 'CPU'] } = {}) {
  const t0 = performance.now();
  saringLogRutin();
  const [mp, model] = await Promise.all([import(`${DASAR}/vision_bundle.mjs`), unduhModel()]);
  const berkas = await mp.FilesetResolver.forVisionTasks(`${DASAR}/wasm`);
  const buat = d => mp.FaceLandmarker.createFromOptions(berkas, {
    baseOptions: { modelAssetBuffer: model.slice(), delegate: d },
    runningMode: 'VIDEO',
    numFaces: jumlahWajah,
    outputFaceBlendshapes: true,
  });
  // deteksi pemanasan di kanvas kosong: GPU menyusun shader-nya di sini (bisa beberapa detik), bukan di bingkai
  // pertama kamera, dan GPU yang baru gagal saat dipakai langsung ketahuan lalu pindah ke CPU
  const kosong = document.createElement('canvas');
  kosong.width = kosong.height = 256;
  const kg = kosong.getContext('2d');
  kg.fillStyle = '#888';
  kg.fillRect(0, 0, 256, 256);
  let galat = null;
  for (const d of delegasi) {
    let fl = null;
    try {
      fl = await buat(d);
      fl.detectForVideo(kosong, 1);
      const p = new Pelacak(fl, d, performance.now() - t0, d === 'GPU' ? () => buat('CPU') : null);
      p.msTerakhir = 1;
      return p;
    } catch (e) {
      try { fl?.close(); } catch { /* sudah rusak */ }
      galat = e;
      console.warn(`Pelacak ${d} gagal dibuat:`, e?.message || e);
    }
  }
  throw galat || new Error('pelacak tidak bisa dibuat');
}

export class Pelacak {
  constructor(fl, delegasi, msMuat, cadanganCpu) {
    this.fl = fl;
    this.delegasi = delegasi;
    this.msMuat = msMuat;
    this.cadanganCpu = cadanganCpu;
    this.msTerakhir = 0;
    this.rataMs = 0;   // rata-rata waktu 30 deteksi terakhir
    this.riwayat = [];
  }

  /** Deteksi satu bingkai (video, kanvas, atau gambar). Cap waktu harus naik terus, jadi dijaga di sini. */
  deteksi(sumber, ms) {
    if (ms <= this.msTerakhir) ms = this.msTerakhir + 1;
    this.msTerakhir = ms;
    const t0 = performance.now();
    const h = this.fl.detectForVideo(sumber, ms);
    const r = this.riwayat;
    r.push(performance.now() - t0);
    if (r.length > 30) r.shift();
    this.rataMs = r.reduce((a, b) => a + b, 0) / r.length;
    return h;
  }

  /** GPU gagal saat deteksi (bukan saat dibuat): ganti ke CPU sekali. Hasil: true kalau berhasil pindah. */
  async turunKeCpu() {
    if (!this.cadanganCpu) return false;
    const buat = this.cadanganCpu;
    this.cadanganCpu = null;
    const lama = this.fl;
    this.fl = await buat();
    this.delegasi = 'CPU';
    this.riwayat = [];
    this.msTerakhir = 0;
    try { lama.close(); } catch { /* sudah rusak */ }
    return true;
  }

  tutup() {
    try { this.fl.close(); } catch { /* sudah ditutup */ }
  }
}

/** Nilai satu blendshape (misalnya 'jawOpen') dari hasil deteksi wajah ke-i. */
export function nilaiBentuk(hasil, i, nama) {
  const c = hasil.faceBlendshapes?.[i]?.categories;
  if (!c) return 0;
  for (const k of c) if (k.categoryName === nama) return k.score;
  return 0;
}

// ---------- penghalus ----------

const alfa = (potong, dt) => 1 / (1 + 1 / (2 * Math.PI * potong * dt));

/**
 * One Euro per titik: diam = sangat halus (potongMin Hz), bergerak cepat = potongan naik sebanding kecepatan
 * (dalam lebar wajah per detik), jadi stiker tidak tertinggal. Wajah dicocokkan antar bingkai lewat posisi
 * hidung supaya dua wajah tidak tertukar.
 */
export class Penghalus {
  constructor({ potongMin = 1.4, beta = 6, potongTurunan = 1.2 } = {}) {
    this.potongMin = potongMin;
    this.beta = beta;
    this.potongTurunan = potongTurunan;
    this.jejak = [];
    this.idBerikut = 1;
  }

  reset() { this.jejak = []; }

  /**
   * hasil: keluaran detectForVideo; ms: waktu bingkai; rasio: tinggi/lebar video (supaya x dan y sebanding).
   * Hasil: [{ id, n: Float32Array(478*3) titik halus ternormal, jawOpen }]
   */
  perbarui(hasil, ms, rasio) {
    const wajahBaru = hasil.faceLandmarks || [];
    const dipakai = new Set();
    const keluar = [];
    wajahBaru.forEach((lm, i) => {
      const hx = lm[1].x, hy = lm[1].y * rasio;
      const lebar = Math.hypot(lm[454].x - lm[234].x, (lm[454].y - lm[234].y) * rasio) || 0.1;
      let jj = null, jarak = Infinity;
      for (const j of this.jejak) {
        if (dipakai.has(j)) continue;
        const d = Math.hypot(j.n[3] - hx, j.n[4] * rasio - hy);
        if (d < jarak && d < lebar * 0.6) { jarak = d; jj = j; }
      }
      const jaw = nilaiBentuk(hasil, i, 'jawOpen');
      if (!jj) {
        jj = { id: this.idBerikut++, n: new Float32Array(JUMLAH_TITIK * 3), v: new Float32Array(JUMLAH_TITIK), ms, jawOpen: jaw };
        for (let k = 0; k < JUMLAH_TITIK; k++) { const p = lm[k]; jj.n[k * 3] = p.x; jj.n[k * 3 + 1] = p.y; jj.n[k * 3 + 2] = p.z; }
        this.jejak.push(jj);
      } else {
        this.saring(jj, lm, ms, rasio, lebar);
        jj.jawOpen += (jaw - jj.jawOpen) * 0.6;
      }
      jj.ms = ms;
      dipakai.add(jj);
      keluar.push({ id: jj.id, n: jj.n, jawOpen: jj.jawOpen });
    });
    // wajah yang hilang sebentar (kedip deteksi) disimpan 0,4 detik supaya tidak mulai dari nol
    this.jejak = this.jejak.filter(j => dipakai.has(j) || ms - j.ms < 400);
    return keluar;
  }

  saring(j, lm, ms, rasio, lebar) {
    const dt = Math.max(1, ms - j.ms) / 1000;
    const aD = alfa(this.potongTurunan, dt);
    const n = j.n, v = j.v;
    for (let k = 0; k < JUMLAH_TITIK; k++) {
      const p = lm[k], o = k * 3;
      const dx = p.x - n[o], dy = p.y - n[o + 1];
      const laju = Math.hypot(dx, dy * rasio) / dt / lebar;
      v[k] += (laju - v[k]) * aD;
      const a = alfa(this.potongMin + this.beta * v[k], dt);
      n[o] += dx * a;
      n[o + 1] += dy * a;
      n[o + 2] += (p.z - n[o + 2]) * a;
    }
  }
}

// ---------- pemetaan ke kanvas ----------

/**
 * Peta dari bingkai video (vw x vh) ke kotak keluaran (lebar x tinggi piksel), dipotong di tengah seperti
 * object-fit: cover. Kotak dengan perbandingan sama selalu memotong bagian video yang sama, jadi foto
 * resolusi penuh berisi persis yang terlihat di layar.
 */
export function petaCover(vw, vh, lebar, tinggi, cermin) {
  const k = Math.max(lebar / vw, tinggi / vh);
  const sw = lebar / k, sh = tinggi / k;
  return { vw, vh, k, sw, sh, sx: (vw - sw) / 2, sy: (vh - sh) / 2, lebar, tinggi, cermin };
}

/** Gambar bingkai video ke kanvas sesuai peta (dicermin kalau perlu). */
export function gambarBingkai(ctx, sumber, peta) {
  ctx.save();
  if (peta.cermin) ctx.setTransform(-1, 0, 0, 1, peta.lebar, 0);
  ctx.drawImage(sumber, peta.sx, peta.sy, peta.sw, peta.sh, 0, 0, peta.lebar, peta.tinggi);
  ctx.restore();
}

/** Titik ternormal (Float32Array x,y,z atau larik {x,y,z}) ke piksel kanvas: Float32Array [x0, y0, x1, y1, ...]. */
export function keKanvas(titik, peta, keluar = new Float32Array(JUMLAH_TITIK * 2)) {
  const { vw, vh, k, sx, sy, sw, cermin } = peta;
  const datar = !(titik instanceof Float32Array);
  for (let i = 0; i < JUMLAH_TITIK; i++) {
    const x = datar ? titik[i].x : titik[i * 3], y = datar ? titik[i].y : titik[i * 3 + 1];
    const px = (x * vw - sx) * k;
    keluar[i * 2] = cermin ? (sw * k - px) : px;
    keluar[i * 2 + 1] = (y * vh - sy) * k;
  }
  return keluar;
}
