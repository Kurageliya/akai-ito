# Akai Ito, konsep v4 (draf, 6 Desember 2026)

Photobooth di browser. Bisa foto sendiri atau berdua dengan pasangan: kiri satu orang, kanan pasangannya, posenya nyambung di garis tengah. Dibuat untuk kamu dan pasanganmu dulu; orang lain menyusul. Pilih template, lalu simpan stripnya ke galeri atau bagikan.

- Alur dan mode berdua: `docs/mockup/index.html` (gambar `docs/mockup/mockup-v3.png`)
- Template frame: `docs/mockup/tema.html` (gambar `docs/mockup/tema-v4.png`)
- Referensi Pinterest: `docs/referensi/index.html` (jangan di-commit, gambarnya milik orang lain)

Foto contoh dibuat dengan Gemini.

Perubahan:
- v2: nama "Bilik Jepret" dibuang, ditambah mode berdua (4, 6, atau 8 foto, kiri dan kanan).
- v3: 14 template baru dari riset Pinterest, dikelompokkan jadi koleksi; model tema diperluas (isian otomatis, lapisan hiasan, kolom terpisah).
- v4: tampilan diganti ke gaya aplikasi hangat (latar hangat, kartu putih, satu warna merah), dipilih lewat skill impeccable. Mesin hijau mint dibuang karena terasa buatan AI. Di strip berdua, benang merah jadi satu simpul yang mengikat dua nama (pilihan D di mockup/benang.html), diterapkan ke ke-14 template dan strip berdua di mockup (gambar tema-v4.png). Garis panjang di tengah foto dibuang karena kelihatan seperti retakan.

---

## 1. Nama

**Akai Ito** (赤い糸), diputuskan 6 Desember 2026.

- Artinya benang merah takdir: menurut legenda Jepang, dua orang yang berjodoh terhubung benang merah di jari kelingking, sejauh apa pun jaraknya.
- Keterangan di bawah nama (bukan bagian nama): "photobooth berdua, sejauh apa pun".
- Motif tampilan: di aplikasi, benang merah jadi garis tengah antara kolom kiri dan kanan di mode berdua (juga patokan menyambung pose di layar kamera), dan benang bersimpul yang menunjukkan foto ke berapa. Di strip hasil, benangnya cuma satu simpul kecil yang mengikat dua nama, dua kota, atau dua benda; foto dan celahnya tetap bersih. Warnanya sama dengan tombol merah (`#D63A2B`).
- Folder proyek `E:\Agent\akai-ito`, rencana repo publik `Kurageliya/akai-ito`, deploy ke Vercel di `https://akai-ito-booth.vercel.app` (`akai-ito.vercel.app` sudah dipakai aplikasi orang lain).

Nama yang sempat diusulkan: Bilik Jepret (ditolak), Sebingkai, Seframe, Kiri Kanan, Cekrek, LDR Shoot.

## 2. Buat siapa dan tugas utamanya

- **Pemakai:** kamu dan pasanganmu dulu; teman dan orang lain menyusul. Kebanyakan buka dari HP.
- **Tugas utama:** dapat satu strip foto (sendiri atau berdua) yang enak dipamerkan dalam waktu kurang dari satu menit per orang.

## 3. Alur sendiri

| Layar | Isi |
|---|---|
| 1. Beranda | Sapaan, saklar Berdua/Sendiri, pilih bentuk, template terakhir, tombol merah Mulai foto |
| 2. Kamera | Benang bersimpul (foto ke berapa), kamera dengan kotak terang (bagian yang masuk strip), hitung mundur, ide pose acak, kilat putih |
| 3. Hias | Pratinjau strip, ganti tema/filter/tulisan, ketuk satu foto untuk mengulang pose itu saja |
| 4. Hasil | Strip naik dari bawah layar, fotonya pelan-pelan muncul, lalu Simpan ke galeri, Kirim ke WhatsApp, Versi cetak 4R, Foto lagi |

Kalau kamera ditolak atau tidak ada: unggah foto dari galeri.

## 4. Mode berdua

### Bentuknya

Strip dua kolom. **Kolom kiri = orang pertama, kolom kanan = pasangannya.** Default-nya kiri cewek, kanan cowok, tapi bisa ditukar dengan satu tombol.

| Pilihan | Pose per orang | Ukuran | Catatan |
|---|---|---|---|
| 4 foto | 2 | 1200×1200 (kotak) | enak buat Instagram |
| 6 foto | 3 | 1200×1800 (4R) | |
| 8 foto | 4 | 1200×1800 (4R) | sama dengan dua strip ditempel; dicetak 4R lalu digunting tengah, masing-masing pegang satu strip |

### Dua cara foto

**Satu HP, gantian** (tidak butuh server)
1. Orang kiri foto semua posenya dulu.
2. Layar "Sekarang giliran Bima", HP dikasih ke pasangan.
3. Orang kanan foto. Foto pasangan di baris yang sama **nempel di kiri kamera**, jadi tangan, kepala, atau tatapan bisa disambung pas di garis tengah.

**Beda HP, lewat link** (buat yang lagi jauhan, butuh Firebase)
1. Satu orang bikin ruang, dapat kode, kirim link lewat WhatsApp.
2. Pasangan buka link, otomatis dapat kolom satunya.
3. Pilih cara jepret:
   - **Serentak:** hitung mundur jalan bareng di dua HP, pose di detik yang sama. Tiap habis jepret, foto pasangan langsung muncul di samping kamera.
   - **Gantian:** satu orang selesai duluan, pasangan nyusul kapan saja (misalnya malamnya).
4. Begitu kedua kolom penuh, dua-duanya masuk Hias dan melihat strip yang sama.

### Pose berpasangan

Ide pose di mode berdua selalu sepasang. Kiri dan kanan dapat instruksi yang dicerminkan supaya gerakannya ketemu di tengah:

| Pose | Kiri | Kanan |
|---|---|---|
| Setengah hati | setengah hati ke garis kanan | setengah hati ke garis kiri |
| Tos | telapak kanan ke garis tengah | telapak kiri ke garis tengah |
| Saling sandar | kepala miring ke kanan | kepala miring ke kiri |
| Saling tunjuk | tunjuk ke kanan | tunjuk ke kiri |
| Cium jarak jauh | monyong ke arah tengah | monyong ke arah tengah |
| Bisik-bisik | tangan di mulut, bisik ke kanan | tangan di telinga, dengar dari kiri |
| Lempar hati | lempar hati ke kanan | tangkap dari kiri |
| Satu kaget, satu cuek | kaget | sok cuek (diacak siapa dapat yang mana) |

Bisa dimatikan di Atur kalau mau pose bebas.

## 5. Fitur v1

- Kamera depan/belakang, cermin (default nyala, biar hasil sama dengan yang dilihat), hitung mundur 3/5/10 detik, jepret otomatis atau manual.
- Sendiri: 4 bentuk (Strip 4, Kotak 2×2, Strip 3, Polaroid).
- Berdua: 4/6/8 foto, satu HP gantian, foto pasangan di samping kamera, pose berpasangan, tukar kiri-kanan.
- Template dari koleksi di bagian 6 (rilis pertama: 13 template, lihat 6.3), 3 filter (asli, hitam putih, hangat), tulisan di kaki strip (default: tanggal, atau dua nama di mode berdua).
- Ulang satu pose tanpa mengulang semua.
- Simpan PNG resolusi cetak, Bagikan (Web Share di HP), versi cetak 4R.

Beda HP lewat link (ruang Firebase) ikut rilis pertama. Dikerjakan setelah bagian tanpa server jalan (lihat bagian 10).

## 6. Template

### 6.1 Riset

Sepuluh pencarian di Pinterest (photobooth frame template, LDR photobooth, couple photobooth frame, korean photobooth frame, photo strip aesthetic, y2k, vintage, LDR photo template, cute, newspaper). Lima puluh contoh terbaik disimpan di `docs/referensi/`, dikelompokkan jadi 12 gaya. Yang paling sering muncul di photobox Indonesia: tiket teater marun, koran, amplop pos udara, kamera instan, scrapbook marun.

Dari referensi juga ketahuan **sudah ada photobooth LDR online** (contoh: getangie.com). Di sana dua orang masuk satu kotak foto, hasilnya ada watermark, dan template-nya umum. Pembeda kita:
- frame yang memakai data LDR (kota, jarak, jam, hitungan hari);
- pose berpasangan yang nyambung di garis tengah;
- tanpa watermark;
- siap cetak 4R lalu digunting jadi dua strip;
- template lokal (koran, struk, wastra).

### 6.2 Koleksi

| Koleksi | Template | Catatan |
|---|---|---|
| **Jarak jauh** | Pos udara, Peta jarak, Bulan yang sama, Dua jam, Video call, Struk kangen, Koran | memakai isian kota, jarak, jam |
| **Vintage** | Tiket teater, Scrapbook marun, Renda dan pita, Klasik, Klise 35 mm, Kraft | |
| **Lucu dan pop** | Kamera instan, Awan, Jendela Y2K, Arcade, Gim jadul, Karcis | |
| **Lokal dan musiman** | Wastra, Tahun Baru, Lebaran, Agustusan, Wisuda | musiman muncul dekat tanggalnya |

Total 24 (14 baru, 7 lama, 3 musiman tambahan). Gambar 14 template baru ada di `docs/mockup/tema.html`.

### 6.3 Isi rilis pertama (13, dipilih 6 Desember 2026)

Kamu pilih "vintage, karcis, arcade, koran, dan lucu". Artinya koleksi Vintage dan Lucu dan pop diambil semua (Karcis dan Arcade sudah termasuk di Lucu dan pop), ditambah Koran:

- **Vintage:** Tiket teater, Scrapbook marun, Renda dan pita, Klasik, Klise 35 mm, Kraft
- **Lucu dan pop:** Kamera instan, Awan, Jendela Y2K, Arcade, Gim jadul, Karcis
- **Jarak jauh:** Koran

Sisanya (Pos udara, Peta jarak, Bulan yang sama, Dua jam, Video call, Struk kangen, Wastra, musiman) menyusul satu-satu; tiap template cukup satu file.

### 6.4 Isian otomatis

Teks di frame tidak diketik ulang tiap sesi:
- `{nama1}`, `{nama2}` dari layar "Siapa di mana" (diingat di HP).
- `{kota1}`, `{kota2}` dipilih dari daftar kota (kota-kota Indonesia plus kota besar luar negeri, dengan koordinat dan zona waktu), atau diisi dari lokasi HP kalau diizinkan.
- `{jarak}` dihitung dari koordinat dua kota (garis lurus, dibulatkan).
- `{jam1}`, `{jam2}`, `{zona1}`, `{zona2}` dari jam saat foto di zona waktu masing-masing kota.
- `{tanggal}` hari ini; `{hari}` = hari ke berapa sejak tanggal jadian (opsional, diisi di Atur).
- Teks bebas per template (judul koran, isi struk, catatan) punya isi bawaan yang bisa diedit di Hias.

### 6.5 Hiasan dan stiker

- Hiasan bentuk sederhana (garis amplop, perangko, cap pos, jam, pin peta, piringan hitam, segel lilin, pita, tiket, jendela Y2K, mesin arcade) digambar dengan kode (SVG/Canvas), seperti di mockup.
- Ilustrasi yang lebih rumit (boneka beruang, kue, bunga, karakter) dibuat dengan `/gemini` sebagai lembar stiker berlatar putih. Latarnya dibuang dengan alat kecil (Java) jadi PNG transparan, lalu dipakai sebagai lapisan. Satu gambar Gemini bisa berisi 6 sampai 9 stiker, jadi hemat kuota.
- Desain kita dibuat sendiri; referensi Pinterest hanya untuk gaya, tidak ada frame orang yang disalin atau dipakai.

## 7. Model data

Kuncinya tetap: **bentuk** mengatur *di mana* foto berada, **tema** (sekarang disebut template) mengatur *seperti apa*. Mode berdua cuma bentuk dua kolom, jadi semua template bisa dipakai berdua.

### Bentuk (`js/bentuk.js`)

```js
export const BENTUK = {
  // sendiri
  strip4:   { nama: 'Strip 4',   kanvas: [600, 1800],  kolom: 1, baris: 4, rasio: 4/3 },
  kotak:    { nama: 'Kotak 2×2', kanvas: [1200, 1800], kolom: 2, baris: 2, rasio: 3/4 },
  strip3:   { nama: 'Strip 3',   kanvas: [600, 1800],  kolom: 1, baris: 3, rasio: 1 },
  polaroid: { nama: 'Polaroid',  kanvas: [1200, 1440], kolom: 1, baris: 1, rasio: 1 },
  // berdua: kolom 0 = orang kiri, kolom 1 = orang kanan
  berdua4:  { nama: '4 foto', kanvas: [1200, 1200], kolom: 2, baris: 2, rasio: 4/3, berdua: true },
  berdua6:  { nama: '6 foto', kanvas: [1200, 1800], kolom: 2, baris: 3, rasio: 1,   berdua: true },
  berdua8:  { nama: '8 foto', kanvas: [1200, 1800], kolom: 2, baris: 4, rasio: 4/3, berdua: true, garisGunting: true },
};
// sendiri: jumlah pose = kolom × baris
// berdua:  jumlah pose per orang = baris
// renderer menghitung kotak foto dari kanvas + pinggir tema; sisa bawah jadi "kaki"
```

### Template (`js/template/<id>.js`, satu file per template)

Ukuran dan posisi ditulis dalam satuan kanvas 4R (1200 lebar); renderer menskalakan ke bentuk lain.

```js
export default {
  id: 'pos', nama: 'Pos udara', koleksi: 'jarak-jauh',
  cocok: ['berdua4', 'berdua6', 'berdua8', 'strip4'],   // bentuk yang didukung
  susunan: 'grid',          // 'grid' = satu lembar | 'kolom' = tiap orang punya kartu sendiri (tiket, arcade, Y2K)
  latar:   { warna: '#FBF8F1', pinggiran: 'garis-pos' },
  kepala:  { tinggi: 220 }, // ruang di atas foto
  kaki:    { tinggi: 130 }, // ruang di bawah foto
  foto:    { bingkai: { warna: '#fff', tebal: 12 }, filter: 'asli', bentuk: 'kotak' },  // bentuk: kotak | awan | bulat-sudut
  lapisan: [                // digambar urut, di atas atau di bawah foto
    { jenis: 'perangko', di: 'kepala', x: 1010, y: 40, warna: '#C8362F' },
    { jenis: 'cap-pos',  di: 'kepala', x: 800,  y: 50, teks: '{kota1}' },
    { jenis: 'teks', di: 'kepala', x: 60, y: 70, isi: 'Via Udara', huruf: 'Courier Prime', ukuran: 56, warna: '#2B4C8C' },
    { jenis: 'teks', di: 'kaki', x: 60, y: 40, isi: 'Dari  : {nama1}, {kota1}\nUntuk : {nama2}, {kota2}', huruf: 'Courier Prime', ukuran: 40 },
    { jenis: 'gambar', src: 'stiker/beruang.png', x: 40, y: 1650, lebar: 160 },   // stiker PNG (dari Gemini)
  ],
  teksBebas: { judul: 'Via Udara' },   // bisa diedit di layar Hias
};
```

`jenis` lapisan adalah daftar yang dikenal renderer: `teks`, `gambar`, `perangko`, `cap-pos`, `jam`, `pin-peta`, `rute`, `bulan`, `barcode`, `pita`, `segel`, `piringan`, `jendela`, `mesin-arcade`, `kamera`. Hiasan baru = satu fungsi gambar baru.

### Pose (`js/pose.js`)

```js
export const POSE_SENDIRI = ['Pura-pura kaget', 'Lirik kiri', 'Pose ngantuk', /* ... */];
export const POSE_BERDUA = [
  { id: 'hati', nama: 'Setengah hati',
    kiri:  'Bikin setengah hati dengan dua tangan, tempel ke garis kanan.',
    kanan: 'Bikin setengah hati dengan dua tangan, tempel ke garis kiri.' },
  // ...
];
```

### Sesi (di memori)

```js
{
  mode: 'sendiri' | 'berdua',
  bentuk: 'berdua8', tema: 'klise', filter: 'asli', judul: '',
  cara: 'satu-hp' | 'beda-hp',                 // berdua saja
  orang: [
    { nama: 'Ayu',  sisi: 'kiri',  foto: [ImageBitmap | null, ...] },
    { nama: 'Bima', sisi: 'kanan', foto: [...] },
  ],                                            // sendiri: satu orang
  pose: ['hati', 'tos', 'sandar', 'tunjuk'],    // satu per baris, diacak di awal
  benih: 3552596967,                            // pola acak template (Coretan); beda HP: dari kode ruang
  ruang: null | 'KX742',
}
```

### Atur (`localStorage`)

```js
{ hitung: 3, jedaAntarPose: 1.5, cermin: true, kamera: 'user', idePose: true,
  namaKiri: '', namaKanan: '' }    // nama berdua diingat buat sesi berikutnya
```

### Ruang beda HP (Firestore, rilis pertama)

```
ruang/{kode}                  { dibuat, bentuk, tema, cara: 'serentak'|'gantian', pose: [...],
                                orang: { kiri: {nama, siap}, kanan: {nama, siap} },
                                mulaiPada: timestamp | null }      // dipakai buat hitung mundur serentak
ruang/{kode}/foto/{sisi}-{baris}   { jpeg: Bytes (maks ~200 KB), diambil }
```

- Kode acak dan panjang di link, ruang tidak bisa dicari atau didaftar (rules: hanya `get` dengan kode yang pas).
- Ruang dan fotonya dihapus begitu strip jadi; yang tersisa hanya PNG di HP masing-masing.
- Hitung mundur serentak: pembuat ruang menulis `mulaiPada` = waktu server + 4 detik, kedua HP menghitung mundur ke waktu itu (selisih jam HP dikoreksi dengan waktu server).

### Alur layar

```
Sendiri:
DEPAN ─Mulai─▶ MINTA_KAMERA ─izin─▶ BILIK ×N ─▶ HIAS ─Cetak─▶ CETAK
                    └─ditolak─▶ UNGGAH ─────────▶ HIAS

Berdua, satu HP:
DEPAN ─Mulai─▶ SIAPA_DI_MANA ─▶ BILIK(kiri) ×N ─▶ GANTIAN ─▶ BILIK(kanan, foto kiri di samping) ×N ─▶ HIAS ─▶ CETAK

Berdua, beda HP:
DEPAN ─▶ SIAPA_DI_MANA ─▶ RUANG ─(pasangan masuk)─▶ BILIK serentak/gantian ─(dua kolom penuh)─▶ HIAS ─▶ CETAK
link dari WhatsApp ─▶ RUANG (langsung dapat kolom yang kosong)

Dari HIAS: ketuk satu foto ─▶ BILIK (satu pose itu, foto pasangan di samping) ─▶ HIAS
```

## 8. Teknologi dan struktur

- **HTML, CSS, JS modul biasa, tanpa build.**
- **Kamera:** `getUserMedia` dengan `<video playsinline muted>` (wajib buat iPhone). Butuh HTTPS atau localhost.
- **Satu renderer:** `renderStrip(ctx, bentuk, template, sesi)` di Canvas 2D. Pratinjau, file simpan, dan versi 4R pakai fungsi yang sama.
- **Filter dihitung per piksel** supaya hasil di iPhone dan Android sama.
- **Huruf** disimpan sendiri (woff2) dan ditunggu siap sebelum menggambar.
- **Simpan:** `canvas.toBlob` lalu unduh. **Bagikan:** `navigator.share({ files })`, kalau tidak didukung jatuh ke unduh.
- **Beda HP:** Firebase Firestore (paket gratis cukup), proyek Firebase baru khusus Akai Ito, foto dikompres JPEG sebelum dikirim.
- **Hosting:** Vercel (paket gratis, HTTPS). Repo GitHub disambungkan sekali di dasbor Vercel, setelah itu tiap push ke `main` otomatis deploy. Tidak ada langkah build; Vercel cukup menyajikan file statis.
- **Uji otomatis:** Edge headless dengan kamera palsu (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`), lalu uji di HP asli. Mode beda HP diuji dengan dua tab.

```
akai-ito/
  index.html
  css/   dasar.css   layar.css
  js/
    app.js        alur layar
    kamera.js     buka kamera, ambil satu bingkai
    bentuk.js     data bentuk (sendiri + berdua)
    template/     index.js + satu file per template
    kota.js       daftar kota: koordinat + zona waktu (buat jarak dan jam)
    pose.js       ide pose sendiri + berpasangan
    render.js     renderStrip + fungsi lapisan (perangko, cap pos, jam, pin, pita, ...)
    filter.js     hitam putih, hangat, 4 warna hijau
    simpan.js     PNG, bagikan, versi 4R
    ruang.js      ruang Firestore, sinkron hitung mundur (beda HP)
  aset/huruf/
  aset/stiker/   PNG transparan dari lembar stiker Gemini
  docs/
```

## 9. Arah tampilan

Dipilih 6 Desember 2026 lewat skill impeccable: **aplikasi hangat**. Tampilannya seperti aplikasi sehari-hari di HP supaya tidak ada yang menghalangi antara kalian berdua dan stripnya. Warna ramai hanya di foto dan strip. Catatan lengkapnya ada di `.impeccable/surfaces/` (kontrak arah) dan `DESIGN.md`.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| latar | `#F6EEE6` | tanah aplikasi, hangat |
| kartu | `#FFFFFF` | kartu, bar bawah |
| teks | `#2A2320` | tulisan, pilihan yang aktif (kotak gelap) |
| redup | `#6E625B` | keterangan |
| garis | `#EADFD5` | garis tipis, pinggir pilihan |
| tekan | `#EDE3D9` | latar saklar dan tombol mati |
| merah | `#D63A2B` | benang merah: hanya yang bisa ditekan (Mulai, jepret, Simpan) dan benangnya |
| gelap | `#1B1614` | layar kamera |

- **Huruf:** Nunito untuk semua teks aplikasi. VT323, Caveat, dan Bungee hanya di dalam strip.
- **Bentuk:** kartu putih sudut 22, pilihan sudut 14, saklar dan label bulat penuh. Tanpa bayangan di kartu; bayangan lembut hanya di strip foto (benda kertas).
- **Tombol:** satu tombol merah per layar untuk langkah berikutnya; tombol kedua bergaris. Tombol yang belum bisa dipakai jadi abu, bukan merah pudar.
- **Ciri khas:** benang merah: garis tengah antara kolom kiri dan kanan di aplikasi, benang bersimpul di layar kamera (satu simpul tiap foto selesai), dan satu simpul yang mengikat dua nama di tiap strip berdua.
- **Gerak:** hanya yang menjawab aksi: kilat putih saat jepret, tombol mengecil sedikit saat ditekan, strip naik sambil fotonya muncul di layar hasil (momen utama). Hormati `prefers-reduced-motion`.
- **Laptop:** kamera besar di kiri, kartu pilihan di kanan.
- Dihindari: tampilan mesin photobooth (enamel, tirai, neon), bayangan padat miring, label kecil di atas judul, glow, kaca, gradien ungu/biru.

## 10. Tahap kerja

**Fase 1 (tanpa server):**
1. Kerangka layar + token tampilan.
2. Kamera, hitung mundur, jepret, ulang satu pose, unggah dari galeri.
3. Renderer + bentuk sendiri + bentuk berdua + isian otomatis (kota, jarak, jam) + 13 template rilis pertama + filter.
4. Mode berdua satu HP: siapa di mana, gantian, foto pasangan di samping kamera, pose berpasangan.
5. Simpan, bagikan, versi 4R.
6. Animasi strip muncul di layar hasil.
7. Uji kamera palsu, lalu kamu coba di HP. Push ke GitHub dan sambungkan ke Vercel setelah kamu OK.

**Fase 1b (masih rilis pertama):** beda HP lewat link (ruang Firestore, serentak dan gantian). Butuh proyek Firebase dari kamu.

**Fase 2:** album di HP, stiker dan coretan, GIF/boomerang, PWA (bisa dipasang dan jalan tanpa internet), template sisanya, lembar stiker Gemini.

**Fase 3 (opsional):** video langsung pasangan saat serentak (WebRTC), mode acara (tablet, bingkai custom nama pengantin, unduh lewat QR).

Skill yang dipakai: `frontend-design` dan `impeccable` untuk arah tampilan (sudah), `animate` untuk strip muncul, `break-ui` untuk nama panjang dan kasus aneh, `karpathy-guidelines` waktu ngoding. Pengerjaan diserahkan ke agen `developer` (Opus).

## 11. Saran

1. **Kiri-kanan pakai nama, bukan cewek/cowok.** Labelnya "Kolom kiri" dan "Kolom kanan" dengan nama orangnya; default kiri cewek seperti maumu, tapi pasangan atau teman siapa pun tetap bisa pakai.
2. **8 foto = dua strip.** Dicetak 4R, digunting tengah, masing-masing pegang strip pasangannya. Ini yang paling "photobooth beneran".
3. **Foto pasangan di samping kamera** waktu giliran kedua. Tanpa ini pose berpasangan susah nyambung.
4. **Beda HP dibuat serentak dan gantian.** Serentak seru kalau lagi video call; gantian buat yang beda jadwal.
5. **Ganti Merdeka dengan Tahun Baru 2027 untuk rilis pertama**, karena rilisnya Desember.
6. **Tanpa server di fase 1.** Mode satu HP dan semua tema jalan tanpa server; Firebase baru masuk untuk beda HP.
7. **Ilustrasi stiker** (fase 2) bisa dibuat pakai `/gemini`, seperti foto contoh mockup ini.
8. **Kalau kalian sering jauhan, mode beda HP sebaiknya masuk rilis pertama.** Pasangan yang jauhan jarang ada di satu tempat, jadi mode satu HP saja belum cukup. Ada dua cara:
   - **Ruang Firebase (disarankan):** kirim link, foto serentak atau gantian, hasil langsung muncul di dua HP.
   - **Tanpa server:** orang pertama foto kolomnya, aplikasi bikin file "setengah strip" yang dikirim lewat WhatsApp, pasangan membukanya di aplikasi lalu foto kolom satunya. Gratis dan tanpa server, tapi lebih ribet dan tidak bisa serentak.
9. **Template jarak jauh jadi jualan utama.** Situs photobooth LDR yang sudah ada memakai frame umum; frame yang otomatis berisi kota, jarak, dan jam kalian belum ada.

## 12. Keputusan (6 Desember 2026)

1. **Beda HP:** ikut rilis pertama lewat ruang Firebase.
2. **Template rilis pertama:** 13 template, koleksi Vintage dan Lucu dan pop ditambah Koran (lihat 6.3).
3. **Deploy:** Vercel, dari repo publik `Kurageliya/akai-ito` (repo dibuat setelah dicek tidak ada rahasia di dalamnya).

Pembangunan mulai 6 Desember 2026, dikerjakan agen `developer` bertahap: tahap A (aplikasi tanpa server dengan 4 template pertama), tahap B (9 template sisanya + animasi hasil), tahap C (ruang Firebase), tahap D (repo + Vercel).
