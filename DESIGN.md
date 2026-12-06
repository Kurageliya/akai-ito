---
name: Akai Ito
description: A couples' photobooth in the browser, drawn as a coloured manhwa page where each person owns a panel and one red thread crosses the gutter between them.
colors:
  merah: "#D63A2B"
  merah-tua: "#B92F22"
  kiri: "#FBEFD5"
  kanan: "#F8D3CF"
  pilih: "#F8D3CF"
  kertas: "#FFFFFF"
  garis: "#5A2A27"
  teks: "#3A2422"
  redup: "#7D5E58"
  tipis: "#EAD9D5"
typography:
  display:
    fontFamily: "Jua, 'Gothic A1', system-ui, sans-serif"
    fontSize: "120px"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "\"tnum\""
  code:
    fontFamily: "Jua, 'Gothic A1', system-ui, sans-serif"
    fontSize: "46px"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.06em"
    fontFeature: "\"tnum\""
  code-field:
    fontFamily: "Jua, 'Gothic A1', system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.06em"
  headline:
    fontFamily: "Jua, 'Gothic A1', system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "Jua, 'Gothic A1', system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.15
  title-sm:
    fontFamily: "Jua, 'Gothic A1', system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "'Gothic A1', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  body-strong:
    fontFamily: "'Gothic A1', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.2
  link:
    fontFamily: "'Gothic A1', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1.2
  caption:
    fontFamily: "'Gothic A1', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "'Gothic A1', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    lineHeight: 1.3
rounded:
  paper: "1px"
  inner: "3px"
  panel: "6px"
  field: "10px"
  choice: "12px"
  button: "16px"
  pill: "999px"
  circle: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  panel: "14px"
  page: "16px"
components:
  button-primary:
    backgroundColor: "{colors.merah}"
    textColor: "{colors.kertas}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    padding: "8px 16px"
    height: "58px"
  button-primary-active:
    backgroundColor: "{colors.merah-tua}"
  button-primary-disabled:
    backgroundColor: "{colors.tipis}"
    textColor: "{colors.redup}"
  button-white:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.garis}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    padding: "8px 16px"
    height: "58px"
  button-white-active:
    backgroundColor: "{colors.pilih}"
  button-white-medium:
    typography: "{typography.title-sm}"
    height: "50px"
  link:
    textColor: "{colors.garis}"
    typography: "{typography.link}"
    height: "44px"
  chip-stop:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.garis}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  choice:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.teks}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.choice}"
    padding: "6px 8px"
    height: "44px"
  choice-selected:
    backgroundColor: "{colors.pilih}"
  choice-number:
    textColor: "{colors.garis}"
    typography: "{typography.title}"
  choice-left-selected:
    backgroundColor: "{colors.kiri}"
  choice-right-selected:
    backgroundColor: "{colors.kanan}"
  field:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.teks}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "9px 12px"
    height: "46px"
  field-name:
    textColor: "{colors.garis}"
    typography: "{typography.title-sm}"
  field-code:
    textColor: "{colors.garis}"
    typography: "{typography.code-field}"
    height: "62px"
  chip:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.garis}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  chip-left:
    backgroundColor: "{colors.kiri}"
  chip-right:
    backgroundColor: "{colors.kanan}"
  panel:
    backgroundColor: "{colors.kertas}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
  panel-left:
    backgroundColor: "{colors.kiri}"
  panel-right:
    backgroundColor: "{colors.kanan}"
  name-tag:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.garis}"
    typography: "{typography.title-sm}"
    rounded: "{rounded.panel}"
    padding: "3px 8px 4px"
  speech-bubble:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.garis}"
    typography: "{typography.title-sm}"
    padding: "10px 22px 11px"
  shutter:
    backgroundColor: "{colors.kertas}"
    rounded: "{rounded.circle}"
    size: "80px"
  shutter-disc:
    backgroundColor: "{colors.merah}"
    rounded: "{rounded.circle}"
    size: "62px"
  shutter-disc-active:
    backgroundColor: "{colors.merah-tua}"
  shutter-disc-disabled:
    backgroundColor: "{colors.tipis}"
  countdown:
    textColor: "{colors.kertas}"
    typography: "{typography.display}"
  toggle:
    backgroundColor: "{colors.kertas}"
    rounded: "{rounded.pill}"
    width: "52px"
    height: "32px"
  toggle-on:
    backgroundColor: "{colors.pilih}"
  tab:
    textColor: "{colors.redup}"
    typography: "{typography.title-sm}"
    height: "46px"
  tab-selected:
    textColor: "{colors.garis}"
  sheet:
    backgroundColor: "{colors.kertas}"
    textColor: "{colors.teks}"
    rounded: "{rounded.button}"
    padding: "22px 16px 16px"
---

# Design System: Akai Ito

## Overview

**Creative North Star: "Two Panels, One Thread"**

Akai Ito is a coloured manhwa page about the two people using it. The page is white. Each person owns a panel and that panel's colour: the left person is a bright cream, the right person a soft pink. Every panel is outlined in a warm brown ink, and the gutter between two people's panels is slanted. A red thread, the 赤い糸 of the name, crosses that gutter and ties one knot where the two sides meet. On Beranda the couple appear as chibi versions of themselves, standing back to back and breaking out of the top frame of their panels. That illustration (`aset/gambar/pasangan.png`) is the couple's own likeness, made with Gemini at their request, and it can be swapped as one file.

Each screen asks one question, in a speech bubble with a brown outline ("Hari ini foto berapa?", "Siapa di kiri, siapa di kanan?", "Kodenya berapa?"), and answers it with one red button pinned at the bottom. Beranda is the hub; there is no bottom bar. The camera screen stays white, so the phone's own screen lights the face. Depth comes from ink weight and panel colour, never from shadow, with one exception: the finished strip is paper and casts a small shadow of its own.

This world replaced an earlier warm-card app. It refuses the warm-card consumer kit (white cards on a cream ground, a four-tab bottom bar), a full cream page ground, the black-and-white manga costume (pure black ink, screentone), glow, glass, purple or cyan palettes, hard offset shadows, and eyebrow labels. Strip templates (`js/template/*`) and the knot printed on strips are product content, not this system: each template keeps its own paper, fonts, colours and filters.

**Key Characteristics:**
- White page, brown-inked panels, slanted gutters.
- Left person cream, right person pink, everywhere a person appears.
- One red, for the primary button, the shutter, and the thread.
- Jua says things; Gothic A1 explains them.
- One speech-bubble question and one red button per screen.
- Flat: outlines and panel colour carry depth.
- The red thread crosses the gutter on Beranda, Kenalan, the camera seam, Serah HP, Ruang and Hasil; shot progress is a row of knots.

## Colors

A white page inked in warm brown, two person colours, and a single red that belongs to the thread.

### Primary
- **Thread Red** (#D63A2B): the red thread and its knots, the one primary button per screen, the shutter disc, the wordmark knot, the knot between the two names on Hasil, and the shot progress row on the camera. White text on it passes 4.6:1.
- **Pressed Red** (#B92F22): the pressed state of the primary button and the shutter disc. Nothing else.

### Secondary
- **Left-Person Cream** (#FBEFD5): everything that belongs to the person in the left column (Ayu in the mockup): their panel on Beranda, Kenalan, Ruang, Serah HP, Unggah and Atur, their camera cell while empty, their name chip, and their button when choosing "Kamu yang mana?".
- **Right-Person Pink** (#F8D3CF): the same roles for the person in the right column (Bima in the mockup).
- **Selection Pink** (#F8D3CF): the fill of any selected choice that is not a person (4/6/8, Satu HP / Beda HP, Serentak / Gantian, a theme card, an on toggle) and of a pressed white button. It is its own token so selection can move away from the right person's colour without touching either.

### Neutral
- **Page White** (#FFFFFF): the page, the camera screen, the inside of plain panels, bubbles, fields, chips and white buttons, the countdown digits and the shutter flash. Also `theme-color`.
- **Panel Ink** (#5A2A27): every outline (panels, bubbles, buttons, fields, chips), all Jua text on the page, links, icons, the focus ring, and the stroke around the countdown digits. At 50 to 55% alpha it draws the dashed boxes of empty photo slots.
- **Body Ink** (#3A2422): body copy, choice labels, field text. At 38% alpha it is the scrim behind the bottom sheet.
- **Faded Ink** (#7D5E58): secondary lines (city under a name, notes under the red button, help text, inactive tabs), placeholders, disabled text. 5.8:1 on white.
- **Blush Hairline** (#EAD9D5): unselected choice borders, dashed separators, the tab rail, upcoming shots in the progress row, and the disabled fill of the red button and shutter.

### Named Rules
**The One Red Rule.** Thread Red appears only on the primary button, the shutter disc, and the thread (its knots and the shot progress row). Never on headings, links, icons, selection, chips or decoration.

**The Owned Colour Rule.** Wherever a person appears, cream means the left column and pink means the right column. "Tukar kiri dan kanan" swaps the names, never the colours.

**The Brown Selection Rule.** A selected choice is Selection Pink with a Panel Ink outline thickened to 3px. Never black, never red, never an inverted dark chip.

## Typography

**Display Font:** Jua (with Gothic A1, system-ui, sans-serif)
**Body Font:** Gothic A1 (with system-ui, sans-serif)

Both are self-hosted from `aset/huruf` (Latin subset, OFL). Jua ships one weight (400); Gothic A1 ships 400, 500, 700 and 800. Every other face in `aset/huruf` (VT323, Caveat, UnifrakturMaguntia, Old Standard TT, Oswald, Pinyon Script, Figtree, Courier Prime, Bungee, Gaegu, Press Start 2P) belongs to the strip templates and is drawn only inside the strip canvas.

**Character:** Jua is round and heavy, the lettering of a Korean webtoon: it is what the page says out loud. Gothic A1 is a plain, sturdy grotesque for everything that explains.

### Hierarchy
- **Display** (Jua 400, 120px, 1): the camera countdown digit, white with a 5px Panel Ink stroke. It shrinks with the viewfinder (half its height for a couple, 42% solo, never above 120px).
- **Code** (Jua 400, 46px, 1.15, 0.06em, tabular figures): the room code shown on Ruang and Masuk.
- **Code Field** (Jua 400, 36px, 1.1, 0.06em, uppercase): the code being typed on Masuk.
- **Headline** (Jua 400, 34px, 1.1): the one big title on screens without a bubble ("Kasih HP ke Bima" on Serah HP, the two names on Hasil).
- **Title** (Jua 400, 22px, 1.15): button labels, the wordmark, sheet titles, names on Ruang, the 4/6/8 numbers.
- **Title Small** (Jua 400, 18px, 1.2): bubble text (at 1.3), top-bar titles, name tags, tabs, panel and section headings, the name field.
- **Body** (Gothic A1 400, 15px, 1.45): running text and field text.
- **Body Strong** (Gothic A1 700, 15px, 1.2): choice labels, row titles in Atur and the theme row.
- **Link** (Gothic A1 800, 15px, 1.2): underlined text links and Kembali; 13px in the small variant and on the Berhenti chip.
- **Caption** (Gothic A1 500, 13px, 1.4): notes under the red button, help text, secondary lines in Faded Ink.
- **Label** (Gothic A1 800, 12px, 1.3): field labels and chips.

### Named Rules
**The Jua Speaks Rule.** Jua sets what the comic says: headings, names, numbers, bubble text and the big buttons. Gothic A1 sets choice labels, links, help and body. Jua has one weight; never bold it.

**The Brown Lettering Rule.** Jua on the page is Panel Ink, or Faded Ink for an inactive tab, an absent person or a disabled button. It turns white only on the red button and in the countdown, and is never Thread Red.

## Layout

Phone first. Each screen is one column, at most 480px wide, with 16px side padding and a 56px top bar that respects the top safe area. The screen's red button sits in a footer that sticks to the bottom of the viewport on a white ground, with 16px padding plus the bottom safe area, and a Faded Ink note under it when the button is disabled. Beranda opens with the hero: a 360px-tall pair of panels with the illustration, then the bubble, the choices, the theme row and the red button. The camera, Hias and Hasil screens are sized to exactly 100dvh; the camera never scrolls.

Spacing follows a small rhythm: 4px inside tight stacks, 8px between choices, 12px between cards and tray items, 14px for panel padding and for the gutter between two people's panels, 16px for page padding and between major blocks. Touch targets are at least 44px; controls that look smaller (the 34px Berdua / Sendiri toggle, the 36px "Ganti ide" link, the 32px switch) extend their hit area with an invisible pseudo-element.

From 900px wide, screens split into two columns: the picture on the left (hero, viewfinder, strip preview, finished strip) and the controls in a fixed right column (380px on Beranda and Hasil, 340px on the camera, 400px on Hias), with 44 to 64px between them. On laptop the Beranda bubble's tail turns to point left at the illustration.

## Elevation & Depth

The system is flat. Nothing in the UI casts a shadow: panels, bubbles, buttons, chips, fields, the top bar and the sticky footer all sit on the page. A surface comes forward by ink weight (2.5px Panel Ink over 2px over a Blush Hairline) and by colour (a person's cream or pink, Selection Pink). A press is a colour change plus a 1px drop (`translateY(1px)`), or a 4% shrink on the shutter. The red button once had an inset darker bottom edge; it was removed on purpose and must not return.

The one exception is the strip itself. It is printed paper, the product, and it lifts off the page with a small shadow on the Hias preview and the Hasil screen, and a smaller one on the theme thumbnails in the Tema picker. The selected choice's 1px inset ring is a stroke that thickens the border, not elevation.

### Shadow Vocabulary
- **Paper Lift** (`box-shadow: 0 1px 2px rgba(58, 36, 34, .14), 0 10px 24px -12px rgba(58, 36, 34, .45)`): the strip canvas on Hias and Hasil. Nothing else.
- **Paper Lift Small** (`box-shadow: 0 1px 2px rgba(58, 36, 34, .14), 0 6px 14px -8px rgba(58, 36, 34, .45)`): theme thumbnails in the Tema picker.

### Named Rules
**The Ink, Not Shadow Rule.** UI surfaces never cast shadows. A surface that must stand forward gets a heavier brown outline or a person's colour.

**The Paper Exception Rule.** Only the strip and its theme thumbnails cast a shadow, because they are paper.

## Shapes

Panels are the basic shape: a 2.5px Panel Ink outline, 6px corners, and a 14px gutter between neighbours. Where two people's panels meet, the gutter is slanted, its top further right than its bottom: about 30px over the 360px hero, 22px on Ruang, 34px between the stacked panels on Kenalan, and 6% of the cell height at the camera seam, where corners tighten to 3px. The panels are drawn in SVG by `js/komik.js`, so a slanted edge and its outline always match.

The corner ladder: 3px for camera cells, dashed inner boxes and small thumbnails; 6px for panels, name tags, theme cards and tray items; 10px for fields and icon buttons; 12px for choices; 16px for buttons and the top of the bottom sheet; full pills for chips and the switch; a full circle for the shutter. The speech bubble is an ellipse (`border-radius: 50% / 48%`) with a drawn 28x24 tail. The strip keeps a 1px corner because it is cut paper.

The stroke ladder: 2.5px for panels, bubbles, buttons, the sheet and the selected tray thumbnail; 2px for choices, fields, chips, tags, the switch and small thumbnails; 3px for the shutter ring and the focus ring. Dashed lines mean "not yet": a 9/6 dash on the panel of a person who has not joined the room, a 6/5 dash at half-strength ink for an empty photo slot, a dashed hairline for future shots and for separators.

The knot is one drawing, a loop with two loose ends in a 44x14 unit, shared with the knot printed on couple strips.

## Components

### Buttons
Big, round-cornered, outlined in ink, set in Jua.
- **Shape:** gently rounded (16px), 2.5px Panel Ink border, full width, 58px tall.
- **Primary:** Thread Red with white Jua 22px. One per screen, in the sticky footer. Pressed: Pressed Red and a 1px drop. Disabled: Blush Hairline fill and border with Faded Ink text, plus a caption under it saying what is missing ("Isi nama dua-duanya dulu").
- **White:** Page White with Panel Ink text and the same outline; pressed fills with Selection Pink. Used for the second action ("Kirim ke WhatsApp", "Mulai baru" in a sheet). A medium size (50px, Jua 18px) sits inside screens ("Kirim lewat WhatsApp", "Buka").
- **Link:** Gothic A1 800, Panel Ink, underlined (1.5px, offset 3px), at least 44px tall. For quiet actions: "Ganti", "Foto lagi", "Cetak 4R", "Ulang semua". An icon link ("Tukar kiri dan kanan") drops the underline until hover.
- **Kembali:** a chevron plus "Kembali" in Gothic A1 800, top left.
- **Berhenti:** a white pill with a 2px ink outline, 44px tall, Gothic A1 800 13px; pressed fills pink. It stops a shoot and always asks before dropping photos.
- **Icon button:** 44px square, 24px stroked icon in Panel Ink (Atur, Putar kamera).
- **Focus:** a 3px Panel Ink outline 2px outside the element, on every control.

### Choices
Segmented rows of equal buttons.
- **Style:** white, 12px corners, 2px Blush Hairline border, Gothic A1 700 15px in Body Ink, 44px tall, 8px apart.
- **Selected:** Selection Pink fill, Panel Ink border thickened to 3px. Choosing which person you are uses that person's colour instead (cream left, pink right).
- **Numbers:** 4 / 6 / 8 are set in Jua 22px Panel Ink.
- **Small:** the Berdua / Sendiri switch on Beranda is 34px tall in 13px text with a 44px hit area.
- **Shape icons:** in solo mode, each strip shape is a small outlined diagram above its name.

### Chips
- **Style:** pill, 2px Panel Ink border, Gothic A1 800 12px Panel Ink, white by default.
- **Person:** a chip naming a person takes their colour ("Kamu" and the partner's name on the camera cells). "Kolom kiri" / "Kolom kanan" chips label each panel on Kenalan and Atur.

### Panels / Containers
- **Corner Style:** 6px, 2.5px Panel Ink outline.
- **Background:** Page White for neutral panels (room code, messages, Album); cream or pink when the panel belongs to a person.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Internal Padding:** 14px (10px for the compact columns on Serah HP, Unggah and Atur).
- **Name tags:** small white boxes with a 2px ink outline and 6px corners, name in Jua 18px over a city in Gothic A1 700 12px Faded Ink. On Beranda they sit top-left (left person) and bottom-right (right person) inside the hero.
- **Fields** sit directly on the person's colour, with no inner panel around them.

### Inputs / Fields
- **Style:** white, 2px Panel Ink border, 10px corners, 46px tall, Gothic A1 15px Body Ink, placeholder in Faded Ink.
- **Name field:** the typed name is Jua 18px in Panel Ink; its placeholder stays Gothic A1.
- **Code field:** Code Field type, centred, 62px tall, placeholder in Blush Hairline.
- **Label:** Gothic A1 800 12px Panel Ink above the field; an optional note ("(boleh kosong)") in weight 400.
- **Focus:** the 3px Panel Ink focus ring.

### Navigation
- **Top bar:** 56px, three slots. Beranda: the wordmark "Akai Ito" in Jua 22px Panel Ink with a small red knot, and the Atur icon on the right ("Strip tadi" link beside it once a strip exists). Other screens: Kembali on the left, the screen title centred in Jua 18px, an optional link on the right. The camera and Serah HP replace Kembali with the Berhenti chip.
- **No bottom bar.** Beranda is the hub; every screen returns to it.
- **Tabs (Hias):** Jua 18px, Faded Ink on a 2px Blush Hairline rail; the selected tab turns Panel Ink with a 3px Panel Ink underline.
- **Tray (Hias):** horizontally scrolling thumbnails with Gothic A1 700 12px names; the selected one gets a 2.5px Panel Ink ring 3px outside the thumbnail. The right edge fades while more items hide there.

### Speech Bubble (signature)
The one question on each screen. An ellipse with a 2.5px Panel Ink outline, white inside, Jua 18px Panel Ink text centred, and a drawn tail pointing at who is speaking: up from below the hero on Beranda (left at the illustration on laptop), up on Kenalan and Ruang, down toward the viewfinder on the camera, where it carries the pose idea and a small "Ganti ide" link in solo mode.

### Red Thread (signature)
Drawn in SVG by `js/komik.js` in Thread Red, 2.6px, round caps and joins, sagging slightly between its ends, with one knot where it crosses the gutter. It appears:
- **Beranda:** inside the illustration, held by the two hands at the gutter.
- **Kenalan:** across the slanted gap between the stacked cream and pink panels.
- **Camera:** across the seam between the partner's cell and the live cell, at hand height.
- **Serah HP:** dangling loose from the full column into the empty one, waiting.
- **Ruang:** loose from the person who has joined; tied with a knot once both are in.
- **Hasil:** a knot between the two names that ties itself, piece by piece, as the strip lands.

### Shot Progress (signature)
A row under the viewfinder, one mark per shot: a red knot for each photo taken, a 2.5px red line for the shot in progress, a dashed hairline for shots still to come. Marks are 44px wide, 30px when there are more than six.

### Shutter
An 80px white circle with a 3px Panel Ink ring around a 62px Thread Red disc. Pressed: Pressed Red and a 4% shrink. Disabled (when the shared countdown takes the shot): hairline ring and disc. A white flash covers the screen for 0.38s on each shot.

### Countdown
The digit stands centred over the live cell in Jua, white with a 5px Panel Ink stroke painted under the fill, so it reads on any photo.

### Switch
A 52x32 pill with a 2px ink outline. Off: white with a white knob. On: Selection Pink with a Panel Ink knob slid 20px right.

### Bottom Sheet
Replaces every confirm. It rises from the bottom (0.28s) with a 2.5px ink outline on three sides and 16px top corners over a Body Ink scrim at 38%. A Jua 22px title, Gothic A1 text, then the choices stacked: red for the main choice, white for the alternative, a link for the most destructive one ("Berhenti dan hapus foto"). Escape, a tap outside or the phone's back button picks the safe choice.

### Strip and Hasil
The strip canvas carries the template, which is content. On Hasil it is tilted 1.5 degrees and rises from the bottom of the screen (1.1s) while a pale copy fades off its photos (1.7s, starting at 0.3s), then the knot between the names ties. Under reduced motion all of it appears at once.

## Do's and Don'ts

### Do:
- **Do** give each person their side's colour everywhere they appear: Left-Person Cream (#FBEFD5) on the left, Right-Person Pink (#F8D3CF) on the right.
- **Do** outline panels, bubbles, buttons and the sheet in Panel Ink (#5A2A27) at 2.5px, and choices, fields and chips at 2px.
- **Do** slant the gutter between two people's panels and let the red thread cross it with one knot.
- **Do** put each screen's one question in a speech bubble and its one next step in a red button pinned at the bottom.
- **Do** show a selected choice as Selection Pink with a 3px Panel Ink outline.
- **Do** set headings, names, numbers, bubble text and big buttons in Jua; everything else in Gothic A1.
- **Do** keep the camera screen white so the screen lights the face.
- **Do** mark shot progress with knots: a knot per photo taken, a red line for the current shot, a dashed hairline for the rest.
- **Do** keep every touch target at least 44px, extending small controls with an invisible hit area.
- **Do** treat strip templates (`js/template/*`) as content: their paper, fonts and colours stay inside the strip.

### Don't:
- **Don't** use Thread Red (#D63A2B) for anything but the primary button, the shutter disc and the thread with its knots.
- **Don't** use black for ink, text or selection; ink is warm brown.
- **Don't** bring back the warm-card consumer kit: white cards on a cream ground, a four-tab bottom bar.
- **Don't** fill the page with cream; cream belongs to the left person's panels.
- **Don't** dress the app as black-and-white manga: no pure black ink, no screentone.
- **Don't** give buttons, panels, chips, bubbles or the footer a box-shadow; the inset bottom edge on the red button was removed on purpose.
- **Don't** use hard offset shadows, glow, glass, or purple and cyan palettes.
- **Don't** put eyebrow labels above headings.
- **Don't** set app UI in a template face (VT323, Bungee, Caveat, Gaegu, Press Start 2P or the other strip fonts).
- **Don't** add a bottom navigation bar; Beranda is the hub.
