# Asal gambar efek wajah (AR)

Gambar di folder ini dibuat dengan Gemini di akun pengguna, dari prompt yang ditulis untuk proyek ini: satu lembar
berlatar hijau polos (#00FF00), lalu tiap benda dipotong dengan kunci layar hijau (green-screen key) jadi PNG beralfa.
WebP-nya dibuat dari PNG potongan itu di Edge lewat `canvas.toBlob('image/webp', 0.9)`, ukuran asli (tidak
diperkecil); profil warna sRGB yang ditambahkan Edge dibuang (warnanya sama).

Kalau satu gambar gagal dimuat, efeknya tetap jalan dengan gambar cadangan buatan kode di kotak yang sama: vektor
sederhana untuk anjing, totol, dan kacamata, pita bulu mata yang digambar sendiri untuk bulu mata. Letak, ukuran, dan
titik pasang tiap gambar ada di tabel di berkas JS-nya (`POTONGAN_ANJING` di js/wajah/anjing.js, `POTONGAN_TOTOL` di
totol.js, `BINGKAI` di kacamata.js, `PITA_BULU` di bulu.js); kalau gambar diganti, sesuaikan ukuran dan titik di sana.

Prompt dan PNG potongannya ada di laptop pembuat, `%USERPROFILE%\Downloads\gemini\elemen\ar\` (`prompt-anjing.txt`
dengan potongan di `out-anjing\`, `prompt-kacamata-totol.txt` dengan potongan di `out-kacamata-totol\`,
`prompt-bulu-mata.txt` dengan potongan di `out-bulu-mata\`).

## anjing

Berkas: telinga-kiri (603×640, ada pita benang merah, dipasang di kiri layar), telinga-kanan (603×640, cermin tanpa
pita), hidung (378×279), lidah (337×398).

```text
Create a sticker sheet for a cute puppy face filter: 4 separate items arranged in a 2x2 grid on a perfectly flat, solid pure green background (#00FF00). Leave wide empty green space around every item; nothing touches another item or the image edge.

Style: soft hand-painted cartoon with gentle shading, fluffy but clean edges, warm and cute. Fully opaque items, no drop shadow on the background, no outline glow, no text, no watermark, no face, no head, no body.

Top left: a puppy's LEFT floppy ear seen from the front, caramel-brown fluffy fur with a soft cream edge and a pale pink inner ear, the top of the ear cut straight where it would attach to the head, with a tiny red thread tied into a small bow near the top.
Top right: the matching RIGHT floppy ear, a mirror image of the left one, without the bow.
Bottom left: a small glossy dark-brown puppy nose seen from the front, its top edge gently heart-shaped, with a soft white highlight.
Bottom right: a small pink puppy tongue hanging straight down, rounded tip, a soft crease down the middle, seen from the front.

Each item upright and centered in its own quarter of the image.
```

## kacamata dan totol

Satu lembar 3×2 untuk kedua efek. Kacamata: hitam (747×302, bingkai hitam cat-eye), emas (754×314, bingkai bundar
rose-gold), hati (734×310, bingkai hati merah muda); lubang lensanya kosong (tembus pandang), dan garis tepi putih ala
stiker yang ikut tergambar di sekeliling bingkai sudah dihapus. Totol: telinga-kiri (540×743, ada pita benang merah,
dipasang di kiri layar), telinga-kanan (541×725, tanpa pita), moncong (610×416, hidung hitam di atas); garis tepi putih
stiker pada telinga dan moncong dibiarkan.

```text
Create a sticker sheet for cute face filters: 6 separate items in a grid of 3 columns and 2 rows on a perfectly flat, solid pure green background (#00FF00). Leave wide empty green space around every item; nothing touches another item or the image edge.

Style: soft hand-painted, slightly realistic, gentle shading, clean edges. No drop shadow on the background, no glow, no text, no watermark, no face, no person.

Top row, left to right:
1. Oversized glasses frame seen straight from the front: thick glossy black frame, softly rounded rectangular lens openings with slightly lifted outer corners (a gentle cat-eye). NO lens glass at all: the openings are empty and show the green background. No temple arms.
2. Round glasses frame seen straight from the front: thin rose-gold metal frame with a small bridge. NO lens glass: empty openings showing the green background. No temple arms.
3. Heart-shaped glasses frame seen straight from the front: glossy soft-pink frame. NO lens glass: empty openings showing the green background. No temple arms.

Bottom row, left to right:
4. A dalmatian puppy's LEFT floppy ear seen from the front: fluffy white fur with a few black spots, a soft pink inner ear, the top edge cut straight where it would attach to the head, and a tiny red thread tied into a small bow near the top.
5. A dalmatian puppy muzzle seen from the front: a white fluffy snout piece with two soft rounded cheeks and a few tiny black spots, with a glossy black nose on top that has a white highlight.
6. The matching RIGHT dalmatian ear, a mirror image of the left one, without the bow.

Each item upright and centered in its own cell.
```

## bulu-mata

Berkas: natural (900×392, helai halus terpisah), tebal (900×401, lebih rapat dan bergerombol). Pita bulu mata atas
dilihat dari depan: lengkung ∩ dengan helai ke atas, ujung luar (helai panjang) di kiri gambar, pas untuk mata di kiri
layar; mata kanan memakai cerminannya. Kedua pita diputar 180° dari hasil potongan Gemini supaya helainya menghadap ke
atas.

```text
Create an image of 2 false eyelash strips, one above the other, on a perfectly flat, solid pure green background (#00FF00). Leave lots of empty green space around each strip; nothing touches the image edge.

Style: realistic photo, sharp fine hairs, pure black lashes. No skin, no eye, no eyelid, no visible glue band, no shadow, no text, no watermark.

Both strips are upper eyelashes seen straight from the front, as if worn on an eye. The base of each strip is a smooth, gentle arc like an upper eyelid. The inner end (near the nose) is on the RIGHT side of the image and the outer end is on the LEFT side. The lashes curl upward, short at the inner end and getting longer toward the outer end.

Top strip: natural and fluttery, fine wispy separated hairs.
Bottom strip: fuller and more voluminous, denser and a little longer, with soft clumps and a slight lift at the outer end, still soft and pretty rather than dramatic.

Each strip about 70% of the image width, centered in its half of the image.
```
