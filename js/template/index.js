// Daftar template. Template baru = satu file di folder ini + satu baris di sini.
import klasik from './klasik.js';
import kraft from './kraft.js';
import koran from './koran.js';
import teater from './teater.js';

export const TEMPLATE = [klasik, kraft, koran, teater];

export const LABEL_TEKS = { judul: 'Tulisan', namaKoran: 'Nama koran', berita: 'Judul berita' };

export function cariTemplate(id) {
  return TEMPLATE.find(t => t.id === id) || TEMPLATE[0];
}

export function cocokUntuk(bentukId) {
  return TEMPLATE.filter(t => t.cocok.includes(bentukId));
}
