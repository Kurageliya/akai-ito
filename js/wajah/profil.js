// Profil biaya per tahap untuk halaman uji (?prof=1): tiap bingkai, waktu tiap tahap dijumlahkan (tahap yang tidak
// terjadi di bingkai itu = 0), lalu median dan rata-rata dari 90 bingkai terakhir. Rata-rata ikut menghitung tahap
// yang hanya sesekali (baca piksel tiap beberapa bingkai). Waktu di sini waktu utas utama (yang membuat gambar
// tersendat); kerja GPU yang tertunda tidak terhitung.

export const TAHAP = ['deteksi', 'rias', 'tempel', 'hias', 'baca', '3d', 'bingkai'];
const PANJANG = 90;

const p = { aktif: false, kini: {}, riwayat: Object.fromEntries(TAHAP.map(n => [n, []])) };

export function aktifkanProfil(nyala) { p.aktif = nyala; }
export const profilAktif = () => p.aktif;

/** Tambah ms ke tahap `nama` di bingkai ini. */
export function catat(nama, ms) {
  if (p.aktif) p.kini[nama] = (p.kini[nama] || 0) + ms;
}

/** Jam untuk catat: t = jam(); ...; catat('baca', jam() - t). Tanpa profil selalu 0 (murah). */
export const jam = () => (p.aktif ? performance.now() : 0);

/** Tutup bingkai: simpan jumlah tiap tahap. */
export function selesaiBingkai() {
  if (!p.aktif) return;
  for (const n of TAHAP) {
    const r = p.riwayat[n];
    r.push(p.kini[n] || 0);
    if (r.length > PANJANG) r.shift();
  }
  p.kini = {};
}

/** { tahap: [median, rata-rata] } dari bingkai yang tersimpan. */
export function ringkasProfil() {
  const hasil = {};
  for (const n of TAHAP) {
    const r = p.riwayat[n];
    if (!r.length) { hasil[n] = [0, 0]; continue; }
    const urut = [...r].sort((a, b) => a - b);
    hasil[n] = [urut[urut.length >> 1], r.reduce((a, b) => a + b, 0) / r.length];
  }
  return hasil;
}
