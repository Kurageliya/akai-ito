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

const baca = {};

/**
 * Kanvas kerja kecil yang pikselnya dibaca tiap bingkai (getImageData): tepat w x h, dikosongkan, di memori biasa
 * (willReadFrequently), jadi membacanya tidak menunggu GPU dan tidak memperlambat kanvas lain.
 */
export function kanvasBaca(nama, w, h) {
  let c = baca[nama];
  if (!c) {
    c = baca[nama] = document.createElement('canvas');
    c.g = c.getContext('2d', { willReadFrequently: true });
  }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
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

const rantai = new WeakMap();

/**
 * Rantai perkecilan (seperti mipmap) untuk gambar atau kanvas: aslinya, lalu berulang kali separuhnya dengan
 * penghalusan 'high', sampai sekitar 64 piksel lebarnya. Dibuat sekali per sumber. Gambar 900 piksel yang langsung
 * digambar selebar 80 piksel hanya mengambil sebagian pikselnya, jadi garis halus (helai bulu mata, tepi bingkai) pecah
 * jadi titik-titik; dari tingkat yang paling dekat ukurannya, perkecilan terakhirnya kurang dari separuh dan tetap halus.
 */
export function buatRantai(sumber) {
  let tingkat = rantai.get(sumber);
  if (tingkat) return tingkat;
  let w = sumber.naturalWidth || sumber.width, h = sumber.naturalHeight || sumber.height, c = sumber;
  tingkat = [{ c, w, h }];
  while (w / 2 >= 64) {
    const w2 = Math.round(w / 2), h2 = Math.max(1, Math.round(h / 2));
    const [k, g] = kanvasBaru(w2, h2);
    g.drawImage(c, 0, 0, w, h, 0, 0, w2, h2);
    tingkat.push({ c: k, w: w2, h: h2 });
    c = k; w = w2; h = h2;
  }
  rantai.set(sumber, tingkat);
  return tingkat;
}

/**
 * Tingkat terkecil dari rantai sumber yang lebarnya masih paling tidak `lebar` piksel (lebar gambar di layar).
 * fx, fy: ukuran tingkat itu dibanding sumber aslinya, untuk mengubah koordinat potongan sumber ke tingkat itu.
 */
export function pilihTingkat(sumber, lebar) {
  const t = buatRantai(sumber);
  let i = 0;
  while (i + 1 < t.length && t[i + 1].w >= lebar) i++;
  return { c: t[i].c, w: t[i].w, h: t[i].h, fx: t[i].w / t[0].w, fy: t[i].h / t[0].h };
}

/**
 * Muat gambar potongan sekali: tabel { nama: { berkas, ... } }, folder di bawah aset/ar/. Hasil janji yang selalu
 * selesai; yang gagal dimuat tidak masuk `simpan`, jadi pemakainya memakai gambar cadangan buatan sendiri. Rantai
 * perkecilannya langsung dibuat di sini, bukan saat bingkai pertama digambar.
 */
export function muatPotongan(folder, tabel, simpan) {
  return Promise.all(Object.entries(tabel).map(([nama, p]) => new Promise(selesai => {
    if (!p.berkas) return selesai();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { buatRantai(img); simpan[nama] = img; selesai(); };
    img.onerror = () => { console.warn(`Gambar ${folder}/${p.berkas} tidak ada, pakai gambar cadangan.`); selesai(); };
    img.src = new URL(`../../aset/ar/${folder}/${p.berkas}`, import.meta.url).href;
  })));
}
