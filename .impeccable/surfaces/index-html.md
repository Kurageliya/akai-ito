---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["docs/mockup/komik.html"]
---

# Surface: Akai Ito app (all screens)

Mode: Operate. Phone-first web app screens: Beranda (hub, no bottom bar), Kenalan (names), Ruang/Masuk (two-phone room), Kamera, Serah HP (gantian), Unggah, Hias, Hasil, Tema picker, Album, Atur.
Audience and job: the user and their partner (the illustration is their own likeness, by their choice); pick 4/6/8, take turns or shoot on two phones, end with one strip worth sending.
Constraints: Indonesian copy; standard web controls; strip templates (js/template/*) and the knot on strips stay as they are; Beda HP logic from stage C stays; no photo may be lost by a stray tap or the back gesture.
Approved composition: docs/mockup/komik.html (render docs/mockup/komik.png). Colour comparison: docs/mockup/warna.html (user chose cream for Ayu, pink for Bima, Jua for display).
Unresolved: Gemini quota ran out before a cleaner thread pass on the illustration; the art may be swapped later as one file.

## Direction contract

THESIS: The app is a coloured manhwa page about the two of you: your chibi selves stand back to back, each person owns a panel and its colour, and the red thread crosses the gutter between your panels. It refuses the warm-card consumer kit (white cards on cream, a four-tab bottom bar) and the black-and-white manga costume.

OWN-WORLD: White page. Panels with 2.5px warm-brown outlines #5A2A27, radius 6, slanted gutters. Left person (Ayu) bright cream #FBEFD5, right person (Bima) pink #F8D3CF; selection is pink fill plus brown outline, never black. Text #3A2422, muted #7D5E58, hairline #EAD9D5. One red #D63A2B (shade #B92F22) only for the primary button (the shutter is the camera screen's primary button) and the thread. Jua for headings, names, numbers and buttons; Gothic A1 for body. Speech bubbles with brown outline carry each screen's one question. Camera screen is white, so the screen lights the face.

STORY: Open the app and see the two of you drawn and tied by the thread with your names on tags. Pick 4, 6 or 8 and how to shoot, press the one red button. Shoot with the partner's frame in the left panel and the live camera in the right, one knot tied per shot, hand the phone over, decorate, and get a strip titled with both names to save or send. Back, Berhenti and Ulang never drop photos without asking.

FIRST VIEWPORT: Beranda. Top bar: wordmark Akai Ito with a small knot, Atur icon right; no bottom bar. Hero 358x360: two slanted panels (cream left, pink right) with the chibi illustration breaking the top frame, name tags top-left (left person) and bottom-right (right person). Speech bubble "Hari ini foto berapa?", segmented 4/6/8, "Fotonya gimana?" Satu HP / Beda HP, theme row with Ganti, red "Mulai foto" pinned at the bottom. Signature move: the red thread crossing the slanted gutter between the two people's panels, on Beranda (art), Kenalan, the camera seam (knot where the hands meet), Serah HP (thread dangling into the empty column), Ruang (thread connects when the partner joins) and Hasil (knot ties as the strip lands); shot progress is a row of knots.

FORM: Komik shoujo, the pick card of direction round 3 (assigned was Surat pos udara), steered by the user to coloured manhwa chibi with their own likeness, back-to-back pose, cream for Ayu, pink for Bima, Jua. seed:162f5cfda037007d

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
