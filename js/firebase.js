// Firebase untuk mode beda HP. Dimuat hanya saat Beda HP dipilih atau link ruang dibuka,
// jadi mode sendiri dan satu HP tetap tanpa server. Konfigurasi ini bukan rahasia:
// yang menjaga data adalah firestore.rules.
const VERSI = '13.4.0';
const CDN = `https://www.gstatic.com/firebasejs/${VERSI}`;

const KONFIG = {
  apiKey: 'AIzaSyBnZ2lKYgRnbvAqnxitdXvbzs7Vn48aRV4',
  authDomain: 'akai-ito-bb820.firebaseapp.com',
  projectId: 'akai-ito-bb820',
  storageBucket: 'akai-ito-bb820.firebasestorage.app',
  messagingSenderId: '58636141500',
  appId: '1:58636141500:web:bdbabd7da415116a44e1b9',
};

let siap = null;  // SDK dan instans, dibuat sekali
let janji = null; // siap + sudah masuk
let termuat = false;

/** SDK sudah pernah termuat. Belum: ada browser yang mengingat impor modul yang gagal, jadi coba lagi = muat ulang halaman. */
export const sdkTermuat = () => termuat;

async function siapkan() {
  const [app, auth, fs] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
  ]);
  termuat = true;
  const aplikasi = app.initializeApp(KONFIG);
  return {
    auth,
    fs,
    a: auth.initializeAuth(aplikasi, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] }),
    db: fs.initializeFirestore(aplikasi, { ignoreUndefinedProperties: true }),
  };
}

/**
 * Muat SDK, lalu masuk Anonymous (uid diingat browser, jadi refresh tetap orang yang sama).
 * Hasil: { fs: modul firestore, db, uid }. Gagal (tanpa internet): melempar, dan bisa dicoba lagi.
 */
export function muatFirebase() {
  janji ||= (async () => {
    if (!siap) siap = siapkan().catch(e => { siap = null; throw e; });
    const { auth, fs, a, db } = await siap;
    await a.authStateReady();
    if (!a.currentUser) await auth.signInAnonymously(a);
    return { fs, db, uid: a.currentUser.uid };
  })();
  janji.catch(() => { janji = null; });
  return janji;
}
