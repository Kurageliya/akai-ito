// Alat kecil yang dipakai beberapa berkas efek: acak berbenih, kanvas kerja, warna, dan pemuat gambar potongan.

export const jepit = v => Math.max(0, Math.min(1, v));

export const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

/** Acak berbenih (mulberry32): urutan yang sama tiap kali, jadi taburan dan helai tidak berubah antar bingkai. */
export function acakBenih(benih) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const kerja = {};

/** Kanvas kerja bernama (dipakai ulang, hanya membesar), sudah dikosongkan dan dikembalikan ke keadaan awal. */
export function kanvasKerja(nama, w, h) {
  let c = kerja[nama];
  if (!c) c = kerja[nama] = document.createElement('canvas');
  if (c.width < w || c.height < h) {
    c.width = Math.max(c.width, Math.ceil(w / 32) * 32);
    c.height = Math.max(c.height, Math.ceil(h / 32) * 32);
  }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return [c, g];
}

/** Kanvas baru seukuran w x h (untuk gambar yang dibuat sekali). */
export function kanvasBaru(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return [c, g];
}

/**
 * Muat gambar potongan sekali: tabel { nama: { berkas, ... } }, folder di bawah aset/ar/. Hasil janji yang selalu
 * selesai; yang gagal dimuat tidak masuk `simpan`, jadi pemakainya memakai gambar cadangan buatan sendiri.
 */
export function muatPotongan(folder, tabel, simpan) {
  return Promise.all(Object.entries(tabel).map(([nama, p]) => new Promise(selesai => {
    if (!p.berkas) return selesai();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { simpan[nama] = img; selesai(); };
    img.onerror = () => { console.warn(`Gambar ${folder}/${p.berkas} tidak ada, pakai gambar cadangan.`); selesai(); };
    img.src = new URL(`../../aset/ar/${folder}/${p.berkas}`, import.meta.url).href;
  })));
}
