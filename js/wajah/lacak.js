// Pelacak wajah: MediaPipe Face Landmarker, dimuat malas dari CDN (sekitar 19 MB pertama kali, lalu dari cache).
// Biasanya di Web Worker (pekerja.js), jadi deteksi tidak menahan gambar kamera; kalau pekerja tidak bisa dipakai, di
// utas utama. Lalu penghalusan titik (One Euro) supaya stiker tidak bergetar tapi tetap mengejar gerak cepat, ramalan
// geser untuk menutup jeda deteksi, dan pemetaan titik ke piksel kanvas (dipotong seperti object-fit: cover, bisa
// dicermin).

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
    // pose 3D kepala per wajah (kacamata 3D): matriks 4x4 dari model wajah kanonik (cm) ke ruang kamera
    outputFacialTransformationMatrixes: true,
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
    this.pekerja = false;
    this.sibuk = false;
    this.msTerakhir = 0;
    this.rataMs = 0;   // rata-rata waktu 30 deteksi terakhir
    this.riwayat = [];
  }

  /** Deteksi satu bingkai (video, kanvas, atau gambar), di utas utama. Hasil: ringkas(). Cap waktu dijaga naik. */
  deteksi(sumber, ms) {
    if (ms <= this.msTerakhir) ms = this.msTerakhir + 1;
    this.msTerakhir = ms;
    const t0 = performance.now();
    const h = this.fl.detectForVideo(sumber, ms);
    catatMs(this, performance.now() - t0);
    return ringkas(h);
  }

  /** Satu deteksi untuk foto (resolusi penuh). */
  async deteksiSekali(sumber) {
    return this.deteksi(sumber, performance.now());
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

function catatMs(p, ms) {
  const r = p.riwayat;
  r.push(ms);
  if (r.length > 30) r.shift();
  p.rataMs = r.reduce((a, b) => a + b, 0) / r.length;
}

/** Sisi terpanjang gambar yang dikirim ke pekerja untuk tampilan langsung (model wajah sendiri hanya 256 piksel). */
const KIRIM_MAKS = 640;

/**
 * Muat pelacak di Web Worker (pekerja.js): deteksi jalan di utasnya sendiri, utas utama hanya mengirim bingkai
 * (ImageBitmap, diperkecil) dan menerima titik. Melempar kalau Worker atau createImageBitmap tidak ada atau pelacaknya
 * gagal dibuat di pekerja; pemanggil lalu memakai muatPelacak (utas utama).
 */
export function muatPelacakPekerja({ jumlahWajah = 2, delegasi = ['GPU', 'CPU'] } = {}) {
  if (typeof Worker === 'undefined' || typeof createImageBitmap === 'undefined') {
    return Promise.reject(new Error('Worker atau createImageBitmap tidak ada'));
  }
  return new Promise((selesai, gagal) => {
    let w;
    try {
      w = new Worker(new URL('./pekerja.js', import.meta.url));
    } catch (e) {
      gagal(e);
      return;
    }
    w.onmessage = ({ data }) => {
      if (data.jenis === 'siap') selesai(new PelacakPekerja(w, data.delegasi, data.msMuat));
      else if (data.jenis === 'gagal') { w.terminate(); gagal(new Error(data.pesan)); }
    };
    w.onerror = e => { e.preventDefault?.(); w.terminate(); gagal(new Error(e.message || 'pekerja gagal')); };
    w.postMessage({ jenis: 'muat', dasar: DASAR, model: MODEL, jumlahWajah, delegasi });
  });
}

export class PelacakPekerja {
  constructor(w, delegasi, msMuat) {
    this.w = w;
    this.delegasi = delegasi;
    this.msMuat = msMuat;
    this.pekerja = true;
    this.sibuk = false;   // satu bingkai sedang dideteksi; bingkai berikutnya tidak diantrekan
    this.rataMs = 0;
    this.riwayat = [];
    this.galat = null;
    this.id = 0;
    this.tunggu = new Map();
    // pekerja mati (kehabisan memori, galat tak tertangkap): janji yang menunggu diselesaikan kosong
    w.onerror = e => {
      this.galat = e.message || 'pekerja berhenti';
      for (const r of this.tunggu.values()) r(KOSONG);
      this.tunggu.clear();
    };
    w.onmessage = ({ data }) => {
      if (data.jenis !== 'hasil') return;
      if (data.msDeteksi) catatMs(this, data.msDeteksi);
      this.delegasi = data.delegasi || this.delegasi;
      if (data.galat) this.galat = data.galat;
      const janji = this.tunggu.get(data.id);
      this.tunggu.delete(data.id);
      janji?.(data.jumlah ? data : KOSONG);
    };
  }

  /**
   * Kirim satu bingkai (diperkecil sampai KIRIM_MAKS, atau resolusi penuh kalau penuh) dengan cap waktu ms.
   * Hasil: janji ringkas(). Selama janji belum selesai, this.sibuk.
   */
  async deteksi(sumber, ms, penuh = false) {
    this.sibuk = true;
    try {
      const sw = sumber.videoWidth || sumber.width, sh = sumber.videoHeight || sumber.height;
      const s = penuh ? 1 : Math.min(1, KIRIM_MAKS / Math.max(sw, sh));
      const gambar = s < 1
        ? await createImageBitmap(sumber, {
          resizeWidth: Math.round(sw * s), resizeHeight: Math.round(sh * s), resizeQuality: 'medium',
        })
        : await createImageBitmap(sumber);
      const id = ++this.id;
      const hasil = new Promise(r => this.tunggu.set(id, r));
      this.w.postMessage({ jenis: 'deteksi', id, gambar, ms }, [gambar]);
      return await hasil;
    } finally {
      this.sibuk = false;
    }
  }

  /** Satu deteksi untuk foto (resolusi penuh). */
  deteksiSekali(sumber) {
    return this.deteksi(sumber, performance.now(), true);
  }

  tutup() {
    this.w.terminate();
  }
}

const KOSONG = {
  jumlah: 0, titik: new Float32Array(0), jaw: new Float32Array(0), pose: new Float32Array(0), adaPose: new Uint8Array(0),
};

/**
 * Hasil deteksi MediaPipe dalam bentuk ringkas (sama dengan kiriman pekerja.js): jumlah wajah, titik Float32Array
 * (jumlah x 478 x [x, y, z] ternormal), jaw (blendshape jawOpen per wajah), pose (16 angka per wajah, kolom-mayor) dan
 * adaPose (1 kalau pose wajah itu ada).
 */
export function ringkas(h) {
  const lms = h.faceLandmarks || [], n = lms.length;
  if (!n) return KOSONG;
  const titik = new Float32Array(n * JUMLAH_TITIK * 3), jaw = new Float32Array(n);
  const pose = new Float32Array(n * 16), adaPose = new Uint8Array(n);
  lms.forEach((lm, i) => {
    const o = i * JUMLAH_TITIK * 3;
    for (let k = 0; k < JUMLAH_TITIK; k++) {
      titik[o + k * 3] = lm[k].x;
      titik[o + k * 3 + 1] = lm[k].y;
      titik[o + k * 3 + 2] = lm[k].z;
    }
    jaw[i] = nilaiBentuk(h, i, 'jawOpen');
    const m = h.facialTransformationMatrixes?.[i]?.data;
    if (m?.length === 16) { pose.set(m, i * 16); adaPose[i] = 1; }
  });
  return { jumlah: n, titik, jaw, pose, adaPose };
}

/** Titik wajah ke-i dari hasil ringkas (Float32Array 478 x 3, tanpa salin). */
export const titikWajah = (h, i) => h.titik.subarray(i * JUMLAH_TITIK * 3, (i + 1) * JUMLAH_TITIK * 3);

/** Nilai satu blendshape (misalnya 'jawOpen') dari hasil deteksi MediaPipe wajah ke-i. */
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
 * Deteksi di pekerja selesai satu-dua bingkai sesudah bingkainya diambil; supaya efek tidak tertinggal di belakang
 * wajah, kecepatan geser wajah (rata-rata semua titik) ikut dihitung dan dipakai untuk meramal letaknya di bingkai yang
 * sedang digambar (geserRamalan).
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
   * hasil: ringkas() dari deteksi; ms: waktu bingkai yang dideteksi; rasio: tinggi/lebar video (supaya x dan y
   * sebanding).
   * Hasil: [{ id, n: Float32Array(478*3) titik halus ternormal, jawOpen, pose: Float32Array(16) matriks pose halus
   * (kolom-mayor, model kanonik cm -> ruang kamera) atau null, ms: waktu bingkainya, v: [vx, vy] geser per ms }]
   */
  perbarui(hasil, ms, rasio) {
    const T = hasil.titik;
    const dipakai = new Set();
    const keluar = [];
    for (let i = 0; i < hasil.jumlah; i++) {
      const o = i * JUMLAH_TITIK * 3;
      const hx = T[o + 3], hy = T[o + 4] * rasio;
      const ka = o + 454 * 3, ki = o + 234 * 3;
      const lebar = Math.hypot(T[ka] - T[ki], (T[ka + 1] - T[ki + 1]) * rasio) || 0.1;
      let jj = null, jarak = Infinity;
      for (const j of this.jejak) {
        if (dipakai.has(j)) continue;
        const d = Math.hypot(j.n[3] - hx, j.n[4] * rasio - hy);
        if (d < jarak && d < lebar * 0.6) { jarak = d; jj = j; }
      }
      const jaw = hasil.jaw[i];
      if (!jj) {
        jj = {
          id: this.idBerikut++, n: T.slice(o, o + JUMLAH_TITIK * 3), v: new Float32Array(JUMLAH_TITIK), ms, jawOpen: jaw,
          geser: [0, 0],
        };
        jj.pusat = pusatTitik(jj.n);
        this.jejak.push(jj);
      } else {
        this.saring(jj, T, o, ms, rasio, lebar);
        jj.jawOpen += (jaw - jj.jawOpen) * 0.6;
        // kecepatan geser wajah (per ms), diredam supaya getar kecil tidak ikut diramal
        const pusat = pusatTitik(jj.n), dt = Math.max(1, ms - jj.ms);
        for (let k = 0; k < 2; k++) jj.geser[k] += ((pusat[k] - jj.pusat[k]) / dt - jj.geser[k]) * 0.5;
        jj.pusat = pusat;
      }
      if (hasil.adaPose[i]) this.saringPose(jj, hasil.pose.subarray(i * 16, i * 16 + 16), ms);
      else jj.pose = null;
      jj.ms = ms;
      dipakai.add(jj);
      keluar.push({ id: jj.id, n: jj.n, jawOpen: jj.jawOpen, pose: jj.pose ? jj.m : null, ms, v: jj.geser });
    }
    // wajah yang hilang sebentar (kedip deteksi) disimpan 0,4 detik supaya tidak mulai dari nol
    this.jejak = this.jejak.filter(j => dipakai.has(j) || ms - j.ms < 400);
    return keluar;
  }

  saring(j, T, o, ms, rasio, lebar) {
    const dt = Math.max(1, ms - j.ms) / 1000;
    const aD = alfa(this.potongTurunan, dt);
    const n = j.n, v = j.v;
    for (let k = 0; k < JUMLAH_TITIK; k++) {
      const p = o + k * 3, q = k * 3;
      const dx = T[p] - n[q], dy = T[p + 1] - n[q + 1];
      const laju = Math.hypot(dx, dy * rasio) / dt / lebar;
      v[k] += (laju - v[k]) * aD;
      const a = alfa(this.potongMin + this.beta * v[k], dt);
      n[q] += dx * a;
      n[q + 1] += dy * a;
      n[q + 2] += (T[p + 2] - n[q + 2]) * a;
    }
  }

  /**
   * Pose kepala dihaluskan seperti titiknya: dipecah jadi posisi (cm), kuaternion, dan skala, lalu didekati dengan
   * bobot One Euro dari kecepatan gabungan (geser dalam lebar wajah per detik + putar dalam radian per detik): diam =
   * kaku, menoleh cepat = langsung mengejar. Hasilnya disusun ulang jadi matriks kolom-mayor di j.m.
   */
  saringPose(j, mat, ms) {
    const baru = urai(mat);
    if (!j.pose || !j.m) {
      j.pose = baru;
      j.m = new Float32Array(16);
      j.vPose = 0;
    } else {
      const p = j.pose, dt = Math.max(1, ms - j.ms) / 1000;
      let dot = p.q[0] * baru.q[0] + p.q[1] * baru.q[1] + p.q[2] * baru.q[2] + p.q[3] * baru.q[3];
      const arah = dot < 0 ? -1 : 1;
      dot = Math.min(1, Math.abs(dot));
      const geser = Math.hypot(baru.t[0] - p.t[0], baru.t[1] - p.t[1], baru.t[2] - p.t[2]);
      const laju = (geser / 15 + 2 * Math.acos(dot)) / dt;
      j.vPose += (laju - j.vPose) * alfa(this.potongTurunan, dt);
      const a = alfa(this.potongMin + this.beta * j.vPose, dt);
      for (let i = 0; i < 3; i++) p.t[i] += (baru.t[i] - p.t[i]) * a;
      let n = 0;
      for (let i = 0; i < 4; i++) { p.q[i] += (arah * baru.q[i] - p.q[i]) * a; n += p.q[i] * p.q[i]; }
      n = Math.sqrt(n) || 1;
      for (let i = 0; i < 4; i++) p.q[i] /= n;
      p.s += (baru.s - p.s) * a;
    }
    susun(j.pose, j.m);
  }
}

/** Rata-rata x, y semua titik (ternormal). */
function pusatTitik(n) {
  let x = 0, y = 0;
  for (let k = 0; k < JUMLAH_TITIK; k++) { x += n[k * 3]; y += n[k * 3 + 1]; }
  return [x / JUMLAH_TITIK, y / JUMLAH_TITIK];
}

/**
 * Ramalan geser wajah w (keluaran Penghalus.perbarui) untuk bingkai yang diambil di waktu ms: kecepatan gesernya kali
 * selang sejak bingkai yang dideteksi (paling lama 180 ms, diredam 0,8 supaya tidak kebablasan saat wajah berhenti).
 * Hasil [dx, dy] ternormal, untuk keKanvas.
 */
export function geserRamalan(w, ms) {
  const h = Math.min(180, Math.max(0, ms - w.ms)) * 0.8;
  return [w.v[0] * h, w.v[1] * h];
}

// ---------- pose: matriks 4x4 kolom-mayor <-> posisi, kuaternion, skala ----------

/** Pecah matriks pose (kolom-mayor, putar x skala seragam + geser) jadi { t, q: [x, y, z, w], s }. */
function urai(m) {
  const s = (Math.hypot(m[0], m[1], m[2]) + Math.hypot(m[4], m[5], m[6]) + Math.hypot(m[8], m[9], m[10])) / 3 || 1;
  const r00 = m[0] / s, r10 = m[1] / s, r20 = m[2] / s, r01 = m[4] / s, r11 = m[5] / s, r21 = m[6] / s;
  const r02 = m[8] / s, r12 = m[9] / s, r22 = m[10] / s;
  let x, y, z, w;
  const tr = r00 + r11 + r22;
  if (tr > 0) {
    const k = 0.5 / Math.sqrt(tr + 1);
    w = 0.25 / k; x = (r21 - r12) * k; y = (r02 - r20) * k; z = (r10 - r01) * k;
  } else if (r00 > r11 && r00 > r22) {
    const k = 2 * Math.sqrt(1 + r00 - r11 - r22);
    w = (r21 - r12) / k; x = 0.25 * k; y = (r01 + r10) / k; z = (r02 + r20) / k;
  } else if (r11 > r22) {
    const k = 2 * Math.sqrt(1 + r11 - r00 - r22);
    w = (r02 - r20) / k; x = (r01 + r10) / k; y = 0.25 * k; z = (r12 + r21) / k;
  } else {
    const k = 2 * Math.sqrt(1 + r22 - r00 - r11);
    w = (r10 - r01) / k; x = (r02 + r20) / k; y = (r12 + r21) / k; z = 0.25 * k;
  }
  const n = Math.hypot(x, y, z, w) || 1;
  return { t: [m[12], m[13], m[14]], q: [x / n, y / n, z / n, w / n], s };
}

/** Susun { t, q, s } kembali jadi matriks kolom-mayor di `m`. */
function susun({ t, q, s }, m) {
  const [x, y, z, w] = q;
  const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  m[0] = (1 - 2 * (yy + zz)) * s; m[1] = 2 * (xy + wz) * s; m[2] = 2 * (xz - wy) * s; m[3] = 0;
  m[4] = 2 * (xy - wz) * s; m[5] = (1 - 2 * (xx + zz)) * s; m[6] = 2 * (yz + wx) * s; m[7] = 0;
  m[8] = 2 * (xz + wy) * s; m[9] = 2 * (yz - wx) * s; m[10] = (1 - 2 * (xx + yy)) * s; m[11] = 0;
  m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; m[15] = 1;
  return m;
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

/**
 * Titik ternormal (Float32Array x,y,z atau larik {x,y,z}) ke piksel kanvas: Float32Array [x0, y0, x1, y1, ...].
 * geser: [dx, dy] ternormal yang ditambahkan ke semua titik (geserRamalan), atau null.
 */
export function keKanvas(titik, peta, keluar = new Float32Array(JUMLAH_TITIK * 2), geser = null) {
  const { vw, vh, k, sx, sy, sw, cermin } = peta;
  const datar = !(titik instanceof Float32Array);
  const gx = geser ? geser[0] : 0, gy = geser ? geser[1] : 0;
  for (let i = 0; i < JUMLAH_TITIK; i++) {
    const x = (datar ? titik[i].x : titik[i * 3]) + gx, y = (datar ? titik[i].y : titik[i * 3 + 1]) + gy;
    const px = (x * vw - sx) * k;
    keluar[i * 2] = cermin ? (sw * k - px) : px;
    keluar[i * 2 + 1] = (y * vh - sy) * k;
  }
  return keluar;
}
