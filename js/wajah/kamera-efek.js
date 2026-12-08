// Efek wajah di kamera aplikasi (index.html): baki pilihan efek di layar kamera, pratinjau langsung di atas video, dan
// foto dengan efek. Memakai modul yang sama dengan halaman uji (lacak.js, rias.js, efek.js) dan jalur yang sama dengan
// uji.js: deteksi, rias, dan hiasan satu langkah tiap bingkai video (tidak dipisah), jadi hiasan tidak pernah tertinggal
// dari wajah; kalau deteksi lambat, deteksi tiap dua bingkai.
// - Asli: video biasa apa adanya. Pelacak tidak dimuat, kanvas tersembunyi, putaran tidak jalan.
// - Pelacak (MediaPipe, sekitar 19 MB pertama kali) dimuat untuk efek selain Asli, sudah sejak Mulai foto atau di
//   ruang beda HP (siapkan), jadi biasanya siap sebelum kamera. Selama memuat kamera biasa tetap jalan, tombol efeknya
//   memberi tanda, dan app.js menahan hitung mundur (memuat, tungguSiap; lewat 20 detik: Asli). Gagal: Asli dengan
//   pesan pendek. Bagian yang menahan halaman (membuat pelacak, deteksi pemanasan GPU yang bisa beberapa detik, perias
//   WebGL) menunggu bolehBerat() dari app.js, yaitu tidak sedang hitung mundur. "Siap" baru setelah satu bingkai
//   tergambar dengan semuanya (termasuk kacamata 3D), karena bingkai pertama juga berat sekali.
// - Pilihan terakhir (efek dan varian) diingat di HP ini, jadi sesi berikutnya mulai dengan efek yang sama.
// - Foto: bingkai saat jepret dibekukan seketika, lalu efeknya digambar di resolusi penuh sesudah kilat mulai (kilat dan
//   pose berikutnya tidak menunggu), dengan potongan dan cermin yang sama dengan pratinjau (kamera.js potongBidik).

import { muatPelacak, Penghalus, petaCover, gambarBingkai, keKanvas, nilaiBentuk } from './lacak.js';
import { EFEK, riasUntuk, gambarEfek, siapkanGambar } from './efek.js';
import { buatRias } from './rias.js';
import { potongBidik } from '../kamera.js';

/** Kekuatan efek di aplikasi (tanpa geser kekuatan): sama dengan bawaan halaman uji. */
const KEKUATAN = 0.6;
/** Rata-rata ms deteksi; di atas ini deteksi tiap dua bingkai (gambar tetap tiap bingkai). */
const BATAS_LAMBAT = 35;
const KUNCI = 'akai-ito:efek';
const pakaiRvfc = typeof HTMLVideoElement !== 'undefined' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

/**
 * Pasang efek wajah di layar kamera.
 * baki: wadah baki (diisi tombol efek dan baris varian), sel: kotak kamera (#kam-langsung, kanvas pratinjau ditaruh
 * di dalamnya), video: video kamera, cermin(): true kalau pratinjau dicermin (kamera depan), bolehBerat(): true kalau
 * halaman boleh tertahan sebentar sekarang (tidak ada jepret dalam beberapa detik), padaMuat(): dipanggil tiap kali
 * memuat() atau memuat(false) berubah.
 * Hasil: { siapkan, memuat, tungguSiap, mulai, berhenti, bekukan, jadikan } untuk app.js.
 */
export function pasangEfekKamera({ baki, sel, video, cermin, bolehBerat = () => true, padaMuat = () => {} }) {
  const k = {
    efek: 'asli', varian: {},
    pelacak: null, janji: null, gantiCpu: false,
    tigaSiap: false, janjiTiga: null, // three.js kacamata 3D sudah dimuat (atau pasti tidak bisa)
    rias: null, penghalus: new Penghalus(), wajah: [], kanvasTitik: new Map(),
    aktif: false,   // layar kamera tampil dan kamera sudah terbuka
    jalan: false, putaran: 0, bingkai: 0, tampak: false, memotret: false,
    bingkaiSiap: false, // sudah ada bingkai yang tergambar dengan efek ini dan semua bagiannya siap
    penunggu: [], batas: 0, muatLama: [false, false],
  };

  // ---------- pilihan tersimpan ----------
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI) || '{}');
    if (EFEK.some(e => e.id === d.efek)) k.efek = d.efek;
    if (d.varian && typeof d.varian === 'object') k.varian = d.varian;
  } catch { /* penyimpanan tidak bisa dibaca: mulai dari Asli */ }
  const simpan = () => {
    try { localStorage.setItem(KUNCI, JSON.stringify({ efek: k.efek, varian: k.varian })); } catch { /* mode privat */ }
  };
  const varianDari = id => {
    const daftar = EFEK.find(e => e.id === id).varian;
    return daftar ? (daftar.some(v => v.id === k.varian[id]) ? k.varian[id] : daftar[0].id) : '';
  };

  // ---------- kanvas pratinjau: di atas video, ukuran ikut kotak kamera; dibuat saat efek pertama kali jalan ----------
  let kanvas = null, ctx = null;
  let ukuran = { w: 0, h: 0 };
  function pastikanKanvas() {
    if (kanvas) return;
    kanvas = document.createElement('canvas');
    kanvas.className = 'efek-kanvas';
    kanvas.hidden = true;
    kanvas.setAttribute('aria-hidden', 'true');
    video.after(kanvas);
    ctx = kanvas.getContext('2d');
    const r = sel.getBoundingClientRect();
    ukuran = { w: r.width, h: r.height };
    new ResizeObserver(([e]) => { ukuran = { w: e.contentRect.width, h: e.contentRect.height }; }).observe(sel);
  }

  // ---------- baki ----------
  const baris = document.createElement('div');
  baris.className = 'efek-baris';
  baris.setAttribute('role', 'radiogroup');
  baris.setAttribute('aria-label', 'Efek wajah');
  const barisVarian = document.createElement('div');
  barisVarian.className = 'efek-varian';
  barisVarian.setAttribute('role', 'radiogroup');
  const pesan = document.createElement('p');
  pesan.className = 'efek-pesan';
  pesan.setAttribute('role', 'status');
  pesan.hidden = true;
  baki.replaceChildren(baris, barisVarian, pesan);
  for (const e of EFEK) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.efek = e.id;
    b.setAttribute('role', 'radio');
    b.textContent = e.label;
    b.addEventListener('click', () => pilih(e.id));
    baris.append(b);
  }

  function gambarBaki() {
    for (const b of baris.children) {
      b.setAttribute('aria-checked', String(b.dataset.efek === k.efek));
      const sibuk = b.dataset.efek === k.efek && memuat(false);
      b.classList.toggle('memuat', sibuk);
      b.toggleAttribute('aria-busy', sibuk);
    }
    const e = EFEK.find(x => x.id === k.efek);
    const daftar = e.varian || [];
    barisVarian.hidden = !daftar.length;
    barisVarian.setAttribute('aria-label', `Pilihan ${e.label}`);
    barisVarian.replaceChildren(...daftar.map(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(v.id === varianDari(k.efek)));
      b.style.setProperty('--warna', v.warna);
      b.append(Object.assign(document.createElement('span'), { className: 'contoh' }), v.label);
      b.addEventListener('click', () => {
        k.varian[k.efek] = v.id;
        simpan();
        gambarBaki();
      });
      return b;
    }));
  }

  let jamPesan = 0;
  function kabar(teks) {
    pesan.textContent = teks;
    pesan.hidden = false;
    clearTimeout(jamPesan);
    jamPesan = setTimeout(() => { pesan.hidden = true; }, 5000);
  }

  function pilih(id) {
    k.efek = id;
    k.bingkaiSiap = false;
    simpan();
    gambarBaki();
    baris.querySelector('[aria-checked="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    perbarui();
  }

  // ---------- siap atau belum ----------
  /** Semua yang dibutuhkan efek sekarang sudah dimuat. */
  const komponenSiap = () => !!k.pelacak && (k.efek !== 'kacamata' || k.tigaSiap);

  /**
   * Efek yang dipilih belum bisa dipakai untuk foto. bingkai = false: hanya yang dimuat (untuk ruang beda HP); di
   * kamera juga menunggu bingkai pertama yang tergambar lengkap.
   */
  function memuat(bingkai = true) {
    if (k.efek === 'asli') return false;
    return !komponenSiap() || (bingkai && k.aktif && !k.bingkaiSiap);
  }

  /** Kabari app.js kalau keadaannya berubah, dan lepaskan yang menunggu kalau sudah siap. */
  function cekMuat() {
    const a = memuat(), b = memuat(false);
    if (!a && k.penunggu.length) {
      clearTimeout(k.batas);
      k.batas = 0;
      k.penunggu.splice(0).forEach(r => r(true));
    }
    if (a !== k.muatLama[0] || b !== k.muatLama[1]) {
      k.muatLama = [a, b];
      gambarBaki();
      padaMuat();
    }
  }

  /** Lewat batas waktu dan masih memuat: Asli untuk sekarang (pilihan yang diingat tetap), lalu lanjut. */
  function habisWaktu() {
    k.batas = 0;
    if (!memuat()) return;
    console.warn('Efek wajah belum siap, pakai Asli dulu');
    k.efek = 'asli';
    kabar('Efeknya belum siap juga. Pakai kamera biasa dulu, ya.');
    gambarBaki();
    perbarui();
  }

  // ---------- pelacak: dimuat sekali, untuk efek pertama selain Asli ----------
  /**
   * Janji yang selesai saat halaman boleh tertahan (dicek tiap 100 ms). Selagi Asli (misalnya sesudah lewat batas
   * waktu) bagian berat ditunda sampai efek dipilih lagi, supaya halaman tidak tiba-tiba tertahan di tengah sesi.
   */
  const luang = () => new Promise(r => {
    const cek = () => (bolehBerat() && k.efek !== 'asli' ? r() : setTimeout(cek, 100));
    cek();
  });

  function muat() {
    if (k.pelacak || k.janji) return k.janji;
    k.janji = Promise.all([muatPelacak({ jumlahWajah: 2, tunggu: luang }), siapkanGambar()])
      .then(async ([p]) => {
        await luang();
        k.rias = buatRias();
        k.pelacak = p;
        k.bingkaiSiap = false;
      })
      .catch(e => {
        console.warn('Efek wajah tidak bisa dimuat:', e?.message || e);
        k.janji = null;
        if (k.efek !== 'asli') {
          k.efek = 'asli';
          simpan();
          kabar('Efek wajahnya belum bisa dimuat. Pakai kamera biasa dulu, ya.');
        }
      })
      .finally(() => { gambarBaki(); perbarui(); });
    gambarBaki();
    return k.janji;
  }

  /** three.js untuk kacamata 3D, sekali. Gagal dimuat tetap dianggap selesai (kacamatanya 2D). */
  function siapkanTiga() {
    if (k.tigaSiap || k.janjiTiga) return;
    k.janjiTiga = siapkanGambar('kacamata').finally(() => {
      k.janjiTiga = null;
      k.tigaSiap = true;
      k.bingkaiSiap = false;
      perbarui();
    });
  }

  /** Mulai memuat yang dibutuhkan efek yang dipilih, juga sebelum layar kamera. Asli: tidak memuat apa-apa. */
  function siapkan() {
    if (k.efek !== 'asli') {
      muat();
      if (k.efek === 'kacamata') siapkanTiga();
    }
    cekMuat();
  }

  /** Jalankan atau hentikan putaran sesuai efek, layar, dan tab. */
  function perbarui() {
    const perlu = k.aktif && k.efek !== 'asli' && !document.hidden;
    if (!perlu) hentikan();
    else {
      siapkan();
      if (k.pelacak) {
        pastikanKanvas();
        if (!k.jalan) {
          k.jalan = true;
          jadwal(++k.putaran);
        }
      }
    }
    cekMuat();
  }

  function hentikan() {
    k.jalan = false;
    k.tampak = false;
    k.bingkaiSiap = false;
    if (kanvas) kanvas.hidden = true;
    k.wajah = [];
    k.penghalus.reset();
  }

  document.addEventListener('visibilitychange', perbarui);

  // ---------- putaran: tiap bingkai video baru ----------
  // id: putaran yang dijadwalkan; berhenti lalu mulai lagi sebelum panggilan lama datang tidak membuat dua putaran
  function jadwal(id) {
    if (!k.jalan || id !== k.putaran) return;
    const lanjut = () => langkah(id);
    if (pakaiRvfc) video.requestVideoFrameCallback(lanjut);
    else requestAnimationFrame(lanjut);
  }

  function langkah(id) {
    if (!k.jalan || id !== k.putaran) return;
    jadwal(id);
    if (k.memotret || !video.videoWidth || !ukuran.w) return;
    const lengkap = komponenSiap();
    const ms = performance.now();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(ukuran.w * dpr)), h = Math.max(1, Math.round(ukuran.h * dpr));
    if (kanvas.width !== w || kanvas.height !== h) { kanvas.width = w; kanvas.height = h; }
    const p = k.pelacak;
    if (p && !k.gantiCpu && !(p.rataMs > BATAS_LAMBAT && k.bingkai % 2 === 1)) {
      try {
        k.wajah = k.penghalus.perbarui(p.deteksi(video, ms), ms, video.videoHeight / video.videoWidth);
      } catch (e) {
        gagalDeteksi(e);
      }
    }
    k.bingkai++;
    const peta = petaCover(video.videoWidth, video.videoHeight, kanvas.width, kanvas.height, cermin());
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const wajah = k.wajah.map(x => {
      let t = k.kanvasTitik.get(x.id);
      if (!t) { t = new Float32Array(478 * 2); k.kanvasTitik.set(x.id, t); }
      return { id: x.id, jawOpen: x.jawOpen, t: keKanvas(x.n, peta, t), pose: x.pose };
    });
    if (k.kanvasTitik.size > 6) k.kanvasTitik.clear();
    const varian = varianDari(k.efek);
    lukis(ctx, video, peta, wajah, ms / 1000, k.efek, varian);
    gambarEfek(ctx, wajah, k.efek, varian, KEKUATAN, ms / 1000, { peta, sumber: video });
    // kanvas baru tampil sesudah bingkai pertama jadi, jadi tidak pernah ada kotak kosong
    if (!k.tampak) { k.tampak = true; kanvas.hidden = false; }
    if (lengkap && !k.bingkaiSiap) { k.bingkaiSiap = true; cekMuat(); }
  }

  /** GPU kadang baru gagal saat deteksi pertama (bukan saat dibuat); pindah ke CPU sekali, kalau gagal juga, Asli. */
  async function gagalDeteksi(e) {
    const p = k.pelacak;
    console.warn(`Deteksi ${p.delegasi} gagal:`, e?.message || e);
    k.gantiCpu = true;
    try {
      if (!(await p.turunKeCpu())) throw e;
      k.gantiCpu = false;
    } catch {
      k.efek = 'asli';
      simpan();
      gambarBaki();
      perbarui();
      kabar('Efek wajahnya berhenti. Pakai kamera biasa dulu, ya.');
    }
  }

  /** Bingkai ke kanvas c lewat rias WebGL kalau efeknya memakai rias, kalau tidak video apa adanya (seperti uji.js). */
  function lukis(c, sumber, peta, wajah, waktu, efek, varian) {
    const r = riasUntuk(efek, varian, KEKUATAN);
    if (k.rias && r) {
      const gw = Math.max(1, Math.min(peta.lebar, Math.round(peta.sw)));
      const gh = Math.max(1, Math.round((gw * peta.tinggi) / peta.lebar));
      // potongan video yang sama dengan peta (foto memakai potongan kotak kamera, bukan selalu tengah)
      const pg = { ...peta, k: gw / peta.sw, lebar: gw, tinggi: gh };
      if (k.rias.gambar(sumber, pg, wajah, gw / peta.lebar, r, waktu)) {
        c.drawImage(k.rias.canvas, 0, 0, gw, gh, 0, 0, peta.lebar, peta.tinggi);
        return;
      }
    }
    gambarBingkai(c, sumber, peta);
  }

  gambarBaki();

  return {
    siapkan,
    memuat,
    /**
     * Janji true saat efek yang dipilih siap dipakai. Paling lama ms (dihitung dari penunggu pertama): lewat itu
     * efeknya Asli untuk sekarang, dengan pesan pendek, lalu janjinya selesai juga.
     */
    tungguSiap(ms) {
      if (!memuat()) return Promise.resolve(true);
      k.batas ||= setTimeout(habisWaktu, ms);
      return new Promise(r => k.penunggu.push(r));
    },
    /** Layar kamera tampil dan kamera terbuka: putaran jalan kalau efeknya bukan Asli. */
    mulai() {
      k.aktif = true;
      // efek yang diingat bisa di luar layar di baris yang digulir (HP): geser baris sampai tombolnya terlihat
      const b = baris.querySelector('[aria-checked="true"]');
      if (b) baris.scrollLeft += b.getBoundingClientRect().left - baris.getBoundingClientRect().left - (baris.clientWidth - b.offsetWidth) / 2;
      perbarui();
    },
    /** Layar kamera ditinggal atau kamera ditutup. */
    berhenti() { k.aktif = false; perbarui(); },

    /**
     * Saat jepret: bingkai video sekarang disalin seketika (foto tetap bingkai saat itu) bersama efek, varian, dan
     * cerminnya. null kalau efeknya Asli atau belum siap (pemanggil memakai ambilBingkai seperti biasa).
     */
    bekukan() {
      if (k.efek === 'asli' || memuat() || !k.tampak || !video.videoWidth) return null;
      const mentah = document.createElement('canvas');
      mentah.width = video.videoWidth;
      mentah.height = video.videoHeight;
      mentah.getContext('2d').drawImage(video, 0, 0);
      k.memotret = true;
      return { mentah, efek: k.efek, varian: varianDari(k.efek), cermin: cermin(), waktu: performance.now() / 1000, mulai: performance.now() };
    },

    /**
     * Foto dengan efek dari bingkai yang dibekukan, potongan `kotak` seperti ambilBingkai (paling lebar 1400 px).
     * Dimulai sesudah satu bingkai layar, supaya kilat sudah tampil. Hasil: janji kanvas.
     */
    async jadikan(beku, kotak) {
      try {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        const t0 = performance.now();
        const { mentah, efek, varian, cermin: dicermin, waktu } = beku;
        const vw = mentah.width, vh = mentah.height;
        // titik wajah dideteksi ulang di bingkai beku itu sendiri, jadi tepat untuk foto ini
        let h = { faceLandmarks: [] };
        try { h = k.pelacak.deteksi(mentah, performance.now()); } catch (e) { console.warn('Deteksi foto gagal:', e?.message || e); }
        const { sx, sy, sw, sh, lebar, tinggi } = potongBidik(video, kotak, dicermin);
        const peta = { vw, vh, k: lebar / sw, sw, sh, sx, sy, lebar, tinggi, cermin: dicermin };
        const foto = document.createElement('canvas');
        foto.width = lebar;
        foto.height = tinggi;
        const fctx = foto.getContext('2d');
        const wajah = (h.faceLandmarks || []).map((lm, i) => ({
          id: `foto-${i}`, jawOpen: nilaiBentuk(h, i, 'jawOpen'), t: keKanvas(lm, peta),
          pose: h.facialTransformationMatrixes?.[i]?.data || null,
        }));
        lukis(fctx, mentah, peta, wajah, waktu, efek, varian);
        await siapkanGambar(efek);
        gambarEfek(fctx, wajah, efek, varian, KEKUATAN, waktu, { beku: true, peta, sumber: mentah });
        // lama foto efek (User Timing, untuk alat uji): dari jepret sampai jadi, dan kerja yang menahan halaman
        try {
          const t1 = performance.now();
          performance.measure('akai-ito:foto-efek', { start: beku.mulai, end: t1 });
          performance.measure('akai-ito:foto-kerja', { start: t0, end: t1 });
        } catch { /* User Timing lama */ }
        return foto;
      } finally {
        k.memotret = false;
      }
    },
  };
}
