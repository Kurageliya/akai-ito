# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static HTML/CSS/JS (ES modules, no build step), hosted on GitHub Pages. The user offered to install Node; declined because the app needs no build, and the dev laptop runs Smart App Control, which blocks the unsigned native binaries that Node build tools (esbuild, Rollup, Rolldown) ship. Fonts self-hosted, Canvas 2D for rendering strips.

## Users

The user and their partner first: a couple taking photobooth strips together. Friends and other people come later, not designed for yet. Opened mostly on phones.

## Product Purpose

A photobooth in the browser: front camera, countdown, a few shots, then one finished strip with a template, saved as an image or shared. Success: a strip worth showing, in under a minute per person.

## Positioning

Two people, one strip. In couple mode each person fills their own column (left and right), posing in pairs so the two halves meet at the middle line, either taking turns on one phone or each on their own phone in different places. The name carries this: Akai Ito, 赤い糸, the red thread of fate that ties two people together. Nearest competitor seen: getangie.com (remote photobooth, generic frames, watermark).

## Operating Context

- Phone browser, front camera, held at arm's length or propped up; one person at a time in front of the camera.
- Couple mode on one phone: the partner's finished shot is shown beside the live camera so the pose can line up.
- Couple mode on two phones: joined through a link or code (approach still open, see below).
- Finished strips go to WhatsApp, Instagram stories, or the gallery.

## Capabilities and Constraints

- Solo layouts: strip of 4, square, strip of 3, polaroid. Couple layouts: 4, 6 or 8 photos (two columns; 6 and 8 print as 4R with two strips cut in the middle).
- Templates with auto fields: names, cities, distance between cities, each person's local time, date.
- Stickers, filters, retake per shot, save PNG, share via the system share sheet.
- No account. Photos stay on the device, except while a two-phone room is open.
- UI language: Indonesian.
- Open decisions (KONSEP.md section 12): two-phone mode in the first release via a Firebase room, a serverless file swap, or later; the 12 first-release templates; public repo Kurageliya/akai-ito.

## Brand Commitments

- Name: Akai Ito (赤い糸), chosen by the user on 2026-12-06. Earlier names rejected or dropped: Bilik Jepret, Sebingkai, LDR Shoot.
- The user does not want the product to look AI-generated (no purple/cyan dark palettes, glow, glass, halos, wide soft shadows).
- 2026-12-06: the user rejected the mint-enamel booth-machine palette with red shutter buttons.
- Tagline "photobooth berdua, sejauh apa pun" is a proposal, not confirmed.

## Evidence on Hand

- Sample photos are synthetic: picsum images and a Gemini-generated couple grid in docs/mockup/img. Label them as samples; replace with the couple's own photos when available.
- docs/referensi holds Pinterest frame references: other people's work, local only, never shipped or committed.
- No users, testimonials or usage numbers exist. Do not invent any.

## Product Principles

1. The strip is the product. Every screen exists to get a good strip out fast.
2. Two halves meet. Couple features make the two people's shots connect, not just sit side by side.
3. Private by default. Nothing leaves the phone unless the user shares it.
4. One thumb, one minute. Works held in one hand, with no setup before the first shot.
