// Klise 35 mm: klise film cokelat tua, lubang di kiri kanan, warna agak hangat, keterangan jingga.
// Ukuran dari mockup index.html (strip 150 lebar) dikali 4. Berdua 4 dan 6 foto: satu lembar film,
// dua nama diikat simpul di keterangan. Berdua 8 foto: dua strip film berdampingan (lihat khusus).
const FILM = '#241E19', LUBANG = '#EDE6DA';
const keterangan = { huruf: 'VT323', warna: '#E39A3B', jarakHuruf: 0.04 };

export default {
  id: 'klise', nama: 'Klise 35 mm', koleksi: 'vintage',
  ket: 'Klise film, lubang di kiri kanan, warna agak hangat.',
  cocok: ['strip4', 'kotak', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'grid', skala: 'kolom',
  huruf: ['400 51px VT323'],
  latar: { warna: FILM },
  pinggir: [42, 108], celah: [27, 27],
  kepala: { tinggi: 0 },
  kaki: { tinggi: 130 },
  foto: { filter: 'hangat' },
  lapisan: [
    { jenis: 'lubang-film', di: 'kartu', lebar: 45, dariTepi: 30, warna: LUBANG },
    { jenis: 'teks', mode: 'sendiri', di: 'kaki', x: 'tengah', y: 'tengah', isi: '{judul}', ...keterangan, ukuran: 51 },
    { jenis: 'dua-nama', mode: 'berdua', di: 'kaki', ...keterangan, ukuran: 60, besar: true, ikat: 150, bawah: { isi: '{judul}', ukuran: 46 } },
  ],
  teksBebas: { judul: '400  ▸12A' },
  khusus: {
    // dua strip film berdampingan (tinggal digunting di celahnya); nama di bawah tiap strip,
    // diikat satu simpul yang melintasi celah, seperti "Hasil berdua" di mockup index.html
    berdua8: {
      susunan: 'kolom',
      latar: { warna: '#F3EEE6' },
      pinggir: [0, 0, 0], celah: [56, 27],
      kartu: { warna: FILM, pinggir: [42, 103, 0] },
      kaki: { tinggi: 580 },
      lapisan: [
        { jenis: 'lubang-film', di: 'kartu', lebar: 43, dariTepi: 28.6, warna: LUBANG },
        { jenis: 'nama-kolom', di: 'kanvas', isi: '{nama} ▸ 1–{jumlah}', besar: true, ...keterangan, ukuran: 51, ikat: 600, sela: 0.3 },
      ],
    },
  },
};
