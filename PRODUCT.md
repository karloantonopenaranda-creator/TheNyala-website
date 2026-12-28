# Product

<!-- impeccable:product-schema 1 -->

## Platform

Local review behavior (1 December 2026): loopback hosts automatically enable the selected motion and clearly labeled review samples, so opening `localhost:8080` shows the complete approved design. Explicit `full-motion=0&preview=0` tests public defaults. Public hosts continue to respect the visitor's motion preference and show no samples by default.

web

The landing artwork is now a silent looping background video from the supplied Nyala MP4, with the existing collage as a fallback. It autoplays inline on phones and pauses off-screen. It adds no controls or changes to the reading/booking flow.

The selected Paper Theatre direction is now part of the main site (1 December 2026), over the established Living Collage layout. The hero unfolds and its letters morph with scrolling. The readings settle as an intact sheet and perform the original-art metamorphosis. Butterflies emerge from inside the opening Reviews book, which stays grounded on walnut boards. Generated circles, book wings and whole-book pointer tilt are removed. The original video, typography, colors, service copy, buttons and form behavior remain.

Readings and Reviews keep their distinct background videos and soft edge fades. Only the most visible background plays; offscreen and hidden-tab media pause. Reduced motion removes the added choreography and holds section backgrounds still, while the original hero video continues playing as requested on 30 November. The landing video never follows the pointer. An explicit `?full-motion=1` enables the accepted motion for that visit.

The caterpillar in the Digital Tarot offering now walks in place using animated layers of the original engraving. Its feet step in sequence with a slight body inching motion. The loop starts automatically on screen, pauses offscreen or in hidden tabs, and remains still on the home page with reduced-motion preferences.

The cocoon in the Birth Chart offering now stirs as though something is moving inside: its shell bulges softly and gives occasional short twitches while the twig stays still. It uses the original engraving, pauses outside the viewport and in hidden tabs, and remains still on the home page with reduced-motion preferences.

The butterfly in the Birth Chart + Tarot offering now flaps its wings while its body and antennae remain steady. It uses layers of the original engraving, starts automatically on screen, pauses offscreen or in hidden tabs, and remains still on the home page with reduced-motion preferences.

The client selected the Nyala star pointer on 2026-11-28. It appears for a mouse with hover on the home, booking, and contact pages, turns over interactive elements, and adapts its contrast on dark surfaces. Text fields, native controls, touch, and pen input keep their normal cursors and behavior. Reduced motion removes the pointer's transitions.

Desktop layout now keeps the landing section within the viewport and fills it edge to edge on wide, short screens. The Readings plate presents all three offers together, with each included-items list available through a native disclosure. The Reviews book uses a smaller desktop width and outer spacing in shorter windows. Phones retain vertical scrolling so the text remains readable.

Current page structure (redesigned 2026-11-24): `index.html` contains the landing hero, Readings and Offerings (one specimen plate), Reviews (an honest guest book) and a closing band, as consecutive scrollable sections on the landing collage's own paper. Reviews navigation targets `#reviews`; `reviews.html` redirects to that section for old links. Booking remains on `book.html`. Review content is still a clearly labeled draft awaiting real client feedback.

The Reviews book cover (selected 2026-11-28) uses cream intake stationery, the ornamental rust border, the embossed High Priestess, and the title Reviews. The inside boards use visible walnut wood grain. The dark brown paper remains in the closing band; Reviews itself sits on warm collage paper.

The intake (`book.html`) is shown one step at a time since 2026-11-24 (Your reading, About you, then the steps the reading needs, then Check and send with a way back to change each answer), on the supplied cream paper and ornamental rust border in `assets/Intake Form/`, under an inked progress line. Every field, condition, message and value is unchanged; submissions are still not delivered anywhere.

## Stack

Static HTML/CSS/JS: `index.html`, `book.html`, `contact.html`, `css/`, `js/` and `assets/`. GSAP 3.15.1, ScrollTrigger and Lenis 1.3.27 are vendored in `js/vendor/`; no framework, install or build step is required. `js/experience.js` coordinates the main scene preference; `js/site-scenes.js`, `js/paper-theatre.js` and `js/book-flight.js` own the selected home choreography. `js/guestbook.js` and `js/review-page.js` own book mechanics and one-reflection leaves. `js/living-collage.js` manages video playback, form entrances and the paper crossfade; `js/motion.js` manages scrolling and navigation. Booking/contact logic remains separate. Optional tools prepare artwork. Historical mockups are archived and their entrypoints redirect to the main site. See `docs/local-consolidation.md`.

## Users

Primary audience confirmed 4 December 2026: clients worldwide. Position the services as online; do not invent a physical business address or restrict discovery to a Philippine city. ?GEO? in the search work means generative engine optimization, not geographic targeting.

People seeking personal guidance through tarot and astrology who want to book a one-to-one reading. They arrive curious or at a crossroads (love, work, a decision, a life chapter), want to understand what each reading offers, and then book by filling in an intake form.

## Product Purpose

TheNyala is a tarot reading and birth-chart (astrology charting) business. The website explains the readings and lets a visitor choose one and submit the intake details the reader needs before the session. Success means a visitor confidently picks the right reading and completes the intake.

## Positioning

Readings are one-to-one, prepared in advance from a structured intake (birth details, questions, focus areas in priority order), rather than instant or automated readings. Each is delivered either as a written reading (PDF) with an audio recording, or live by video call.

## Operating Context

- Delivery (from the client's service cards, 2026-10-30): **Digital Tarot Reading** as a PDF with an audio recording (the one- and three-question formats) or a live 30-minute video session; **Birth Chart Reading** as a PDF with an audio recording; **Birth Chart + Tarot Reading** as a live video session of 60 to 70 minutes. The mapping of the one- and three-question formats to PDF and audio is inferred from the card, not stated by the client.
- Booking starts with the intake form; the reader reviews it, then confirms by email a time for the video call, or when the PDF and audio recording will be ready.
- Intake fields per reading (source: the client's "4.3 Intake Form" spec):
  - **One Question Tarot / Three Question Tarot:** preferred name, pronouns (optional), email, current situation, question (one) or questions (three), anything to focus on.
  - **Birth Chart Reading:** preferred name, email, date of birth, birthplace (city, region, country), exact birth time, birth time confidence (1-10), main reason for booking, main areas to explore (choices and priority), anything else.
  - **30-Minute Tarot Session:** preferred name, pronouns (optional), email, questions, main areas to explore (choices and priority), anything else.
  - **Birth Chart + Tarot:** basic details, plus the birth chart fields and the tarot fields (current situation, questions, main areas, focus).

## Capabilities and Constraints

- Official offering (confirmed 2026-10-29, renamed on the client's own service cards 2026-10-30), shown since 2026-11-24 as one specimen plate (Fig. I caterpillar, Fig. II chrysalis, Fig. III butterfly, the engravings from the client's cards) carrying each reading's formats, price placeholder and what's included (2026-11-18 to 2026-11-24: three pricing columns) (earlier: the client's three card images; their lace border left out since 2026-11-17): **Digital Tarot Reading** (in three formats: one question, three questions, or a live 30-minute session), **Birth Chart Reading**, and **Birth Chart + Tarot Reading**. The client merged the 30-Minute Tarot Session into the tarot card; each format keeps its own intake fields from the spec above.
- **Prices: undecided.** Show "Price coming soon" placeholders until the client provides prices. No reading is highlighted as "most popular" (client decision).
- The intake form is built (`book.html`) but submissions are not yet sent anywhere: it shows the thank-you without delivering the answers (open decision: email or a form service).
- The "main areas to explore" choice lists were drafted, not supplied by the client (open decision).
- A contact page (`contact.html`, client request 2026-11-24) is linked from the home page's closing band ("Contact us"): name, email and message. Like the intake, messages are not yet delivered anywhere (open decision: email or a form service).
- The active pages are the scrollable home (`index.html`, including `#readings` and `#reviews`), intake (`book.html`) and contact (`contact.html`). `reviews.html` redirects to the home section. The Digital Tarot Reading intake offers its three formats (one question, three questions, live 30-minute session). Every reading with tarot in it (the three tarot formats and Birth Chart + Tarot Reading) asks for a preferred date, from tomorrow up to six months ahead; the reader confirms it by email. This is the first step towards booking through a GoHighLevel calendar. A daily one-card draw exists only in `_parked/` for now; the moon-phase readout was removed at the client's request.

- Reviews use one complete reflection per leaf, with a scrollable quote and fixed client name, reading and date. The selected longer-reflection layout has no divider above the name. The opening page has the heading, introduction and signature; the coming-soon paragraph and reading button are removed. No real client quotes, identities, ratings or aggregate scores have been supplied, and none may be invented. Normal visits show blank leaves until approved reviews are added to `.reviews-list` in `index.html`. `?preview#reviews` shows four clearly labeled layout samples using the same renderer. There is no review submission form. About remains removed from navigation.

## Brand Commitments

- Button direction approved 29 November 2026: **Fine flourish**, the third mockup. The original ornamental contour uses matte rust ink with a transparent center that matches the page background (cream ink on the dark footer), with Anaktoria labels and no button star, highlight or shadow. Applied consistently to the landing, reading, contact and intake actions.

- Approved backgrounds (user decision, 2026-11-24: "collage paper all the way"): the landing collage (`assets/Background/The Nyla x Vitruvian Man.png`) for the hero, and its own paper (`assets/collage/paper.webp`, cut from it, with stains cut from it) under every section and the booking page. The orange paper is now an accent only (the sheet that turns between pages); the dark brown paper is the closing band, and the Reviews book uses the cream intake paper; the intake keeps its masked cream paper. Original files are retained.

- The randomized scatter of embossed symbols belonged to the orange background and was retired with it on 2026-11-24 (`js/paper-symbols.js` is kept in `_parked/js/`).

- The home page: the supplied Nyala collage with headline, short introduction, and Find Your Path button (unchanged), then Readings and Offerings as one specimen plate, the Reviews guest book, and a closing band with Begin your reading. Fonts remain unchanged; Readings and Reviews links remain visible on phones. The colored tarot fan was retired on 2026-11-24; the card tucked behind the plate was removed on 2026-11-28. Decorative artwork does not add interactive readings or services.
- Name: **TheNyala**.
- **Nyala is the brand spirit / mascot**, not the reader. She is an illustrated figure: very long black hair, two curved horns, a glowing four-point star in place of a face, holding a red heart. The actual reader is a real person whose name is not yet provided.
- Logo files: `assets/logo-original.png` (on rust background), `assets/logo.png` (transparent cut-out, about 143×436 px, low resolution), `assets/favicon.png`.

## Evidence on Hand

- No testimonials, client names, reader name, reader bio, reader photo, or prices yet. Do not fabricate any of these; use clearly marked placeholders.
- No photography. Client-supplied artwork includes the rust paper and alternate backgrounds (`assets/Background/`), three service cards (`ServicesCards/`), ornamental button frame (`Buttons/`), Vitruvian Nyala (`assets/Nyala Symbols/`), colored tarot illustrations (`assets/ColoredCards/`), and embossed tarot symbols (`assets/EmbossedSymbols/`). Selected tarot illustrations are served as web-sized copies from `assets/deck/`; the original PNGs remain intact.

## Product Principles

1. Choosing the right reading should feel calm and guided, never pushy or fear-based.
2. The intake asks only for what each reading actually needs.
3. Honesty over mystique: no invented proof, prices, or predictions.
4. Nyala is the brand's presence; the human reader is the service.
