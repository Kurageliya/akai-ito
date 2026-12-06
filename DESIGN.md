---
name: Akai Ito
description: A couples' photobooth in the browser, dressed as a warm everyday phone app and tied together by one red thread.
colors:
  merah: "#D63A2B"
  merah-tua: "#B92F22"
  latar: "#F6EEE6"
  kartu: "#FFFFFF"
  teks: "#2A2320"
  redup: "#6E625B"
  garis: "#EADFD5"
  tekan: "#EDE3D9"
  gelap: "#1B1614"
  paper: "#FBFAF7"
typography:
  display:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "132px"
    fontWeight: 900
    lineHeight: 1
  code:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.06em"
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline-sm:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.2
  title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.2
  button:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
  label-sm:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
rounded:
  pill: "999px"
  circle: "50%"
  viewfinder: "24px"
  card: "22px"
  button: "18px"
  float: "16px"
  inner: "14px"
  field: "12px"
  thumb: "6px"
  paper: "4px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  gutter: "14px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.merah}"
    textColor: "{colors.kartu}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "16px"
    width: "100%"
  button-primary-pressed:
    backgroundColor: "{colors.merah-tua}"
    textColor: "{colors.kartu}"
  button-primary-disabled:
    backgroundColor: "{colors.tekan}"
    textColor: "#9A8D84"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.teks}"
    rounded: "{rounded.button}"
    padding: "14px"
    width: "100%"
  card:
    backgroundColor: "{colors.kartu}"
    textColor: "{colors.teks}"
    rounded: "{rounded.card}"
    padding: "14px"
  tile:
    backgroundColor: "transparent"
    textColor: "{colors.teks}"
    typography: "{typography.headline-sm}"
    rounded: "{rounded.inner}"
    padding: "9px 2px 8px"
  tile-selected:
    backgroundColor: "{colors.teks}"
    textColor: "{colors.kartu}"
  choice-row:
    backgroundColor: "{colors.latar}"
    textColor: "{colors.teks}"
    rounded: "{rounded.inner}"
    padding: "10px 12px"
  segmented-track:
    backgroundColor: "{colors.tekan}"
    textColor: "{colors.redup}"
    rounded: "{rounded.pill}"
    padding: "4px"
  segmented-active:
    backgroundColor: "{colors.kartu}"
    textColor: "{colors.teks}"
    rounded: "{rounded.pill}"
    padding: "8px 0"
  field:
    backgroundColor: "transparent"
    textColor: "{colors.teks}"
    rounded: "{rounded.field}"
    padding: "8px 10px"
  chip-ready:
    backgroundColor: "{colors.teks}"
    textColor: "{colors.kartu}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  chip-waiting:
    backgroundColor: "{colors.tekan}"
    textColor: "{colors.redup}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  bottom-bar:
    backgroundColor: "{colors.kartu}"
    textColor: "{colors.redup}"
    typography: "{typography.label-sm}"
    height: "66px"
  bottom-bar-active:
    textColor: "{colors.teks}"
  pose-card:
    backgroundColor: "{colors.kartu}"
    textColor: "{colors.teks}"
    rounded: "{rounded.float}"
    padding: "11px 14px 12px"
  camera-screen:
    backgroundColor: "{colors.gelap}"
    textColor: "{colors.latar}"
    padding: "24px 12px 16px"
  viewfinder:
    rounded: "{rounded.viewfinder}"
  shutter:
    backgroundColor: "{colors.merah}"
    rounded: "{rounded.circle}"
    size: "76px"
---

# Design System: Akai Ito

## Overview

**Creative North Star: "One Red Thread"**

Akai Ito looks like a friendly everyday phone app, the kind a couple already keeps open between chats, so nothing stands between two people and their strip. The ground is a warm, lightly tinted off-white; content sits on white cards with large soft corners; text is a brown-black cocoa rather than pure black; and a single saturated red carries all the energy. That red is the thread of the name (赤い糸): it ties the two names on every couple strip with one knot, it ties a knot for each photo taken, and otherwise it appears only on the thing you press next.

Density is calm and thumb-first. One column, cards stacked on a 12px rhythm, one full-width primary action pushed to the bottom of the screen above a persistent bottom bar. Choices are big tiles and tall rows rather than small controls, and the selected one inverts to a dark chip. The camera is the one dark place in the app: a near-black screen, the viewfinder in a rounded frame, white floating cards for pose hints. Motion is small and functional: buttons press in. The one large animation is the finished strip rising from the bottom of the screen while its photos develop like photo paper (about 2 seconds: a 1.1s rise with a pale wash fading off the photos; shown at once under reduced motion).

The user chose this world ("Aplikasi hangat", catalog world digital-design-canon-warm-consumer-app-surface) on 2026-12-06, after rejecting a mint-enamel booth-machine look with red shutter buttons as looking AI-generated. Confirmed rejections: the photobooth-machine costume (enamel panels, curtains, neon, offset-shadow buttons), the white-pastel booth grid, and the generated look (purple or cyan dark palettes, glow, glass, halos, wide soft shadows). Strip templates are product content, not this system: each keeps its own paper, fonts, colors and filters.

**Key Characteristics:**
- Warm tinted ground, white cards, cocoa text, and exactly one red.
- Red only on what you press next and on the thread itself.
- Selected options invert to a dark cocoa chip, never to red.
- Flat: depth comes from tone, not shadow.
- Nunito everywhere in the app, in heavy weights (700 to 900) for anything read at a glance.
- The red thread as the signature: a gentle wave between the two columns in the app, a progress line with knots, and one knot tying the two names on every couple strip.

## Colors

A warm paper-and-cocoa neutral family with a single tomato red that means either "press here" or "this ties you two together".

### Primary
- **Thread Red** (`merah`, #D63A2B): the primary button, the shutter disc, and every drawing of the red thread. White text on it holds about 4.7:1.
- **Pressed Red** (`merah-tua`, #B92F22): the primary button while it is held down. Never a resting color.

### Neutral
- **Warm Ground** (`latar`, #F6EEE6): screen background; the fill of choice rows inside white cards; the light text color on the dark camera screen.
- **Card White** (`kartu`, #FFFFFF): cards, person columns, the bottom bar, floating pose cards, the active segment of a segmented control, and text on red or on dark chips.
- **Cocoa Ink** (`teks`, #2A2320): all primary text, the outline button stroke, and the fill of selected tiles, radio dots and ready chips.
- **Muted Cocoa** (`redup`, #6E625B): secondary text, field labels, inactive tabs and segments, radio rings. The direction contract named #7A6E67; the build darkened it, and it now holds about 5.1:1 on the ground where #7A6E67 fell to about 4.3:1.
- **Hairline** (`garis`, #EADFD5): 1.5px borders on tiles and fields, the 1px line above the bottom bar, dividers between list rows.
- **Pressable Fill** (`tekan`, #EDE3D9): the segmented-control track, the disabled primary button, waiting chips, avatar placeholders.
- **Camera Dark** (`gelap`, #1B1614): the camera screen only. Overlays on it are this color at 55% (the scrim around the framing guide) and 72% (name labels on photos).
- **Photo Paper** (`paper`, #FBFAF7): the paper of the small strip diagrams inside the app (shot progress, column map). Template papers are content and set their own.

### Named Rules
**The Red Thread Rule.** Thread Red (#D63A2B) appears only on pressable primary actions and on the red thread. Not on headings, icons, selected states, badges, links, illustrations or decoration. The keyboard focus ring is the one carried extension: it marks the control a key press will hit.

**The One Red Button Rule.** Each screen has at most one red button, and it is the next step. When that step is not available yet, the button turns to Pressable Fill with faded text and a muted note below it, never a paler red.

**The Inverted Choice Rule.** A selected tile, radio or ready status inverts to a Cocoa Ink chip with white text. Selection is never shown in red or in a tint.

## Typography

**Display Font:** Nunito (with system-ui, sans-serif)
**Body Font:** Nunito (with system-ui, sans-serif)

**Character:** One rounded sans in heavy weights: friendly without being childish, and legible at arm's length on a phone propped against something. Headings and numerals go to 800 or 900; running text stays at 400.

### Hierarchy
- **Display** (900, 132px, 1): the camera countdown numeral, white over the live view. It drops to 76px inside the narrower two-person camera row.
- **Code** (800, 40px, 1.1, 0.06em tracking, tabular numerals): the room code a partner types in.
- **Headline** (800, 30px, 1.1, -0.02em): the home greeting ("Hai, Ayu & Bima").
- **Headline Small** (800, 22px, 1.2): whose turn it is on the camera screen, and the 4/6/8 numerals on count tiles. The result-screen title runs a step up at 24px.
- **Title** (700, 16px, 1.2): card headings, phrased as short casual questions, and template names. Screen-header titles and the product name in the app bar run at 17px (700 and 800).
- **Button** (800, 17px): primary button labels. Outline buttons use 800 at 16px; text links 800 at 14px.
- **Body** (400, 15px, 1.5): base text. Choice-row titles use 700 at 15px.
- **Caption** (400, 13px, 1.4): supporting lines under titles, notes under buttons, hints on the camera. Ranges 12.5 to 13.5px; always Muted Cocoa, or the ground at 70% on the dark camera screen.
- **Label** (700, 12px): field labels and status chips, sentence case.
- **Label Small** (700, 11px): bottom-bar tab names; name labels on photos (11.5px).

### Named Rules
**The One Face Rule.** Every app element is set in Nunito. The display faces of the strip templates (VT323, Bungee, Caveat, Figtree) belong to the templates and never cross into the app.

**The No Eyebrow Rule.** Headings stand alone. No small label, kicker or category line sits above a heading. A label may sit above the input or value it names (a field, the room code), never above a heading.

## Layout

The app is designed at a 360px phone width: one column, held in one hand.

- **Screen padding:** 24px top, 14px sides, 18px bottom. Screens with the bottom bar reserve 72px at the bottom. The camera screen uses 12px sides.
- **Vertical rhythm:** blocks stack with a 12px gap: app bar, greeting, segmented control, cards, primary button.
- **Thumb reach:** the primary button is pushed to the bottom of the stack, directly above the bottom bar, with a short muted note under it when the action needs one.
- **Tile grids:** three equal tiles with 8px gaps for photo counts; four with 6px gaps for solo shapes.
- **Two-person grid:** left and right columns of equal width with a 20px gutter, and the red thread down the gutter. Left is always the first person, right their partner.
- **Camera:** a header row, then the viewfinder filling the remaining height, then the controls (shutter centered, 40px icon buttons or equal spacers either side). In couple mode the partner's finished shot sits as a 110px-wide slice to the left of the live view, inside one 205px-high frame.
- **Spacing scale:** 4px inside tracks and chips; 8px between tiles and between rows; 12px between blocks and inside rows; 14px card padding and side gutter; 16px button padding; 24px at the top of a screen.

## Elevation & Depth

Flat. Cards carry no shadow and no border. Depth comes from tone: white cards on the warm ground, ground-colored rows inside white cards, a dark cocoa chip for whatever is selected, and 1.5px hairlines on tiles and fields. The only lifted thing in the app is the finished strip, shown as a paper print on the decorate and result screens. The camera adds two legibility devices that are not elevation: a scrim around the framing guide and a soft shadow behind the countdown numeral.

### Shadow Vocabulary
- **Paper Lift** (`box-shadow: 0 8px 22px rgba(42,35,32,.16)`; on the result screen `0 10px 26px rgba(42,35,32,.18)`): only under the finished strip in a preview. Warm cocoa, never gray or colored.
- **Viewfinder Scrim** (`box-shadow: 0 0 0 600px rgba(27,22,20,.55)`): darkens everything outside the framing guide, so the part that goes into the strip reads bright.
- **Countdown Legibility** (`text-shadow: 0 6px 28px rgba(27,22,20,.45)`): behind the white countdown numeral over a live photo.

### Named Rules
**The Flat Card Rule.** No shadows on cards, columns, tiles, buttons or the bottom bar. A surface separates from the ground by being white, not by floating.

**The Paper Lift Rule.** Only the finished strip, a paper object, casts a shadow, and only the short warm one above. Nothing in the app chrome borrows it.

## Shapes

Soft, large corners on app surfaces; near-square corners on anything that stands for paper.

- **Radii:** cards and person columns 22px; the solo viewfinder 24px and the two-person camera frame 20px; buttons 18px; floating pose cards 16px; tiles and choice rows 14px (the inner radius inside a 22px card); fields and the framing guide 12px; template thumbnails 6px; paper in the small strip diagrams 4px, with 1 to 2px photo cells.
- **Pills and circles:** segmented controls, status chips, the swap button and name labels on photos are full pills. Avatars (30px in the app bar, 36px in lists), camera icon buttons (40px), the shutter (76px) and radio rings (20px) are circles.
- **Borders:** 1.5px Hairline on tiles and fields; 1.5px Cocoa Ink on the outline button; 1px Hairline above the bottom bar and between list rows. Overlapping avatars get a 2px ring in the ground color.
- **The thread's geometry:** a gentle S-wave drawn in a 12px-wide box with round caps and a stroke that does not scale with the box. At diagram size it straightens into a plain 1.5 to 2px red line.

### Named Rules
**The No Card-in-Card Rule.** Cards are never nested. Inside a 22px card the inner layer is a 14px tile or row, filled with the ground or outlined with a hairline.

**The Paper Is Square Rule.** Anything that represents printed paper (strips, the small strip diagrams, template thumbnails) keeps small corners, 6px at most. Soft radii belong to the app around it.

## Components

### Buttons
Big, full width and decisive: one red action, everything else quieter.
- **Shape:** gently rounded (18px), full width.
- **Primary:** Thread Red with a white 800 17px label and 16px padding. Pressed: scales to 0.98 and darkens to Pressed Red over 120ms ease-out. Disabled: Pressable Fill with faded text (#9A8D84) and a muted note below saying what it is waiting for.
- **Outline:** transparent with a 1.5px Cocoa Ink border, 800 16px label, 14px padding. For the second action on a screen (send to WhatsApp, send the room code).
- **Text link:** Cocoa Ink 800 14px, underlined (1.5px thick, 3px offset). For small side actions such as changing the template or shooting again.
- **Camera icon button:** 40px circle, the ground color at 10% on the dark screen, 20px stroked icon.
- **Focus:** every button gets a 2.5px Thread Red outline at 3px offset on keyboard focus.

### Segmented control
- **Style:** a Pressable Fill pill track with 4px padding; options share the width equally in 700 14px.
- **State:** the active option is a white pill with Cocoa Ink text; inactive options are Muted Cocoa on the track. Used for the together/solo switch, the simultaneous/take-turns switch, and the decorate tabs.

### Count and shape tiles
- **Style:** 14px radius, 1.5px Hairline, centered content. Count tiles show an 800 22px numeral above a tiny two-column strip diagram with the red thread down its middle. Shape tiles show a stroked layout icon above a 700 12px name.
- **Selected:** inverts to a Cocoa Ink chip: white numeral and icon, white diagram cells. The thread in the diagram stays red.

### Choice rows
- **Style:** ground-filled rows (14px radius, 10px 12px padding) inside a white card, 8px apart. A 20px radio ring (2px Muted Cocoa) on the left, a 700 15px title, and a 12.5px Muted Cocoa description.
- **Selected:** the ring thickens to a 6px Cocoa Ink ring and reads as a filled dot.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** Card White on the Warm Ground.
- **Shadow Strategy:** none; see Elevation & Depth.
- **Border:** none.
- **Internal Padding:** 14px, with a 700 16px question heading and 10px below it.

### Inputs / Fields
- **Style:** 1.5px Hairline, 12px radius, 8px 10px padding, no fill. Values in 700 17px (names) or 600 14px (cities), with a 700 12px Muted Cocoa label above.
- **Focus / Error:** not built yet in the mockup.

### Status chips
- **Style:** pill, 700 12px, 4px 10px padding, right-aligned in a list row.
- **State:** ready is a Cocoa Ink chip with white text; waiting is Pressable Fill with Muted Cocoa text.

### Navigation
- **Bottom bar:** 66px high, Card White, 1px Hairline on top, four equal tabs (Beranda, Template, Hasil, Atur) with 23px stroked icons (1.8 stroke, round caps and joins) over 700 11px labels. The active tab is Cocoa Ink, the others Muted Cocoa. No red, no pill highlight.
- **App bar:** the product name in 800 17px on the left, overlapping 30px avatars of both people on the right.
- **Screen header:** a back link (chevron plus 700 14px) on the left, a centered 700 17px title, and an empty spacer on the right to keep the title centered.

### Camera screen
- **Style:** Camera Dark background, Warm Ground text. The viewfinder fills the free height with 24px corners. A 2px white framing guide (12px radius, 4:3) marks what goes into the strip; the Viewfinder Scrim dims the rest.
- **Pose hint:** a white floating card (16px radius), either over the view or above it, with an 800 17px pose name over a 13.5px description.
- **Shutter:** a 76px ring with a 4px Warm Ground border around a 58px Thread Red disc. The only red control on the screen.
- **Couple view:** the partner's shot (110px wide, 92% opacity) and the live view share one 20px-radius frame, joined by the red thread. Name labels are pills in Camera Dark at 72% at the bottom corners.
- **Capture:** the board describes a white flash on each shot; not built yet.

### The red thread (signature)
The thread from the name, drawn wherever two halves meet or progress is made.
- **Between columns:** a gentle S-wave down the gutter between the two person columns, 2.4px, round caps, running slightly past the column edges.
- **On the camera seam:** the same wave over the join between the partner's shot and the live view, 2.6px, so hands and poses can meet on it.
- **Shot progress (solo):** a wavy line across the top of the camera screen. The track is the ground color at 22%, the passed portion is red at 2.4px, one knot is tied for each finished photo, and a small loose end marks the current position.
- **Shot progress (couple):** a tiny two-column paper strip with filled cells and a straight red line down the middle; the current cell has a light outline.
- **On strips:** the thread appears once, as a short 2px thread with a single knot over the center line, tying the two halves at one point: between the two names (Renda, Awan, Kraft, Wastra, Kamera instan, Klise), the two cities (Bulan, Koran), or two objects of the template (Peta jarak's pins, where the route itself is the thread; Tiket teater's punched holes; Arcade's two marquees). Two small loose ends hang from the knot. It is always Thread Red whatever the template's colors. It never runs down the gutter over the photos: the gaps between photos stay clean, and the printed 4R sheet is cut along the plain gap.
- **In tiles:** a 1.5px wave down the middle of each count tile's mini diagram.

### Strip templates (content, not system)
Klasik, Klise, Kraft, Wastra, Karcis, Merdeka, Gim, and the 14 templates in tema.html are product content. Each keeps its own paper, frame, filter, typeface and colors, Merdeka's flag red and Kraft's yellow tape included. None of the rules above applies inside a strip, and none of a template's looks may leak into the app. What templates share is the strip skeleton: 4:3 photo cells, gaps and padding proportional to the strip width, a caption footer, and, in couple mode, one knotted red thread tying the two names (see On strips). The thread is the one system element every couple template carries.

## Do's and Don'ts

### Do:
- **Do** keep Thread Red (#D63A2B) for the next pressable step and the red thread, nothing else.
- **Do** place a screen's single primary action full width at the bottom, above the bottom bar, within thumb reach.
- **Do** show selection by inverting to a Cocoa Ink (#2A2320) chip with white text.
- **Do** separate surfaces by tone: white 22px cards on the Warm Ground (#F6EEE6), ground-filled 14px rows inside them.
- **Do** draw the red thread wherever the two people's halves meet in the app: between columns and on the camera seam. On a couple strip, tie the two names with one knot instead.
- **Do** let each strip template keep its own look; the app's rules stop at the edge of the strip.
- **Do** use Muted Cocoa (#6E625B) or darker for any secondary text someone has to read.

### Don't:
- **Don't** use red on headings, icons, selected states, badges, links, illustrations or decoration.
- **Don't** put eyebrow labels (small kicker or category lines) above headings.
- **Don't** use hard offset shadows on anything.
- **Don't** put shadows on cards, tiles, buttons or the bottom bar.
- **Don't** nest a card inside a card.
- **Don't** bring back the photobooth-machine costume: enamel panels, curtains, neon, mint-enamel booth palettes, offset-shadow buttons.
- **Don't** use the generated look the user rejected: purple or cyan dark palettes, glow, glass, halos, wide soft shadows.
- **Don't** set app UI in a template typeface (VT323, Bungee, Caveat, Figtree).
- **Don't** run the red thread down the full height of a strip over the photos. It reads as a crack or a divider rather than a thread; the user rejected it (2026-12-06) and chose the single knot that ties the two names.
