// Simpan PNG resolusi cetak, bagikan (Web Share dengan file), versi cetak 4R.
import { renderStrip, siapkanHuruf } from './render.js';
import { siapkanElemen } from './elemen.js';

/** Strip ukuran penuh (ukuran kanvas bentuk, 300 dpi). */
export async function kanvasStrip(bentuk, template, sesi) {
  await Promise.all([siapkanHuruf(template), siapkanElemen(template, sesi)]);
  const c = document.createElement('canvas');
  [c.width, c.height] = bentuk.kanvas;
  renderStrip(c.getContext('2d'), bentuk, template, sesi);
  return c;
}

/**
 * Lembar 4R (1200×1800): strip 2×6 inci dipasang dua berdampingan (tinggal digunting),
 * bentuk yang sudah 4R dipakai apa adanya, yang lain ditaruh di tengah kertas putih.
 */
export async function kanvas4R(bentuk, template, sesi) {
  const strip = await kanvasStrip(bentuk, template, sesi);
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1800;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, 1200, 1800);
  if (strip.width === 600 && strip.height === 1800) {
    g.drawImage(strip, 0, 0);
    g.drawImage(strip, 600, 0);
  } else {
    const k = Math.min(1200 / strip.width, 1800 / strip.height);
    const w = strip.width * k, h = strip.height * k;
    g.drawImage(strip, (1200 - w) / 2, (1800 - h) / 2, w, h);
  }
  return c;
}

export function keBlob(kanvas) {
  return new Promise(r => kanvas.toBlob(r, 'image/png'));
}

export function namaBerkas(akhiran = '') {
  const d = new Date(), dua = n => String(n).padStart(2, '0');
  return `akai-ito-${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}-${dua(d.getHours())}${dua(d.getMinutes())}${akhiran}.png`;
}

export function unduh(blob, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Apakah HP bisa membagikan file gambar langsung (lembar bagikan: WhatsApp, IG, ...). */
export function bisaBagikan() {
  try {
    return !!navigator.canShare?.({ files: [new File([new Blob()], 'a.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/**
 * iPhone dan iPad: unduhan masuk ke app File, bukan ke Foto. Di sana "Simpan ke galeri" memakai lembar bagikan,
 * yang punya pilihan "Simpan Gambar" ke Foto. HP Android dan laptop tetap mengunduh: unduhan Android masuk ke
 * galeri, dan lembar bagikan Android biasanya tidak punya pilihan simpan.
 */
export function simpanLewatBagikan() {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && bisaBagikan();
}

/** Simpan ke galeri. Hasil: 'tersimpan' | 'diunduh' | 'batal' (lembar bagikan ditutup tanpa memilih). */
export async function simpanGambar(blob, nama) {
  if (simpanLewatBagikan()) {
    try {
      await navigator.share({ files: [new File([blob], nama, { type: blob.type || 'image/png' })] });
      return 'tersimpan';
    } catch (e) {
      if (e.name === 'AbortError') return 'batal';
      // lainnya (misalnya izin gestur habis): unduh saja
    }
  }
  unduh(blob, nama);
  return 'diunduh';
}

/** Bagikan lewat lembar bagikan HP; kalau tidak didukung, jatuh ke unduh. */
export async function bagikan(blob, nama) {
  const berkas = new File([blob], nama, { type: 'image/png' });
  if (navigator.canShare?.({ files: [berkas] })) {
    try {
      await navigator.share({ files: [berkas], title: 'Akai Ito' });
      return 'dibagikan';
    } catch (e) {
      if (e.name === 'AbortError') return 'batal';
    }
  }
  unduh(blob, nama);
  return 'diunduh';
}
