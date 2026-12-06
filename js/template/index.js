// Daftar template. Template baru = satu file di folder ini + satu baris di sini.
// Urutan = urutan di pemilih: Vintage, Lucu dan pop, lalu Jarak jauh (KONSEP 6.3).
import klasik from './klasik.js';
import kraft from './kraft.js';
import teater from './teater.js';
import marun from './marun.js';
import renda from './renda.js';
import klise from './klise.js';
import kamera from './kamera.js';
import awan from './awan.js';
import coretan from './coretan.js';
import y2k from './y2k.js';
import arcade from './arcade.js';
import gim from './gim.js';
import karcis from './karcis.js';
import koran from './koran.js';

export const TEMPLATE = [klasik, kraft, teater, marun, renda, klise, kamera, awan, coretan, y2k, arcade, gim, karcis, koran];

export const LABEL_TEKS = { judul: 'Tulisan', catatan: 'Catatan', namaKoran: 'Nama koran', berita: 'Judul berita' };

export function cariTemplate(id) {
  return TEMPLATE.find(t => t.id === id) || TEMPLATE[0];
}

export function cocokUntuk(bentukId) {
  return TEMPLATE.filter(t => t.cocok.includes(bentukId));
}
