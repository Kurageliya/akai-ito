// Bentuk mengatur di mana foto berada; template mengatur seperti apa.
// rasio = lebar/tinggi satu kotak foto. Ukuran kanvas dalam piksel cetak (300 dpi).
export const BENTUK = {
  // sendiri
  strip4:   { nama: 'Strip 4',   kanvas: [600, 1800],  kolom: 1, baris: 4, rasio: 4 / 3 },
  kotak:    { nama: 'Kotak 2×2', kanvas: [1200, 1800], kolom: 2, baris: 2, rasio: 3 / 4 },
  strip3:   { nama: 'Strip 3',   kanvas: [600, 1800],  kolom: 1, baris: 3, rasio: 1 },
  polaroid: { nama: 'Polaroid',  kanvas: [1200, 1440], kolom: 1, baris: 1, rasio: 1 },
  // berdua: kolom 0 = orang kiri, kolom 1 = orang kanan
  berdua4:  { nama: '4 foto', kanvas: [1200, 1200], kolom: 2, baris: 2, rasio: 4 / 3, berdua: true },
  berdua6:  { nama: '6 foto', kanvas: [1200, 1800], kolom: 2, baris: 3, rasio: 1,     berdua: true },
  berdua8:  { nama: '8 foto', kanvas: [1200, 1800], kolom: 2, baris: 4, rasio: 4 / 3, berdua: true, garisGunting: true },
};
// sendiri: jumlah pose = kolom × baris
// berdua:  jumlah pose per orang = baris

export const BENTUK_SENDIRI = ['strip4', 'kotak', 'strip3', 'polaroid'];
export const BENTUK_BERDUA = ['berdua4', 'berdua6', 'berdua8'];

/** Jumlah foto yang diambil satu orang di bentuk ini. */
export function posePerOrang(bentuk) {
  return bentuk.berdua ? bentuk.baris : bentuk.kolom * bentuk.baris;
}
