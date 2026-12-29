---
name: TheNyala
description: The landing collage's own paper carried down every page, printed with the client's engravings and stationery, for one-to-one tarot and birth-chart readings.
colors:
  collage: "#edeae0"
  hero-paper: "#e9e6d9"
  walnut: "#704427"
  night: "#2a0c07"
  card-ink: "#6e1f12"
  sepia: "#6e4a33"
  lede-brown: "#4f2c1c"
  rule: "rgba(110, 31, 18, .32)"
  plate-paper: "#faf6ee"
  form-ink: "#3c2118"
  form-muted: "#71594b"
  field-fill: "rgba(255, 253, 247, .72)"
  field-line: "#b9a391"
  chosen-fill: "#efe4d1"
  on-ink: "#fffaf0"
  error: "#9c251c"
  cloth: "#4a1a0e"
  moon: "#f6f0e6"
  moon-muted: "rgba(240, 233, 222, .88)"
  button-fill: "transparent"
  paper: "#8f3f20"
  scrollbar-thumb: "#a3846c"
  scrollbar-track: "#e3ddd0"
typography:
  display:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "3vw"
    fontWeight: 400
    lineHeight: 1.22
  headline:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "clamp(40px, 3.8vw, 60px)"
    fontWeight: 400
    lineHeight: 1.06
  section-title:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "clamp(34px, 3vw, 48px)"
    fontWeight: 400
    lineHeight: 1.08
  specimen-name:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "clamp(27px, 2.2vw, 33px)"
    fontWeight: 400
    lineHeight: 1.12
  step-title:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.15
  price:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "27px"
    fontWeight: 400
    lineHeight: 1.1
    fontFeature: "lnum"
  lede:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "18.5px"
    fontWeight: 400
    lineHeight: 1.45
  list:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.38
  folio:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "15px"
    fontWeight: 400
    letterSpacing: "0.1em"
  button-label:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1
  wordmark:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "clamp(26px, 2vw, 32px)"
    fontWeight: 400
    lineHeight: 1
  date-numeral:
    fontFamily: "Anaktoria, Georgia, Times New Roman, serif"
    fontSize: "48px"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "lnum"
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  hint:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  field: "3px"
  panel: "4px"
  book: "5px"
  point: "50%"
spacing:
  edge: "clamp(18px, 3.2vw, 52px)"
  plate-gutter: "clamp(32px, 4.4vw, 68px)"
  field-gap: "18px"
  step-gap: "22px"
  sheet-band: "142px"
components:
  button-framed:
    backgroundColor: "{colors.button-fill}"
    textColor: "{colors.card-ink}"
    typography: "{typography.button-label}"
    height: "54px"
  field:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.night}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "11px 14px"
  pick:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.night}"
    rounded: "{rounded.field}"
    padding: "8px 16px"
  pick-chosen:
    backgroundColor: "{colors.chosen-fill}"
    textColor: "{colors.night}"
  segment-chosen:
    backgroundColor: "{colors.card-ink}"
    textColor: "{colors.on-ink}"
  chip:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.form-ink}"
    rounded: "{rounded.field}"
    padding: "8px 13px"
    height: "40px"
  chip-chosen:
    backgroundColor: "{colors.chosen-fill}"
    textColor: "{colors.form-ink}"
  progress-point:
    backgroundColor: "{colors.collage}"
    rounded: "{rounded.point}"
    size: "19px"
  progress-point-done:
    backgroundColor: "{colors.card-ink}"
  close-band:
    backgroundColor: "{colors.cloth}"
    textColor: "{colors.moon}"
  compact-bar:
    backgroundColor: "{colors.collage}"
    textColor: "{colors.night}"
    height: "56px"
---

# Design System: TheNyala

## Selected button: Fine flourish

Selected and applied on 29 November 2026, following the third button mockup. The original ornamental contour is printed in matte rust with a transparent center that reveals the page background, with centered Anaktoria labels. Button stars, bright borders, text shadows and frame shadows are removed. This treatment is shared by the landing action, reading choices, contact action, intake controls and return links. The Nyala star pointer is a separate feature and remains.

## Selected motion: Paper Theatre with Living Collage

**Local review default:** local and public copies behave the same: full motion (`?full-motion=0` turns it off for a check) and, until real reviews exist, the labeled sample reviews for everyone (2026-12-01; `?preview` no longer does anything).

Consolidated into the main site on 1 December 2026. The established layout, Anaktoria, original artwork, matte flourish buttons and star pointer remain. The hero's collage unfolds in paper panels; its letters assemble, disperse as it scrolls away and return as it comes into view. The readings sheet settles whole, without a clipping mask, while the original caterpillar, chrysalis and butterfly perform the accepted metamorphosis. Phones use a local paper opening around the chrysalis.

The Reviews book stays grounded on walnut boards, with no whole-book tilt, scaling or extra wings. A finite flock emerges from inside during opening: eighteen butterflies on desktop, twelve on phones. No generated circles remain. The opening flyleaf contains only the heading, introductory paragraph and signature. Each review uses the selected longer-reflection page: engraving above, scrollable paragraphs, fixed attribution below and no divider above the client's name.

The home scene owners are `js/experience.js`, `js/site-scenes.js`, `js/paper-theatre.js`, `js/book-flight.js`, `js/review-page.js` and `js/guestbook.js`, with `css/paper-theatre.css` and `css/book-interior.css`. Living Collage retains background playback, shallow scroll depth, intake/contact entrances and the cream-paper navigation crossfade; it no longer competes with the home scene entrances.

Only the most visible background plays. The hero video never follows the cursor and continues playing under reduced motion (user decision, 30 November). Other background videos and added choreography stop under that preference. An explicit `?full-motion=1` enables the selected animation for the visit. Hidden tabs and offscreen scenes pause. See [the current implementation and verification notes](docs/local-consolidation.md). Old mockup URLs redirect to the main site; older implementation notes below are historical where they reference scripts no longer loaded.

## Overview

**Creative North Star: "The Collage, All the Way Down"**

The landing hero is the client's collage: Nyala over a Vitruvian drawing on pale, coffee-stained paper. Since 24 November 2026 that paper is the ground of every page. Its lower edge fades into a seamless tile cut from its own plain paper (`assets/collage/paper.webp`), and everything below is laid on it the way the collage layers things: stains cut from the collage itself, a heavy book-page sheet and a bound Reviews book. Ink is rust and deep brown. Nothing on the paper is a web "card".

**Viewport refinement (27 November 2026):** Desktop hero height is capped at one viewport and the video fills it edge to edge. On short, wide windows the lower decorative artwork is cropped under the existing fade; no plain side strip interrupts the collage. Hero text scales with the viewport and retains its full right margin. At desktop heights up to 950px, the Readings plate uses tighter spacing and each included-items list is a native disclosure. All three names, descriptions, formats, prices, and actions remain visible together. The guest book narrows and loses excess outer space. Expanded lists and phones still scroll naturally to preserve readable text.

Each section is a real object from that desk. Offerings (once "Readings and Offerings") is one naturalist's specimen plate, printed from the client's caterpillar, chrysalis and butterfly engravings and joined by a dotted growth line. Reviews is an open book whose cover is the client's cream stationery with a rust ornamental frame; its right page is ruled and blank until real, permission-approved reflections exist. The page closes on a band of the same dark brown paper. The booking page is the client's ornamental intake stationery holding one step at a time, under an inked progress line.

The site is written as much as drawn: headings ink in letter by letter, engravings are sketched in, lines are drawn across, all as in-place reveals. Density is generous and bookish. Anaktoria carries the voice; a quiet grotesk carries the form fields.

**Key Characteristics:**
- The landing collage's own paper (collage) as the ground on both pages, with real stains cut from the collage laid on it in multiply
- The client's engravings, intake stationery, dark brown paper and button frame as the only materials; no invented illustration (one exception: a photograph of real antique leather for the guest book's binding, CC BY 2.0, credited in the footer)
- One rust ink (card-ink) for engravings, rules, chosen states and the progress line; deep brown (night) for text
- Orange paper reduced to an accent: only the sheet that turns between pages
- Anaktoria for every heading, caption, price and button; Hanken Grotesk only inside the form
- Scroll writing (GSAP + ScrollTrigger), Lenis scrolling, a compact bar, a page sheet and ink-trace buttons

## Colors

Pale collage paper and rust-brown inks, with the client's dark brown paper as the only dark ground.

### Primary
- **Card Ink** (card-ink): the rust of the client's engravings and card lettering. The engravings themselves, reading names, step titles, the progress line and done points, the chosen segment and chosen calendar day, chip rank badges, inked list stars, focus rings and text links. It is the one accent; every "chosen" state uses it.

### Neutral
- **Collage Paper** (collage): the page ground, shown while the tile loads. Also fills the open progress points so the line appears to pass behind them.
- **Night** (night): deep rust-brown, the main text ink on paper (headings, prices, answers).
- **Sepia** (sepia): faded brown for secondary text: the folio, figure numbers, formats, notes, the guest book status, inactive step names (6.3:1 on the collage paper).
- **Lede Brown** (lede-brown): ledes and "who it's for" captions, between night and sepia.
- **Rule** (rule): inked hairlines: dividers under captions, the plate note, the guest book status, the progress track. The plate's double rule and the ledger use the same ink at 16–42%.
- **Plate Paper** (plate-paper): the light under the intake-paper texture on the plate and guest book pages.
- **Form Ink / Form Muted** (form-ink, form-muted): labels, chip and segment text; hints, helper text, weekday initials.
- **Field Fill / Field Line** (field-fill, field-line): the translucent near-white of inputs, picks, chips, segments and the date panel, with a warm taupe 1px border.
- **Chosen Fill** (chosen-fill): the warm wash behind a chosen pick or chip, and calendar hover.
- **On Ink** (on-ink): text on card-ink fills.
- **Error** (error): a dark red for invalid borders, field messages and the form summary. Nothing else.
- **Cloth / Moon / Moon Muted** (cloth, moon, moon-muted): the dark brown paper's fallback colour, and the cream type and links that sit on it (closing band).
- **Button Fill** (button-fill): transparent in every interaction state. The real page texture or video shows through the frame; no separate fill layer is rendered.
- **Paper** (paper): the client's orange paper, now only the fallback of the page sheet.
- **Scrollbar** (scrollbar-thumb on scrollbar-track): the page scrollbar in the paper's own tones.

### Named Rules
**The Collage Paper Rule.** Every page is laid on the collage paper. A new section never introduces its own background colour; it lays one of the client's papers on the collage (plate paper, intake stationery, dark brown cloth) as an object with an edge and a shadow.

**The One Ink Rule.** Card-ink is the only accent. Selected, done, focused and linked all use it; no second accent colour, glow or gradient enters the interface.

**The Orange Is a Page-Turn Rule.** The orange paper appears only as the sheet that slides between pages (`assets/Background/Orange Background.png`). It is not a section ground.

**Physical Materials Rule.** The client's dark brown paper grounds the closing band. The Reviews book has walnut inside boards, leather binding, and cream ornamental stationery on its front cover. Cream type belongs on dark grounds.

**The Real Stains Rule.** Ground marks are cut from the client's collage by `tools/build-collage-assets.mjs` (paper colour divided out, laid with `mix-blend-mode: multiply`, decorative and pointer-transparent), with a provenance `.json` beside each. Reuse them turned or mirrored; never paint new ones.

## Typography

**Display Font:** Anaktoria 6.31 by George Douros (`assets/fonts/Anaktoria.ttf`, preloaded; falls back to Georgia, then Times New Roman)
**Body Font:** Hanken Grotesk (Google Fonts, with system-ui)

**Character:** Anaktoria is a calligraphic Garamond-style serif with an italic-like hand; it sets everything a reader reads as the page's voice, from the 60px plate title to 16.5px list items. Hanken Grotesk appears only where the visitor operates the form.

### Hierarchy
- **Display** (Anaktoria 400, 3vw, 1.22; clamp(24px, 6.3vw, 36px) at 1000px and below): the hero headline, scaled with the collage.
- **Headline** (Anaktoria 400, clamp(40px, 3.8vw, 60px), 1.06; 38px on phones): the plate title.
- **Section title** (Anaktoria 400, clamp(34px, 3vw, 48px), 1.08): the guest book heading, "Begin your reading" (capped at 44px), and "Thank you".
- **Specimen name** (Anaktoria 400, clamp(27px, 2.2vw, 33px), 1.12, card-ink): each reading's name on the plate.
- **Step title** (Anaktoria 400, 30px, 1.15, card-ink): each intake step; the Check and send group titles are 20px.
- **Price** (Anaktoria 400, 27px, lining figures, night).
- **Lede** (Anaktoria 400, 19px, 1.55, max 46ch): introductory lines on the paper; the guest book lede is 20px, the intake line 17px.
- **Caption** (Anaktoria 400, 18.5px, 1.45, max 30ch): who each reading is for. Formats are 16px sepia.
- **List** (Anaktoria 400, 16.5px, 1.38): what's included, each item with an inked four-point star; sub-notes 14.5px sepia.
- **Folio** (Anaktoria 400, 15px, +0.1em, sepia): "Pl. I" in the plate's top-right corner; figure numbers ("Fig. I.") are 15px at +0.06em under each engraving.
- **Button label** (Anaktoria 400, 19px, 1): inside the framed buttons.
- **Wordmark** (Anaktoria 400, 1): "TheNyala", 2.4vw in the collage, clamp(26px, 2vw, 32px) on the booking page, clamp(36px, 3vw, 48px) in the closing band, 26px in the compact bar.
- **Date numeral** (Anaktoria 400, 48px, lining figures; 36px on phones): the chosen day.
- **Body** (Hanken Grotesk 400, 16px): input text and the thank-you note; answers on Check and send at 15px.
- **Label** (Hanken Grotesk 500, 14px, form-ink): field labels; "optional" at 12.5px 400.
- **Hint** (Hanken Grotesk 400, 12.5px, 1.45, form-muted): hints, errors, range ends, weekday initials.

### Named Rules
**The One Voice Rule.** Anaktoria sets every heading, title, caption, price, list on the paper, link and button label. Hanken Grotesk is confined to form controls, labels, hints and summary values. The Nyala Font is no longer used.

**The Single Weight Rule.** Anaktoria has one weight: never fake bold or light (`font-synthesis: none`). Its contextual alternates stay off at text sizes (`font-variant-ligatures: no-contextual`), because they swap in swash endings that read as stray dots. Use lining figures where a number stands alone and large (prices, the date).

**The Folio, Not Eyebrow Rule.** A plate number is a corner folio ("Pl. I"), and a figure number is the caption under its engraving. Nothing is set as a small label above a heading.

## Layout

Both pages are a single column of objects centred on the paper, each with its own maximum width: the plate 1240px, the guest book and closing band 1140px, the intake sheet 680px. Section padding is fluid (for the plate, clamp(48px, 6vw, 96px) above and clamp(64px, 7vw, 112px) below, clamp(16px, 4vw, 56px) at the sides). The wordmark and links sit on the edge (`--edge`). Ground marks hang off the objects' sides and are clipped at the viewport (`overflow-x: clip`).

**The hero** is 100svh tall and 100% wide above 1000px, with no fixed aspect ratio; the collage video covers that whole box. Copy starts at 56% across and scales down in wide, short windows. It stacks the collage above centred copy at 1000px and below. Phones (640px and below) play their own cut of the video, `nyala-hero-phone.mp4` (1080x2600, built by `tools/build-hero-video.ps1`), and it fills the whole hero, header and text included (user request 2026-12-01). Its collage band, a window that keeps both Nyala figures and the whole coffee ring in frame through the loop with the lined paper, letter and chariot engraving moved into the empty paper at the top right, sits where the layout puts the collage (20.56vw down, 90vw tall: 80px and 351px on a 390px screen); above and below it, feathered in, runs a still patch of the collage's own stained paper, under the header and the text. Scaled to the width and pinned to the top, it crops only paper off its foot, never its sides; its foot fades over the last 72px. Its first frame is the still behind the video and the paper the phone unfold shows; the video poster is a transparent pixel so each screen shows its own still. Elsewhere the lower edge fades into the paper (mask from 86% on wide screens, 80% on tablets).

**The plate** is a three-column grid (gutter clamp(32px, 4.4vw, 68px)). The title takes the first two columns of the first row (its lede and the plate note under the figures were removed on 2026-11-30 at the user's request; each format line and the booking page still say how readings are delivered and confirmed); the specimens are a subgrid spanning both rows, so the caterpillar sits low left, the chrysalis centre and the butterfly high right beside the title. Below 1100px the figures stack, each beside its caption (figure column minmax(150px, 32%)), and the growth line is left out; at 640px and below each figure sits above its caption and the button runs full width.

**The guest book** is two equal pages inside a cover padded clamp(10px, 1.1vw, 16px). At 820px and below the pages stack and the ruled page shortens to 190px.

**The intake** is centred: top bar (the wordmark), heading and line, the progress line (up to 720px), then the sheet. The sheet's padding clears the ornamental border (142px bands, 92px sides; 116px and 38px on phones). Fields pair in two columns with an 18px gap and stack at 640px. On phones the progress shows points only, with "Step n of m · name" beneath.

Breakpoints in use: 640, 720, 820, 900, 1000, 1100px.

## Elevation & Depth

Depth is physical: the paper is flat, and each object laid on it casts a soft, warm, brown-tinted shadow, never grey and never offset hard. The plate sheet is the most lifted (two layers), the guest book a little heavier, the intake stationery a soft drop shadow that follows its cut outline. Inside the book the gutter is an inset shadow and the leaf edges are 2px and 4px solid offsets in paper tones. Buttons are flat ink on paper and cast no shadow. The page sheet carries shadows on both edges as it slides.

### Shadow Vocabulary
- **Plate lift** (`box-shadow: 0 1px 2px rgba(60, 30, 10, .14), 0 20px 36px rgba(60, 30, 10, .2)`): the specimen plate.
- **Book lift** (`box-shadow: 0 2px 3px rgba(26, 6, 3, .3), 0 28px 50px rgba(26, 6, 3, .3)`): the guest book cover.
- **Gutter** (`box-shadow: inset -30px 0 32px -22px rgba(60, 30, 10, .4), -2px 0 0 #e7e0d1, -4px 0 0 #d8d0be`): the left page; mirrored on the right.
- **Stationery** (`filter: drop-shadow(0 18px 26px rgba(60, 30, 10, .16))`): the intake sheet, following its mask.
- **Bar** (`box-shadow: 0 6px 16px rgba(60, 30, 10, .12)`): the compact bar, a strip of the collage paper lifted just off the page.

### Named Rules
**The Laid-On Rule.** Only objects laid on the paper (a sheet, a book, a card, the stationery) cast shadows. Text, rules, stains, engravings and button frames are printed into the paper and have none.

## Shapes

Edges come from the materials. Paper objects are square-cornered (the plate) or barely rounded (the book, 5px); the intake sheet's outline is the client's ornamental border, its paper cut to that outline by `mask-top.svg`, `mask-middle.svg` and `mask-bottom.svg`. Form controls are near-square (3px; the date panel 4px). Circles appear only as the progress points, the pick rings and the question numbers. The plate carries a printer's double rule 18px in (1px at 42% plus an outline at 20%, 5px inside it); the ledger head uses a 3px double rule. There are no pills.

## Components

### Framed Button: Fine flourish (signature)
The client's ornamental frame, with the selected matte rust treatment.
- **Shape:** `assets/button-frame.webp` drawn as a `border-image` on `::after`: the scrolled ends keep their shape (each .578 of the height wide) and the double rules stretch. The center is transparent.
- **Primary:** 54px tall, centered rust Anaktoria 19px label, with no icon or shadow. The landing action is 56px with 23px type on desktop, 54px with 22px type on phones and tablets. Used for Find Your Path, Choose this reading, Contact us, Continue, Send my intake, Send message and Back to the home page.
- **Fill and states:** transparent at rest, on hover, when focused and when pressed. The matte frame and text use rust on light paper and cream on the dark footer. Inline `button-rust-ink` and `button-cream-ink` filters tint only the original border.
- **Hover and press:** deeper ink traces from both ornamental ends over 0.28 seconds; the text changes to the matching ink and the button lifts 2px. The footer traces pale cream instead. Keyboard focus gets the same feedback plus its outline; touch presses briefly scale to 98.5%. Reduced motion keeps the ink change but removes the trace animation, lift and press movement, unless the visitor explicitly uses `?full-motion=1`. All states remain transparent and shadow-free.
- **Ownership:** CSS owns the hover and focus transitions; the former cursor-following magnet is removed to avoid transform conflicts. `js/motion.js` supplies immediate touch/pen press feedback and clears it on release, cancellation, scrolling gestures or window blur.
- **Focus:** 2px card-ink outline, 6px offset (cream on dark grounds).

### Text Links
Anaktoria 17–18px in card-ink with a 40% card-ink underline at 6px offset that darkens to full on hover; at least 44px tall. Used for Back and the guest book link ("Compare the offerings" in the booking and contact pages' header has no underline since 2026-12-01: it takes the header menus' star on hover); the Check and send "Change" links are the same treatment in Hanken Grotesk 14px. On the dark grounds the links are cream and underline on hover.

### Specimen Plate (signature)
- **Sheet:** the client's intake paper (`assets/collage/plate-paper.webp`) multiplied under a 50% plate-paper wash, square-cornered, plate lift, printer's double rule, folio "Pl. I" top right (34px, 46px in).
- **Figures:** the engravings cut by `tools/build-engravings.ps1` (transparent WebP in card-ink, provenance beside each), "Fig. I." to "Fig. III." under them.
- **Caption order:** name, who it's for, price ("Price coming soon" until set), format, framed button, then a native disclosure for what's included (no rule above it since 2026-12-01). Its full list expands in the page flow.
- **Growth line:** a dotted card-ink curve (1.7px, round caps, dash .1 7, 62%) built from the figures' positions, leaving each on its right and reaching the next on its left so it never crosses a drawing. It is drawn by a scrubbed ScrollTrigger as the plate passes through view; shown whole with reduced motion; left out below 1100px.
- **Equal:** no highlighted reading, no billing switch.

### Reviews Book

- **Walnut inside boards (28 November 2026):** the client's request for a wood appearance is rendered with visible vertical walnut grain (`assets/guestbook/walnut.jpg`) around the pages and on the inside cover. The material swatch was generated with imagegen for this request; its provenance is stored beside the JPEG. It is shown at 620px square with a subtle inset edge highlight. The ornamental front cover remains cream stationery.
- **Parchment cover (28 November 2026):** the client selected the first cover mockup, renamed it Reviews, and asked for another motif in place of the butterfly. The implementation uses the supplied embossed High Priestess (`assets/deck/embossed-high-priestess.webp`) printed in card-ink, with its faint alpha strengthened by an SVG filter. The cream intake paper and `Border For Intake.png` form the cover; a narrow leather spine runs along the hinge. Anaktoria carries Reviews at the top and TheNyala beneath the motif. Proportional positioning fits the cover on desktop and phones. The inside boards use visible walnut wood grain around the cream pages; only the outside front is cream. Current cover: `index.html#reviews`.
- **Bound as an old ledger (user choice 2026-11-26, "the naturalist's ledger", chosen from three mockups after the plain book was called "plain" and "AI-looking"):** the inside boards use visible walnut grain (revised 2026-11-28), bound in leather: four leather corners (7.5% of the book's width) and the leather spine, seen at its head and foot between the pages (14% wide, centred). The leather is `assets/guestbook/leather.webp`, a photograph of a 120-year-old leather cover by D Sharon Pruitt (CC BY 2.0, provenance beside it, provenance retained beside the asset), multiplied with #5e331f. The leaves sit in from the fore-edges by `--stack` (clamp(8px, .9vw, 11px)), and the edges of the leaves beneath show there as a stack of cream hairlines darkening outwards (replacing the 6px offset deckle under each page). Each page curves into the spine: its top and foot dip 2.4% towards the gutter (a mask, intersected with the deckle), and its light falls off at the fore-edge, rises at 82% and drops into the gutter (the `--gutter` layer). A headband stitched in rust and cream shows at the spine's head and foot (2.4% wide). A rust silk ribbon (card-ink tones with a silk sheen, V-cut end) lies from the spine's head across the right-hand page, tilted 6.5°, and hangs a little past the foot; a turning leaf passes over it. One page at a time (820px and below): the spine runs down the left, only the right-hand corners show, and there is no headband or ribbon. Earlier cover studies are retained in `_archive/local-consolidation-2026-12-01/superpowers-mockups/`.
- **The plate's paper, deckled (user decision 2026-11-24, later: "the same texture as the reading and offerings page but make it ragged"; replaces the journal scans below):** every page is the specimen plate's paper and wash (`plate-paper.webp` multiplied under a 50% plate-paper wash), sized to the plate's width on that screen so the grain matches the plate, each sheet on its own patch of it (data-sheet 206 at 22% 62%, 203 at 64% 38%, 205 at centre top). Each page is cut to a soft deckle, the feathered edge of handmade paper, along the top, the outer side and the foot; the spine side runs straight (`assets/guestbook/deckle-{recto,verso}-{a,b}.svg`: masks with no viewBox, drawn at the page's own size in CSS pixels; a solid core inset 11px wandering with coarse fractal noise, ±8px, and a fibrous fringe inset 7px at 72% with fine noise; a and b differ only in seed, sheet 203 takes b so a turned page never repeats the edge before it). The turning shade is cut to the same deckle. Under each page that lies still, the next leaf's deckle shows 6px out and 4px down, the same paper a shade darker (replacing the scanned strip of leaf edges). The rules are drawn on the paper layer, so they run out into the deckle: the head's 3px double rule on the first, then one every `--rule` at 20% card-ink (no double rule on phones, where the head is hidden); the column rules stay on `.ledger-lines`. Folios sit 28px up and 34px in, inside the deckle. This is the one edge drawn in code, at the user's request, chosen as a fine deckle rather than a jagged tear because the earlier procedural ragged edge read as fake; judge it on a close crop. The rule rhythm (`--rule`, `--rule0`, `--lines`, the 0.766 page proportion) still comes from the journal's measurements in js/guestbook.js. The scans, pages.json and tools/build-guestbook-pages.mjs are kept, unused.
- **Earlier: a real old journal (client request 2026-11-24, after a procedural "ragged" version was rejected as fake):** the pages were scans of three blank leaves from a real journal begun in 1902 (pages 203 and 205, ruled, and 206, an unruled flyleaf stained by water), the "Minutes of the Union County Medical Society" (Monroe, N.C.), public domain via Wikimedia Commons, Union County Public Library and the Digital Public Library of America. tools/build-guestbook-pages.mjs cuts each page from the scanner bed with its true outline (opacity follows the paper's warmth; inside the outline the paper is kept solid, so ink specks and paler patches never show through), writes it as scanned for right-hand pages and mirrored for left-hand ones, measures its printed blue rules into assets/guestbook/pages.json, and cuts the real strip of stacked leaf edges that runs down the outer sides of the book. The opening page ("Words after a reading") is written on the flyleaf. js/guestbook.js deals the leaves out so facing pages always differ (open at two pages, both sides of a leaf are one scan, its back the mirror as stains soak through, and the leaves alternate 205, 203; on phones the pages alternate); it sizes the book to the journal's proportions (0.766), sets each page's --rule, --rule0, --sheet and --lines (the rules an entry may fill) so the writing sits on the printed rules; below a 25px rule the paper is shown larger (phones), with its worn outer edge in view. The column heads sit in the band above the first rule and the columns are ruled in faded ink; the cover stays the client's dark brown paper. No procedural wear, filters or drawn stains.
- **Pages:** the centered opening flyleaf contains Words after a reading, the existing lede and TheNyala signature. The coming-soon paragraph and reading link are removed. Each review occupies one leaf with an original engraving, a top-aligned multi-paragraph quote and fixed name/reading/date. Only unusually long words scroll; the attribution stays visible. Review leaves have no printed rules or divider above the name. Empty leaves retain faint writing lines and the Reflections heading.
- **Ledger:** the right page is decorative (`aria-hidden`): Date, Name, Reading, Reflection over a double rule, then ruled lines every 38px with three column rules. It stays blank until real reflections exist.
- **Leafing through (2026-11-24, client idea; arrows selected 2026-11-27):** the guest book turns like a real book (js/guestbook.js), keeping its own layout: the opening page, then ruled ledger pages, numbered in the outer corners. Each review is written into a ledger page of its own, and the book ends at the last review, with no blank pages to turn to (2026-12-01): open at two pages, plain paper lies opposite an odd last review; one page at a time, the last review is the last page. Wide screens: open at two pages; each leaf in between turns over in 3D about the spine (0.95s, power2.inOut, its face dimming up to 16% at the midpoint; perspective 2600px), and the right page lifts 7° under a mouse near its edge. Below 820px: one page at a time, each turning away to the left (0.75s). On desktop, 36px card-ink chevrons sit in the paper margins beside the book, with 56px-wide targets and the page count below; on phones, the arrows flank the count below the single page to preserve its reading width. Clicking the page margin, swiping, and the arrow keys also turn it. Clicking or selecting review text does not turn the leaf; its scroll region also supports keyboard scrolling. With reduced motion the page still turns, but flat (no perspective) and in about 0.55s, with lighter shading. Pages out of sight are inert. The book is as tall as its tallest page.
- **A review entry:** written into its ledger page on the 38px rules: the date (15px, sepia), the name (16.5px, card ink) and the reading (15px, sepia) in their columns, the reflection (Anaktoria 16.5px, ink) in the last column, later paragraphs indented. Below 820px the columns fold into one: date, name, reading, then the reflection, line by line.
- **Until real reviews exist (user decision 2026-12-01):** every visitor sees the four sample entries from <template id="review-samples">, each marked "Sample page, not a real review" above its engraving and describing what will go there; the count reads "Review 1 of 4". Real reviews are <li class="review" data-reading="tarot|chart|combo"> items in .reviews-list; samples never show once one exists. With no reviews at all (the samples removed too), the book doesn't turn: no arrows or count, the opening page alone on phones, and opposite it on wide screens the caterpillar above "The first reflection will be written here." (set like the opening page's lede), with no ruled lines or heading.

### Closing Band
The dark brown paper, full width: the wordmark, one line in moon-muted and the framed Contact us button opening contact.html. The duplicate footer navigation and copyright/photo-credit line were removed at the user?s request on 4 December 2026. The unused grid row is removed; content stacks at 720px. The main navigation remains. Asset provenance stays with the source files.

### Contact Page (contact.html)
The intake's page and sheet with one step of its own: "Contact us" with one line under it, then "Your message" (name and email side by side, a message box), a text link to booking and the framed "Send message" button (stacked on phones, the button full width). Errors work as in the intake; the thank-you is written out. Like the intake, nothing is delivered until a form service or email is connected (js/contact.js).

### Intake Stationery (signature)
- **Intake background (4 December 2026):** the supplied The Nyala Loop Video 2 plays muted and inline behind the intake page in a fixed, viewport-filling layer. Silent optimized desktop/phone copies and a matching poster are in `assets/Background/nyala-intake*`. The phone crop favors the right-hand figure; the ornamental paper stays opaque behind the fields. The old static line-art overlay is removed from intake only. The shared playback controller pauses the video in hidden tabs and uses the existing motion settings. Contact and home backgrounds are unchanged.
- **Intake frame (4 December 2026):** `book.html` uses the supplied `assets/Intake Form/Border For Intake.png`, matching the requested arched rust ornament. `css/intake-frame.css` scopes the change to `.sheet--ornamental`: its 600px top/bottom pieces scale at 600/1455 of the sheet width, preserving their original proportions, while only the straight middle stretches with the step height. The existing paper masks use the same band height so the paper remains inside the outline. Fields clear each ornament by 12px and use responsive side insets. Contact stationery is unchanged.
- **Sheet:** `assets/Intake Form/Bg inside the border.png` under a 56% wash, masked to the border, with `Border For Intake.png` as a pointer-transparent `border-image` (600px source slices, 142px bands). The hero's Vitruvian Nyala linework lies faint (20%, multiply) in the margins behind it.
- **Steps:** Your reading, About you, then only the reading's steps (Your birth chart, Your questions, Your reading date), then Check and send. Continue checks only the step in view.
- **Step nav:** Back as a text link on the left (step one shows a reassurance note there instead), the framed button on the right, over a 20% rule.
- **Check and send:** each group under a rule with an Anaktoria title and a "Change" link; answers as a definition list (40% / 60%; stacked on phones); unanswered items in italic grey.
- **Thank you:** replaces the form inside the sheet, headed in section-title type, written out by the pen.

### Progress Line (signature)
A 1px rule track between the first and last points, with a 2px card-ink line over it that scales forward (`scaleX(var(--done))`, 0.8s `cubic-bezier(.65, 0, .25, 1)`) as each step is reached. Points are 19px circles: done filled with card-ink, the current one ringed (2px border, pale fill, 5px halo at 14%) with its name in night, the ones ahead open with sepia names. Done steps are buttons that return to that step. On phones the names collapse to points with "Step n of m" written beneath.

### Inputs / Fields
- **Style:** field-fill, 1px field-line border, 3px radius, 11px 14px padding, 16px text in night, light colour scheme.
- **Focus:** border turns card-ink with a 3px card-ink ring at 14%.
- **Error:** border and message in error, checked only after the first attempt to leave a step, then live; a summary under the step nav.

### Reading Picks
Field-styled rows (3px radius) with the reading's engraving at left (88px column, 42px tall), the name in Anaktoria 21px and its format in 13.5px, and an 18px ring at right. Hover darkens the border to card-ink; chosen gets chosen-fill, a doubled card-ink border and a card-ink dot.

### Segmented Switch and Chips
- **Segments:** three equal cells sharing one field-line border (stacked on phones); the chosen cell fills with card-ink and on-ink text.
- **Priority chips:** 40px near-square buttons; tapping order is importance, shown as an 18px card-ink badge with the number (settles in over 0.32s); chosen gets chosen-fill and a card-ink border.

### Date Picker
A field-styled panel (4px radius): month and two 32px hairline arrows over a 7-column grid of near-square day tiles (#ece2d3, chosen in card-ink with on-ink text; unavailable days bare and dim; today a 3px dot). Beside it (below on phones) the chosen day written out in the date numeral, wiped in from the left (0.5s) when chosen.

### Navigation
- **Hero menu:** Anaktoria text links in night (1.4vw, 17px at 1000px and below); on hover or focus the word turns card ink and the four-point star appears just before it (half the text size, .8em to its left, growing and turning upright over .45s; user choice 2026-12-01, replacing an underline) (Daily Card, a placeholder for the parked daily draw, was removed on 2026-11-30); hidden on narrow screens.
- **Compact bar:** once the landing menu has scrolled out of view (110px down) and until the visitor is back at the top, a solid 56px strip stays at the top of the window (revised 2026-11-24: it used to appear only on scrolling up and hide on scrolling down, which flickered with trackpads and small wheel movements, and it dropped away at the very bottom of the page). The strip (52px on phones) is the collage paper with a fine ink rule below, carrying the wordmark in ink (back to top) and Offerings and Reviews in sepia Anaktoria 18px; the section in view turns card ink and keeps the hero menu's star lit (`aria-current="location"`; underlined until 2026-12-01, when the user asked for no underlines in the header); hovering a link turns it card ink with the same star as the hero menu. (Revised 2026-11-24: it was a translucent rust-brown strip, which let the page show through and sat foreign on the collage paper.) Hidden and inert otherwise; a fade with reduced motion.
- **Same-page links** glide with Lenis (1.3s, quartic ease-out), update the address and move focus to the section without a ring.

### Motion Layer
GSAP 3.15.1 with ScrollTrigger and Lenis 1.3.27, vendored in `js/vendor/`; the site has no build step.
- **Nyala star pointer (28 November 2026, selected mockup 3):** an 18px four-point star follows the mouse directly, centered on the pointer position with no trailing movement. It turns 45 degrees over links, buttons, labels, disclosures, and the interactive book pages. Night ink is the default; dark framed buttons, the closing band, and exposed book boards use cream. A thin contrasting outline keeps it readable over artwork. `js/cursor.js` preserves native cursors for text fields, selects, browser-managed controls, disabled controls, and editable content. It hides on keyboard navigation, blur, context menus, and leaving the window, restoring the native cursor. Touch and pen input keep their native behavior; custom rendering is restricted to a fine mouse pointer with hover. Reduced motion removes the state transitions. The native cursor is hidden only while the custom pointer is visible, so failed scripts leave the normal cursor available.
- **Butterfly wings (28 November 2026):** the Birth Chart + Tarot engraving flaps both wings in a 1.6-second two-beat flutter. Three clipped layers of the original `butterfly.webp` separate the wings from the stationary body and antennae. The wings fold inward with perspective around the body's center and darken slightly as they close; the figure retains its original 800:482 aspect ratio and fixed caption position. `js/butterfly.js` starts the CSS loop when the figure is visible and pauses it offscreen or in a hidden tab. Reduced motion narrows the fold from 66 to 44 degrees and slows the cycle to 2.8 seconds. No new artwork is generated.
- **Cocoon stirring (28 November 2026):** the Birth Chart engraving now suggests movement inside the shell: paired pressure pulses and brief twitches around its attachment, followed by a rest in a 4.4-second loop. The original `chrysalis.webp` is split into a stationary twig and a moving shell inside an inline SVG. `cocoon-pressure-map.svg` is a soft, localized displacement map that bulges opposite sides without deforming the twig. `js/cocoon.js` uses the existing GSAP library, starts only while the figure is visible, and pauses offscreen or in a hidden tab. Reduced motion decreases pressure and rotation and slows the cycle. The SVG frame and caption keep their positions; no new artwork is generated.
- **Caterpillar walking (28 November 2026):** the Digital Tarot engraving uses the original `caterpillar.webp` inside an inline SVG. Five clipped feet step in a staggered 1.1-second cycle with larger foot swings and a clearer body inching movement. The body mask leaves small overlaps at the joints so the feet remain attached. CSS animates only inner SVG groups, preserving the figure's size and caption layout. `js/caterpillar.js` starts the loop when the figure is visible and pauses it offscreen or in a hidden tab. Reduced motion holds the body still and gives the feet a smaller, slower 1.65-second cycle. No new artwork is generated.
- **Soft section edges (28 November 2026):** the top and bottom of the Readings and Reviews backgrounds blend into the common collage paper, matching the landing collage's fade. A 72–160px feather and a masked paper overlay with 8px backdrop blur soften only the background layer. Reviews' warm paper base sits inside that layer so its color also blends across section boundaries. The plate, book, controls, and text stay sharp; the feather becomes narrower on phones.
- **Distinct section videos (28 November 2026):** Readings uses a botanical specimen collage (`assets/Background/nyala-readings.mp4`) with independently drifting caterpillar, chrysalis, butterfly, and embossed wheel artwork. Reviews uses three drifting journal leaves and two embossed symbols (`assets/Background/nyala-reviews.mp4`). Neither video uses hero footage. The Reviews paper is warmed to `hero-paper` (#e9e6d9), sampled from a neutral area of the landing video, with the same paper texture. Both are silent 12-second, 60 fps loops; the camera and each artwork layer return to their starting positions at the loop point. Phones receive smaller 960 × 540 encodes and crop Readings toward the butterfly and chrysalis; each composition has a still poster. `js/ambient-paper.js` plays only the most visible section's video, pauses in a hidden tab, and slows playback to 65% when reduced motion is requested. The plate, book, and text remain still. `tools/section-scene-readings.html` and `tools/section-scene-reviews.html` are the editable compositions; `tools/build-section-video.ps1` renders them into videos and posters.
- **The pen** (`js/ink.js`): headings letter by letter (0.025s apart), other text word by word (0.03s), each stroke clipped in from the left over three strokes' time; framed buttons drawn across (0.7s); engravings sketched in on a slant (a moving mask, 1.1s) with their figure numbers after; the ledger drawn across (1.4s); list stars with their lines. Pieces start once at 90% of the viewport, 0.12s apart, in reading order. In-place reveals, so they also play with reduced motion. Pieces are held by `.ink-pending` until prepared, with a 2.5s CSS failsafe; without scripts everything shows.
- **Booking** (`js/booking-motion.js`): the heading and line written on arrival; the line rewritten when the reading changes; each step and newly needed question unfolds (0.5s, 14px rise; a fade with reduced motion); the chosen date wiped in; the thank-you written out.
- **The guest book opens** (`js/guestbook.js`, user request 2026-11-26, after a stock "opening book" clip): until it first comes into view (its centre at 65% of the window) the book lies closed, on the right with its spine down the middle (one page at a time: over the page). Its cover is the cream parchment board described above, titled Reviews, with an ornamental border, the High Priestess in rust ink, the TheNyala signature, and leather along the hinge. The cover swings over the spine (1.4s, power2.inOut, darkening to 45% as it rises), five blank leaves turn after it (0.85s each, 0.14s apart, from 55% of the cover's swing; three on phones), and the book settles at its opening pages; the leaves and boards cross-fade to the book itself (0.45s), the turn controls fade in, and the writing begins. While closed the book's own cloth gives way to two boards (the back board under the pages, and the cover, whose inside becomes the left board), so nothing is clipped as the cover swings. With reduced motion it still opens, flat, at 0.6 the time, with half the shading and two leaves.
- **Page sheet:** leaving, a sheet of the orange paper slides up over the page (0.46s); the next page opens under it and it lifts away (0.75s), and the first writing waits for it. A cross-fade with reduced motion.
- **Lenis** smooth scrolling on GSAP's ticker; follows reduced motion itself.
- **The landing video always plays**, with reduced motion too (user decision 2026-11-30: it is the collage itself, a calm silent loop). Like the other background videos it pauses when out of view or in a hidden tab (`js/living-collage.js`, only the most visible video decodes); the other background videos still rest on their posters with reduced motion, and the hero's scroll drift stays off.

## Do's and Don'ts

### Do:
- **Do** lay every new section on the collage paper as an object made from one of the client's papers, with an edge and a warm shadow from the Shadow Vocabulary.
- **Do** use card-ink for every chosen, done, focused and linked state, and night for text.
- **Do** set headings, captions, prices, lists and button labels in Anaktoria with `font-synthesis: none` and contextual alternates off; keep Hanken Grotesk to form controls.
- **Do** use the matte Fine flourish button for actions and text links for secondary moves; keep the fill transparent and use cream borders and text on dark grounds.
- **Do** cut new ground marks from the client's collage with `tools/build-collage-assets.mjs` and keep a provenance `.json` beside every shipping raster.
- **Do** keep proof honest: "Price coming soon" until prices exist, and the guest book blank until real, permission-approved reflections exist.
- **Do** let new pieces be written in by `js/ink.js` as in-place reveals, and give every moving effect a reduced-motion form.

### Don't:
- **Don't** give a section an orange or dark brown ground; orange is only the page-turn sheet, dark brown only a cover or the closing band.
- **Don't** invent review quotes, names, avatars, photos or ratings.
- **Don't** set a small label above a heading; a plate number is a corner folio, a figure number a caption under its figure.
- **Don't** use hard offset shadows, cool grey shadows, glows or gradient text.
- **Don't** recolour or redraw the client's artwork (collage, engravings, intake stationery, papers). The button frame's matte rust tint is explicitly approved; preserve its original contour.
- **Don't** bring back the retired pieces (three pricing leaves, review scrolls and avatars, the colored card fan, the long scroll-box intake, the embossed symbol layer, the rust-paper ground) without the client asking.
- **Don't** use pill shapes or rounded web cards.

## How it got here

- **2026-10-30 to 11-09:** the site began as a forest painting (retired), then moved to the client's rust/terracotta paper with an embossed frame, cream type, lace service cards and a dark intake box; Anaktoria replaced The Nyala Font for headings on 11-17. The landing collage and its video (1920×1080, CRF 18) were adopted for the hero on 11-09 and 11-17; the hero has not changed since.
- **2026-11-18:** scroll writing, pricing leaves and review scrolls were added on the rust paper.
- **2026-11-24 (morning):** the motion layer (GSAP, ScrollTrigger, Lenis, compact bar, page sheet, magnet) was added without changing the look.
- **2026-11-24:** the user moved everything below the hero, and the booking page, onto the collage's own paper. Readings became the specimen plate, Reviews the honest guest book, the intake a stepper on the client's stationery; orange and dark brown became accents. Earlier assets (`assets/paper*.jpg`, the embossed `assets/deck/` cards, `_parked/js/paper-symbols.js`, `_parked/js/review-stories.js`) are kept but no longer define the system.
- **2026-11-24 (later):** the guest book's pages left the 1902 journal scans for the plate's paper with a soft deckled edge and rules drawn in card-ink (user decision).
- **2026-11-26:** the guest book was bound as an old ledger (leather corners and spine, curved leaves over a stack of edges, headbands, a ribbon) and given its opening: closed until first seen, then the cover swings open and the leaves flutter after it (user choices, from mockups).
- **2026-12-01 (search):** an SEO pass after an audit. The home page title and description name what people search for ("Online Tarot & Birth Chart Readings"); every page has a canonical link, Open Graph and Twitter tags (`assets/social/thenyala-share.jpg`, 1200x630, cropped from the collage); the home page carries JSON-LD (Organization, WebSite and a Service per reading, no prices or ratings until they exist; no FAQPage, since Google retired FAQ results). `robots.txt`, `sitemap.xml` and an on-brand `404.html` were added, and the parked draft pages carry `noindex`. A "Questions before you book" section sits between Reviews and the closing band: a section title, then five folded questions between inked rules (Anaktoria 20px card-ink questions, 18px lede-brown answers, max 760px), each answer taken from the readings, the intake and PRODUCT.md. The heavy files were lightened, originals kept: the landing video 36MB to 5MB (`nyala-hero-web.mp4`, with a 2MB `nyala-hero-mobile.mp4` at 640px and below), the collage, intake paper and orange paper from PNG to WebP (3MB, 3MB and 2.6MB to 189KB, 206KB and 50KB), and Anaktoria to WOFF2 (624KB to 176KB, the TTF kept as a fallback). A privacy policy draft waits in `docs/privacy-policy-draft.md` for the business's own details.
- **2026-12-01 (later):** the "Questions before you book" section was removed at the user's request; the rest of the SEO pass stays.
- **2026-12-01 (speed):** a second SEO check found the hero's paper-unfold panels (`js/paper-theatre.js`) loading the 3MB original collage PNG. They now use the preloaded 189KB WebP of the same image, which took the home page from 7.5MB to 4.5MB and its largest paint from 7.3s to under 1s locally.
- **2026-12-01 (phone hero):** on phones the desktop video was cropped to its left 59%, cutting off the right-hand collage pieces (user report from an iPhone). A separate phone cut replaces the scaled-down `nyala-hero-mobile.mp4` (now unused), with a matching still for the hero and the paper unfold.
- **2026-12-01 (guest book samples):** the public book (no reviews yet) still showed ruled "Reflections" pages, while `?preview=1` showed the new review page; the user saw it as the old layout. At the user's direction the labeled sample pages now show for every visitor until real reviews exist (the `?preview` switch and the note under the book are gone), the book ends at the last review with no blank pages to turn to, and with no reviews at all it doesn't turn. A page with no review takes the review page's form (`NyalaReviewPage.blank` in `js/review-page.js`).
- **2026-12-01 (header underlines):** the user didn't like the underline still showing in the header. The compact bar's section in view now keeps the four-point star lit instead of an underline (the colour alone wouldn't mark it), and "Compare the readings" on the booking and contact pages lost its underline and takes the same star on hover.
- **2026-12-01 (phone video fills the hero):** the user liked the phone layout but not the video sitting in a box with a hard top edge and a faded foot. The phone cut became a tall 1080x2600 frame that runs behind the whole hero: the same collage band where the layout's collage was, with the collage's own stained paper (still, half saturation, mirrored) feathered in above and below; 2.9MB against 2.7MB. Its URLs carry `?v=20261201-fill` so phones don't keep the old cut.
- **2026-12-01 (guest book paper backing):** on an iPhone the book sometimes showed every page's writing stacked on the bare walnut boards: the paper is drawn on `.book-page::before` under the deckle mask, whose SVG noise filters the phone sometimes failed to draw, leaving the paper transparent. Each page now carries a plain paper backing set 22px in (inside the deckle's reach, so it's covered whenever the deckle draws); a failed deckle now leaves plain-edged paper, not a see-through page.
- **2026-12-01 (Offerings):** at the user's choice the Readings section is called Offerings: the menu, compact bar and footer links, the section heading (was "Readings and Offerings"), "Compare the offerings" on the booking and contact pages and "The offerings" on the 404 page. The anchor stays `#readings`, so links already shared keep working; each reading keeps "Reading" in its name.
- **2026-12-01 (smoother metamorphosis):** the user asked for smoother transitions between the caterpillar, the chrysalis and the butterfly on the Offerings plate (`js/site-scenes.js`). Frozen frames showed the stand-ins 8% larger than the real figures, the real chrysalis and butterfly vanishing at the start and blinking back in 0.25s at the end, a jittery shake (0.1s jolts), a stop-start flight, the butterfly landing with its wings folded edge-on, and on phones the scene playing centred while the real chrysalis sits at the left. Now the stand-ins take each real figure's exact size and place; the real figures fade out and back in; the caterpillar ripples as it crawls, curls and cross-fades into the chrysalis under the silk; the chrysalis sways from its twig in four slow swings; the butterfly flies to its place in one arc with its wings settling flat and lands on the real butterfly, whose flutter restarts from flat. At 1100px and below it plays on the chrysalis itself (the paper opening centred on it, its print the chrysalis's size), the butterfly flies off as the real chrysalis returns, and the idle start is gone (7.05s to 6.05s; 7.15s on desktop).
- **2026-12-01 (no rule under the buttons):** at the user's request the hairline rule above each reading's "What's included" (and "Both readings in one, live") is gone; the button's own margin spaces the list from it.
- **2026-12-11 (ad readiness):** the user asked to make the site ready for ads. `js/site.js` holds the settings (a Formspree endpoint, a Meta Pixel ID, a Google tag ID; each part stays off while empty) and does the work: both forms send through it with a Sending state and a plain error that keeps the answers, carrying where the visitor came from (UTM tags, fbclid, gclid, landing page, referrer); the tags load only after the visitor says yes in a consent bar (`css/site.css`: a slip of the collage paper at the foot of the window, two equal buttons), and send page view, view_offerings (Meta ViewContent), begin_booking (InitiateCheckout), booking_sent (Lead / generate_lead) and message_sent (Contact / generate_lead). `privacy.html` is built from the draft, with the details only the business can give highlighted and noindex until they are filled in; it is linked from the footer, from a line under each form and from the consent bar. The long sample reflection in the guest book no longer shows a cut line of letter tops: its scroll box fades at the foot.
- **2026-12-28 (backend on Supabase):** the forms are stored in Supabase, and the reader gets both an email per form and the list in the dashboard. No Supabase key is put in this site (a rule for any future backend work): `js/site.js` posts each form to the `nyala-submit` Edge Function (source in `supabase/functions/nyala-submit/`), which accepts only TheNyala's own pages, checks and caps every field, drops bots that fill the hidden "company" field (`.trap` in `css/site.css`), saves to `nyala_intakes` / `nyala_messages` (row security on, no public access; migration copy in `supabase/migrations/`), and emails the reader through Resend once its secrets are set. The privacy policy names Supabase (servers in Japan) and Resend, and the spam code.
- **2026-12-28 (attribution and floods):** from a reviewer's request. *Floods:* the first limits counted and then saved, so 99 of 100 forms sent at the same moment got in. `nyala_save_form` now counts and saves in one step; every form needs a signed pass the page asks for (3 seconds to 2 hours, one form); past the limits in `nyala_guard` forms are kept as `held`, unannounced, then refused, so a flood does not lock real clients out; refusals are totalled in `nyala_blocked` and the reader gets one email. Checked with 1,000 forms at once. `nyala_guard.require_pass` makes the pass compulsory (on once these pages are live). Resend is on hold by the user's choice: no emails or alerts are sent, and its sentence is out of the privacy policy until it is switched on. Tests: `node --test supabase/functions/nyala-submit/*.test.ts`. *Attribution:* each form carries the campaign, ad set, ad, click ids (whole) and referrer of the visit; with a yes in the consent bar, the first and latest ad or link are remembered for 90 days and the booking is credited to the latest ad. The bar now also appears for visits from an ad or tagged link. `nyala_leads` lists every form with its ad; `nyala_ad_results` totals them per ad and month.
- **2026-12-28 (admin page):** `admin.html` is where the CEO's assistant reads bookings and messages, replies by email and marks each as replied, done or spam; `held` ones wait in their own tab. The user keeps Resend on hold, so the assistant opens the page to see new ones until a notice (Slack or Gmail, with no client details in it) is set up. The page is quiet on purpose: the site's paper, inks and faces, no artwork or motion, and it loads nothing from other sites (a content security policy enforces it), so no ad tag may be added there. It talks only to the `nyala-admin` Edge Function, with TheNyala's own accounts (`nyala_admins`): a password plus an authenticator code, limited tries, sessions of 12 hours or an hour unused. People are added or reset with `select public.nyala_admin_invite('email', 'Name');` in the SQL editor, which returns a one-time setup link. Client-written text is only ever set as text. Class names must not repeat those in `css/style.css` (`.sheet` drew the intake's frame over the answers). Practice copy: `node tools/admin-demo.mjs`; tests: `node --test supabase/functions/nyala-admin/*.test.ts`. The same work found that the forms' function dropped the three-question reading's answers (`question_1` to `question_3`: digits weren't allowed in field names); a test now checks every field on the booking page.
- **2026-12-28 (paying by QR):** the user's choice over a payment company: QR pictures on the site, and the assistant checks each payment. Clients pay before they send: "Payment" is the booking form's last step, after "Check your answers" (price, QR pictures, and one field for the receipt's reference number, which is required). Prices and pictures live in `js/pay-settings.js`, pictures in `assets/pay/`, and both pages draw them with `js/pay-methods.js`. While a reading has no price or there are no pictures, the step shows dashed "QR code coming soon" frames, says paying opens soon, and lets the form go without a number, so no client is stuck. The answers are kept in the tab (sessionStorage) until sent, because paying on a phone means leaving for another app and the browser may reload the page. `pay.html#CODE` stays for a payment link the assistant sends to someone who hasn't paid. The client can only say they've paid (`pay_state` "sent"); only the admin page can mark it `paid`, after the assistant sees the money in the business's own app, and it warns when one reference number was given for two bookings. The payment page never shows a name, email or answers, since anyone with the link can open it. On phones it suggests a screenshot, because a phone can't scan its own screen and saving pictures often fails inside the Facebook and Instagram apps.
- **2026-12-28 (inside the intake frame):** shown three mockups, the user chose to keep the border as it is and redo only what is inside it. `css/intake-form.css` (loaded last, every rule for the booking page only) holds the new inside; the border, its size, the page heading and the progress line are unchanged. The step title sits centred in the top arch and Back and Continue in the bottom arch, so the ornament's own space is used. Labels are 16px, hints and errors 15px, fields 17px and 52px high with a darker outline (`#97765f`); text boxes grow with the answer. Topics are an even two-column grid with a round number for each choice. How sure the client is of the birth time is ten numbered buttons (`.sure`) instead of a slider, which was hard to set on a phone and showed no scale. Step one's closing note says that payment is the last step; the privacy line takes that place on the other steps. When changing sizes, check that no text meets the curls: they reach 24% of the frame's width in from each side at the shoulders of the arch, so phone titles, the thank-you and its button scale with the frame (`cqi`).
- **2026-12-29 (own domain):** the site moved to `thenyala.com`, bought at Squarespace, which only holds the domain: its DNS sends `thenyala.com` (four A records) and `www` (a CNAME) to GitHub Pages, and the `CNAME` file here names the domain, so don't delete it. The domain's MX and TXT records run the business's Google email and must stay. The old github.io address forwards. Every canonical, share, structured-data, sitemap and robots address uses the domain, and `nyala-submit` and `nyala-admin` accept forms and sign-ins from `https://thenyala.com` (not from `http`).
- **2026-12-29 (email notices):** the hold on Resend is over. Each booking or message sends the assistant one short email, from the verified domain `mail.thenyala.com` (a subdomain, to stay apart from the business's Google email). By the user's choice it holds no client details: only that something arrived, which of the three readings it is for, whether a payment reference was given, and the admin page's address. A test in `supabase/functions/nyala-submit/index.test.ts` keeps it that way, and `privacy.html` tells clients the same, so change all three together. The key and both addresses are Supabase secrets, never in this repo.
- **2026-12-29 (bookings and messages apart):** at the user's request the admin page lists the booking form's and Contact us's separately: a two-part switch above the status tabs, each side with a count of what still needs someone (new, held, or a payment to check). The browser tab's number adds both, so a message isn't missed while Bookings is open. Payments belongs to Bookings only. `nyala_admin_list` takes `p_kind`; without it both come back together.
- **2026-12-29 (privacy page finished):** the owner gave the name, country and contact address, so the page is open to search engines and in the sitemap. It promises that booking answers are deleted 12 months after the reading and contact messages 12 months after they arrive. Nothing deletes them by itself yet: that has to be in place before December 2027.
- **2026-12-29 (Google Tag Manager):** from a reviewer's suggestion, the person running the ads adds the Meta Pixel and Google's tags in Tag Manager (container `GTM-5ZSFMWJQ`), so the site no longer has its own loaders for them. `js/site.js` loads it only after a yes in the consent bar, which every new visitor now sees, and gives it four events (view_offerings, begin_booking, booking_sent, message_sent) with nothing a client typed. It stays off the payment page (`data-no-tags`), whose address holds the booking's code, and off the admin page.
- **2026-12-29 (addresses without .html):** at the user's request the pages are linked and listed as `/`, `/book`, `/contact`, `/privacy`, `/pay#CODE` and `/admin`. The files keep their names: GitHub Pages opens `/book` from `book.html` by itself, and so do `tools/serve.ps1` and `tools/admin-demo.mjs`. Write links the short way (`href="book"`, `href="./#readings"`), and keep canonical links, sharing tags, structured data and the sitemap on the same addresses. Old `.html` links still open; `js/site.js` (and `js/admin.js`) then tidies the address before a visit is recorded or measured. `/book/` with a slash at the end doesn't exist and shows the lost page.
- **2026-12-29 (the tab says TheNyala first):** at the user's request the home page's title starts with the name: "TheNyala — Online Tarot & Birth Chart Readings". The words after it stay, because they are what search results show and match. The other pages keep "Page — TheNyala". The same edit repaired six question marks that stood where a dash or an apostrophe belonged (three in the offerings' answers, three in the structured data).
- **2026-12-29 (a quieter top bar):** at the user's request "Compare the offerings" is gone from the top bar of the booking, contact and privacy pages. The wordmark still leads back to the home page.
- **2026-12-29 (the receipt's number is always asked for):** at the user's request a booking can't be sent without the reference number, even while there are no prices or QR pictures. The payment step then says that intakes can be sent once paying opens, and points to Contact us. In GoHighLevel, bookings therefore arrive under Payments (or Held). The function still accepts one without a number, for pages opened before this change.

## Unselected UI and UX studies

The current landing-text experiment is the [live scroll morph](mockups/motion/morph.md): whole words from the original headline and introduction gently separate, stretch, blur and dissolve with scroll position, then reform on return. It preserves the current layout, typography, artwork and action button. The range follows the text's actual position on desktop and phones. This remains an isolated test, with an explicit full-motion demonstration link and a reduced-motion fade fallback; it has not been applied to the production home page.

On 28 November 2026, three isolated concepts were created in [`mockups/ui-ux/`](mockups/ui-ux/README.md) at the user's request: the field journal, the reading desk and the open folio. They explore clearer service comparisons, optional question-led guidance and a book-based navigation structure while preserving Anaktoria, the client's artwork and the warm paper/rust identity. The comparison gallery includes desktop and phone previews. These studies do not change the active design system; a direction has not yet been selected.

The user subsequently clarified: preserve the current UI and provide animation mockups instead. The UI studies above are historical, superseded exploration. The current proposal is the [animation-only viewer](mockups/motion/README.md), with Ink on paper, Living collage and Turning chapters applied to generated copies of the actual website. They vary reveals, shallow art depth, section focus and page/step transitions; the production layout, artwork, typography, copy and controls remain the reference. No motion direction has been selected for rollout.

## Answer and AI search readiness (4 December 2026)

The three existing offering disclosures include a short answer in HTML before their inclusion lists. These explanations use the supplied formats, durations and birth-data requirements. Their collapsed layout, artwork and typography stay intact. `css/search-content.css` gives the new paragraphs the existing reading face and ink. Stable service anchors connect the Organization, WebSite, home WebPage and three services in JSON-LD; intake and contact carry page entities. The visible closing description and service entities identify worldwide online clients, as confirmed by the owner. Sample review pages stay visibly labeled and carry Google?s `data-nosnippet` control; no Review or AggregateRating markup is generated. See `docs/search-readiness.md` for the audit, evidence and remaining account/content work. These changes are local until explicitly published.
