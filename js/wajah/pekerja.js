// Pelacak wajah di Web Worker: MediaPipe Face Landmarker jalan di utasnya sendiri, jadi deteksi (puluhan ms per bingkai
// di HP) tidak pernah menahan gambar kamera dan efek. Skrip klasik (importScripts + vision_bundle.js), karena pemuat
// wasm MediaPipe memakai importScripts; ini juga jalan di Safari iPhone. GPU di pekerja butuh OffscreenCanvas WebGL
// (Chrome, Safari 17+); kalau tidak bisa, CPU (wasm) yang tetap di luar utas utama.
// Pesan masuk:  { jenis: 'muat', dasar, model, jumlahWajah, delegasi: ['GPU', 'CPU'] }
//               { jenis: 'deteksi', id, gambar: ImageBitmap (dipindahkan), ms }
// Pesan keluar: { jenis: 'siap', delegasi, msMuat } atau { jenis: 'gagal', pesan }
//               { jenis: 'hasil', id, msDeteksi, delegasi, jumlah, titik, jaw, pose, adaPose } (larik dipindahkan),
//               bentuknya sama dengan lacak.js ringkas().
/* global Vision */

const JUMLAH_TITIK = 478;
// log rutin MediaPipe (info GL, delegasi XNNPACK) bukan galat; disaring seperti di utas utama (lacak.js)
const LOG_RUTIN = /^(?:[IW]\d{4} \d\d:\d\d:\d\d\.\d+\s+\d+ [\w.]+:\d+\]|INFO: Created TensorFlow Lite|Graph successfully started running)/;
for (const nama of ['log', 'info', 'warn', 'error']) {
  const asli = console[nama];
  console[nama] = function (...a) {
    if (typeof a[0] === 'string' && LOG_RUTIN.test(a[0])) return;
    return asli.apply(this, a);
  };
}

let fl = null;
let delegasi = '';
let buatCpu = null;
let msTerakhir = 0;

self.onmessage = ({ data: m }) => {
  if (m.jenis === 'muat') muat(m);
  else if (m.jenis === 'deteksi') deteksi(m);
};

async function muat({ dasar, model, jumlahWajah, delegasi: pilihan }) {
  const t0 = performance.now();
  try {
    importScripts(`${dasar}/vision_bundle.js`);
    const r = await fetch(model);
    if (!r.ok) throw new Error(`model wajah tidak terunduh (HTTP ${r.status})`);
    const isiModel = new Uint8Array(await r.arrayBuffer());
    const berkas = await Vision.FilesetResolver.forVisionTasks(`${dasar}/wasm`);
    const buat = d => Vision.FaceLandmarker.createFromOptions(berkas, {
      baseOptions: { modelAssetBuffer: isiModel.slice(), delegate: d },
      runningMode: 'VIDEO',
      numFaces: jumlahWajah,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    });
    // deteksi pemanasan di gambar abu-abu: GPU menyusun shader-nya di sini, dan GPU yang gagal langsung ketahuan
    const kosong = new ImageData(256, 256);
    kosong.data.fill(136);
    let galat = null;
    for (const d of pilihan) {
      let f = null;
      try {
        f = await buat(d);
        f.detectForVideo(kosong, 1);
        fl = f;
        delegasi = d;
        buatCpu = d === 'GPU' ? () => buat('CPU') : null;
        msTerakhir = 1;
        self.postMessage({ jenis: 'siap', delegasi, msMuat: performance.now() - t0 });
        return;
      } catch (e) {
        try { f?.close(); } catch { /* sudah rusak */ }
        galat = e;
      }
    }
    throw galat || new Error('pelacak tidak bisa dibuat');
  } catch (e) {
    self.postMessage({ jenis: 'gagal', pesan: String(e?.message || e) });
  }
}

async function deteksi({ id, gambar, ms }) {
  const kosong = { jenis: 'hasil', id, msDeteksi: 0, delegasi, jumlah: 0 };
  if (!fl) {
    gambar.close();
    self.postMessage(kosong);
    return;
  }
  if (ms <= msTerakhir) ms = msTerakhir + 1;
  msTerakhir = ms;
  const t0 = performance.now();
  let h;
  try {
    h = fl.detectForVideo(gambar, ms);
  } catch (e) {
    gambar.close();
    // GPU kadang baru gagal saat dipakai: pindah ke CPU sekali
    if (buatCpu) {
      const buat = buatCpu;
      buatCpu = null;
      const lama = fl;
      fl = null;
      try { lama.close(); } catch { /* sudah rusak */ }
      try {
        fl = await buat();
        delegasi = 'CPU';
        msTerakhir = 0;
      } catch (e2) {
        self.postMessage({ ...kosong, galat: String(e2?.message || e2) });
        return;
      }
      self.postMessage(kosong);
      return;
    }
    self.postMessage({ ...kosong, galat: String(e?.message || e) });
    return;
  }
  gambar.close();
  const msDeteksi = performance.now() - t0;
  const lms = h.faceLandmarks || [], n = lms.length;
  const titik = new Float32Array(n * JUMLAH_TITIK * 3), jaw = new Float32Array(n);
  const pose = new Float32Array(n * 16), adaPose = new Uint8Array(n);
  lms.forEach((lm, i) => {
    const o = i * JUMLAH_TITIK * 3;
    for (let k = 0; k < JUMLAH_TITIK; k++) {
      titik[o + k * 3] = lm[k].x;
      titik[o + k * 3 + 1] = lm[k].y;
      titik[o + k * 3 + 2] = lm[k].z;
    }
    for (const c of h.faceBlendshapes?.[i]?.categories || []) if (c.categoryName === 'jawOpen') jaw[i] = c.score;
    const m = h.facialTransformationMatrixes?.[i]?.data;
    if (m?.length === 16) { pose.set(m, i * 16); adaPose[i] = 1; }
  });
  self.postMessage({ jenis: 'hasil', id, msDeteksi, delegasi, jumlah: n, titik, jaw, pose, adaPose },
    [titik.buffer, jaw.buffer, pose.buffer, adaPose.buffer]);
}
