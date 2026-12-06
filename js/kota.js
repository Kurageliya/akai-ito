// Daftar kota untuk isian {kota}, {jarak}, {jam}, {zona}.
// Koordinat dibulatkan dua desimal; cukup untuk jarak garis lurus.
// zona: label tetap; null = dihitung dari zona waktu (kota yang punya jam musim panas).

const WIB = ['Asia/Jakarta', 'WIB'], WIBK = ['Asia/Pontianak', 'WIB'];
const WITA = ['Asia/Makassar', 'WITA'], WIT = ['Asia/Jayapura', 'WIT'];

const DATA = [
  // Sumatra, Jawa, Kalimantan Barat dan Tengah (WIB)
  ['Banda Aceh', 5.55, 95.32, WIB], ['Lhokseumawe', 5.18, 97.15, WIB], ['Medan', 3.59, 98.67, WIB],
  ['Pematangsiantar', 2.96, 99.06, WIB], ['Padang', -0.95, 100.35, WIB], ['Bukittinggi', -0.31, 100.37, WIB],
  ['Pekanbaru', 0.51, 101.45, WIB], ['Batam', 1.13, 104.05, WIB], ['Tanjungpinang', 0.92, 104.45, WIB],
  ['Jambi', -1.61, 103.61, WIB], ['Palembang', -2.99, 104.76, WIB], ['Bengkulu', -3.80, 102.27, WIB],
  ['Bandar Lampung', -5.43, 105.26, WIB], ['Pangkalpinang', -2.13, 106.11, WIB],
  ['Serang', -6.12, 106.15, WIB], ['Cilegon', -6.00, 106.05, WIB], ['Tangerang', -6.18, 106.63, WIB],
  ['Jakarta', -6.21, 106.85, WIB], ['Depok', -6.40, 106.82, WIB], ['Bekasi', -6.24, 106.99, WIB],
  ['Bogor', -6.60, 106.80, WIB], ['Sukabumi', -6.92, 106.93, WIB], ['Bandung', -6.91, 107.61, WIB],
  ['Cirebon', -6.71, 108.56, WIB], ['Tasikmalaya', -7.33, 108.22, WIB], ['Purwokerto', -7.42, 109.23, WIB],
  ['Tegal', -6.87, 109.14, WIB], ['Pekalongan', -6.89, 109.68, WIB], ['Semarang', -6.97, 110.42, WIB],
  ['Kudus', -6.80, 110.84, WIB], ['Jepara', -6.59, 110.67, WIB], ['Salatiga', -7.33, 110.51, WIB],
  ['Magelang', -7.47, 110.22, WIB], ['Yogyakarta', -7.80, 110.36, WIB], ['Solo', -7.57, 110.82, WIB],
  ['Madiun', -7.63, 111.52, WIB], ['Kediri', -7.82, 112.01, WIB], ['Blitar', -8.10, 112.17, WIB],
  ['Malang', -7.98, 112.63, WIB], ['Surabaya', -7.26, 112.75, WIB], ['Sidoarjo', -7.45, 112.72, WIB],
  ['Gresik', -7.16, 112.65, WIB], ['Mojokerto', -7.47, 112.43, WIB], ['Probolinggo', -7.75, 113.22, WIB],
  ['Jember', -8.17, 113.70, WIB], ['Banyuwangi', -8.22, 114.37, WIB],
  ['Pontianak', -0.03, 109.33, WIBK], ['Singkawang', 0.91, 108.98, WIBK], ['Palangka Raya', -2.21, 113.92, WIBK],
  // Bali, Nusa Tenggara, Kalimantan Selatan/Timur/Utara, Sulawesi (WITA)
  ['Denpasar', -8.65, 115.22, WITA], ['Mataram', -8.58, 116.12, WITA], ['Labuan Bajo', -8.50, 119.89, WITA],
  ['Kupang', -10.18, 123.61, WITA], ['Banjarmasin', -3.32, 114.59, WITA], ['Banjarbaru', -3.44, 114.83, WITA],
  ['Balikpapan', -1.27, 116.83, WITA], ['Samarinda', -0.50, 117.15, WITA], ['Tarakan', 3.30, 117.63, WITA],
  ['Makassar', -5.15, 119.43, WITA], ['Parepare', -4.01, 119.62, WITA], ['Palu', -0.90, 119.87, WITA],
  ['Mamuju', -2.68, 118.89, WITA], ['Kendari', -3.97, 122.51, WITA], ['Gorontalo', 0.54, 123.06, WITA],
  ['Manado', 1.47, 124.84, WITA],
  // Maluku dan Papua (WIT)
  ['Ambon', -3.69, 128.18, WIT], ['Ternate', 0.79, 127.38, WIT], ['Sorong', -0.88, 131.26, WIT],
  ['Manokwari', -0.86, 134.06, WIT], ['Jayapura', -2.53, 140.72, WIT], ['Timika', -4.55, 136.89, WIT],
  ['Merauke', -8.49, 140.40, WIT],
  // luar negeri
  ['Singapura', 1.35, 103.82, ['Asia/Singapore', 'SGT']], ['Kuala Lumpur', 3.14, 101.69, ['Asia/Kuala_Lumpur', 'MYT']],
  ['Bangkok', 13.76, 100.50, ['Asia/Bangkok', 'ICT']], ['Manila', 14.60, 120.98, ['Asia/Manila', 'PHT']],
  ['Hong Kong', 22.32, 114.17, ['Asia/Hong_Kong', 'HKT']], ['Taipei', 25.03, 121.57, ['Asia/Taipei', 'GMT+8']],
  ['Beijing', 39.90, 116.41, ['Asia/Shanghai', 'GMT+8']], ['Shanghai', 31.23, 121.47, ['Asia/Shanghai', 'GMT+8']],
  ['Tokyo', 35.68, 139.69, ['Asia/Tokyo', 'JST']], ['Osaka', 34.69, 135.50, ['Asia/Tokyo', 'JST']],
  ['Seoul', 37.57, 126.98, ['Asia/Seoul', 'KST']], ['Perth', -31.95, 115.86, ['Australia/Perth', 'AWST']],
  ['Sydney', -33.87, 151.21, ['Australia/Sydney', null]], ['Melbourne', -37.81, 144.96, ['Australia/Melbourne', null]],
  ['Dubai', 25.20, 55.27, ['Asia/Dubai', 'GST']], ['Doha', 25.29, 51.53, ['Asia/Qatar', 'AST']],
  ['Riyadh', 24.71, 46.68, ['Asia/Riyadh', 'AST']], ['Jeddah', 21.49, 39.19, ['Asia/Riyadh', 'AST']],
  ['Mekkah', 21.39, 39.86, ['Asia/Riyadh', 'AST']], ['Kairo', 30.04, 31.24, ['Africa/Cairo', null]],
  ['Istanbul', 41.01, 28.98, ['Europe/Istanbul', 'TRT']], ['London', 51.51, -0.13, ['Europe/London', null]],
  ['Amsterdam', 52.37, 4.90, ['Europe/Amsterdam', null]], ['Paris', 48.86, 2.35, ['Europe/Paris', null]],
  ['Berlin', 52.52, 13.40, ['Europe/Berlin', null]], ['New York', 40.71, -74.01, ['America/New_York', null]],
  ['Los Angeles', 34.05, -118.24, ['America/Los_Angeles', null]],
];

export const KOTA = DATA.map(([nama, lat, lon, [tz, zona]]) => ({ nama, lat, lon, tz, zona }));

// nama lain yang sering diketik
const LAIN = { surakarta: 'Solo', jogja: 'Yogyakarta', jogjakarta: 'Yogyakarta', singapore: 'Singapura', makkah: 'Mekkah', mecca: 'Mekkah', cairo: 'Kairo' };
const kunci = s => (s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^kota\s+/, '');

function zonaPerangkat() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta'; } catch { return 'Asia/Jakarta'; }
}

/** Data kota dari nama yang diketik. Kota di luar daftar tetap dipakai namanya, zonanya ikut HP. */
export function infoKota(nama) {
  const k = kunci(nama);
  const cari = LAIN[k] ? kunci(LAIN[k]) : k;
  const ada = k && KOTA.find(kt => kunci(kt.nama) === cari);
  return ada || { nama: (nama || '').trim(), lat: null, lon: null, tz: zonaPerangkat(), zona: null };
}

/** Jarak garis lurus (haversine) dalam km. */
export function jarakKm(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "450" atau "1.250": dibulatkan ke 10 km kalau 100 km ke atas. */
export function teksJarak(km) {
  const bulat = km >= 100 ? Math.round(km / 10) * 10 : Math.round(km);
  return bulat.toLocaleString('id-ID');
}

function bagian(date, tz, opsi) {
  try {
    return new Intl.DateTimeFormat('id-ID', { ...opsi, timeZone: tz }).formatToParts(date);
  } catch {
    return new Intl.DateTimeFormat('id-ID', opsi).formatToParts(date);
  }
}
const ambil = (parts, jenis) => (parts.find(p => p.type === jenis) || {}).value || '';

/** "21.14" di zona waktu kota itu. */
export function jamDi(date, tz) {
  const p = bagian(date, tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${ambil(p, 'hour')}.${ambil(p, 'minute')}`;
}

const LABEL_ID = { 'Asia/Jakarta': 'WIB', 'Asia/Pontianak': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };

/** WIB/WITA/WIT, label tetap kota luar negeri, atau "GMT+11" untuk kota yang punya jam musim panas. */
export function zonaDi(date, kota) {
  if (kota.zona) return kota.zona;
  if (LABEL_ID[kota.tz]) return LABEL_ID[kota.tz];
  const p = bagian(date, kota.tz, { timeZoneName: 'shortOffset' });
  return ambil(p, 'timeZoneName') || '';
}

/** Tanggal di zona waktu kota: panjang "6 Desember 2026", angka "06 12 26", hari "Sabtu". */
export function tanggalDi(date, tz) {
  const p = bagian(date, tz, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const a = bagian(date, tz, { day: '2-digit', month: '2-digit', year: '2-digit' });
  return {
    panjang: `${ambil(p, 'day')} ${ambil(p, 'month')} ${ambil(p, 'year')}`,
    angka: `${ambil(a, 'day')} ${ambil(a, 'month')} ${ambil(a, 'year')}`,
    hari: ambil(p, 'weekday'),
  };
}
