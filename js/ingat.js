// Sesi foto yang belum jadi strip disimpan di IndexedDB (foto sebagai JPEG), supaya halaman yang dimuat ulang
// atau tab yang dibuang iPhone bisa lanjut di Hias. Hanya satu sesi: yang terakhir.
const DB = 'akai-ito';
const TOKO = 'sesi';
const KUNCI = 'terakhir';

let janji = null;

function buka() {
  janji ||= new Promise((ok, gagal) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TOKO);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
    r.onblocked = () => gagal(new Error('IndexedDB terkunci'));
  });
  janji.catch(() => { janji = null; });
  return janji;
}

async function jalankan(mode, kerja) {
  const db = await buka();
  return new Promise((ok, gagal) => {
    const tx = db.transaction(TOKO, mode);
    const minta = kerja(tx.objectStore(TOKO));
    tx.oncomplete = () => ok(minta.result);
    tx.onerror = () => gagal(tx.error);
    tx.onabort = () => gagal(tx.error || new Error('dibatalkan'));
  });
}

export const simpanSesi = data => jalankan('readwrite', t => t.put(data, KUNCI));
export const muatSesi = () => jalankan('readonly', t => t.get(KUNCI));
export const hapusSesi = () => jalankan('readwrite', t => t.delete(KUNCI));
