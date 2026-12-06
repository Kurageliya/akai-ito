# Asal gambar elemen

Gambar elemen di folder ini dibuat pengguna dengan Gemini web (gemini.google.com): satu lembar berisi beberapa benda
per set, lalu tiap benda dipotong dari lembar berlatar hijau polos dengan Elemen.java (Gim: latar magenta,
Piksel.java). PNG hasil potongan menyimpan prompt di dalam berkasnya (impeccable embed-prompt). WebP tidak bisa
menyimpannya, jadi asal tiap gambar WebP dicatat di sini. PNG aslinya ada di riwayat git sampai commit b3c563f.

Cara WebP dibuat dari PNG asli:

- `<id>/<nama>.webp`: diperkecil ke ukuran terbesar yang pernah digambar di keluaran penuh (PNG dan 4R, semua
  bentuk; tidak pernah diperbesar), lalu dikodekan WebP beralfa lewat `canvas.toBlob('image/webp', q)` di Edge:
  q 0,85 untuk set foto (marun, klasik, klise, kraft, renda, teater, koran, arcade), q 0,95 untuk set gambar datar dan
  coretan (coretan, kamera, awan, karcis, y2k). Profil warna sRGB yang ditambahkan Edge dibuang (warnanya sama).
- `<id>/kecil/<nama>.webp`: dengan cara yang sama, 0,2 dari ukuran itu (SKALA_KECIL di js/elemen.js), untuk gambar
  kecil (pilihan template, baki Hias).
- `isi.json`: ukuran asli dan titik isi tiap gambar, diukur dari PNG asli, supaya letak elemen tidak berubah karena
  gambar diperkecil atau dikompresi. Kalau gambar diganti, ukur ulang entrinya (atau hapus).

Yang tetap PNG atau JPG, promptnya masih tertanam di berkasnya: `gim/*.png` (seni piksel) dan `marun/kain.jpg`.

Benda di lembar yang tidak digambar template mana pun tidak disimpan di sini: bohlam, slot, dan sudut (klasik),
selotip (kraft), renda (renda), hati (y2k). Potongannya (PNG dengan prompt tertanam) ada di
`...\elemen\ronde2\out\<id>\`, dan di riwayat git sampai commit 7f3a966.

Berkas prompt dan lembar aslinya ada di laptop pembuat, `%USERPROFILE%\Downloads\gemini\elemen\` (ronde pertama:
`web-kolase.txt`, `web-doodle.txt`, `web-kain.txt`) dan `...\elemen\ronde2\` (`web-<id>.txt`, lembar `<id>.jpg`).
Prompt di bawah sama persis dengan berkas itu dan dengan yang tertanam di PNG aslinya.

## arcade

Berkas: boneka, capit, koin, tiket, tombol, tuas (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-arcade.txt`, lembar `ronde2\arcade.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate objects for a arcade game photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: red, black, gold, chrome, pink, yellow, blue.

Row 1, left to right:
1. a metal claw-machine claw hanging from a short cable that runs straight up, gripping a small pink plush heart
2. three shiny gold arcade tokens (blank, with only a small stamped star), scattered
3. an arcade joystick with a red ball top and a black shaft on a small black base

Row 2, left to right:
4. two round arcade push buttons, one yellow and one blue, seen from slightly above
5. a long folded strip of orange prize tickets, blank, no text
6. a small cream plush bunny toy sitting
```

## awan

Berkas: awan-pelangi, balon-udara, balon, bulan, kelinci, kilau (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-awan.txt`, lembar `ronde2\awan.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate doodle illustrations for a pastel Korean photobox photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: soft pastel crayon and colored-pencil doodle with gentle wobbly dark-navy outlines, pastel fills ONLY baby blue, white, butter yellow, baby pink, peach and lilac, like a Korean photobox frame.

Row 1, left to right:
1. a white bunny peeking up from below: its head with long ears and its two front paws resting on a straight horizontal ledge line at the bottom, rosy cheeks, simple smile
2. a big fluffy white cloud with a small pastel rainbow (pink, peach, yellow, blue and lilac bands) arching out of it
3. a sleeping butter-yellow crescent moon with closed eyes, with two tiny stars

Row 2, left to right:
4. a pastel hot-air balloon with pink and lilac stripes and a small basket
5. three pastel balloons (pink, yellow, blue) with curly strings tied together
6. a cluster of twinkle sparkles and tiny hearts
```

## coretan

Berkas: anak, awan, matahari, pohon, tangan-hati (`.webp` dan `kecil/*.webp`), dan versi kapurnya `<nama>-kapur`.
Prompt: `web-doodle.txt`, lembar `doodle.jpg`. Dipotong dari lembar hijau dengan Elemen.java; versi kapur dibuat dari potongan yang sama dengan `Elemen.java --kapur` (terang-gelap dibalik, diberi bintik kapur).

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate hand-drawn doodle illustrations for a Korean photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the drawings; drawings never touch each other or the image edge. No shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand stripes.

Style: bold hand-drawn marker doodle, thick black ink outlines with slightly wobbly lines, flat fills using ONLY cobalt blue (#2747C9), bright orange (#F2792B) and white, playful and graphic like Korean photo-booth frame illustrations. Do not use any green inside the drawings.

Row 1, left to right:
1. a pair of legs seen from the knees down, wearing baggy blue jeans and chunky white sneakers, dangling down side by side, as if someone is sitting on a ledge above (cut straight at the knees at the top)
2. a hand with a striped orange sleeve cuff making a Korean finger heart (thumb and index finger crossed), pointing to the right
3. a tilted doodle palm tree with a curvy trunk and big leaves

Row 2, left to right:
4. a round sun with a simple smiley face and short rays
5. two cute doodle kids peeking up from below, shown from the chest up side by side: a girl wearing a hijab and round glasses, and a boy wearing a bucket hat, both smiling (simple cartoon faces, not realistic)
6. an empty cloud-shaped speech bubble with a white inside and a bold black outline
```

## gim

Berkas: awan.png, hati.png, kucing.png, peti.png, pohon.png, rumah.png (PNG, satu ukuran).
Prompt: `ronde2\web-gim.txt`, lembar `ronde2\gim.jpg`. Dipotong dari lembar magenta dengan Piksel.java (dipaskan ke kisi piksel, dikunci ke empat hijau).

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate pixel-art sprites for a retro handheld-game photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure magenta color (#FF00FF) everywhere. Wide magenta space between the sprites; sprites never touch each other or the image edge. No shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos. Do not use any magenta, pink or purple inside the sprites.

Style: pixel art in a strict 4-shade green palette like an old handheld game screen: darkest #0F380F, dark #306230, light #8BAC0F and lightest #9BBC0F. Big chunky square pixels clearly visible, crisp hard edges, no anti-aliasing, no gradients. Original simple sprites, not from any existing game.

Row 1, left to right:
1. a round leafy tree with a short trunk
2. a small house with a pitched roof, a door and one window
3. a heart

Row 2, left to right:
4. a fluffy cloud
5. a closed treasure chest
6. a cat sitting, seen from the side, tail up
```

## kamera

Berkas: bintang, ceri, hati, kamera, pita, susu (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-kamera.txt`, lembar `ronde2\kamera.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate illustrations for a cute instant-camera photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: cute hand-drawn illustration like Korean deco stickers: thick dark-brown outlines, flat fills with only a little soft shading, colors ONLY cream, cherry red, baby pink and butter yellow (plus black for the camera lens).

Row 1, left to right:
1. a big cute cream-colored instant camera seen straight from the front: a large round black lens in the middle, a red shutter button, a small flash window, a pink ribbon bow on its top left corner, and a wide empty slot along its bottom edge where a photo comes out
2. a puffy glossy red heart
3. a pair of red cherries on brown stems with a tiny pink bow instead of a leaf

Row 2, left to right:
4. three butter-yellow sparkle stars of different sizes
5. a strawberry milk carton, pink and white, with a striped straw, no text
6. a pink ribbon bow
```

## karcis

Berkas: balon, bianglala, gulali, gulungan-karcis, kuda, tenda (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-karcis.txt`, lembar `ronde2\karcis.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate illustrations for a retro carnival ticket photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: retro carnival poster illustration, flat screen-print look with a light paper grain, colors ONLY coral salmon (#EE8F72), cream, mustard yellow, navy blue and dark brown.

Row 1, left to right:
1. a ferris wheel with little gondolas, front view
2. a roll of carnival tickets with a strip of three blank tickets unrolling (no text, no numbers)
3. pink cotton candy on a paper cone

Row 2, left to right:
4. a carousel horse on a striped pole, side view
5. the top of a striped coral-and-cream circus tent with a small pennant flag
6. a bunch of four balloons with strings
```

## klasik

Berkas: cap, kamera, koin, tinta, tirai (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-klasik.txt`, lembar `ronde2\klasik.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 8 separate objects for a classic black-and-white photo booth photo-booth frame, arranged in a neat grid of 4 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: black, chrome, cream, brass, with warm orange accents.

Row 1, left to right:
1. a vintage black-and-chrome press camera with a big round silver flash reflector on its side, front three-quarter view, no logo
2. a single vintage flashbulb made of frosted milky-white glass (not clear) with a silver metal base
3. three brass photo-booth tokens (blank coins with only a small star stamped on them), slightly overlapping
4. a vintage rubber date stamp with a round wooden handle, standing upright

Row 2, left to right:
5. a round tin ink pad, open, with bright orange ink
6. a gathered panel of heavy black velvet curtain hanging straight down from a short brass rod, with a gold rope tieback, front view
7. four black paper photo corners (small triangles), scattered
8. a chrome coin-slot faceplate with one coin slot and a small coin-return lever, front view, no text
```

## klise

Berkas: bingkai-slide, kaleng, kamera, kotak, negatif, rol (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-klise.txt`, lembar `ronde2\klise.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate objects for a 35 mm film photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: black, chrome, warm orange-brown film, cream, mustard.

Row 1, left to right:
1. a metal 35 mm film canister, black and chrome with a plain cream label (no text), lying on its side, with a short tongue of brown film leader coming out
2. a silver metal film reel with round cut-out holes and a little brown film wound on it
3. a loose curled coil of developed orange-brown 35 mm film negatives with sprocket holes; the frames show only blurry shapes

Row 2, left to right:
4. a vintage 35 mm rangefinder camera, black and silver, front view, no logo and no text
5. two white plastic slide mounts with empty windows, slightly overlapping
6. a small cardboard film box in plain mustard yellow and orange color blocks, no text
```

## koran

Berkas: kacamata, kopi, lingkaran, pena, pesawat, surat (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-koran.txt`, lembar `ronde2\koran.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate objects for a old newspaper front page photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: newsprint cream, black, gray, brown, one red.

Row 1, left to right:
1. a white ceramic cup of black coffee on a matching saucer, seen from directly above
2. a pair of round tortoiseshell reading glasses, folded
3. a black-and-gold fountain pen with the cap off, diagonal

Row 2, left to right:
4. a paper airplane folded from an old newspaper page, the print blurred and illegible
5. a loose hand-drawn oval loop in thick red marker ink, as if circling a headline (just the red stroke, empty inside)
6. a small bundle of three old cream envelopes tied with twine, no writing
```

## kraft

Berkas: bunga, daun, gunting, klip, label, pensil, tali-jepit (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-kraft.txt`, lembar `ronde2\kraft.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 8 separate objects for a handmade kraft-paper scrapbook photo-booth frame, arranged in a neat grid of 4 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: kraft brown, mustard yellow, cream, rust, black.

Row 1, left to right:
1. a long piece of natural jute twine stretched horizontally across almost the full cell width, with two wooden clothespins clipped on it
2. a roll of mustard-yellow washi tape with a short torn strip coming off
3. a pair of vintage scissors with black handles, slightly open
4. a sharpened yellow pencil, diagonal

Row 2, left to right:
5. a pressed dried flower sprig: small cream and rust-orange wildflowers on dried brown stems (no green at all)
6. a blank kraft-paper gift tag with a loop of twine
7. three dried autumn leaves (brown, rust and ochre, no green), slightly overlapping
8. two brass paper clips
```

## marun

Berkas: amplop, film, kamera, kertas, koran, mawar, piringan, renda (`.webp` dan `kecil/*.webp`).
Prompt: `web-kolase.txt`, lembar `kolase.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 8 separate realistic photographic cutout objects for a vintage scrapbook photo-booth frame, arranged in a neat grid of 4 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. Top-down flat-lay view, soft even studio lighting, NO cast shadows, no ground, no grid lines, no logos, no brand names, no readable text anywhere. Do not use any green inside the objects. Warm vintage colors: cream, maroon, deep red, black, tan.

Row 1, left to right:
1. a vintage instant camera in cream and black, front three-quarter view, no logo and no text
2. a black vinyl record with a plain deep-red center label (no text)
3. a crumpled sheet of cream paper with torn edges, slightly wrinkled
4. an old cream envelope with two postage stamps (blank pictures, no text) and a red wax seal

Row 2, left to right:
5. a single dried deep-red rose with a short stem and two leaves
6. a torn scrap of an old newspaper page, the print blurred and illegible
7. a round white lace doily
8. a short strip of brown 35 mm film negative, slightly curled, with sprocket holes
```

Ubin latar `kain.jpg` (JPG, tidak diubah): prompt `web-kain.txt`, gambar `kain-asli.jpg`, diperkecil ke 1024 dan sambungannya dihaluskan dengan Kain.java.
Versi kecilnya `kecil/kain.webp` (96 px: 0,2 dari ubin 480 yang digambar di keluaran penuh) dibuat dari `kain.jpg`:
ubin 3×3 diperkecil lalu diambil tengahnya supaya tetap tanpa sambungan, WebP q 0,85 (lebih kecil dari JPEG), profil
warna dibuang.

```text
Create ONE square image (aspect ratio 1:1, as high resolution as possible): a seamless, tileable, top-down texture of deep maroon linen fabric (base color around #5E1A1F), fine natural weave, very subtle variation, even soft lighting, no folds, no shadows, no vignette, no objects, no text. The left and right edges and the top and bottom edges must match so it tiles without visible seams.
```

## renda

Berkas: buket, cangkir, ceri, liontin, mutiara, parfum, pita (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-renda.txt`, lembar `ronde2\renda.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 8 separate objects for a romantic lace-and-ribbon (coquette) scrapbook photo-booth frame, arranged in a neat grid of 4 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: baby pink, cream, white, gold, cherry red, chocolate brown.

Row 1, left to right:
1. a big pink satin ribbon bow with two long wavy tails
2. a strand of creamy pearls curving in a loose S shape
3. a vintage porcelain teacup on its saucer, white with small pink roses and a gold rim, front three-quarter view
4. a small gold heart-shaped locket on a thin gold chain, closed, no engraving

Row 2, left to right:
5. a small bouquet of pale pink and white roses wrapped in cream paper and tied with a pink ribbon (no leaves or stems visible)
6. a pair of glossy red cherries joined by brown stems, no leaves
7. a long straight horizontal strip of white lace trim
8. a vintage perfume bottle of opaque frosted pink glass (not clear) with a pink tasselled atomizer bulb, no label
```

## teater

Berkas: lampu, mawar, popcorn, teropong, tirai, topeng (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-teater.txt`, lembar `ronde2\teater.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 6 separate objects for a vintage theater ticket photo-booth frame, arranged in a neat grid of 3 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: realistic photographic cutout objects, soft even studio lighting, sharp focus, NO cast shadows. Colors: deep maroon red, gold, cream, black.

Row 1, left to right:
1. a wide red velvet theater curtain valance with gold fringe and two side drapes tied back with gold rope, front view, like the top of a stage opening (the middle is empty green)
2. vintage opera glasses in gold metal and mother-of-pearl with a short handle
3. a red-and-white striped paper popcorn box overflowing with popcorn, no text

Row 2, left to right:
4. a single deep-red rose on a dark burgundy stem, no leaves
5. two gold theater masks, one smiling and one sad, overlapping
6. a vintage black stage spotlight on a small stand, turned slightly toward the viewer
```

## y2k

Berkas: amplop, cd, jam-pasir, kilau, kupu, kursor, ponsel (`.webp` dan `kecil/*.webp`).
Prompt: `ronde2\web-y2k.txt`, lembar `ronde2\y2k.jpg`. Dipotong dari lembar hijau dengan Elemen.java.

```text
Create ONE landscape image (aspect ratio 3:2, as high resolution as possible): a sheet of 8 separate pixel-art icons for a early-2000s computer desktop (Y2K) photo-booth frame, arranged in a neat grid of 4 columns and 2 rows, each centered in its cell and filling about 75% of the cell. Background: one solid flat pure green color (#00FF00) everywhere, like a green screen. Wide green space between the objects; objects never touch each other or the image edge. No cast shadows, no ground, no grid lines, no frames, no text, no letters, no numbers, no logos, no brand names. Do not use any green inside the objects.

Style: early-2000s desktop pixel-art icons drawn large, with big chunky square pixels clearly visible, crisp hard edges, no anti-aliasing, black pixel outlines, colors ONLY hot pink, baby pink, lilac, baby blue, white and silver gray.

Row 1, left to right:
1. a big white mouse-pointer arrow with a black outline, tilted
2. an hourglass with pink sand
3. a silver flip phone, open, with a pink heart on its small screen
4. a butterfly with pink and baby-blue wings

Row 2, left to right:
5. a closed white envelope with a pink heart seal
6. a four-point sparkle star in white and lilac
7. a CD disc with a pink, lilac and blue shimmer
8. a pink heart with a white shine
```
