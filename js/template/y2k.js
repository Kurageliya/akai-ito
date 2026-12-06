// Jendela Y2K: tiap kolom jadi jendela komputer jadul dengan nama file; di bawahnya kotak dialog
// "Mengirim rindu...". Berdua: dua nama di dialog diikat satu simpul. Ukuran dari tema.html (320×480) dikali 3,75.
const PINK = '#E8679B', ABU = '#E4E4E4';
const teks = { huruf: 'VT323', ukuran: 56.25, garis: 1.1, warna: '#222' };

const jendela = judul => ({ jenis: 'jendela', di: 'kartu', belakang: true, warna: ABU, bar: PINK, judul });
const dialog = { jenis: 'dialog', di: 'kanvas', warna: ABU, bar: PINK, lebar: 900, jarak: 33.75, judul: '{judul}', baris: [
  { nama: true, mode: 'berdua', rata: 'kiri', ...teks, ikat: 180 },
  { isi: '{tanggal}', mode: 'sendiri', ...teks },
] };

export default {
  id: 'y2k', nama: 'Jendela Y2K', koleksi: 'lucu',
  ket: 'Tiap kolom jadi jendela komputer jadul dengan nama file. Di bawah ada kotak dialog "mengirim rindu".',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['400 56px VT323'],
  latar: { warna: '#F6D3E1', pola: 'hati-piksel', hati: 'rgba(255,255,255,.75)', ubin: 120, piksel: 7.5, geser: 30 },
  // jendela dari atas sampai di atas dialog; bar judul di kepala kartu
  pinggir: [45, 105, 322.5], celah: [30, 15],
  kartu: { pinggir: [15, 15, 30] },
  kepala: { tinggi: 82.5 },
  kaki: { tinggi: 0 },
  foto: { bingkai: { gaya: 'cekung', tebal: 7.5, gelap: '#7D7D7D', terang: '#fff' }, filter: 'asli' },
  lapisan: [jendela('{nama|foto}.jpg'), dialog],
  teksBebas: { judul: { berdua: 'Mengirim rindu...', sendiri: 'Menyimpan kenangan...' } },
  khusus: {
    strip4: { pinggir: [45, 60, 322.5] },
    strip3: { pinggir: [45, 60, 322.5] },
    kotak: { pinggir: [45, 60, 322.5], lapisan: [jendela('{nama|foto}-{ke}.jpg'), dialog] },
    polaroid: { skala: 'lembar' },
  },
};
