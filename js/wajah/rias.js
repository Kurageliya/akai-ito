// Rias seluruh layar lewat WebGL: kulit dihaluskan tanpa batas yang kelihatan, lalu warna satu layar (terang tengah,
// angkat bayangan, rona, saturasi) dan cahaya lembut, seperti filter kecantikan Instagram. Hiasan kecil (bulu mata,
// perona, bibir, kilau, anak anjing) digambar di kanvas 2D di atas hasilnya (efek.js).
//
// Tiap bingkai:
//  1. video (atau kanvas foto) jadi tekstur; dipotong seperti object-fit: cover dan dicermin saat diambil. Ubah bentuk
//     (bentuk.js: mata membesar, rahang tirus) terjadi saat mengambil: tiap piksel keluaran mengambil warna dari
//     tempat yang sedikit digeser, jadi semua tahap berikutnya sudah melihat wajah yang diubah.
//  2. salinan setengah ukuran, dan seperdelapan ukuran yang dikaburkan (bahan cahaya).
//  3. kulit halus bilateral di ukuran kecil (setengah, atau seperempat saat HP lambat): 8-16 ambilan dalam cakram,
//     jari-jari ikut ukuran wajah, hanya di wilayah wajah. Warna yang jauh berbeda (mata, alis, bibir, rambut) tidak
//     ikut dirata-rata, jadi tetap tajam tanpa perlu dilubangi. Dulu dihitung di tiap piksel layar penuh; di ukuran
//     kecil biayanya seperempat atau kurang, dan hasilnya memang lembut, jadi tidak ada yang hilang.
//  4. layar penuh: hasil halus dicampur ke warna asli, ditimbang peluang warna kulit (YCbCr, ambang lebar dan lembut)
//     kali wilayah lonjong besar di sekitar wajah yang memudar sangat pelan, jadi tidak ada tepi topeng dan dinding,
//     kasur, atau baju tidak ikut halus.
//     Kulit putih memakai bobot yang sama (bibir dikecualikan lewat lonjong lembut di mulut, supaya tidak pucat).
//     Retus seperti Face Retouch: mata dipertajam (unsharp kecil) dan putih mata sedikit diputihkan (bukan iris),
//     gigi diputihkan (hanya di rongga mulut, hanya piksel terang pucat; lidah, gusi, dan bibir yang merah tidak).
//     Lalu warna dan cahaya untuk seluruh layar, cahaya wajah (lampu lembut di tengah wajah, lebih kuat di tempat
//     gelap, ditimbang peluang kulit dari gambar yang dikaburkan, jadi tanpa tepi topi di rambut atau garis di dagu),
//     dan masker kilau (efek Totol): titik halus berkelip yang menempel di wajah, ditimbang peluang kulit dan
//     lonjong wajah yang memudar, tidak di mata, alis, dan bibir.

import { ukurWajah, rata, KELOPAK, KELOPAK_BAWAH, irisTerdekat } from './titik.js';

const VS = `attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const PRESISI = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
`;

// uv layar (y ke atas) ke tekstur video (baris pertama = atas gambar): ubah bentuk (geser di piksel keluaran, sama
// persis dengan bentuk.js geserBentuk), potong cover, lalu cermin
const AMBIL = `
uniform sampler2D uVideo;
uniform vec4 uPotong;
uniform float uCermin;
uniform vec2 uKeluar;       // ukuran keluaran (piksel)
uniform float uBentuk;      // 1 kalau ada ubah bentuk
uniform vec4 uMataB[4];     // pembesaran mata: pusat x, y, jari-jari, kuat (piksel keluaran)
uniform vec4 uDagu[24];     // rahang: pusat gauss x, y, geser ke dalam x, y
uniform vec4 uDaguA[2];     // per wajah: sumbu x wajah, 1/(2 sigma melintang^2), 1/(2 sigma sepanjang^2)
uniform vec4 uDaguKotak[2]; // per wajah: kotak pita rahang x0, y0, x1, y1
vec2 geserBentuk(vec2 p) {
  vec2 g = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 d = p - uMataB[i].xy;
    float r2 = uMataB[i].z * uMataB[i].z;
    float d2 = dot(d, d);
    if (d2 < r2) { float u = 1.0 - d2 / r2; g -= d * (uMataB[i].w * u * u); }
  }
  for (int f = 0; f < 2; f++) {
    vec4 k = uDaguKotak[f];
    if (p.x <= k.x || p.x >= k.z || p.y <= k.y || p.y >= k.w) continue;
    vec2 ex = uDaguA[f].xy, ey = vec2(-ex.y, ex.x);
    for (int j = 0; j < 12; j++) {
      vec4 a = uDagu[f * 12 + j];
      vec2 d = p - a.xy;
      float dn = dot(d, ex), dt = dot(d, ey);
      g -= a.zw * exp(-dn * dn * uDaguA[f].z - dt * dt * uDaguA[f].w);
    }
  }
  return g;
}
vec3 ambil(vec2 uv) {
  if (uBentuk > 0.5) {
    vec2 p = vec2(uv.x, 1.0 - uv.y) * uKeluar;
    p += geserBentuk(p);
    uv = vec2(p.x / uKeluar.x, 1.0 - p.y / uKeluar.y);
  }
  vec2 q = vec2(mix(uv.x, 1.0 - uv.x, uCermin), 1.0 - uv.y);
  return texture2D(uVideo, uPotong.xy + q * uPotong.zw).rgb;
}
`;

const FS_SALIN = PRESISI + AMBIL + `
void main() { gl_FragColor = vec4(ambil(vUv), 1.0); }`;

// perkecil 4 kali: empat ambilan linear di sudut texel = rata-rata kotak 4x4
const FS_TURUN = PRESISI + `
uniform sampler2D uSumber;
uniform vec2 uTexel;
void main() {
  vec3 c = texture2D(uSumber, vUv + uTexel * vec2(-1.0, -1.0)).rgb
         + texture2D(uSumber, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture2D(uSumber, vUv + uTexel * vec2(-1.0, 1.0)).rgb
         + texture2D(uSumber, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c * 0.25, 1.0);
}`;

// gauss 9 titik lewat 5 ambilan linear, satu arah
const FS_KABUR = PRESISI + `
uniform sampler2D uSumber;
uniform vec2 uArah;
void main() {
  vec3 c = texture2D(uSumber, vUv).rgb * 0.2270270;
  c += (texture2D(uSumber, vUv + uArah * 1.3846154).rgb + texture2D(uSumber, vUv - uArah * 1.3846154).rgb) * 0.3162162;
  c += (texture2D(uSumber, vUv + uArah * 3.2307692).rgb + texture2D(uSumber, vUv - uArah * 3.2307692).rgb) * 0.0702703;
  gl_FragColor = vec4(c, 1.0);
}`;

// wilayah wajah: lonjong besar di sekitar tiap wajah (dipakai kulit halus dan layar)
const WILAYAH = `
uniform vec2 uUkuran;
uniform float uJumlah;
uniform vec4 uWajah[2];   // pusat x, y (piksel, dari atas), 1/sumbu lebar, 1/sumbu tinggi
uniform vec3 uArah[2];    // cos, sin miring kepala, jari-jari halus (piksel)
float wilayah(vec2 p, out float jari) {
  float wil = 0.0;
  jari = 0.0;
  for (int i = 0; i < 2; i++) {
    if (float(i) >= uJumlah) break;
    vec2 ca = uArah[i].xy;
    vec2 d = p - uWajah[i].xy;
    vec2 q = vec2(d.x * ca.x + d.y * ca.y, d.y * ca.x - d.x * ca.y) * uWajah[i].zw;
    float w = 1.0 - smoothstep(0.55, 1.2, length(q));
    if (w > wil) { wil = w; jari = uArah[i].z; }
  }
  return wil;
}
`;

// terang wajah dari gambar seperdelapan yang dikaburkan (di pusat wajah, uLampuUv): 1 = gelap sekali (kamar redup)
const GELAP = `
uniform sampler2D uCahaya;
uniform vec2 uLampuUv[2];
uniform float uCahayaWajah;
float gelapWajah() {
  if (uCahayaWajah <= 0.0) return 0.0;
  float g = 0.0;
  for (int i = 0; i < 2; i++) {
    if (float(i) >= uJumlah) break;
    float y = dot(texture2D(uCahaya, uLampuUv[i]).rgb, vec3(0.299, 0.587, 0.114));
    g = max(g, 1.0 - smoothstep(0.2, 0.45, y));
  }
  return g;
}
`;

// kulit halus bilateral di ukuran kecil: uAmbil ambilan (paling banyak 16) dalam cakram
const FS_HALUS = PRESISI + WILAYAH + GELAP + `
uniform sampler2D uKecil;
uniform float uRentang;   // 1 / (2 sigma^2) untuk beda warna
uniform float uAmbil;
void main() {
  vec3 c = texture2D(uKecil, vUv).rgb;
  float jari;
  float wil = wilayah(vec2(vUv.x, 1.0 - vUv.y) * uUkuran, jari);
  if (wil < 0.004) { gl_FragColor = vec4(c, 1.0); return; }
  vec2 skala = jari / uUkuran;
  // wajah gelap: bintik kamera lebih kasar, jadi beda warna yang ikut dirata-rata dilonggarkan
  float rentang = uRentang / (1.0 + 2.0 * gelapWajah());
  vec3 jumlah = c;
  float bobot = 1.0;
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    if (fi >= uAmbil) break;
    float r = sqrt((fi + 0.5) / uAmbil);
    float a = fi * 2.3999632;
    vec3 s = texture2D(uKecil, vUv + vec2(cos(a), sin(a)) * r * skala).rgb;
    vec3 dc = s - c;
    float w = exp(-dot(dc, dc) * rentang) * (1.0 - 0.5 * r * r);
    jumlah += s * w;
    bobot += w;
  }
  gl_FragColor = vec4(jumlah / bobot, 1.0);
}`;

const FS_LAYAR = PRESISI + AMBIL + WILAYAH + GELAP + `
uniform sampler2D uLembut;
uniform sampler2D uKecil;
uniform vec4 uMataE[4];   // bukaan mata: pusat x, y, 1/setengah lebar, 1/setengah tinggi (searah miring kepala)
uniform vec3 uIris[4];    // iris: pusat x, y, jari-jari
uniform vec4 uMulut[2];   // rongga mulut: pusat x, y, 1/setengah lebar, 1/setengah tinggi
uniform vec4 uLampu[2];   // cahaya wajah: pusat x, y, 1/sumbu lebar, 1/sumbu tinggi
uniform float uGigi;      // gigi putih 0..1
uniform float uMataPutih; // putih mata 0..1
uniform float uMataTajam; // mata tajam 0..1
uniform vec4 uBibir[2];   // lonjong bibir: pusat x, y, 1/sumbu lebar, 1/sumbu tinggi (searah miring kepala)
uniform vec4 uTopeng[2];  // lonjong masker kilau: pusat x, y, 1/sumbu lebar, 1/sumbu tinggi
uniform float uPutih;     // kulit putih 0..1
uniform float uMasker;    // masker kilau 0..1
uniform float uWaktu;     // detik, untuk kelip
uniform float uHalus;
uniform float uAngkat;
uniform float uAngkatKulit;
uniform float uHitam;
uniform float uKontras;
uniform float uSat;
uniform float uSatKulit;  // saturasi warna kulit saja, dipilih dari warnanya (bukan letaknya), jadi tanpa batas
uniform float uUngu;
uniform float uCahayaA;
uniform vec3 uKali;
uniform vec3 uBayang;
uniform vec3 uTerang;

// peluang warna kulit: cerah sampai sawo matang, cahaya hangat dan redup; rambut, dinding, kain biru, putih mata = 0
float peluangKulit(vec3 c) {
  float y = dot(c, vec3(0.299, 0.587, 0.114));
  float cb = 0.5 - 0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b;
  float cr = 0.5 + 0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b;
  vec2 d = vec2((cb - 0.44) / 0.05, (cr - 0.585) / 0.045);
  return (1.0 - smoothstep(0.9, 2.0, length(d))) * smoothstep(0.05, 0.16, y);
}

// kulit putih: terang naik dengan bahu lembut (bayangan ikut terangkat, sorotan hampir tetap, tekstur tersisa),
// rona ditarik ke merah muda netral (kuning dan belang merah berkurang, warna kulit lebih rata)
vec3 putihkan(vec3 c, float a) {
  float y = dot(c, vec3(0.299, 0.587, 0.114));
  vec2 ch = vec2((c.b - y) * 0.564, (c.r - y) * 0.713);
  ch = mix(ch, vec2(-0.035, 0.09), 0.42 * a);
  y += a * 0.62 * y * pow(1.0 - y, 1.4);
  return clamp(vec3(y + 1.402 * ch.y, y - 0.344136 * ch.x - 0.714136 * ch.y, y + 1.772 * ch.x), 0.0, 1.0);
}

vec2 lokal(vec2 d, vec2 ca) { return vec2(d.x * ca.x + d.y * ca.y, d.y * ca.x - d.x * ca.y); }

float jenuh(vec3 c) {
  float hi = max(c.r, max(c.g, c.b));
  return (hi - min(c.r, min(c.g, c.b))) / max(hi, 0.001);
}

// acak per sel tanpa sin (tetap layak di presisi menengah)
float acak(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// masker kilau: dua kisi yang menempel di wajah (koordinat wajah), ukuran sel berbeda dan bergeser satu sama lain
// supaya tidak tampak berbaris; sebagian sel berisi satu titik putih/perak/hangat di tempat acak dalam selnya, yang
// berkelip dengan fase sendiri. jarang: bagian sel yang kosong, besar: jari-jari titik terbesar (pecahan sel).
vec3 titikKilau(vec3 x, vec2 f, float jarang, float besar, float a) {
  vec2 id = floor(f);
  float h = acak(id);
  if (h < jarang) return x;
  vec2 pos = fract(f) - besar - (1.0 - 2.0 * besar) * vec2(acak(id + 3.1), acak(id + 7.7));
  float r = length(pos) / (besar * (0.55 + 0.45 * acak(id + 1.7)));
  float titik = 1.0 - smoothstep(0.35, 1.0, r);
  float kelip = 0.5 + 0.5 * sin(uWaktu * (2.0 + 4.0 * acak(id + 5.3)) + 6.2832 * h);
  float k = clamp(titik * (0.55 + 0.9 * kelip * kelip) * a, 0.0, 1.0);
  float w = acak(id + 9.1);
  vec3 warna = w < 0.55 ? vec3(1.0) : (w < 0.8 ? vec3(0.88, 0.91, 1.0) : vec3(1.0, 0.95, 0.84));
  return mix(x, warna, k);
}

vec3 taburKilau(vec3 x, vec2 lok, float sel, float a) {
  x = titikKilau(x, lok / sel, 0.25, 0.24, a);
  return titikKilau(x, lok / (sel * 1.7) + vec2(0.37, 0.61), 0.6, 0.31, a);
}

vec3 warnai(vec3 x, float angkat, float pk) {
  x = clamp(x * uKali, 0.0, 1.0);
  x += angkat * x * sqrt(x) * (1.0 - x);   // terang di tengah, hitam dan putih hampir tetap
  float y = dot(x, vec3(0.299, 0.587, 0.114));
  x += uBayang * (1.0 - y) * (1.0 - y) + uTerang * y * y;
  float biru = clamp((x.b - max(x.r, x.g)) * 4.0, 0.0, 1.0) * uUngu;
  x = mix(x, x * vec3(1.08, 0.9, 1.3), biru);
  y = dot(x, vec3(0.299, 0.587, 0.114));
  x = mix(vec3(y), x, uSat * mix(1.0, uSatKulit, pk));
  x = uHitam + (1.0 - uHitam) * x;
  x = 0.5 + (x - 0.5) * uKontras;
  return clamp(x, 0.0, 1.0);
}

void main() {
  vec3 c = ambil(vUv);
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uUkuran;
  float jari;
  float wil = wilayah(p, jari);
  float bib = 0.0;
  float top = 0.0;
  vec2 lok = vec2(0.0);
  float sel = 1.0;
  for (int i = 0; i < 2; i++) {
    if (float(i) >= uJumlah) break;
    vec2 ca = uArah[i].xy;
    vec2 db = p - uBibir[i].xy;
    vec2 qb = vec2(db.x * ca.x + db.y * ca.y, db.y * ca.x - db.x * ca.y) * uBibir[i].zw;
    bib = max(bib, 1.0 - smoothstep(0.75, 1.25, length(qb)));
    if (uMasker > 0.0) {
      vec2 dt = p - uTopeng[i].xy;
      vec2 rt = vec2(dt.x * ca.x + dt.y * ca.y, dt.y * ca.x - dt.x * ca.y);
      float wt = 1.0 - smoothstep(0.72, 1.04, length(rt * uTopeng[i].zw));
      if (wt > top) { top = wt; lok = rt; sel = max(3.0, 0.026 / uTopeng[i].z); }
    }
  }
  // mata: tajam (unsharp kecil di seluruh mata sampai garis bulu mata, jadi tetap jelas di kulit yang halus) dan
  // putih mata (merah berkurang, sedikit terang; hanya piksel terang pucat di bukaan mata, bukan iris)
  if (uMataTajam + uMataPutih > 0.0) {
    vec3 kabur = texture2D(uKecil, vUv).rgb;
    for (int i = 0; i < 4; i++) {
      if (float(i / 2) >= uJumlah) break;
      float e = length(lokal(p - uMataE[i].xy, uArah[i / 2].xy) * uMataE[i].zw);
      if (e > 1.45) continue;
      c = clamp(c + (c - kabur) * (uMataTajam * (1.0 - smoothstep(0.95, 1.45, e))), 0.0, 1.0);
      float di = length(p - uIris[i].xy) / max(uIris[i].z, 1.0);
      float y = dot(c, vec3(0.299, 0.587, 0.114));
      float a = (1.0 - smoothstep(0.7, 1.0, e)) * smoothstep(1.0, 1.3, di) * smoothstep(0.28, 0.48, y)
        * (1.0 - smoothstep(0.3, 0.5, jenuh(c))) * uMataPutih;
      c.r = mix(c.r, max(c.g, c.b) + 0.015, 0.5 * a);
      c += (1.0 - c) * (0.1 * a);
    }
  }
  // gigi: hanya di rongga mulut, hanya piksel terang pucat yang tidak merah (bukan lidah, gusi, bibir); kuning
  // berkurang lalu sedikit terang. Mulut tertutup: rongganya nol.
  if (uGigi > 0.0) {
    for (int i = 0; i < 2; i++) {
      if (float(i) >= uJumlah) break;
      float e = length(lokal(p - uMulut[i].xy, uArah[i].xy) * uMulut[i].zw);
      if (e > 1.0) continue;
      float y = dot(c, vec3(0.299, 0.587, 0.114));
      float a = (1.0 - smoothstep(0.75, 1.0, e)) * smoothstep(0.3, 0.48, y) * (1.0 - smoothstep(0.2, 0.4, jenuh(c)))
        * (1.0 - smoothstep(0.06, 0.14, c.r - c.g)) * uGigi;
      c.b = mix(c.b, 0.5 * (c.r + c.g), 0.6 * a);
      c += (1.0 - c) * (0.08 * a);
    }
  }
  float pk = peluangKulit(c);
  float wk = wil * pk;
  float gelap = gelapWajah();
  // kulit halus (dari tahap kecil); sebagian tekstur asli disisakan (tidak licin seperti plastik), lebih banyak
  // dihaluskan kalau wajah gelap (bintik kamera)
  if (wk > 0.004 && uHalus > 0.0) c = mix(c, texture2D(uLembut, vUv).rgb, min(0.88, wk * uHalus * (1.0 + 0.5 * gelap)));
  // bibir hanya ikut sedikit: tetap berwarna, tidak gelap sendiri di kulit yang memutih
  if (uPutih > 0.0) c = putihkan(c, uPutih * wk * (1.0 - 0.65 * bib));
  vec3 x = warnai(c, uAngkat + uAngkatKulit * wk, pk);
  vec3 g = warnai(texture2D(uCahaya, vUv).rgb, uAngkat, pk);
  x = 1.0 - (1.0 - x) * (1.0 - g * uCahayaA);
  // cahaya wajah: lampu lembut yang paling kuat di tengah wajah dan memudar mulus sampai tepi lonjong (tanpa dataran,
  // jadi tanpa tepi), ditimbang peluang kulit gambar yang dikaburkan (rambut dan latar tidak ikut terang, tanpa
  // bintik), sedikit hangat, lebih kuat kalau wajah gelap
  if (uCahayaWajah > 0.0) {
    float wc = 0.0;
    for (int i = 0; i < 2; i++) {
      if (float(i) >= uJumlah) break;
      float e = length(lokal(p - uLampu[i].xy, uArah[i].xy) * uLampu[i].zw);
      wc = max(wc, 1.0 - smoothstep(0.0, 1.0, e));
    }
    float l = uCahayaWajah * 0.11 * wc * (1.0 + gelap) * peluangKulit(texture2D(uCahaya, vUv).rgb);
    x = 1.0 - (1.0 - x) * (1.0 - l * vec3(1.0, 0.965, 0.92));
  }
  if (uMasker > 0.0 && top > 0.0) x = taburKilau(x, lok, sel, uMasker * top * sqrt(pk) * (1.0 - bib));
  gl_FragColor = vec4(x, 1.0);
}`;

/** Nilai netral: rias yang tidak mengubah apa pun. */
export const RIAS_NETRAL = {
  halus: 0, angkat: 0, angkatKulit: 0, hitam: 0, kontras: 1, sat: 1, satKulit: 1, ungu: 0, cahaya: 0, putih: 0,
  kali: [1, 1, 1], bayang: [0, 0, 0], terang: [0, 0, 0],
  // ubah bentuk (bentuk.js) dan retus: pembesaran mata, tarikan rahang (lebar wajah), gigi putih, putih mata, mata
  // tajam, cahaya wajah
  mataBesar: 0, tirus: 0, gigi: 0, mataPutih: 0, mataTajam: 0, cahayaWajah: 0,
};

/** Buat perias. Hasil null kalau WebGL tidak ada atau gagal (halaman lalu memakai hiasan 2D saja). */
export function buatRias() {
  try {
    return new Rias();
  } catch (e) {
    console.warn('WebGL tidak bisa dipakai, efek tanpa warna dan kulit halus:', e?.message || e);
    return null;
  }
}

export class Rias {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = 2;
    this.hilang = false;
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.hilang = true; });
    this.canvas.addEventListener('webglcontextrestored', () => { this.siapkan(); this.hilang = false; });
    this.siapkan();
  }

  siapkan() {
    // preserveDrawingBuffer: hasilnya digambar ke kanvas 2D setelah ini; tanpa ini beberapa browser HP mengosongkannya
    const gl = this.canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: true,
    }) || this.canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL tidak ada');
    this.gl = gl;
    this.prog = {
      salin: program(gl, FS_SALIN),
      turun: program(gl, FS_TURUN),
      kabur: program(gl, FS_KABUR),
      halus: program(gl, FS_HALUS),
      layar: program(gl, FS_LAYAR),
    };
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.video = tekstur(gl);
    this.fbo = null;
    this.ukuranFbo = '';
  }

  /** Siapkan bingkai antara (setengah, kulit halus, seperdelapan) untuk ukuran keluaran w x h. */
  aturUkuran(w, h, skalaHalus) {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const kunci = `${w}x${h}x${skalaHalus}`;
    if (kunci === this.ukuranFbo) return;
    const gl = this.gl;
    if (this.fbo) for (const f of Object.values(this.fbo)) { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fb); }
    const w2 = Math.max(1, Math.ceil(w / 2)), h2 = Math.max(1, Math.ceil(h / 2));
    const w8 = Math.max(1, Math.ceil(w / 8)), h8 = Math.max(1, Math.ceil(h / 8));
    const wh = Math.max(1, Math.round(w2 * skalaHalus)), hh = Math.max(1, Math.round(h2 * skalaHalus));
    this.fbo = { kecil: fbo(gl, w2, h2), lembut: fbo(gl, wh, hh), c1: fbo(gl, w8, h8), c2: fbo(gl, w8, h8) };
    this.ukuranFbo = kunci;
  }

  /**
   * Gambar satu bingkai ke this.canvas (ukuran peta.lebar x peta.tinggi).
   * sumber: video atau kanvas; peta: petaCover untuk ukuran keluaran ini; wajah: [{ t }] titik dalam piksel kanvas
   * tampilan (sudah diubah bentuknya) dan w.bentuk (bentuk.js hitungBentuk, atau null), skala: piksel rias per piksel
   * kanvas tampilan; r: nilai rias (lihat RIAS_NETRAL, ditambah r.masker
   * untuk masker kilau); waktu: detik, untuk kelip masker; mutu: { ambil: ambilan kulit halus, halus: skala tahap
   * kulit halus terhadap setengah ukuran, cahaya: false untuk melewati cahaya } (uji.js MUTU).
   * Hasil: false kalau tidak bisa (konteks hilang), lalu pemanggil menggambar video biasa.
   */
  gambar(sumber, peta, wajah, skala, r, waktu = 0, mutu = { ambil: 16, halus: 1, cahaya: true }) {
    if (this.hilang || this.gl.isContextLost()) return false;
    const gl = this.gl, W = peta.lebar, H = peta.tinggi;
    this.aturUkuran(W, H, mutu.halus);

    gl.bindTexture(gl.TEXTURE_2D, this.video);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sumber);
    const potong = [peta.sx / peta.vw, peta.sy / peta.vh, peta.sw / peta.vw, peta.sh / peta.vh];
    const cermin = peta.cermin ? 1 : 0;
    const { kecil, lembut, c1, c2 } = this.fbo;

    // ubah bentuk: medan geser tiap wajah (piksel keluaran)
    const mataB = new Float32Array(16), dagu = new Float32Array(96), daguA = new Float32Array(8);
    const daguKotak = new Float32Array(8);
    let adaBentuk = false;
    wajah.slice(0, 2).forEach((w, f) => {
      const b = w.bentuk;
      if (!b) return;
      adaBentuk = true;
      b.mata.forEach(([cx, cy, jari, a], j) => mataB.set([cx * skala, cy * skala, jari * skala, a], (f * 2 + j) * 4));
      b.dagu.forEach((d, j) => dagu.set(d.map(v => v * skala), (f * 12 + j) * 4));
      if (b.kotak) {
        daguA.set([b.ex[0], b.ex[1], b.kn / (skala * skala), b.kt / (skala * skala)], f * 4);
        daguKotak.set(b.kotak.map(v => v * skala), f * 4);
      }
    });
    const bentuk = nama => {
      const p = this.prog[nama];
      this.u2(nama, 'uKeluar', [W, H]);
      this.u1(nama, 'uBentuk', adaBentuk ? 1 : 0);
      if (!adaBentuk) return;
      gl.uniform4fv(p.u('uMataB'), mataB);
      gl.uniform4fv(p.u('uDagu'), dagu);
      gl.uniform4fv(p.u('uDaguA'), daguA);
      gl.uniform4fv(p.u('uDaguKotak'), daguKotak);
    };

    // 1. setengah ukuran
    this.pakai('salin', kecil);
    this.tekstur('salin', 'uVideo', 0, this.video);
    this.u4('salin', 'uPotong', potong);
    this.u1('salin', 'uCermin', cermin);
    bentuk('salin');
    this.lukis();

    // 2. seperdelapan yang dikaburkan: bahan cahaya, juga terang wajah dan peluang kulit cahaya wajah
    const cahaya = r.cahaya > 0 && mutu.cahaya;
    if (cahaya || r.cahayaWajah > 0) {
      this.pakai('turun', c1);
      this.tekstur('turun', 'uSumber', 0, kecil.tex);
      this.u2('turun', 'uTexel', [1 / kecil.w, 1 / kecil.h]);
      this.lukis();
      this.pakai('kabur', c2);
      this.tekstur('kabur', 'uSumber', 0, c1.tex);
      this.u2('kabur', 'uArah', [1 / c1.w, 0]);
      this.lukis();
      this.pakai('kabur', c1);
      this.tekstur('kabur', 'uSumber', 0, c2.tex);
      this.u2('kabur', 'uArah', [0, 1 / c1.h]);
      this.lukis();
    }

    const dataWajah = new Float32Array(8), dataArah = new Float32Array(6);
    const dataBibir = new Float32Array(8), dataTopeng = new Float32Array(8);
    const dataMata = new Float32Array(16), dataIris = new Float32Array(12), dataMulut = new Float32Array(8);
    const dataLampu = new Float32Array(8), dataLampuUv = new Float32Array(4);
    let n = 0;
    for (const w of wajah) {
      if (n >= 2) break;
      const t = w.t, g = ukurWajah(t);
      const s = g.s * skala, tinggi = g.tinggi * skala;
      if (s < 12) continue;
      // wilayah: lonjong besar dari dahi sampai leher, telinga ikut; pusat sedikit di bawah tengah dahi-dagu
      const [mx, my] = rata(t, [10, 152]);
      const cx = mx * skala + g.ey[0] * tinggi * 0.1, cy = my * skala + g.ey[1] * tinggi * 0.1;
      dataWajah.set([cx, cy, 1 / (s * 0.66), 1 / (tinggi * 0.8)], n * 4);
      dataArah.set([g.ex[0], g.ex[1], Math.max(2.5, Math.min(22, s * 0.04))], n * 3);
      // bibir: tengah bibir atas-bawah (0, 17), lebar sudut ke sudut (61-291), tinggi 0-17
      const [bx, by] = rata(t, [0, 17]);
      const lebarMulut = Math.hypot(t[582] - t[122], t[583] - t[123]) * skala;
      const tinggiBibir = Math.hypot(t[34] - t[0], t[35] - t[1]) * skala;
      dataBibir.set([bx * skala, by * skala, 1 / Math.max(2, lebarMulut * 0.56), 1 / Math.max(2, tinggiBibir * 0.6, s * 0.05)], n * 4);
      // masker kilau: lonjong wajah dari dahi atas sampai dagu, pipi ke pipi
      dataTopeng.set([mx * skala, my * skala, 1 / (s * 0.5), 1 / (tinggi * 0.56)], n * 4);
      // retus mata: bukaan mata (lonjong sudut ke sudut, kelopak atas ke bawah) dan iris di dalamnya
      for (let m = 0; m < 2; m++) {
        const atas = KELOPAK[m], bawah = KELOPAK_BAWAH[m];
        const ax = t[atas[0] * 2], ay = t[atas[0] * 2 + 1], ex = t[atas[8] * 2], ey = t[atas[8] * 2 + 1];
        const lebarMata = Math.hypot(ex - ax, ey - ay) * skala;
        const buka = Math.hypot(t[atas[4] * 2] - t[bawah[4] * 2], t[atas[4] * 2 + 1] - t[bawah[4] * 2 + 1]) * skala;
        const tx = (ax + ex) / 2, ty = (ay + ey) / 2;
        const sumbu = [1 / Math.max(1, lebarMata * 0.54), 1 / Math.max(1, buka * 0.58)];
        dataMata.set([tx * skala, ty * skala, ...sumbu], (n * 2 + m) * 4);
        const iris = irisTerdekat(t, tx, ty), ix = t[iris * 2], iy = t[iris * 2 + 1];
        let jari = 0;
        for (let k = 1; k <= 4; k++) jari += Math.hypot(t[(iris + k) * 2] - ix, t[(iris + k) * 2 + 1] - iy);
        dataIris.set([ix * skala, iy * skala, (jari / 4) * skala], (n * 2 + m) * 3);
      }
      // rongga mulut: sudut dalam 78-308, bibir dalam 13-14; tertutup (celah kurang dari 1,5% lebar wajah) = kosong
      const celah = Math.hypot(t[26] - t[28], t[27] - t[29]) * skala;
      const lebarRongga = Math.hypot(t[616] - t[156], t[617] - t[157]) * skala;
      dataMulut.set([(t[26] + t[28]) / 2 * skala, (t[27] + t[29]) / 2 * skala, 1 / Math.max(1, lebarRongga * 0.5),
        celah > s * 0.015 ? 1 / (celah * 0.58) : 1e4], n * 4);
      // cahaya wajah: pusat sedikit di bawah batang hidung, lonjong sampai dahi dan dagu
      const lx = (t[336] + (t[2] - t[336]) * 0.35) * skala, ly = (t[337] + (t[3] - t[337]) * 0.35) * skala;
      dataLampu.set([lx, ly, 1 / (s * 0.75), 1 / (tinggi * 0.72)], n * 4);
      dataLampuUv.set([lx / W, 1 - ly / H], n * 2);
      n++;
    }
    const wilayah = nama => {
      const p = this.prog[nama];
      gl.uniform4fv(p.u('uWajah'), dataWajah);
      gl.uniform3fv(p.u('uArah'), dataArah);
      this.u2(nama, 'uUkuran', [W, H]);
      this.u1(nama, 'uJumlah', n);
      gl.uniform2fv(p.u('uLampuUv'), dataLampuUv);
      this.u1(nama, 'uCahayaWajah', r.cahayaWajah || 0);
    };

    // 3. kulit halus di ukuran kecil
    if (r.halus > 0 && n) {
      this.pakai('halus', lembut);
      this.tekstur('halus', 'uKecil', 0, kecil.tex);
      this.tekstur('halus', 'uCahaya', 1, c1.tex);
      wilayah('halus');
      this.u1('halus', 'uRentang', 1 / (2 * 0.075 * 0.075));
      this.u1('halus', 'uAmbil', mutu.ambil);
      this.lukis();
    }

    // 4. layar
    this.pakai('layar', null, W, H);
    this.tekstur('layar', 'uVideo', 0, this.video);
    this.tekstur('layar', 'uLembut', 1, lembut.tex);
    this.tekstur('layar', 'uCahaya', 2, c1.tex);
    this.tekstur('layar', 'uKecil', 3, kecil.tex);
    this.u4('layar', 'uPotong', potong);
    this.u1('layar', 'uCermin', cermin);
    bentuk('layar');
    wilayah('layar');
    const p = this.prog.layar;
    gl.uniform4fv(p.u('uMataE'), dataMata);
    gl.uniform3fv(p.u('uIris'), dataIris);
    gl.uniform4fv(p.u('uMulut'), dataMulut);
    gl.uniform4fv(p.u('uLampu'), dataLampu);
    this.u1('layar', 'uGigi', r.gigi || 0);
    this.u1('layar', 'uMataPutih', r.mataPutih || 0);
    this.u1('layar', 'uMataTajam', r.mataTajam || 0);
    gl.uniform4fv(p.u('uBibir'), dataBibir);
    gl.uniform4fv(p.u('uTopeng'), dataTopeng);
    this.u1('layar', 'uPutih', r.putih || 0);
    this.u1('layar', 'uMasker', r.masker || 0);
    this.u1('layar', 'uWaktu', waktu % 1000);
    this.u1('layar', 'uHalus', n ? r.halus : 0);
    this.u1('layar', 'uAngkat', r.angkat);
    this.u1('layar', 'uAngkatKulit', r.angkatKulit);
    this.u1('layar', 'uHitam', r.hitam);
    this.u1('layar', 'uKontras', r.kontras);
    this.u1('layar', 'uSat', r.sat);
    this.u1('layar', 'uSatKulit', r.satKulit);
    this.u1('layar', 'uUngu', r.ungu);
    this.u1('layar', 'uCahayaA', cahaya ? r.cahaya : 0);
    gl.uniform3fv(p.u('uKali'), r.kali);
    gl.uniform3fv(p.u('uBayang'), r.bayang);
    gl.uniform3fv(p.u('uTerang'), r.terang);
    this.lukis();
    return true;
  }

  /** Tunggu GPU selesai (untuk mengukur biaya per bingkai; jangan tiap bingkai). */
  tunggu() {
    const gl = this.gl;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  // ---------- bantu ----------

  pakai(nama, target, w, h) {
    const gl = this.gl, p = this.prog[nama];
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : w, target ? target.h : h);
    gl.useProgram(p.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(p.aPos);
    gl.vertexAttribPointer(p.aPos, 2, gl.FLOAT, false, 0, 0);
  }

  tekstur(nama, u, unit, tex) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(this.prog[nama].u(u), unit);
  }

  u1(nama, u, v) { this.gl.uniform1f(this.prog[nama].u(u), v); }
  u2(nama, u, v) { this.gl.uniform2fv(this.prog[nama].u(u), v); }
  u4(nama, u, v) { this.gl.uniform4fv(this.prog[nama].u(u), v); }

  lukis() {
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }
}

function shader(gl, jenis, kode) {
  const s = gl.createShader(jenis);
  gl.shaderSource(s, kode);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(`shader gagal: ${gl.getShaderInfoLog(s)}`);
  }
  return s;
}

function program(gl, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`program gagal: ${gl.getProgramInfoLog(p)}`);
  }
  const lokasi = {};
  return {
    p,
    aPos: gl.getAttribLocation(p, 'aPos'),
    u: nama => (nama in lokasi ? lokasi[nama] : (lokasi[nama] = gl.getUniformLocation(p, nama))),
  };
}

function tekstur(gl) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

function fbo(gl, w, h) {
  const tex = tekstur(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fb, w, h };
}
