// Ruang beda HP di Firestore (KONSEP 7, "Ruang beda HP"). Kontraknya firestore.rules:
//   ruang/{kode}                  anggota { uid: 'kiri' | 'kanan' }, orang, bentuk, tema, filter, teks, pose,
//                                 hitung, cara, dimulai, mulaiBaris, mulaiPada, selesai, jam, dibuat, kedaluwarsa
//   ruang/{kode}/foto/{sisi}-{baris}   jpeg (< 400 KB), diambil, kedaluwarsa
// Pembuat hanya menulis uid-nya sendiri; pasangan bergabung dengan menambah uid-nya di kolom yang kosong
// (hanya anggota dan orang yang berubah). Setelah itu anggota boleh mengubah apa saja kecuali anggota.
import { muatFirebase } from './firebase.js';

const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0, O, 1, I
export const POLA_KODE = /^[A-HJ-NP-Z2-9]{6}$/;
const UMUR = 47 * 3600e3;      // aturan: kurang dari 2 hari; cukup buat gantian sampai besoknya
const BATAS_JPEG = 390 * 1024; // aturan: jpeg < 400 KB

export const lawan = sisi => (sisi === 'kiri' ? 'kanan' : 'kiri');

export function kodeAcak() {
  return [...crypto.getRandomValues(new Uint8Array(6))].map(x => HURUF[x % HURUF.length]).join('');
}
export const rapikanKode = teks => String(teks || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
/** "KX742Q" → "KX7 42Q" */
export const tampilKode = kode => `${kode.slice(0, 3)} ${kode.slice(3)}`;

/** Firestore yang tidak menjawab dalam `ms` dianggap putus. */
function batasWaktu(janji, ms = 15000) {
  return Promise.race([janji, new Promise((_, gagal) => {
    setTimeout(() => gagal(Object.assign(new Error('waktu habis'), { code: 'unavailable' })), ms);
  })]);
}

async function rujukan(kode) {
  const fb = await batasWaktu(muatFirebase(), 20000);
  return { ...fb, ref: fb.fs.doc(fb.db, 'ruang', kode) };
}

/** Ruang baru. isi = { sisi, orang, bentuk, tema, filter, pose, hitung, cara }. Hasil: { kode, data }. */
export async function buatRuang(isi) {
  const { fs, db, uid } = await batasWaktu(muatFirebase(), 20000);
  for (let coba = 0; coba < 5; coba++) {
    const kode = kodeAcak(), ref = fs.doc(db, 'ruang', kode);
    const data = {
      anggota: { [uid]: isi.sisi },
      orang: isi.orang,
      bentuk: isi.bentuk, tema: isi.tema, filter: isi.filter, teks: {}, pose: isi.pose, hitung: isi.hitung,
      cara: isi.cara, dimulai: false, mulaiBaris: 0, mulaiPada: null,
      selesai: { kiri: false, kanan: false }, jam: {},
      dibuat: fs.serverTimestamp(), kedaluwarsa: fs.Timestamp.fromMillis(Date.now() + UMUR),
    };
    const baru = await batasWaktu(fs.runTransaction(db, async tx => {
      if ((await tx.get(ref)).exists()) return false; // kode kebetulan sudah dipakai: coba kode lain
      tx.set(ref, data);
      return true;
    }));
    if (baru) return { kode, data };
  }
  throw new Error('tidak dapat kode kosong');
}

const kedaluwarsa = d => (d.kedaluwarsa?.toMillis?.() ?? Infinity) < Date.now();

/** Keadaan ruang untuk orang ini: { status: tidak-ada | kedaluwarsa | penuh | anggota | bisa-gabung, data, sisi }. */
export async function bukaRuang(kode) {
  if (!POLA_KODE.test(kode)) return { status: 'tidak-ada' };
  const { fs, uid, ref } = await rujukan(kode);
  const snap = await batasWaktu(fs.getDoc(ref));
  if (!snap.exists()) return { status: 'tidak-ada' };
  const data = snap.data(), anggota = data.anggota || {};
  if (kedaluwarsa(data)) return { status: 'kedaluwarsa', data };
  if (anggota[uid]) return { status: 'anggota', data, sisi: anggota[uid] };
  const dipakai = Object.values(anggota);
  if (dipakai.length >= 2) return { status: 'penuh', data };
  return { status: 'bisa-gabung', data, sisi: dipakai.includes('kiri') ? 'kanan' : 'kiri' };
}

/** Masuk ke kolom yang masih kosong. orang = { nama, kota }. Hasil seperti bukaRuang. */
export async function gabung(kode, orang) {
  const { fs, db, uid, ref } = await rujukan(kode);
  return batasWaktu(fs.runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return { status: 'tidak-ada' };
    const d = snap.data(), anggota = d.anggota || {};
    if (anggota[uid]) return { status: 'anggota', data: d, sisi: anggota[uid] };
    if (kedaluwarsa(d)) return { status: 'kedaluwarsa' };
    const dipakai = Object.values(anggota);
    if (dipakai.length >= 2) return { status: 'penuh' };
    const sisi = dipakai.includes('kiri') ? 'kanan' : 'kiri';
    const isi = { nama: orang.nama, kota: orang.kota, siap: true, muat: !!orang.muat };
    tx.update(ref, { [`anggota.${uid}`]: sisi, [`orang.${sisi}`]: isi });
    return { status: 'anggota', sisi, data: { ...d, anggota: { ...anggota, [uid]: sisi }, orang: { ...d.orang, [sisi]: isi } } };
  }));
}

/**
 * Dengarkan ruang dan fotonya. padaRuang(data | null kalau ruang hilang);
 * padaFoto([{ id, jenis: added|modified|removed, jpeg: Uint8Array, diambil: ms | null, menunggu }]).
 * Hasil: fungsi untuk berhenti mendengarkan.
 */
export async function pantau(kode, padaRuang, padaFoto) {
  const { fs, db, ref } = await rujukan(kode);
  const henti = [
    fs.onSnapshot(ref, s => padaRuang(s.exists() ? s.data() : null), e => console.warn('ruang:', e.code)),
    fs.onSnapshot(fs.collection(db, 'ruang', kode, 'foto'), s => {
      padaFoto(s.docChanges().map(c => ({
        id: c.doc.id,
        jenis: c.type,
        jpeg: c.type === 'removed' ? null : c.doc.get('jpeg')?.toUint8Array(),
        diambil: c.doc.get('diambil')?.toMillis() ?? null,
        menunggu: c.doc.metadata.hasPendingWrites,
      })));
    }, e => console.warn('foto:', e.code)),
  ];
  return () => henti.forEach(f => f());
}

/** Isi ruang langsung dari server (bukan salinan lokal). null kalau ruangnya sudah tidak ada. */
export async function ambilRuang(kode) {
  const { fs, ref } = await rujukan(kode);
  const s = await batasWaktu(fs.getDocFromServer(ref));
  return s.exists() ? s.data() : null;
}

/** Ubah isi ruang (anggota saja). Kunci bertitik boleh: { 'teks.judul': '...' }. */
export async function ubahRuang(kode, perubahan) {
  const { fs, ref } = await rujukan(kode);
  return fs.updateDoc(ref, perubahan);
}

/**
 * Selisih jam server dikurangi jam HP, dalam ms: tulis serverTimestamp, baca balik, anggap waktu server
 * jatuh di tengah perjalanan bolak-balik. Diulang 3 kali, diambil yang bolak-baliknya paling cepat.
 * Hasil: { selisih, pp } (pp = lama bolak-balik, galat paling banyak setengahnya).
 */
export async function ukurJam(kode, sisi) {
  const { fs, ref } = await rujukan(kode);
  let terbaik = null;
  for (let i = 0; i < 3; i++) {
    const tanda = Math.random().toString(36).slice(2);
    const t0 = Date.now();
    await fs.updateDoc(ref, { [`jam.${sisi}`]: { t: fs.serverTimestamp(), tanda } });
    const t1 = Date.now();
    const s = await jamTertulis(fs, ref, sisi, tanda);
    if (s == null) continue;
    const hasil = { selisih: Math.round(s - (t0 + t1) / 2), pp: t1 - t0 };
    if (!terbaik || hasil.pp < terbaik.pp) terbaik = hasil;
  }
  return terbaik;
}

/**
 * Jam server dari tulisan bertanda `tanda`, lewat pendengar sementara: menunggu salinan yang sudah diakui server
 * (serverTimestamp-nya terisi) dan memuat tanda itu, bukan salinan lama. Tidak lewat transaksi: transaksi yang hanya
 * membaca tetap dikirim dengan syarat "belum berubah", jadi gagal (400) kalau HP pasangan menulis ruang di saat yang
 * sama. Hasil ms, atau null kalau tidak terbaca dalam 5 detik.
 */
function jamTertulis(fs, ref, sisi, tanda) {
  return new Promise(ok => {
    let henti = null;
    const selesai = v => { clearTimeout(waktu); henti?.(); ok(v); };
    const waktu = setTimeout(() => selesai(null), 5000);
    henti = fs.onSnapshot(ref, s => {
      const j = s.get(`jam.${sisi}`);
      if (j?.tanda === tanda && j.t && !s.metadata.hasPendingWrites) selesai(j.t.toMillis());
    }, () => selesai(null));
  });
}

/** Serentak dimulai: baris pertama dijepret pada `mulaiMs` (jam server). */
export async function mulaiSerentak(kode, mulaiMs) {
  const { fs, ref } = await rujukan(kode);
  return fs.updateDoc(ref, { dimulai: true, mulaiBaris: 0, mulaiPada: fs.Timestamp.fromMillis(mulaiMs) });
}

/**
 * Jadwal jepret serentak untuk `baris` pada `mulaiMs` (jam server). Yang menulis hanya satu HP (app.js
 * langkahSerentak), jadi cukup tulisan biasa: tanpa transaksi, dua HP tidak bisa bertabrakan menulis jadwal.
 */
export async function mintaJadwal(kode, baris, mulaiMs) {
  const { fs, ref } = await rujukan(kode);
  return fs.updateDoc(ref, { mulaiBaris: baris, mulaiPada: fs.Timestamp.fromMillis(mulaiMs) });
}

/* ---------- foto ---------- */

function perkecil(kanvas, skala) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(kanvas.width * skala));
  c.height = Math.max(1, Math.round(kanvas.height * skala));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(kanvas, 0, 0, c.width, c.height);
  return c;
}

/** JPEG di bawah batas aturan: sisi panjang paling besar 1200 px, mutu 0,85 lalu turun; masih besar: dikecilkan lagi. */
export async function keJpeg(kanvas) {
  let skala = Math.min(1, 1200 / Math.max(kanvas.width, kanvas.height));
  for (let langkah = 0; langkah < 6; langkah++, skala *= 0.75) {
    const c = skala < 1 ? perkecil(kanvas, skala) : kanvas;
    for (const mutu of [0.85, 0.75, 0.65]) {
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', mutu));
      if (blob && blob.size < BATAS_JPEG) return new Uint8Array(await blob.arrayBuffer());
    }
  }
  throw new Error('foto terlalu besar');
}

/** JPEG dari ruang jadi kanvas, sama dengan foto hasil kamera. */
export async function keKanvas(jpeg) {
  const bmp = await createImageBitmap(new Blob([jpeg], { type: 'image/jpeg' }));
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close?.();
  return c;
}

/** Kirim satu foto ke kolom sendiri; ulang pose = menimpa dokumen yang sama. Hasil: ukuran JPEG (byte). */
export async function kirimFoto(kode, sisi, baris, kanvas, habis) {
  const { fs, db } = await muatFirebase();
  const jpeg = await keJpeg(kanvas);
  await fs.setDoc(fs.doc(db, 'ruang', kode, 'foto', `${sisi}-${baris}`), {
    jpeg: fs.Bytes.fromUint8Array(jpeg), diambil: fs.serverTimestamp(), kedaluwarsa: habis,
  });
  return jpeg.length;
}

/* ---------- bersih-bersih ---------- */

/** Hapus foto-foto lalu ruangnya (satu batch: aturan foto masih melihat ruang sebelum dihapus). */
export async function hapusRuang(kode) {
  const { fs, db, ref } = await rujukan(kode);
  const foto = await fs.getDocs(fs.collection(db, 'ruang', kode, 'foto'));
  const batch = fs.writeBatch(db);
  foto.forEach(d => batch.delete(d.ref));
  batch.delete(ref);
  await batch.commit();
  console.debug('[hapus]', kode, foto.size, 'foto');
}

/** Tandai orang ini sudah sampai Hasil. Yang terakhir sampai menghapus ruang. Hasil: true kalau ruang dihapus. */
export async function tandaiSelesai(kode, sisi) {
  const { fs, db, ref } = await rujukan(kode);
  const terakhir = await fs.runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return false;
    tx.update(ref, { [`selesai.${sisi}`]: true });
    return !!snap.get(`selesai.${lawan(sisi)}`);
  });
  if (terakhir) await hapusRuang(kode);
  return terakhir;
}
