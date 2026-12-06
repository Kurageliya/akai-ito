// Filter dihitung per piksel (bukan ctx.filter) supaya hasil di iPhone dan Android sama.

export const NAMA_FILTER = { asli: 'Asli', 'hitam-putih': 'Hitam putih', hangat: 'Hangat', gim: '4 hijau' };
/** Yang bisa dipilih di layar Hias. "gim" dipakai template Gim jadul (tahap B). */
export const FILTER_PILIHAN = ['asli', 'hitam-putih', 'hangat'];

const GIM = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
const jepit = v => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Ubah ImageData di tempat. */
export function terapkanFilter(img, jenis) {
  if (!jenis || jenis === 'asli') return img;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (jenis === 'hitam-putih') {
      // seperti grayscale(1) contrast(1.12) brightness(1.02)
      const y = (0.2126 * r + 0.7152 * g + 0.0722 * b);
      const v = jepit(((y - 128) * 1.12 + 128) * 1.02);
      d[i] = d[i + 1] = d[i + 2] = v;
    } else if (jenis === 'hangat') {
      // hangat dan sedikit pudar: merah naik, biru turun, bayangan terangkat
      d[i] = jepit(12 + r * 1.02);
      d[i + 1] = jepit(6 + g * 0.97);
      d[i + 2] = jepit(b * 0.84);
    } else if (jenis === 'gim') {
      const y = 0.3 * r + 0.59 * g + 0.11 * b;
      const w = GIM[Math.min(3, Math.floor(y / 64))];
      d[i] = w[0]; d[i + 1] = w[1]; d[i + 2] = w[2];
    }
  }
  return img;
}
