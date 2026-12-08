// Kacamata 3D: bingkai dan gagang sebagai benda 3D di model wajah kanonik MediaPipe (cm, kanonik.js), dipasang dengan
// matriks pose kepala dari pelacak, digambar three.js di kanvas WebGL tersendiri lalu ditempel ke kanvas hiasan di urutan
// yang sama dengan kacamata 2D. three.js (sekitar 140 KB terkompresi) dimuat malas, hanya saat efek Kacamata dipilih;
// selama memuat, atau kalau gagal (tanpa internet, tanpa WebGL), kacamata.js menggambar bingkai 2D.
// - Kamera: perspektif di titik asal menghadap -z, sudut pandang tegak 63 derajat terhadap bingkai video yang dideteksi
//   (sama dengan kamera pipa geometri MediaPipe; dicek dengan ?titik=3d). Hanya potongan video yang tampil yang
//   digambar, di ruang bingkai yang tidak dicermin, lalu dicermin dan dipotong persis seperti titik wajah.
// - Kunci 2D: tiap bingkai, proyeksi batang hidung (kaki titik 168 di garis dua tengah mata) dan jarak dua tengah mata
//   disamakan dengan titik yang terdeteksi (geser + skala kecil di sekitarnya), jadi kacamata tidak pernah lepas dari
//   hidung dan mata walau pose atau sudut pandang meleset.
// - Bingkai depan: gambar bingkai (kacamata.js) di bidang 16 kolom yang ujung luarnya melengkung ke belakang, ditumpuk
//   beberapa lapis makin gelap ke belakang supaya tepinya bertebal saat menoleh. Digambar tanpa uji kedalaman, jadi
//   penghalang yang kurang pas tidak pernah melubanginya.
// - Gagang: batang meruncing dari engsel lurus ke belakang lalu sedikit menurun ke depan atas telinga (tidak melingkar ke
//   balik telinga), ujung membulat, warna per bingkai dengan cahaya lembut dari depan atas.
// - Penghalang: jaring wajah kanonik + elips kepala, hanya menulis kedalaman dan hanya menghalangi gagang: gagang di sisi
//   yang mendekat terlihat sepanjang sisi kepala, gagang di sisi yang menjauh tersembunyi di balik kepala.

import { BINGKAI, sumberBingkai } from './kacamata.js';
import { KANONIK, SEGITIGA_KANONIK } from './kanonik.js';
import { ukurWajah } from './titik.js';
import { profilAktif } from './profil.js';

const URL_THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

/** Sudut pandang tegak kamera (derajat) terhadap bingkai yang diberikan ke pelacak. */
export const FOV = 63;
const TAN = Math.tan((FOV * Math.PI) / 360);

const kan = i => [KANONIK[i * 3], KANONIK[i * 3 + 1], KANONIK[i * 3 + 2]];
const tengah = (a, b) => a.map((v, i) => (v + b[i]) / 2);
/** Tengah mata sisi 33 (x negatif) dan sisi 263 di model kanonik. */
const MATA = [tengah(kan(33), kan(133)), tengah(kan(263), kan(362))];
const HIDUNG = kan(168);
const LEBAR_WAJAH = Math.hypot(kan(454)[0] - kan(234)[0], kan(454)[1] - kan(234)[1], kan(454)[2] - kan(234)[2]);

// ---------- bentuk (cm, ruang kanonik) ----------

const MAJU = 0.4;            // jembatan sejauh ini di depan batang hidung (168)
const LENGKUNG = 0.8;        // ujung luar bingkai melengkung ke belakang sejauh ini
/**
 * Ukuran: `lebar` per bingkai tetap berarti lebar luar bingkai dibanding ukuran wajah (titik.js ukurWajah s) seperti
 * terlihat dari depan, sama dengan kacamata 2D. Bingkai jauh lebih dekat ke kamera daripada tepi wajah 234/454 (sekitar
 * 7 cm), jadi pada jarak swafoto tampak lebih lebar; di ruang kanonik lebarnya dikali SKALA_DEPAN. Angkanya diukur
 * dengan ?titik=3d (lebar bingkai 3D dibanding bingkai 2D di wajah yang sama, video uji lurus, miring, dan sedikit
 * menoleh): dengan 0,875 perbandingannya 1,00.
 */
const SKALA_DEPAN = 0.875;
const KOLOM = 16;            // kolom bidang bingkai
const JARAK_LAPIS = 0.1;     // jarak antar lapis tumpukan bingkai
const GELAP_LAPIS = [1, 0.5, 0.38, 0.3, 0.24]; // pengali warna lapis, dari depan ke belakang
/** Ujung gagang di depan atas telinga: tepi wajah 234/454 digeser ke belakang dan ke luar, setinggi antara mata dan alis. */
const TELINGA = { mundur: 1.8, keluar: 0.25, y: 3.3 };
/** Elips kepala (penghalang sisi dan belakang kepala): pusat dan jari-jari. */
const KEPALA = { pusat: [0, 1.5, -5.5], jari: [7.5, 11, 9.5] };

let T = null;       // modul three
let janji = null;
let mati = false;   // three.js atau WebGL tidak bisa dipakai
let st = null;      // renderer, adegan, kamera, model per bingkai, grup per wajah

/** three.js r170 butuh WebGL2; dicek dulu supaya HP tanpa WebGL2 tidak mengunduhnya sia-sia. */
function adaWebGL2() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

/** Muat three.js sekali (dipanggil saat efek Kacamata dipakai). Hasil: true kalau 3D siap. */
export function muatTiga() {
  if (!janji) {
    janji = (adaWebGL2() ? import(URL_THREE) : Promise.reject(new Error('WebGL2 tidak ada')))
      .then(m => { T = m; buatAdegan(); return true; })
      .catch(e => {
        mati = true;
        console.warn('Kacamata 3D tidak bisa dipakai, pakai 2D:', e?.message || e);
        return false;
      });
  }
  return janji;
}

export const siap3d = () => !!st && !mati;

/** Keterangan untuk statistik uji. */
export function status3d() {
  if (mati) return '2D';
  if (!st) return janji ? '3D memuat' : '2D';
  const ukuran = `3D ${st.ukuran[0]}×${st.ukuran[1]}`;
  if (!st.msSinkron) return ukuran;
  return `${ukuran} ${st.msSinkron.toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} ms`;
}

function buatAdegan() {
  const canvas = document.createElement('canvas');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const adegan = new T.Scene();
  adegan.add(new T.AmbientLight(0xffffff, 2.2));
  const cahaya = new T.DirectionalLight(0xffffff, 2.6);
  cahaya.position.set(0.3, 1, 1); // dari depan atas (ruang kamera)
  adegan.add(cahaya);
  const kamera = new T.PerspectiveCamera(FOV, 0.75, 1, 10000);
  const gWajah = new T.BufferGeometry();
  gWajah.setAttribute('position', new T.BufferAttribute(KANONIK, 3));
  gWajah.setIndex(new T.BufferAttribute(SEGITIGA_KANONIK, 1));
  const gKepala = new T.SphereGeometry(1, 32, 20);
  const halang = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
  st = {
    renderer, adegan, kamera, gWajah, gKepala, halang, model: {}, wajah: [], ukuran: [0, 0], hitung: 0, msSinkron: 0,
    piksel: new Uint8Array(4),
  };
}

// ---------- model per bingkai ----------

/** Lebar wajah kanonik (|x| terbesar) di sekitar ketinggian y dan kedalaman z, untuk menjaga gagang di luar wajah. */
function lebarWajahDi(y, z) {
  let m = 0;
  for (let i = 0; i < 468; i++) {
    const vy = KANONIK[i * 3 + 1], vz = KANONIK[i * 3 + 2];
    if (Math.abs(vy - y) < 0.8 && Math.abs(vz - z) < 0.8) m = Math.max(m, Math.abs(KANONIK[i * 3]));
  }
  return m;
}

const warnaLinear = (c, kali = 1) => new T.Color().setRGB((c[0] / 255) * kali, (c[1] / 255) * kali, (c[2] / 255) * kali, T.SRGBColorSpace);

/**
 * Satu gagang dari engsel H ke telinga E (arah: -1 sisi 234, 1 sisi 454): batang dengan penampang persegi membulat,
 * tinggi `tebal` di engsel menipis ke ujung yang membulat, warna atas = warna, bawah = tepi.
 */
function buatGagang(H, E, arah, tebal, gg) {
  const N = 16, SISI = 10;
  const samping = Math.min(0.2, tebal * 0.4); // separuh tebal ke samping
  // jalur: kurva Bezier kuadrat H -> C -> E. Tinggi tetap dulu lalu menurun di ujung, kedalaman rata ke belakang; titik
  // kendali C digeser ke luar secukupnya supaya batang tidak masuk ke pelipis (jaring wajah), jadi tetap mulus.
  const hx = Math.abs(H[0]), ex = Math.abs(E[0]);
  const xDi = (u, xc) => (1 - u) ** 2 * hx + 2 * u * (1 - u) * xc + u * u * ex;
  const titik = u => [H[1] + (E[1] - H[1]) * u * u, H[2] + (E[2] - H[2]) * u];
  let xc = (hx + ex) / 2;
  for (let n = 0; n < 60; n++) {
    let masuk = false;
    for (let i = 1; i < N; i++) {
      const u = i / N, [y, z] = titik(u);
      if (xDi(u, xc) < lebarWajahDi(y, z) + samping + 0.12) { masuk = true; break; }
    }
    if (!masuk) break;
    xc += 0.05;
  }
  const jalur = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, [y, z] = titik(u);
    jalur.push([arah * xDi(u, xc), y, z, u]);
  }
  const atas = warnaLinear(gg.warna), bawah = warnaLinear(gg.tepi);
  const pos = [], warna = [], idx = [];
  const cincin = (P, Tg, hh, hw) => {
    // sumbu penampang: U ke atas (tegak lurus arah batang), S ke samping
    let ux = -Tg[0] * Tg[1], uy = 1 - Tg[1] * Tg[1], uz = -Tg[2] * Tg[1];
    const nu = Math.hypot(ux, uy, uz) || 1;
    ux /= nu; uy /= nu; uz /= nu;
    const sx = Tg[1] * uz - Tg[2] * uy, sy = Tg[2] * ux - Tg[0] * uz, sz = Tg[0] * uy - Tg[1] * ux;
    for (let k = 0; k < SISI; k++) {
      const a = (k / SISI) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const oc = Math.sign(c) * Math.abs(c) ** 0.6, os = Math.sign(s) * Math.abs(s) ** 0.6; // persegi membulat
      pos.push(P[0] + sx * hw * oc + ux * hh * os, P[1] + sy * hw * oc + uy * hh * os, P[2] + sz * hw * oc + uz * hh * os);
      const w = (os + 1) / 2;
      warna.push(bawah.r + (atas.r - bawah.r) * w, bawah.g + (atas.g - bawah.g) * w, bawah.b + (atas.b - bawah.b) * w);
    }
  };
  const arahDi = i => {
    const a = jalur[Math.max(0, i - 1)], b = jalur[Math.min(N, i + 1)];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d) || 1;
    return d.map(v => v / n);
  };
  const tinggiDi = u => (tebal / 2) * (1 - 0.4 * u), sampingDi = u => samping * (1 - 0.3 * u);
  cincin(jalur[0], arahDi(0), 0.001, 0.001); // tutup pangkal (tertutup bingkai)
  for (let i = 0; i <= N; i++) cincin(jalur[i], arahDi(i), tinggiDi(jalur[i][3]), sampingDi(jalur[i][3]));
  // ujung membulat: seperempat lingkaran di depan ujung
  const Tg = arahDi(N), E2 = jalur[N], r = tinggiDi(1);
  for (let j = 1; j <= 3; j++) {
    const f = (j / 3) * (Math.PI / 2), maju = r * Math.sin(f), kecil = Math.max(0.001, Math.cos(f));
    cincin([E2[0] + Tg[0] * maju, E2[1] + Tg[1] * maju, E2[2] + Tg[2] * maju], Tg, r * kecil, sampingDi(1) * kecil);
  }
  const jumlahCincin = pos.length / 3 / SISI;
  for (let c = 0; c < jumlahCincin - 1; c++) {
    for (let k = 0; k < SISI; k++) {
      const a = c * SISI + k, b = c * SISI + ((k + 1) % SISI), a2 = a + SISI, b2 = b + SISI;
      idx.push(a, a2, b, b, a2, b2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(warna, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Letak gambar bingkai b di ruang kanonik: tengah dua lensa di tengah dua mata, turun b.turun lebar wajah, jembatan di
 * depan 168, ujung luar melengkung ke belakang. Hasil: { cm: cm per piksel gambar, keKanonik(x, y) piksel -> cm }.
 */
function letakBingkai(b) {
  const lebarLuar = b.lebar * LEBAR_WAJAH * SKALA_DEPAN;
  const cm = lebarLuar / ((b.luar[1] - b.luar[0]) * b.w);
  const xj = ((b.lensa[0][0] + b.lensa[1][0]) / 2) * b.w, yj = ((b.lensa[0][1] + b.lensa[1][1]) / 2) * b.h;
  const ox = (MATA[0][0] + MATA[1][0]) / 2, oy = (MATA[0][1] + MATA[1][1]) / 2 - b.turun * LEBAR_WAJAH, oz = HIDUNG[2] + MAJU;
  const separuh = lebarLuar / 2;
  const keKanonik = (x, y) => {
    const dx = (x - xj) * cm;
    return [ox + dx, oy - (y - yj) * cm, oz - LENGKUNG * (dx / separuh) ** 2];
  };
  return { cm, keKanonik };
}

/** Geometri dan bahan satu bingkai (dipakai bersama semua wajah), dari gambar `sumber`. */
function buatModel(jenis, sumber) {
  const b = BINGKAI[jenis];
  const { cm, keKanonik } = letakBingkai(b);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= KOLOM; i++) {
    const x = (i / KOLOM) * b.w;
    pos.push(...keKanonik(x, 0), ...keKanonik(x, b.h));
    uv.push(i / KOLOM, 1, i / KOLOM, 0);
  }
  for (let i = 0; i < KOLOM; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const gBingkai = new T.BufferGeometry();
  gBingkai.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  gBingkai.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  gBingkai.setIndex(idx);
  const tekstur = new T.Texture(sumber);
  tekstur.colorSpace = T.SRGBColorSpace;
  tekstur.anisotropy = st.renderer.capabilities.getMaxAnisotropy();
  tekstur.needsUpdate = true;
  const lapis = GELAP_LAPIS.map(v => new T.MeshBasicMaterial({
    map: tekstur, color: new T.Color(v, v, v), transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
  }));
  // gagang dari engsel (sedikit di belakang lapis depan) ke telinga di sisinya
  const tebal = b.gagang.tebal * b.h * cm;
  const gGagang = [0, 1].map(sisi => {
    const H = keKanonik(b.engsel[sisi][0] * b.w, b.engsel[sisi][1] * b.h);
    H[2] -= ((GELAP_LAPIS.length - 1) * JARAK_LAPIS) / 2;
    const tepi = kan(sisi ? 454 : 234), arah = sisi ? 1 : -1;
    const E = [tepi[0] + arah * TELINGA.keluar, TELINGA.y, tepi[2] - TELINGA.mundur];
    return buatGagang(H, E, arah, tebal, b.gagang);
  });
  const k = b.gagang.kilap;
  const kilau = warnaLinear(b.gagang.warna.map(v => v + (255 - v) * 0.6), 0.15 + 0.85 * k);
  const bahanGagang = new T.MeshPhongMaterial({ vertexColors: true, specular: kilau, shininess: 12 + 90 * k });
  // kotak pembungkus bingkai (semua lapis) dan gagang, untuk memotong gambar 3D ke sekitar kacamata
  const kotak = new T.Box3();
  for (const g of [gBingkai, ...gGagang]) { g.computeBoundingBox(); kotak.union(g.boundingBox); }
  kotak.min.z -= JARAK_LAPIS * GELAP_LAPIS.length;
  const sudut = [];
  for (const a of [kotak.min.x, kotak.max.x]) {
    for (const b of [kotak.min.y, kotak.max.y]) for (const c of [kotak.min.z, kotak.max.z]) sudut.push([a, b, c]);
  }
  return { sumber, gBingkai, tekstur, lapis, gGagang, bahanGagang, sudut };
}

function buang(m) {
  m.gBingkai.dispose();
  m.tekstur.dispose();
  for (const b of m.lapis) b.dispose();
  for (const g of m.gGagang) g.dispose();
  m.bahanGagang.dispose();
}

function model(jenis) {
  const sumber = sumberBingkai(jenis);
  let m = st.model[jenis];
  if (m && m.sumber === sumber) return m;
  if (m) buang(m);
  m = st.model[jenis] = buatModel(jenis, sumber);
  return m;
}

/** Grup untuk wajah ke-i: penghalang (jaring wajah + elips kepala) dan isi per bingkai. */
function grupWajah(i) {
  if (st.wajah[i]) return st.wajah[i];
  const grup = new T.Group();
  grup.matrixAutoUpdate = false;
  const wajah = new T.Mesh(st.gWajah, st.halang);
  const kepala = new T.Mesh(st.gKepala, st.halang);
  kepala.position.set(...KEPALA.pusat);
  kepala.scale.set(...KEPALA.jari);
  wajah.renderOrder = kepala.renderOrder = -1; // kedalaman dulu, sebelum gagang
  grup.add(wajah, kepala);
  grup.userData.isi = {};
  st.adegan.add(grup);
  return (st.wajah[i] = grup);
}

function pasangIsi(grup, m, jenis) {
  const isi = grup.userData.isi;
  let x = isi[jenis];
  if (!x || x.userData.model !== m) {
    if (x) grup.remove(x);
    x = new T.Group();
    x.userData.model = m;
    m.lapis.forEach((bahan, i) => {
      const lapis = new T.Mesh(m.gBingkai, bahan);
      lapis.position.z = -JARAK_LAPIS * i;
      lapis.renderOrder = 10 + m.lapis.length - i; // dari belakang ke depan, sesudah gagang
      x.add(lapis);
    });
    x.userData.gagang = m.gGagang.map(g => new T.Mesh(g, m.bahanGagang));
    x.add(...x.userData.gagang);
    isi[jenis] = x;
    grup.add(x);
  }
  for (const [j, y] of Object.entries(isi)) y.visible = j === jenis;
  return x;
}

/**
 * Gagang di sisi kepala yang menjauh disembunyikan kalau kepala menoleh lebih dari sekitar 10 derajat. Bingkai 3D lebih
 * sempit dari kepala kanonik (supaya tampak depannya seukuran bingkai 2D), jadi pangkal gagang jauh melintas di depan
 * pelipis yang menjauh dan terlihat menembus lensa jauh; kepala sungguhan menutupinya.
 */
function aturGagang(x, e) {
  const n = Math.hypot(e[0], e[1], e[2]) || 1;
  const c = [e[4] * 2 + e[12], e[5] * 2 + e[13], e[6] * 2 + e[14]]; // tengah kepala kira-kira (0, 2, 0)
  const nc = Math.hypot(...c) || 1;
  const hadap = -(e[0] * c[0] + e[1] * c[1] + e[2] * c[2]) / n / nc; // sumbu +x kanonik ke arah kamera
  x.userData.gagang[0].visible = hadap < 0.17; // sisi 234 (x negatif)
  x.userData.gagang[1].visible = hadap > -0.17;
}

// ---------- proyeksi dan kunci 2D (tanpa three.js) ----------

/** Titik kanonik v ke ruang kamera lewat matriks kolom-mayor m. */
function keKamera(m, v) {
  return [
    m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
    m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
    m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
  ];
}

/** Titik ruang kamera ke piksel kanvas peta (bingkai video ternormal, lalu potong dan cermin seperti keKanvas). */
function keLayar(p, peta, tan = TAN) {
  const z = -p[2] || 1e-6;
  const nx = 0.5 + (0.5 * p[0]) / (z * tan * (peta.vw / peta.vh));
  const ny = 0.5 - (0.5 * p[1]) / (z * tan);
  const px = (nx * peta.vw - peta.sx) * peta.k;
  return [peta.cermin ? peta.sw * peta.k - px : px, (ny * peta.vh - peta.sy) * peta.k];
}

/** Piksel kanvas peta ke bingkai video ternormal. */
function dariLayar(x, y, peta) {
  const px = peta.cermin ? peta.sw * peta.k - x : x;
  return [(px / peta.k + peta.sx) / peta.vw, (y / peta.k + peta.sy) / peta.vh];
}

/** Titik ruang kamera sejauh z (cm) di depan kamera yang terproyeksi ke piksel kanvas (x, y). */
function dariLayar3d(x, y, z, peta) {
  const [nx, ny] = dariLayar(x, y, peta);
  return [(nx * 2 - 1) * TAN * (peta.vw / peta.vh) * z, (1 - ny * 2) * TAN * z, -z];
}

const rataT = (t, a, b) => [(t[a * 2] + t[b * 2]) / 2, (t[a * 2 + 1] + t[b * 2 + 1]) / 2];

/** Kaki tegak lurus titik p di garis a-b (2D). */
function kaki(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const u = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
  return [a[0] + dx * u, a[1] + dy * u];
}

/**
 * Matriks pose m dikunci ke titik wajah t (piksel kanvas), hasil ke `e` (kolom-mayor). Jangkarnya kaki titik 168 di
 * garis dua tengah mata, seperti kacamata 2D: letak sepanjang garis mata dari batang hidung, tinggi dari garis mata
 * (168 sendiri tingginya beda-beda antar orang dibanding mata). Jangkar proyeksi digeser ke jangkar terdeteksi, dan
 * diskalakan k di sekitarnya supaya jarak dua tengah mata sama dengan yang terdeteksi.
 */
function kunciPose(m, t, peta, e) {
  const A = keKamera(m, MATA[0]), B = keKamera(m, MATA[1]);
  const pa = keLayar(A, peta), pb = keLayar(B, peta), ph = keLayar(keKamera(m, HIDUNG), peta);
  const da = rataT(t, 33, 133), db = rataT(t, 263, 362);
  const proyeksi = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
  const k = proyeksi > 1 ? Math.min(1.33, Math.max(0.75, Math.hypot(db[0] - da[0], db[1] - da[1]) / proyeksi)) : 1;
  const fp = kaki(ph, pa, pb), fd = kaki([t[336], t[337]], da, db);
  const z = -(A[2] + B[2]) / 2;
  const P = dariLayar3d(fp[0], fp[1], z, peta), Q = dariLayar3d(fd[0], fd[1], z, peta);
  for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] = m[i] * k;
  e[3] = e[7] = e[11] = 0;
  e[12] = Q[0] + k * (m[12] - P[0]);
  e[13] = Q[1] + k * (m[13] - P[1]);
  e[14] = Q[2] + k * (m[14] - P[2]);
  e[15] = 1;
  return e;
}

// ---------- gambar ----------

/** Ukuran gambar 3D dibulatkan ke atas ke kelipatan ini (piksel), supaya kanvas WebGL jarang perlu diubah ukurannya. */
const KELIPATAN = 32;

/**
 * Kacamata 3D untuk wajah-wajah ini (tiap wajah { t, pose }) di kanvas ctx, peta = potongan dan cermin kanvas itu.
 * Hanya kotak di sekitar kacamata yang digambar (sudut kotak pembungkus model diproyeksikan), bukan seluruh bingkai
 * kamera: di HP biayanya turun beberapa kali lipat. skala: piksel gambar per piksel kanvas (kurang dari 1 saat HP
 * lambat, uji.js MUTU), tidak lebih tajam dari video. Tidak pernah menunggu GPU, kecuali ?prof=1 (sesekali, untuk
 * mengukur).
 * Hasil: false kalau 3D belum siap (pemanggil memakai 2D).
 */
export function gambarKacamata3d(ctx, daftar, jenis, peta, skala = 1) {
  if (!siap3d() || !BINGKAI[jenis]) return false;
  const t0 = performance.now();
  const { renderer, kamera } = st;
  const m = model(jenis);
  // pose tiap wajah, dan kotak kacamata di kanvas (koordinat kanvas yang tampil, sudah dicermin)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  daftar.forEach((w, i) => {
    const grup = grupWajah(i);
    grup.visible = true;
    const isi = pasangIsi(grup, m, jenis);
    const e = kunciPose(w.pose, w.t, peta, grup.matrix.elements);
    aturGagang(isi, e);
    grup.matrixWorldNeedsUpdate = true;
    for (const c of m.sudut) {
      const [px, py] = keLayar(keKamera(e, c), peta);
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
  });
  for (let i = daftar.length; i < st.wajah.length; i++) st.wajah[i].visible = false;
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4);
  x1 = Math.min(peta.lebar, x1 + 4); y1 = Math.min(peta.tinggi, y1 + 4);
  if (!(x1 > x0 && y1 > y0)) return true;
  // ukuran gambar: per piksel kanvas tidak lebih tajam dari video, kali skala mutu; dibulatkan ke kelipatan, lalu
  // kotaknya dilebarkan dari tengah supaya perbandingannya tepat sama
  const f = Math.min(1, peta.sw / peta.lebar) * skala;
  const rw = Math.ceil(((x1 - x0) * f) / KELIPATAN) * KELIPATAN;
  const rh = Math.ceil(((y1 - y0) * f) / KELIPATAN) * KELIPATAN;
  const bw = rw / f, bh = rh / f, bx = (x0 + x1 - bw) / 2, by = (y0 + y1 - bh) / 2;
  if (st.ukuran[0] !== rw || st.ukuran[1] !== rh) {
    renderer.setSize(rw, rh, false);
    st.ukuran = [rw, rh];
  }
  // kamera hanya melihat kotak itu: potongan bingkai video (tanpa cermin) yang sama
  const ux = peta.cermin ? peta.lebar - bx - bw : bx;
  kamera.aspect = peta.vw / peta.vh;
  kamera.setViewOffset(peta.vw, peta.vh, peta.sx + ux / peta.k, peta.sy + by / peta.k, bw / peta.k, bh / peta.k);
  kamera.updateProjectionMatrix();
  renderer.render(st.adegan, kamera);
  if (profilAktif() && ++st.hitung % 30 === 1) {
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, st.piksel);
    st.msSinkron = performance.now() - t0;
  }
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(peta.cermin ? -1 : 1, 0, 0, 1, peta.cermin ? peta.lebar : 0, 0);
  ctx.drawImage(renderer.domElement, 0, 0, rw, rh, ux, by, bw, bh);
  ctx.restore();
  return true;
}

// ---------- bantu uji: ?titik=3d ----------

const TITIK_UJI = [1, 33, 133, 168, 234, 263, 362, 454];

/**
 * Proyeksi titik kanonik lewat matriks pose (tanda + merah muda) dan sesudah kunci 2D (lingkaran kuning) di atas titik
 * terdeteksi. Hasil per wajah: galat rata-rata dan terbesar (piksel kanvas) 8 titik uji sebelum dan sesudah kunci, dan
 * sudut pandang yang paling cocok untuk ke-468 titik (galat rata-rata terkecil).
 */
export function titik3d(ctx, wajah, peta) {
  const hasil = [];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.lineWidth = 1.5;
  for (const w of wajah) {
    if (!w.pose) continue;
    const terkunci = kunciPose(w.pose, w.t, peta, new Array(16));
    let jm = 0, mm = 0, jk = 0, mk = 0;
    for (const i of TITIK_UJI) {
      const v = kan(i), dx = w.t[i * 2], dy = w.t[i * 2 + 1];
      const p = keLayar(keKamera(w.pose, v), peta), q = keLayar(keKamera(terkunci, v), peta);
      const d = Math.hypot(p[0] - dx, p[1] - dy), dk = Math.hypot(q[0] - dx, q[1] - dy);
      jm += d; mm = Math.max(mm, d); jk += dk; mk = Math.max(mk, dk);
      ctx.strokeStyle = '#ff3cc8';
      ctx.beginPath();
      ctx.moveTo(p[0] - 6, p[1]); ctx.lineTo(p[0] + 6, p[1]); ctx.moveTo(p[0], p[1] - 6); ctx.lineTo(p[0], p[1] + 6);
      ctx.stroke();
      ctx.strokeStyle = '#ffe100';
      ctx.beginPath();
      ctx.arc(q[0], q[1], 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // sudut pandang yang paling cocok untuk semua titik jaring (pose apa adanya)
    let fov = 0, terbaik = Infinity, galat63 = 0;
    for (let f = 50; f <= 76; f++) {
      const tan = Math.tan((f * Math.PI) / 360);
      let j = 0;
      for (let i = 0; i < 468; i++) {
        const p = keLayar(keKamera(w.pose, kan(i)), peta, tan);
        j += Math.hypot(p[0] - w.t[i * 2], p[1] - w.t[i * 2 + 1]);
      }
      j /= 468;
      if (f === FOV) galat63 = j;
      if (j < terbaik) { terbaik = j; fov = f; }
    }
    // galat per titik (piksel video), skala kunci, dan lebar bingkai hitam terhadap lebar wajah 234-454 di layar
    const perTitik = TITIK_UJI.map(i => {
      const p = keLayar(keKamera(w.pose, kan(i)), peta);
      return `${i}:${(Math.hypot(p[0] - w.t[i * 2], p[1] - w.t[i * 2 + 1]) / peta.k).toFixed(1)}`;
    }).join(' ');
    const skala = Math.hypot(terkunci[0], terkunci[1], terkunci[2]) / Math.hypot(w.pose[0], w.pose[1], w.pose[2]);
    const b = BINGKAI.hitam, { keKanonik } = letakBingkai(b);
    const l = keLayar(keKamera(terkunci, keKanonik(b.luar[0] * b.w, b.h / 2)), peta);
    const r = keLayar(keKamera(terkunci, keKanonik(b.luar[1] * b.w, b.h / 2)), peta);
    // dibanding lebar bingkai 2D (kacamata.js) di wajah yang sama: b.lebar * s, menyempit kalau jarak mata menyempit
    const g = ukurWajah(w.t), d = Math.hypot(...[0, 1].map(j => rataT(w.t, 263, 362)[j] - rataT(w.t, 33, 133)[j]));
    const lebar = Math.hypot(r[0] - l[0], r[1] - l[1]) / (b.lebar * g.s * Math.min(1, d / (0.45 * g.s)));
    const n = TITIK_UJI.length;
    hasil.push({ rata: jm / n, maks: mm, rataKunci: jk / n, maksKunci: mk, fov, galatFov: terbaik, galat63, perTitik, skala, lebar });
  }
  ctx.restore();
  return hasil;
}
