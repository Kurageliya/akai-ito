// Jendela Y2K: tiap kolom jadi jendela komputer jadul dengan nama file; di bawahnya kotak dialog
// "Mengirim rindu...". Berdua: dua nama di dialog diikat satu simpul. Ukuran dari tema.html (320×480) dikali 3,75.
// Elemen (elemen.js, aset/elemen/y2k/<nama>.webp), gambar bergaya piksel, tegak (tidak diputar): kursor menunjuk foto
// melintasi pinggir jendela, kupu-kupu hinggap di bar judul (di dekat tombol, tidak menutup nama file), CD separuh
// keluar dari pinggir, amplop di pojok bawah jendela dekat dialog, jam pasir di samping dialog, ponsel lipat di pojok
// bawah.
const PINK = '#E8679B', ABU = '#E4E4E4';
const teks = { huruf: 'VT323', ukuran: 56.25, garis: 1.1, warna: '#222' };

const jendela = judul => ({ jenis: 'jendela', di: 'kartu', belakang: true, warna: ABU, bar: PINK, judul });
const dialog = { jenis: 'dialog', di: 'kanvas', warna: ABU, bar: PINK, lebar: 900, jarak: 33.75, judul: '{judul}', baris: [
  { nama: true, mode: 'berdua', rata: 'kiri', ...teks, ikat: 180 },
  { isi: '{tanggal}', mode: 'sendiri', ...teks },
] };

/*
 * Elemen. Satuan: lebar kolom (strip dan kolom berdua 600, Kotak dan Polaroid 1200 = seluruh kanvas); x, y dari
 * jangkar. o: hanya di kolom orang itu (berdua).
 */
// benda di pojok kolom (fx, fy: 0 atau 1); x, y: letak pusatnya dari pojok itu, positif = ke dalam
const pojok = (nama, rasio) => (fx, fy, lebar, x, y, o = null) => ({ nama, z: 'atas', orang: o, jangkar: [fx, fy],
  x: fx ? -x : x, y: fy ? -y : y, titik: [0.5, 0.5], lebar, rasio, dorong: [fx ? 1 : -1, fy ? 1 : -1] });
const kupu = pojok('kupu', 1.271);
const ponsel = pojok('ponsel', 0.562);
const jamPasir = pojok('jam-pasir', 0.612);
const amplop = pojok('amplop', 1.412);
const kilau = pojok('kilau', 0.938);
// CD separuh keluar dari pinggir kiri (fx 0) atau kanan, setinggi pecahan fy foto ke-foto
const cd = (fx, foto, fy, lebar, o = null) => ({ nama: 'cd', z: 'atas', orang: o, di: 'foto', foto, datar: 'kolom', jangkar: [fx, fy],
  titik: [0.5, 0.5], lebar, rasio: 0.995, dorong: [fx ? 1 : -1, 0] });
// kursor: ujung panahnya (pojok kiri atas gambar) di titik [fx, fy] foto ke-foto
const kursor = (foto, fx, fy, lebar, o = null) => ({ nama: 'kursor', z: 'atas', orang: o, di: 'foto', foto, jangkar: [fx, fy],
  titik: [0.03, 0.02], lebar, rasio: 0.65, dorong: [1, 1] });

// strip 600: kupu di ujung kanan bar judul, kursor menunjuk foto pertama dari kanan, CD di pinggir kiri, amplop di pojok
// kiri bawah jendela, jam pasir di kanan dialog, ponsel di pojok kiri bawah
const strip = [kupu(1, 0, 0.25, 0.2, 0.11), kursor(0, 0.92, 0.85, 0.2), cd(0, 2, 0.5, 0.4), amplop(0, 1, 0.26, 0.133, 0.583),
  jamPasir(1, 1, 0.16, 0.06, 0.3), ponsel(0, 1, 0.17, 0.04, 0.17)];
// lembar 1200. Kotak: kursor menunjuk foto kiri bawah, melintasi celah ke jendela kanan
const kotak = [kupu(1, 0, 0.14, 0.08, 0.055), kursor(1, 0.95, 0.7, 0.11), cd(0, 0, 0.5, 0.22), amplop(0, 1, 0.15, 0.08, 0.3),
  ponsel(0, 1, 0.085, 0.05, 0.09), jamPasir(1, 1, 0.08, 0.06, 0.14)];
// Polaroid: jam pasir di kiri dialog, ponsel di pojok kanan bawah
const polaroid = [kupu(1, 0, 0.15, 0.15, 0.055), kursor(0, 0.9, 0.75, 0.12), cd(0, 0, 0.35, 0.25), amplop(0, 1, 0.16, 0.08, 0.3),
  jamPasir(0, 1, 0.09, 0.06, 0.12), ponsel(1, 1, 0.09, 0.06, 0.1)];
// berdua: CD, amplop, ponsel, dan kilau di kolom kiri; kupu, kursor, dan jam pasir di kolom kanan
const berdua = [kilau(0, 0, 0.22, 0.1, 0.08, 0), cd(0, 1, 0.5, 0.42, 0), amplop(0, 1, 0.3, 0.17, 0.6, 0),
  ponsel(0, 1, 0.17, 0.12, 0.2, 0), kupu(1, 0, 0.28, 0.2, 0.11, 1), kursor(0, 0.92, 0.85, 0.22, 1),
  jamPasir(1, 1, 0.15, 0.12, 0.3, 1)];

export default {
  id: 'y2k', nama: 'Jendela Y2K', koleksi: 'lucu',
  ket: 'Tiap kolom jadi jendela komputer jadul dengan nama file, kursor, kupu-kupu, dan CD. Di bawah ada kotak dialog "mengirim rindu".',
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
  elemen: berdua,
  lapisan: [jendela('{nama|foto}.jpg'), dialog],
  teksBebas: { judul: { berdua: 'Mengirim rindu...', sendiri: 'Menyimpan kenangan...' } },
  khusus: {
    strip4: { pinggir: [45, 60, 322.5], elemen: strip },
    strip3: { pinggir: [45, 60, 322.5], elemen: strip },
    kotak: { pinggir: [45, 60, 322.5], lapisan: [jendela('{nama|foto}-{ke}.jpg'), dialog], elemen: kotak },
    polaroid: { skala: 'lembar', elemen: polaroid },
  },
};
