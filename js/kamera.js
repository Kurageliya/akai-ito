// Buka kamera, ambil satu bingkai, atau ambil foto dari galeri.
// Video wajib playsinline + muted supaya jalan di iPhone. Butuh HTTPS atau localhost.

let aliran = null;

export function bisaKamera() {
  return !!navigator.mediaDevices?.getUserMedia;
}

export function kameraNyala() {
  return !!aliran;
}

/** arah: 'user' (depan) atau 'environment' (belakang). Melempar error kalau ditolak atau tidak ada. */
export async function bukaKamera(video, arah = 'user') {
  tutupKamera(video);
  aliran = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: arah, width: { ideal: 1280 }, height: { ideal: 960 } },
  });
  video.muted = true;
  video.playsInline = true;
  video.srcObject = aliran;
  if (!video.videoWidth) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));
  await video.play().catch(() => {});
  return aliran;
}

export function tutupKamera(video) {
  aliran?.getTracks().forEach(t => t.stop());
  aliran = null;
  if (video) video.srcObject = null;
}

/**
 * Ambil bagian video yang terlihat di dalam elemen `kotak` (kotak terang di layar).
 * Video tampil dengan object-fit: cover; kalau dicermin, hasilnya ikut dicermin
 * supaya foto sama dengan yang dilihat.
 */
export function ambilBingkai(video, kotak, cermin) {
  const { sx, sy, sw, sh, lebar, tinggi } = potongBidik(video, kotak, cermin);
  const c = document.createElement('canvas');
  c.width = lebar;
  c.height = tinggi;
  const g = c.getContext('2d');
  if (cermin) { g.translate(c.width, 0); g.scale(-1, 1); }
  g.drawImage(video, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}

/**
 * Bagian video (piksel video, belum dicermin: sx, sy, sw, sh) yang terlihat di dalam `kotak`, dan ukuran fotonya
 * (lebar x tinggi, paling lebar 1400 px). Dipakai ambilBingkai dan foto dengan efek wajah (wajah/kamera-efek.js),
 * jadi potongannya selalu sama.
 */
export function potongBidik(video, kotak, cermin) {
  const vw = video.videoWidth, vh = video.videoHeight;
  const rv = video.getBoundingClientRect(), rk = kotak.getBoundingClientRect();
  const k = Math.max(rv.width / vw, rv.height / vh);
  const ox = rv.left + (rv.width - vw * k) / 2, oy = rv.top + (rv.height - vh * k) / 2;
  let sw = Math.min(vw, rk.width / k), sh = Math.min(vh, rk.height / k);
  let sx = (rk.left - ox) / k, sy = (rk.top - oy) / k;
  if (cermin) sx = vw - sx - sw;
  sx = Math.max(0, Math.min(vw - sw, sx));
  sy = Math.max(0, Math.min(vh - sh, sy));
  const skala = Math.min(1, 1400 / sw);
  return { sx, sy, sw, sh, lebar: Math.round(sw * skala), tinggi: Math.round(sh * skala) };
}

/** Foto dari galeri, dipotong di tengah sesuai rasio kotak foto. */
export async function ambilDariBerkas(berkas, rasio) {
  const bmp = await createImageBitmap(berkas);
  let sw = bmp.width, sh = bmp.height;
  if (sw / sh > rasio) sw = sh * rasio; else sh = sw / rasio;
  const skala = Math.min(1, 1400 / sw);
  const c = document.createElement('canvas');
  c.width = Math.round(sw * skala);
  c.height = Math.round(sh * skala);
  c.getContext('2d').drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}
