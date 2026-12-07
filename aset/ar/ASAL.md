# Asal gambar efek wajah (AR)

Gambar di folder ini dibuat dengan Gemini di akun pengguna, dari prompt yang ditulis untuk proyek ini: satu lembar
stiker 2×2 berlatar hijau polos (#00FF00), lalu tiap benda dipotong dengan kunci layar hijau (green-screen key) jadi
PNG beralfa. WebP-nya dibuat dari PNG potongan itu di Edge lewat `canvas.toBlob('image/webp', 0.9)`, ukuran asli
(tidak diperkecil); profil warna sRGB yang ditambahkan Edge dibuang (warnanya sama).

Kalau satu gambar gagal dimuat, js/wajah/anjing.js menggambar pengganti vektor sederhana di kotak yang sama. Letak,
ukuran, dan titik pasang tiap gambar ada di tabel `POTONGAN_ANJING` di berkas itu; kalau gambar diganti, sesuaikan
`w`, `h`, dan `titik` di sana.

Prompt dan PNG potongannya ada di laptop pembuat, `%USERPROFILE%\Downloads\gemini\elemen\ar\` (`prompt-anjing.txt`,
potongan di `out-anjing\`).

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
