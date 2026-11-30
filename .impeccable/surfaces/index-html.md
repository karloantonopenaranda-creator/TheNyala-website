---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Home page: the landing collage, then the readings plate and the guest book

Living Collage selected and applied (28 November 2026): the current animation layer is `js/living-collage.js` plus `css/living-collage.css`. The existing collage has shallow scroll depth, specimens settle softly, and the book shell has a small desktop tilt. The landing video no longer follows the cursor (user decision, 29 November 2026). Forms use short arrivals; navigation uses a cream-paper crossfade. This replaces the old ink-writing entrances. Original layout, font, artwork, copy, specimen loops and book mechanics remain. Reduced motion uses short fades and still backgrounds; `?full-motion=1` explicitly enables the selected effect for a visit without changing system settings. The scroll morph is still an isolated test.

Pointer (28 November 2026): the client selected the Nyala star mockup. The 18px star follows the mouse directly and turns 45 degrees over actions. It uses cream on dark surfaces and a fine contrasting outline over artwork. Text-entry and native controls keep their normal cursors. Touch and pen input remain native. The same behavior is used on booking and contact pages.

Butterfly motion (28 November 2026): the original Birth Chart + Tarot engraving has two wings that fold inward and reopen in a 1.6-second flutter. Its body and antennae stay still. The caption and figure frame keep their positions; the loop pauses offscreen and in hidden tabs. Reduced motion uses a smaller fold over 2.8 seconds.

Cocoon motion (28 November 2026): the Birth Chart engraving's twig remains still while the shell gives paired pressure pulses and short twitches, then rests. An SVG displacement map preserves the original artwork and suggests movement within it. Its 4.4-second GSAP loop pauses offscreen and in hidden tabs; reduced motion decreases movement and speed. The caption stays fixed.

Caterpillar motion (28 November 2026): the Digital Tarot engraving's original artwork has five separate stepping feet and a small body inching cycle. The 1.1-second CSS loop starts automatically while the figure is visible and pauses offscreen or when the tab is hidden. Reduced motion uses smaller steps over 1.65 seconds with a still body. Its frame, figure number, and caption keep their positions.

Viewport refinement (27 November 2026): on desktop, the landing video fills a hero capped at 100svh; lower decorative artwork is cropped under the fade in wide, short windows, keeping the collage edge to edge. Its headline and action scale down in those windows. The specimen plate uses tighter desktop spacing at heights up to 950px. Each specimen keeps its name, purpose, price, format, and action visible, while its included items open from a native `<details>` summary. The book narrows and its outer spacing tightens in short desktop windows. Phones keep the stacked reading order and natural vertical scroll. Expanding details may lengthen the section, by design.

Background motion (28 November 2026): Readings and Reviews use separate, silent 12-second, 60 fps videos behind the plate and book. The client's caterpillar, chrysalis, butterfly, and embossed wheel drift independently in Readings; journal leaves and embossed symbols drift in Reviews. Reviews paper matches the landing video's warm neutral tone. The camera and art layers meet at the loop point; the printed content stays still. Playback pauses offscreen and in hidden tabs. Reduced motion slows the videos. Separate posters cover loading. The backgrounds blur and feather into the common paper at their top and bottom edges; the plate, book, and text remain sharp.

Visitor mode: Persuade. Audience: people at a crossroads looking for a one-to-one tarot or birth-chart reading. Job: understand the three readings, choose one confidently and calmly, start the intake. Proof on hand: the client's own artwork only; no reviews, prices, reader name or photos yet (placeholders stay honest).

Constraints kept: the landing hero (collage video, headline, Find Your Path) is unchanged; three readings with their real formats and included items; "Price coming soon" until prices exist; no highlighted reading; each "Choose this reading" opens book.html?reading=tarot|chart|combo; Reviews shows no invented quotes, names, avatars or ratings. User decisions (2026-11-24): collage paper all the way down (orange and dark brown become accents); Reviews becomes an honest guest book until real, permission-approved reflections exist.

## Direction contract

THESIS: The three readings printed as one naturalist's plate from the client's engravings (caterpillar, chrysalis, butterfly), compared by scope on a single sheet; it refuses three equal pricing columns and the repeated heading, card fan and card row the old Readings and Reviews shared.

OWN-WORLD: The landing collage carried on: cream collage paper with coffee splashes cut from the collage, sepia ink rules, the engravings printed in card ink #6e1f12 on an old book-page plate with ghost text and a double ink border; Anaktoria for plate numerals, titles and captions; the client's framed button; cream stationery and an ornamental rust frame on the Reviews book cover, with the embossed High Priestess motif and Reviews title, and walnut wood grain around its inside pages; dark brown cloth for the closing band.

STORY: The visitor sees three figures on one plate, grasps they differ by scope (a question, your patterns, the whole picture), reads each caption (who it is for, format, price, what's included) and chooses with its framed button; below, an open guest book says honestly that reflections will be kept there; a dark closing band offers to begin.

FIRST VIEWPORT: As the section enters at 1440x900: the plate, about 1240px wide, on collage paper; the plate number as a folio, "Pl. I", in its top-right corner (amended in build: a label above the heading is an eyebrow, which the craft floor bans), and top left "Readings and Offerings" at about 58px and a lede of about 480px; Fig. III butterfly high right, Fig. II chrysalis centre, Fig. I caterpillar low left, joined by a dotted line rising left to right; each caption and framed button under its figure.

FORM: Specimen plate, position 3 of my ordered list; seed:264d7a8d4923fec6. Signature interaction: the dotted growth line draws through the three figures as the plate scrolls through view, and each engraving is sketched in as the line reaches it.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Selected button (29 November 2026): Fine flourish, option 3. The original frame is tinted matte rust over the page background, with centered Anaktoria text and no star, highlight, or shadow. The home, reading, contact, intake and return actions share this style. The fill is transparent in every interaction state; the dark footer uses cream ink for its border and text.
