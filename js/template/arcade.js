// Arcade: tiap kolom jadi mesin arcade (Player 1 merah, Player 2 biru) di atas lantai kotak-kotak.
// Berdua: nama di dua papan nama diikat satu simpul melintasi celah di antara mesin.
// Ukuran dari tema.html (320×480) dikali 3,75.
const KUNING = '#F7C744';
const huruf = { huruf: 'Press Start 2P', ukuran: 31.875, warna: KUNING };

export default {
  id: 'arcade', nama: 'Arcade', koleksi: 'lucu',
  ket: 'Dua mesin arcade: Player 1 dan Player 2, lengkap dengan tuas dan tombol. Lantai kotak-kotak.',
  // kotak (sendiri, dua kolom) tidak: dua mesin untuk satu orang terasa aneh
  cocok: ['strip4', 'strip3', 'polaroid', 'berdua4', 'berdua6', 'berdua8'],
  susunan: 'kolom', skala: 'kolom',
  huruf: ['400 32px "Press Start 2P"'],
  latar: { warna: '#F1E6D2' },
  pinggir: [30, 56.25, 15], celah: [37.5, 18.75],
  // kartu = satu mesin; kepala = papan nama + atas layar, kaki = bawah layar + panel tombol + kaki mesin
  kartu: { pinggir: [0, 48.75, 0] },
  kepala: { tinggi: 187.5 },
  kaki: { tinggi: 255 },
  foto: { filter: 'asli' },
  lapisan: [
    { jenis: 'lantai', di: 'kanvas', belakang: true, tinggi: 157.5, kotak: 37.5, warna: '#1E1E1E', alfa: 0.9 },
    { jenis: 'mesin-arcade', di: 'kartu', belakang: true, warna: [['#D93A2B', '#A82A1F'], ['#2F5DA8', '#22467F']] },
    { jenis: 'teks', di: 'kartu', x: 'tengah', y: 27, kotakTinggi: 48, isi: 'P{ke}', ...huruf },
    { jenis: 'nama-kolom', di: 'kanvas', dari: 'kartu', y: 99, isi: '{nama}', besar: true, ...huruf, maksLebar: 0.8, ikat: 420, sela: 0.25 },
  ],
  khusus: {
    strip4: { pinggir: [30, 37.5, 15] },
    strip3: { pinggir: [30, 37.5, 15] },
    polaroid: { skala: 'lembar', pinggir: [30, 75, 15] },
  },
};
