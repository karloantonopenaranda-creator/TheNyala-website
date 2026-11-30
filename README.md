# TheNyala website

> **Selected: Living Collage (28 November 2026).** The animation style is now applied to the home page, readings, Reviews, intake and contact. It adds gentle artwork depth, soft entrances, a small desktop book tilt and paper crossfades while preserving the UI. [Open the website with the selected motion enabled](http://localhost:8080/?full-motion=1). Normal visits respect reduced-motion settings. See [the implementation notes](docs/living-collage.md).

> **Landing text scroll test (28 November 2026):** [open the live morph test](http://localhost:8080/mockups/motion/morph.html?full-motion=1). The headline and introduction dissolve as they scroll away and reform when scrolling back. The original UI and booking button remain steady; this is an isolated experiment. See [the test notes](mockups/motion/morph.md).

> **Animation-only mockups (28 November 2026):** the user clarified that the current UI should be preserved. The [animation viewer](http://localhost:8080/mockups/motion/index.html) compares Ink on paper, Living collage and Turning chapters on copies of the current landing page, readings, Reviews book, intake and contact page. See [the motion notes](mockups/motion/README.md). These supersede the earlier UI redesign exploration below and do not change the live website.

> **UI and UX mockups (28 November 2026):** three unselected directions are available in the [comparison gallery](http://localhost:8080/mockups/ui-ux/index.html): the field journal, reading desk and open folio. See [the concept notes](mockups/ui-ux/README.md) for inspiration sources, interaction details and tradeoffs. These studies do not replace the current website.

> **Nyala star pointer (28 November 2026):** the client selected the third pointer mockup. The star is active on the home, booking, and contact pages, turning over interactive elements and using cream on dark surfaces. Text fields and browser-managed controls retain their native cursors. Touch behavior is unchanged. Implemented in `js/cursor.js` and `css/style.css`; the comparison remains at `mockups/pointers.html`.

> **Butterfly wings (28 November 2026):** the Birth Chart + Tarot engraving now flaps its wings automatically while its body and antennae stay still. The wings use clipped layers of the original artwork, fold inward with perspective, and pause offscreen or in hidden tabs. Reduced motion uses a smaller, slower flap. The markup is in `index.html`, the motion in `css/style.css`, and visibility handling in `js/butterfly.js`.

> **Cocoon stirring (28 November 2026):** the Birth Chart engraving now has occasional twitches and pressure pulses through its shell, as though something is moving inside. Its twig stays still. The original art is animated through an SVG displacement map and `js/cocoon.js`, using the site's existing GSAP library. It pauses offscreen and in hidden tabs and becomes gentler with reduced motion.

> **Walking caterpillar (28 November 2026):** the Digital Tarot engraving now steps automatically with five moving feet and a gentle inching motion, using the original artwork. It pauses offscreen and in hidden tabs. Reduced motion slows the feet and holds the body still. The SVG layers are in `index.html`, the cycle in `css/style.css`, and visibility handling in `js/caterpillar.js`.

> **Soft section edges (28 November 2026):** Readings and Reviews now blend into the collage paper at the top and bottom, with a soft background blur like the landing section. The panel, book, and text remain sharp. The fade narrows on phones.

> **Reviews cover (28 November 2026):** the selected parchment cover uses the client's ornamental border and embossed High Priestess in rust ink, with Reviews above and TheNyala below. This replaces the small Guest book label and the butterfly from the first mockup. The inside boards and borders use a generated walnut texture with visible wood grain around the cream pages.

> **Viewport layout (27 November 2026):** the landing video fills the desktop hero edge to edge while the section stays within the window height. The Readings plate is more compact on shorter desktop screens; each reading's included items open from “What's included.” The Reviews book is also sized to fit shorter desktop windows. Phone layouts keep readable type and natural scrolling.

> **Distinct section videos (28 November 2026):** Readings now has independently moving caterpillar, chrysalis, butterfly, and embossed wheel artwork. Reviews has moving journal leaves and embossed symbols on paper matched to the landing video's warm neutral tone. Both silent loops use the site's artwork, run for 12 seconds at 60 fps, and meet smoothly at the loop point. Only the most visible section plays; phones receive smaller encodes, and reduced-motion settings slow playback. Each video has a poster for loading. Edit `tools/section-scene-*.html` and rebuild with `tools/build-section-video.ps1`.

> **Redesign of the lower home page and the booking page (24 November 2026):** everything below the landing collage now sits on that collage's own paper, with real coffee stains cut from it. **Readings and Offerings** is one naturalist's plate printed from the client's engravings (caterpillar, chrysalis, butterfly), each figure captioned with its reading, price, button and what's included, joined by a dotted line that draws as you scroll. **Reviews** is an honest guest book: it says reviews are coming and stays blank until real, permission-approved ones exist. The book turns like a real one; its pages are the same paper as the Readings plate, with soft ragged (deckled) edges along the top, outer side and foot, and rust-ink ruled lines for the entries (the earlier scans of a 1902 journal, and `tools/build-guestbook-pages.mjs`, are kept in `assets/guestbook/` but no longer shown); each review, once added (one <li class="review"> each, in index.html; the comment there shows how), is written into a ledger page of its own. Open index.html?preview to see four sample entries, each marked as a sample. A dark brown closing band ends the page with **Contact us**, which opens a short contact form (`contact.html`; like the intake, it isn't connected to email or a form service yet). **The intake** (`book.html`) now goes one step at a time on the client's framed stationery, under an inked progress line, ending in a page that lists every answer with a way back to change it; every question and rule is the same as before. New material is built from the client's files by `tools/build-collage-assets.mjs` (Node with `sharp`) and `tools/build-engravings.ps1`; no images are generated. The one thing drawn in code is the guest book pages' ragged edge, small SVG masks in `assets/guestbook/deckle-*.svg`. See `DESIGN.md`.

> **Motion and navigation (24 November 2026):** scrolling is smoothed with Lenis, and the "written in ink" section reveals now run on GSAP (same look and timing). Menu links glide to their section; a compact bar with Readings and Reviews stays at the top once the first screen's menu has scrolled away; the tarot decks are dealt into their fan; framed buttons lean slightly towards the mouse; moving between the home page and the booking page slides a sheet of the orange paper across. On the booking page the questions unfold as a reading is chosen and the thank-you is written out. GSAP and Lenis are kept in `js/vendor/` (no CDN or build step). Everything respects the visitor's reduced-motion setting; on Windows that's Settings › Accessibility › Visual effects › Animation effects. See `DESIGN.md`, "Motion layer".

> **Review stories (18 November 2026):** the Reviews section on the home page now shows three "stories", one per reading. Each has a round placeholder avatar and a rolled scroll of old parchment beside it, sealed with wax. Tapping the scroll unrolls it to show the review; tapping again rolls it back up. The avatars and texts are clearly marked placeholders until real, permission-approved reviews are supplied. Built in `index.html`, `css/style.css` ("Review stories") and `js/review-stories.js`.

> **Latest design update (17 November 2026):** Anaktoria now sets the wordmark and major headings across the site. Framed action buttons have a slightly lighter fill. As the page scrolls, each section is written and drawn onto the paper: headings letter by letter, text word by word, and on the pricing sheets the frame, the Vitruvian lines and the engravings are drawn in. The video stays sharp. Form controls retain their readable sans serif. See `DESIGN.md` for the current values.

> **Video sharpness:** the initial 1280×720 web copy softened the fine illustration lines. The active silent landing video now retains the original 1920×1080 resolution with gentler compression. The page uses a refreshed video URL so browsers discard the older cached copy. `tools/build-hero-video.ps1` reproduces it.

> **Landing video (17 November 2026):** the uploaded Nyala video now autoplays silently and loops behind the landing text. `tools/build-hero-video.ps1` creates the 3.6 MB web copy from the preserved original. Playback pauses off-screen; the previous collage is the fallback. Desktop and phone layouts retain their existing text placement. Readings, Reviews, and intake backgrounds are unchanged.

> **Reviews background:** the scrollable Reviews section uses `assets/Background/Dark Brown Background.png` across its full width, fading in from the orange over its top edge (about 280px) so the two sections blend instead of meeting at a hard line. Readings and the booking surround retain the orange background; the landing collage and intake paper are unchanged.

> **Reviews now scroll with the home page:** the page flows from the landing hero to Readings and Offerings and then Reviews (`#reviews`). The menu scrolls to the section; old `reviews.html` links redirect there. The existing review drafts remain labeled coming soon. Earlier references to a separate reviews page are historical.

> **Landing text alignment:** the desktop hero now keeps the collage's 16:9 proportions, with larger text anchored in its open right-hand area. Type, spacing, and the button scale with the artwork to maintain their relative positions on zoom-out. At 1000px and below, the illustration and centered copy stack with readable text sizes and a 54px button. Original fonts and artwork are preserved.

> **Current orange background:** the original `assets/Background/Orange Background.png` is used directly for Readings and Offerings, reviews, and the area surrounding the intake form. It replaces the old cropped paper tile; no rebuild is required. The landing collage and shaped cream intake paper retain their own backgrounds. Earlier references to `Background/12.png` and `paper.jpg` describe the previous treatment.

The orange paper now has a randomized scatter of the supplied embossed symbols, created by `js/paper-symbols.js`: 18 on desktop and eight on phones, with varied sizes and rotations. A fresh arrangement is chosen on each page load and stays still while scrolling. The symbols sit behind content and do not cover the landing collage or cream intake paper.

> **Intake form update (9 November 2026):** the form panel uses `assets/Intake Form/Bg inside the border.png` and `Border For Intake.png`, with dark text and pale fields. The paper is cut to the ornamental silhouette, exposing terracotta outside the border. Matching vector masks are generated by `tools/build-intake-mask.ps1`; original PNGs are unchanged. The border stays clear of the scrollable content on desktop and extends with the form on phones. This replaces the earlier dark-panel treatment; surrounding terracotta, fonts, questions, and form behavior are unchanged.

> **Current landing background (9 November 2026):** `assets/Background/The Nyla x Vitruvian Man.png` is used only in the landing hero. The original collage includes Nyala, with dark text placed in the open area on desktop and beneath the image on phones. All font families remain. Readings and Offerings, reviews, and booking retain the terracotta paper derived from `assets/Background/12.png`. Do not rebuild shared paper assets from the collage.

> **Earlier hero iterations:** the framed terracotta background, separate animated circle, and embossed overlays described later are retained as implementation history; the collage replaces them on the active landing page. The colored tarot fan, lace service cards, and booking flow remain. See the active background section of `DESIGN.md` and the current home-page surface brief for placement rules.

TheNyala is a tarot reading and birth-chart (astrology) business. This website introduces the brand, presents the readings on offer, and lets a visitor book one by filling in an intake form. Every reading is one-to-one and prepared in advance from the visitor's intake, then delivered either as a written reading (PDF) with an audio recording, or live by video call.

This document covers everything about the site as it stands today: what each page does, how its features work, the design concept behind it, the files involved, and what still needs doing before it can go live.

> **Status (9 November 2026):** a working draft. Both pages run locally. Before the site can take real bookings, the form needs to be connected to a way of receiving answers, and prices need to be filled in. See [What's left before launch](#whats-left-before-launch).

---

## Contents

1. [The site at a glance](#the-site-at-a-glance)
2. [Running the site](#running-the-site)
3. [The pages](#the-pages)
4. [How the features work](#how-the-features-work)
5. [The design concept](#the-design-concept)
6. [Images, fonts and licences](#images-fonts-and-licences)
7. [Accessibility and reduced motion](#accessibility-and-reduced-motion)
8. [Project files](#project-files)
9. [Maintenance tools](#maintenance-tools)
10. [How the design evolved](#how-the-design-evolved)
11. [What's left before launch](#whats-left-before-launch)

---

## The site at a glance

The site has **three pages**: the scrollable home page, the booking intake, and a draft reviews page.

| Page | File | What it's for |
|---|---|---|
| **Home page**, first screen | `index.html` | First impression: Nyala, the brand spirit, on the business's rust paper inside its embossed frame, with the headline and a "Find Your Path" button. |
| **Home page**, scrolling down: Readings and Offerings | `index.html#readings` | The three readings on the business's own cream cards, each with its price and a "Choose this reading" button. |
| **Reviews (draft)** | `reviews.html` | A styled page with three clearly marked review placeholders; no testimonials have been supplied yet. |
| **Begin Your Reading** | `book.html` | The intake form, on a focused page of its own. It shows only the questions the chosen reading needs, checks the answers and confirms them. |

**Why the mix:** looking at the readings is relaxed browsing, so it flows on one page from the first screen. Filling in the intake is a task, so it gets a quiet page with nothing else on it, and its scrolling form box never competes with a scrolling page.

**How a visitor moves through it:**

```
Home: first screen ──"Find Your Path" (glides down)──▶ Readings and Offerings ──"Choose this reading"──▶ book.html ──"Send my intake"──▶ Thank you
                  └──"Readings" in the menu──┘
```

**The offering**, as on the business's own service cards:

| Card | How it's delivered | Intake asks for |
|---|---|---|
| **Digital Tarot Reading** | One question or three questions, as a PDF with an audio recording; or a live 30-minute session by video call | Question formats: current situation, the question(s) and anything to focus on. Session: questions, ranked areas to explore and anything else. Every format: a preferred date. |
| **Birth Chart Reading** | A PDF with an audio recording | Date, exact time and place of birth, how sure they are of the time (1–10), main reason for booking, ranked areas to explore, anything else. |
| **Birth Chart + Tarot Reading** | A live session of 60 to 70 minutes by video call | Everything the birth chart needs, plus current situation, questions, ranked areas for the cards, anything to focus on and a preferred date. |

The tarot card says "PDF & audio recording, or live 30-minute session". The site assumes the one- and three-question formats are the PDF and audio version, and the session is the live one. **Confirm this with the business.**

Every reading also asks for a preferred name and an email address. Pronouns (optional) are asked for every reading except the Birth Chart Reading, following the business's intake spec.

Prices aren't decided yet, so every card shows "Price coming soon".

---

## Running the site

The site is plain HTML, CSS and JavaScript. There is no build step and nothing to install.

### Quickest way

Double-click `index.html`. It opens in your browser and works.

### Recommended: through the local server

Running the site through a small local web server is closer to how it will behave online. A ready-made server script uses the web server built into Windows, so it needs no installs.

1. Open a terminal in the `TheNyala` folder.
2. Run:
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File tools\serve.ps1
   ```
3. Visit **http://localhost:8080/**.
4. Press **Ctrl+C** in the terminal to stop it.

Add `-Port 9000` (or another number) to the command if port 8080 is already in use.

After changing a file, press **Ctrl+F5** in the browser to make sure it loads the newest version.

---

## The pages

### 1. Home page (`index.html`)

One scrollable page in two sections, on the business's own rust-red paper. A plain patch of the paper, repeated, stays fixed behind the page while the sections scroll over it.

#### The first screen

A full-screen scene.

- **Background:** on wide screens (at least 1280px wide, 700px high, and at least 3:2), the business's whole background design: the rust paper with its embossed ornamental frame and the rounded label at the top left. The frame's decorated sides keep their exact shape on any screen, and only the plain middle stretches to fit the width (see [The paper and its frame](#the-paper-and-its-frame)). On narrower or taller screens, including phones, the frame wouldn't fit, so the plain paper shows instead.
- **Nyala:** the brand spirit, shown as a circular Vitruvian motif with a gentle float in cream linework, centered above the headline (see [How Nyala is placed](#how-nyala-is-placed)). Eleven embossed cards form a scattered background toward the outer areas on desktop; six smaller cards remain on phones and tablets.
- **Wordmark:** "TheNyala" in the brand's hand-drawn font, centred in the paper's rounded label (at the top left on screens without the frame).
- **Menu:** simple Anaktoria text links, level with the label and inside the paper's frame: **Readings** and **Reviews** (the Daily Card placeholder was removed on 2026-11-30). Readings and Reviews remain visible on phones. The menu scrolls away with the hero.
- **Centered introduction:** beneath Nyala, the headline "The stars remember / what you've forgotten." retains the hand-drawn font. Anaktoria copy reads: "Personal tarot and birth-chart readings to help you understand your patterns and choose your next step." The original framed **Find Your Path** button follows directly beneath it and links to the readings. Detailed delivery formats remain in the offerings section.

#### Readings and Offerings (scrolling down, `#readings`)

A pricing table on the plain paper: three columns, one per reading (stacked on phones), laid out like a classic pricing page (redesigned 2026-11-18 at the client's request, from a reference layout).

- **Heading:** "Readings and Offerings" in the hand-drawn font, with a short line underneath explaining that every reading is one-to-one, prepared from what the visitor shares when booking, and comes as a PDF with an audio recording or as a live video call.
- **Each column** is a leaf of aged parchment with a ragged edge and an inked double frame, in the antique, Vitruvian style of the opening collage, with a faint embossed tarot card pressed into it:
  1. a Roman numeral and the reading's name in rust lettering
  2. the engraving from that reading's card (a caterpillar, a chrysalis, a butterfly: a small metamorphosis from left to right), drawn over Vitruvian circle, square and triangle lines, cut out by `tools/build-engravings.ps1` into `assets/engravings/`
  3. who the reading is for, the price ("Price coming soon" for now), and its format (PDF and audio, live, or either)
  4. a full-width framed **"Choose this reading"** button, which opens the booking page with that reading already selected
  5. "What's included": a ticked list drawn from the booking form. Check its wording with the reader.
- The three parts (header, top, list) line up across the columns whatever their length.
- No column is highlighted as "most popular" (a business decision). There's no billing switch: readings have no billing periods.

### 2. Begin Your Reading (`book.html`)

The intake form, on a focused page of its own, laid out like a classic sign-up page: the plain rust paper fills the whole page, the glade sits on it at the left, and the form is a bordered box laid on it at the right. There's no menu; the wordmark links home.

- **Left side, the glade:** directly on the paper, with the wordmark at the top, Nyala floating in the middle and "Begin Your Reading" in the brand font at the bottom. The line under the heading describes the chosen reading, in the same words as its card. On desktop the page is exactly one screen tall, with the same margin above and below the box, so this side never moves. On tablets and phones it sits above the form box.
- **Right side, the intake:** a deep rust-brown box with a thin cream border and a soft shadow, laid on the paper, headed "Your intake", with "Not sure which reading? Compare them" linking back to the readings on the home page. On desktop the box is as tall as the glade and the form scrolls inside it, with a thin, faint scrollbar. On tablets and phones the box grows with the form and the page scrolls normally.
- **"Your reading":** three choice buttons. Arriving from a card on the home page selects the right one automatically. Arriving any other way, three numbered steps explain what happens next (choose a reading, share a little about yourself, your reader emails you), until the visitor picks one.
- **The questions:** only the sections the chosen reading needs appear:
  - **About you:** preferred name, pronouns (optional, where the spec asks for them), email
  - **Your birth chart** (Birth Chart Reading, and Birth Chart + Tarot Reading): date of birth, exact birth time, birthplace, a 1–10 slider for how sure they are of the time ("A rough guess" to "From my birth certificate"), main reason for booking, ranked areas to explore
  - **Your tarot reading:** a switch for **One question**, **Three questions** or **Live 30-minute session**, with a note that the question formats come as a PDF with an audio recording and the session is live by video call, then the questions that format needs
  - **Your reading date** (every reading with tarot in it, so not the Birth Chart Reading on its own): a month calendar for picking a preferred date, with the chosen day shown large beside it and a note that the reader confirms it by email
  - **Anything else you'd like your reader to know** (optional, where the spec includes it)
- **"Send my intake"** (a full-width, cream-filled button): checks the answers. If anything is missing or mistyped, each problem gets a plain message under its field, a count appears under the button, and the cursor moves to the first problem. Once everything is complete, the form is replaced by a thank-you panel naming the reading and the visitor and saying what happens next (for the live readings, the reader confirms a time for the video call; for the others, when the PDF and audio recording will be ready), with a "Back to the home page" button.

> **Important:** the form does not send the answers anywhere yet. It shows the thank-you, but nothing reaches the business. See [What's left before launch](#whats-left-before-launch).

---

## How the features work

The layout uses CSS; JavaScript handles the booking form and the home-page artwork's subtle cursor response:

| File | Used for | What it does |
|---|---|---|
| `css/style.css` | Home page | Sizes and places the Vitruvian motif and decorative tarot artwork |
| `js/hero-motion.js` | Home-page Nyala | Automatic 6-second float and subtle mouse tilt | Gentler automatic 8-second float, no tilt |
| `js/main.js` | Retained legacy file, not loaded | Previous narrow-figure sizing logic |
| `js/booking.js` | Booking page | Runs the intake form |

### The paper and its frame

- **The plain paper:** a patch of the business's paper from inside its frame (`assets/paper.jpg`, 860×700) is repeated behind every page. The paper is lit so evenly that the copies meet without a visible join.
- **The framed first screen:** the business's whole design (`assets/paper-frame.jpg`) is stretched across the first screen in a special way. The left and right parts, which hold the label, the corner scrolls and the twisted side vines, are scaled to the screen's height and keep their exact shape. Only the plain middle, which holds just the straight top and bottom lines and paper, stretches sideways. So the frame fits any wide screen without its ornaments looking squashed or stretched.
- **Placing things on it:** the wordmark and menu use the frame's scale. The artwork, copy, and button follow normal document flow in the clear middle of the frame, with room above and below them.
- **When it shows:** screens at least 1280px wide, 700px high, and at least 3:2. Otherwise the plain paper shows and the wordmark and menu sit at the top corners.

The centered hero column is up to 620px wide, with a 28–40px headline and 20px introduction on desktop. Phones use a 24–34px headline and 19px introduction. All font families and artwork files are unchanged.

### How Nyala is placed

**Sizing.** CSS isolates the 864px circular motif in the supplied 1920×1080 PNG and centers it above the copy. Desktop diameter is min(38svh, 42vw, 480px). The original PNG stays intact, with the existing CSS filter rendering the linework in cream.

**Tablets and phones.** At 900px and below the motif is min(78vw, 40svh, 380px), with 104px top padding and 24px page margins. Copy begins 28px below the circle; the button follows 22px after the copy. The page scrolls naturally on short screens. At 1100px and below, six smaller embossed illustrations remain as a subtle background.

**Motion.** Nyala floats automatically over six seconds: up to 12px on desktop and 8px on smaller screens, with a subtle mouse tilt of at most 2 degrees. Reduced-motion settings use a gentler eight-second float (6px desktop, 4px on smaller screens) without cursor tilt. Motion pauses outside the viewport and in hidden tabs. There is no animation button, and old saved motion choices are ignored. Touch scrolling remains unaffected. Embossed symbols and the colored card fan stay static.

### The uploaded tarot artwork

Matched to the supplied subtle reference, the embossed field uses 60% opacity on desktop and 50% on smaller screens. The embossed cards form a background layer using their natural relief colors and transparency. The user approved overlaps with other artwork. No added visibility filters or bright outlines are used. The terracotta paper remains.

The original Magician and High Priestess pair is joined by nine more cards, with varied positions, sizes, and rotations. The background is clipped at the hero edges and stays behind the cream motif, text, and controls. At 1100px and below it uses six smaller illustrations at 50% group opacity. The colored fan above the service cards contains The Fool, The High Priestess, and Wheel of Fortune, in their original colors. On desktop it sits to the right of the readings introduction; at 900px and below it sits underneath, followed by the centered service-card column. It is decorative and does not draw cards or change the selected reading.

Fourteen optimized WebP files in `assets/deck/` include three colored cards and eleven embossed cards. Each has a JSON provenance note. Rebuild them with `powershell -ExecutionPolicy Bypass -File tools/build-deck-assets.ps1` (requires ffmpeg). The script resizes and encodes images only; it preserves their colors, proportions, and transparency. Source mappings are in `assets/deck/README.md`.

### The booking form

- **Fields per reading:** every section and field is tagged with the readings it belongs to. When a reading (or tarot format) is chosen, everything else is hidden and switched off, so hidden fields are never checked or sent.
- **Preselecting a reading:** the cards on the home page link to `book.html?reading=tarot`, `?reading=chart` or `?reading=combo`. The older `?reading=session` still works and opens the tarot session format.
- **Ranked areas to explore:** visitors tap topics in order of importance, and each gets a numbered badge (1, 2, 3…). Tapping one again removes it and renumbers the rest. The ranking is sent as text, for example "1. Money; 2. Love and relationships".
- **Checking answers:**
  - **Timing:** messages only appear after the first attempt to send, then update live as the visitor types.
  - **Wording:** each message says what's missing and how to fix it, for example: "Please enter your birth time. If you're not sure, give your best guess and set the confidence low."
  - **What's checked:** the email address is checked for a sensible format, and the date of birth can't be in the future.
- **Preferred date:** a month calendar, starting on the visitor's usual first day of the week (from their browser's region). The earliest date is tomorrow, since the reader prepares from the intake first, and the latest is six months ahead. Open days show as soft tiles; past days, today and anything outside that range are dim and can't be chosen, and today has a small dot. The chosen day fills with moonlight and is written out large beside the calendar (the day number, then "Thursday" and "November 2026"; under the calendar on phones), and the thank-you mentions it. It works by keyboard too: arrow keys move by day and week, Page Up and Page Down by month, Home and End to the ends of the week. It's sent as `preferred_date`, for example `2026-11-12`, ready for the GoHighLevel calendar later. To change the earliest day or the six-month limit, edit the `min` and `max` lines in the preferred-date part of `js/booking.js`.
- **What gets sent:** the reading's name, the tarot format (for the Digital Tarot Reading, for example "One question (PDF and audio)" or "Live 30-minute session"), the preferred date (for readings with tarot), and every answer that applies. For now, the form only prints this to the browser's developer console; see the note in `js/booking.js`.

---

## The design concept

### Creative direction: "Nyala on the Paper"

The site is a piece of old stationery: the business's own rust-red paper, flecked and lightly worn, with an embossed ornamental frame on the first screen and a rounded label holding the wordmark. The Vitruvian Nyala motif is its cream-lined centerpiece, with a scattered, overlapping embossed tarot background. Colored tarot illustrations introduce the readings; cream lace service cards, scrolled button frames, and cream text keep the interface cohesive.

The feeling is **quiet, keepsake-like and storybook**: calm and guiding rather than pushy or fear-based. That matches how the business describes itself: honest guidance, no invented claims and no predictions.

**Principles:**
- **One focal point per screen.** On the first screen it's Nyala; nothing else competes.
- **The artwork carries the colour.** The paper and original colored illustrations provide the color. Text and buttons stay cream, with deep rust-brown fills where needed.
- **Keep the artwork whole.** The paper's frame, the service cards and the button frames are shown as the business made them, never redrawn or recoloured, and nothing crosses the frame's ornaments, Nyala or the text.
- **Motion is gentle.** The home-page Nyala drifts and responds subtly to the mouse; its background artwork stays static. The booking figure floats slowly. Service cards lift slightly on hover.

### Colour

| Role | Colour | Used for |
|---|---|---|
| Paper | `#8f3f20` (and the paper texture itself) | The background of every page |
| Cream | `#f6f0e6` | All interface text, borders and buttons, matching the service cards and button frames |
| Muted cream | cream at about 60–90% | Secondary text |
| Deep rust-brown | about `#300e08` at 40–84% | The booking box, the form's fields and choices, and the fill inside the button frames |
| Ink | `#2a0c07` | Dark text on cream, such as the "Send my intake" label |
| Warm shadow | near-black brown | Text and drop shadows |
| Error coral | `#f0a596` / `#f4b3a6` | Form error borders and messages, and nothing else |

### Typography

| Font | Used for | Why |
|---|---|---|
| **The Nyala Font** (the business's own hand-drawn font) | The "TheNyala" wordmark, page headings, the hero headline, and the thank-you heading | A monoline script with little spiral curls at the ends of the strokes. It gives the brand its storybook voice. |
| **Anaktoria** (secondary font, by George Douros) | Titles one level below the headings: the prices under the cards, "Your intake" and the form's section titles, the intro lines under the headlines, and the big date number in the calendar. Also the labels inside the ornamental button frames and the menu, matching the business's button sample | A calligraphic, Garamond-style serif with an old-book feel, so it sits naturally between the hand-drawn script and the plain body font. |
| **Hanken Grotesk** (Google Fonts) | Everything else: descriptions, lists, the form's labels, fields and choices, and the "Send my intake" button | A quiet, clean typeface that stays easy to read at small sizes. |

Rules:
- **Brand font for headings only.** The Nyala Font has no numbers, hyphen, dashes, `&`, `/` or brackets, and its curls blur at small sizes. So anything with numbers, or anything that must be read quickly, uses Hanken Grotesk.
- **Anaktoria for the second level only.** It has one weight and a slanted, calligraphic hand, so it's kept to titles, prices, short intro lines and the framed buttons and menu links (at 17px and up), never form labels or fields. Two of its built-in extras are adjusted: its decorative swash word endings are switched off (at text size they looked like stray full stops), and the big date number uses its "lining" figures, which stand full height like capitals, instead of its default old-style ones.
- **One weight.** The brand font has a single weight, and the browser is told never to fake bold or light versions of it.
- **No labels above headings.** No small "eyebrow" labels sit above headings; the heading speaks for itself.

### Layout and shapes

- **Home page:** the plain paper fixed behind two sections that scroll over it; on wide screens the first screen shows the business's whole framed design.
- **Hero:** artwork, headline, introduction, and button form one centered vertical group. Desktop uses at least one viewport; mobile uses the content's height. The wordmark and menu remain above the group, and text is not absolutely positioned.
- **Readings:** content sits in a centred column 1320px wide.
- **Booking page:** one screen tall on desktop. The form sits in a bordered box up to 620px wide on the right, on the paper, with the glade and its heading on the left.
- **Buttons:** primary actions retain the business's ornamental frame from `Buttons/10.png`. Home-page navigation uses simple text links in the same Anaktoria font to give the primary action more emphasis. Reviews-page buttons and form controls retain their existing styles.
- **Shapes:** everything else the site draws is near-square: 3px corners on fields and chips, and 6px on panels. There are no pill shapes; the organic shapes come from the business's artwork: the paper's frame and the button frames; the service cards have rounded corners.
- **Depth:** soft, warm shadows under things laid on the paper (the service cards have a soft shadow under their rounded corners), never glowing outlines. Nyala has no shadow, like a print on the paper.

### Motion

| Element | Normal | Reduced motion |
|---|---|---|
| Home-page Nyala | Automatic 6-second float and subtle mouse tilt | Gentler automatic 8-second float, no tilt |
| Embossed symbols and colored cards | Static | Static |
| Booking-page Nyala | Gentle float every 4s | Smaller float every 5s |
| Scrolling into each section | Text is written in, letter by letter or word by word; frames, Vitruvian lines and engravings are drawn; buttons and scrolls drawn across; once each | The same (in-place reveals); the colored decks only fade |
| "Find Your Path" and "Readings" | The home page glides down to the readings | Jumps straight there |
| Cards and buttons | Lift or brighten on hover | Same, without the easing |

The full design rules, including exact values, are in **`DESIGN.md`**.

---

## Images, fonts and licences

| Asset | File | Source and licence |
|---|---|---|
| Paper (framed) | `assets/paper-frame.jpg` | The business's own background design, from `assets/Background/12.png` (1920×1080), saved as JPEG by `tools/build-paper.ps1`. |
| Paper (plain) | `assets/paper.jpg` | A plain 860×700 patch of the same paper from inside its frame, for repeating behind every page. Made by the same script. |
| Logo (original) | `assets/logo-original.png` | The business's own logo artwork, on a rust background. |
| Logo (cut-out) | `assets/logo.png` | The same logo with the rust background removed (143×436px). Used as the source for the files below. |
| Nyala (cleaned) | `assets/nyala.png` | The cut-out with the thin gaps between her hair and body filled, so the background never shows through her. |
| Nyala (booking page) | `assets/nyala.webp` | Rebuilt at 4× size with crisp edges (572×1744px), in the logo's own colours. |
| Nyala (lit, not used) | `assets/nyala-lit.webp` | A version lit to match the earlier forest background, kept but no longer used. |
| Tab icon | `assets/favicon.png` | The logo figure on a square. |
| Button frame | `assets/button-frame.webp`, `assets/button-fill.webp` | The business's own frame design, from `Buttons/10.png`, with its sample "Daily Card" lettering removed, cropped and resized by `tools/build-frame.ps1`. The same script makes the fill: the frame's own shape in deep rust-brown, so the fill matches the frame exactly. |
| Service cards | `assets/cards/tarot.webp`, `chart.webp`, `combo.webp` | The business's own card designs, from `ServicesCards/6.png`, `7.png` and `8.png`. Cropped to their cream panel (the lace border left out) and resized to 900px wide by `tools/build-cards.ps1`, otherwise unchanged; corners rounded in CSS. |
| Vitruvian Nyala | `assets/Nyala Symbols/` | Client-supplied sheet, framed and color-treated with CSS; original PNG preserved. |
| Colored and embossed tarot artwork | `assets/deck/` | Ten client-supplied illustrations, resized by `tools/build-deck-assets.ps1`; see `assets/deck/README.md` for mappings. |
| Brand font | `assets/fonts/TheNyalaFont-Regular.ttf` | "The Nyala Font", made by the business with Calligraphr on 7 October 2026. Its settings allow web use. |
| Secondary font | `assets/fonts/Anaktoria.ttf` | Anaktoria version 6.31 (2016) by George Douros. The licence written inside the font file reads "Fonts in this site are free for any use", and its settings allow web use. `Anaktoria_hint.ttf` beside it is the same font with extra small-size tuning; it isn't used, but is kept as supplied. |
| Body font | Google Fonts | Hanken Grotesk, open licence (SIL Open Font License). |

Each image file records where it came from: inside the file for the older JPEG and PNG files, or in a small `.json` file beside it for the WebP images and the paper.

**About Anaktoria's licence:** the author's terms changed over time. The version on this site, 6.31 from 2016, states inside the font file that it is "free for any use". The author's newer releases are offered under different terms (personal use free, a paid licence otherwise). So keep using this file, and if Anaktoria is ever replaced with a newer download, check that version's terms first. For complete certainty, the author can be asked directly.

**Earlier backgrounds, no longer used:** the painted forest ("Anime Forrest Nature Fantasy" by MenielDM on [Pixabay](https://pixabay.com/illustrations/anime-forrest-nature-fantasy-7455351/), Pixabay Content License) is still in `assets/forest.jpg` but no longer on the site; if it ever returns, re-check its licence first. Before it, a blurred forest photo ("Misty evergreen forest with dark, moody lighting" by Fethi Benattallah, Unsplash) was used briefly.

---

## Accessibility and reduced motion

- **Respecting motion settings:** some people turn off animations in their device settings (on Windows: *Settings → Accessibility → Visual effects → Animation effects*). The home-page Nyala uses a smaller, slower automatic float without cursor tilt when reduced motion is enabled. The booking figure uses its existing smaller float, as described in the motion table.
- **Keyboard:** everything can be reached with the keyboard. Focused items show a thin cream outline.
- **Screen readers:** decorative layers (the paper, Nyala, embossed symbols, and colored card fan) are hidden from them. The readings' wording is real text in the pricing columns (the engravings are decorative, with empty alt text); earlier, it lived in the service-card images, so each has a hidden heading with the reading's name and a text description of its formats. The form uses proper labels and groupings, announces errors, and connects each error message to its field.
- **Readability:** cream text on the rust paper reads clearly, helped by a soft warm shadow.
- **Headings:** each page has one main heading, with the section headings below it in order, so screen-reader users can jump between them.
- **Phones:** every section adapts to phone screens. On the first screen the bottom band stacks; in the readings the cards stack; on the booking page the glade sits above the form, and the fields and choices stack.

---

## Project files

```
TheNyala/
├── index.html            Home page: the first screen, then the readings (one scrollable page)
├── book.html             Begin Your Reading (intake form)
├── css/
│   └── style.css         All styles
├── js/
│   ├── main.js           Legacy figure sizing (not loaded)
│   └── booking.js        Booking: the intake form
├── assets/
│   ├── paper-frame.jpg   The business's framed paper, for the first screen (+ .json origin note)
│   ├── paper.jpg         Plain patch of the paper, repeated behind every page (+ .json origin note)
│   ├── nyala.webp        Booking-page figure (+ .json origin note)
│   ├── nyala.png         Cleaned logo figure (source for nyala.webp)
│   ├── button-frame.webp The button frame, and button-fill.webp its fill (+ .json origin notes)
│   ├── forest.jpg        Earlier background painting (not used)
│   ├── nyala-lit.webp    Nyala lit for the forest (not used)
│   ├── logo.png          Logo cut-out
│   ├── logo-original.png Original logo on rust
│   ├── favicon.png       Browser tab icon
│   ├── cards/            The three service cards as shown on the page (+ .json origin notes)
│   └── fonts/
│       ├── TheNyalaFont-Regular.ttf  Brand font
│       ├── Anaktoria.ttf             Secondary font
│       └── Anaktoria_hint.ttf        Same, with small-size tuning (not used)
├── tools/
│   ├── serve.ps1         Local web server
│   ├── rebuild-nyala.ps1 Rebuilds Nyala sharply from the logo
│   ├── light-nyala.ps1   Lit Nyala for the earlier forest (not used now)
│   ├── build-paper.ps1   Builds the paper backgrounds from the business's design
│   ├── build-cards.ps1   Builds the web versions of the service cards
│   ├── build-frame.ps1   Builds the button frame and its fill from the business's sample
│   ├── nyala-rebuilt.png Intermediate output of rebuild-nyala.ps1
│   └── nyala-lit.png     Intermediate output of light-nyala.ps1
├── ServicesCards/        The business's original service card designs (6, 7, 8.png)
├── Buttons/              The business's original button frame design (10.png)
├── assets/Background/    Original paper variants; 12.png is selected
├── _parked/              The earlier full site, kept for reuse, the old separate
│                         pricing page, and the retired ivy vines (js/vines.js)
├── PRODUCT.md            Business facts: offering, audience, constraints
├── DESIGN.md             The design system: colours, type, components, rules
├── README.md             This document
└── .impeccable/          Design-toolkit records: each page's design brief,
                          design-system data, review screenshots
```

**`_parked/`** holds a working copy of the site's earlier version, with sections that may come back once restyled: a daily one-card tarot draw, a "how it works" section, a "meet your reader" section, client reviews and a footer. They use the old styling and need rebuilding in the current design before returning. Its `pages/` folder keeps the old separate `pricing.html` from before the readings moved onto the home page, for reference only, and `js/vines.js` is the ivy that grew on the cards and the booking box before the switch to the paper.

---

## Maintenance tools

These are only needed if the logo or one of the business's designs changes. They run in Windows PowerShell from the project folder. Converting images needs **ffmpeg** to be installed.

**If the logo changes:**
1. Make a new transparent cut-out and save it as `assets/nyala.png`, with any gaps inside the figure filled.
2. Rebuild it sharply:
   ```
   powershell -File tools\rebuild-nyala.ps1
   ffmpeg -i tools\nyala-rebuilt.png -c:v libwebp -lossless 1 -compression_level 6 assets\nyala.webp
   ```
3. Check the booking-page figure's fit. The home page uses the separate Vitruvian artwork; `js/main.js` is no longer loaded there.

Keep the WebP file **lossless**: normal WebP compression blurs the edges between her colours.

**If the paper design changes:** the selected source is `assets/Background/12.png`. Run `powershell -ExecutionPolicy Bypass -File tools\build-paper.ps1` to rebuild both backgrounds and their provenance notes. To deliberately choose another file, pass `-Source 'assets/Background/filename.png'`. If its frame or label moves, update the framed hero positions in `css/style.css`. Update the `--paper` fallback color to match the selected paper.

**If the button frame changes:** save the new design over `Buttons/10.png` and run `powershell -ExecutionPolicy Bypass -File tools\build-frame.ps1`. The script's crop and lettering-removal numbers fit the current file, so check them first if the new design is laid out differently.

**If the uploaded tarot artwork changes:** update the source mapping in `tools/build-deck-assets.ps1`, then run it to rebuild `assets/deck/`. Keep the originals and provenance notes. The fan and embossed placements are in the final artwork section of `css/style.css`.

**If a service card changes:** save the new design over its file in `ServicesCards/` (2000×2500 with a transparent surround, like the originals), then run:
```
powershell -ExecutionPolicy Bypass -File tools\build-cards.ps1
```
If a new design is a different size or shape, update the crop numbers in the script first, and the `width`/`height` on the card images in `index.html`.

**Where to change things:**

| To change… | Edit |
|---|---|
| A price | The `offer-price` lines in the readings section of `index.html` |
| A card's wording | The card's design in `ServicesCards/` (then rebuild, see above), plus its hidden heading and image description in `index.html` |
| Form questions or the areas-to-explore lists | `book.html` |
| Error messages | `MESSAGES` in `js/booking.js` |
| Where intake answers are sent | The `TODO` in `js/booking.js` |
| Nyala's float height or speed | `nyala-float` in `css/style.css` |

---

## How the design evolved

The current design is the result of several rounds of feedback. In brief:

1. **First draft:** a dark, starry "night sky" site inspired by three reference sites (Mindly, Polaris, Solvana), with all sections on one long page.
2. **Natural and green:** reworked into a bright, illustrated landscape with Nyala's logo on a hilltop, then made more saturated, with 3D-looking cartoon grass.
3. **Starting over:** a new reference led to a dark top-down meadow, with Nyala lying in the grass among glowing mushrooms, coins and rings.
4. **Simplifying:** the mushrooms, coins, rings and glows were removed, and the grass was replaced with a blurred forest photo.
5. **The painted forest:** the photo was replaced with an anime-style painted forest, closer to a storybook reference the business supplied. Its glow was softened.
6. **Focusing on the landing page:** the other sections were parked so the first screen could be perfected.
7. **Nyala:** she was enlarged, lowered, rebuilt to be sharp, lit to match the forest, and made to float.
8. **Details:** glowing butterflies, the business's own hand-drawn font, a horizontal wordmark, the moon-phase line removed, and the button renamed to "Find Your Path".
9. **New pages:** the Readings and Offerings page with vine-wrapped cards, and the intake form built from the business's spec. Tarot Reading and the 30-Minute Tarot Session were then merged onto one card.
10. **The booking layout:** the intake page went through a centred split card (which read as "a page inside a page") to the glade on the left and a bordered form box laid over the forest on the right. The box now scrolls inside itself, so the section is one screen tall with even margins above and below.
11. **One page, then the mix:** the three pages were first joined into one scrollable page over a single fixed forest. That was then settled as a mix: the first screen and the readings stay together on the home page, while the booking form went back to its own focused page, so its scrolling box doesn't compete with a scrolling page.
12. **The booking calendar and a second font:** a preferred-date calendar was added for every reading with tarot, then redesigned to read as a proper booking calendar. Anaktoria became the secondary font once a copy licensed "free for any use" (version 6.31) was supplied.
13. **The business's own cards:** the moss-green reading cards were replaced by the business's lace card designs, which also renamed the readings and changed how they're delivered (a PDF with an audio recording, or live). The wording across both pages was updated to match. The buttons and menu links then took on the business's ornamental frame, with labels in Anaktoria, and the thin corner brackets around the headline and the booking glade were removed.
14. **The business's paper:** the painted forest was replaced by the business's own rust paper with its embossed frame, which now frames the first screen with the wordmark in its label. The colours moved from moonlight and forest green to cream and deep rust-brown, Nyala went back to her own colours, and the butterflies and ivy, which belonged to the forest, were removed.

---

## What's left before launch

**Must do:**

1. **Connect the booking form.** Answers currently go nowhere. Choose how to receive intakes, for example:
   - a form service that emails each intake, such as Formspree (free tier, no server needed)
   - Netlify Forms, if the site is hosted on Netlify
   - another email or booking service
2. **Add prices** to the three cards.
3. **Hosting.** The site isn't online yet. As plain files, it can be hosted almost anywhere (for example Netlify, GitHub Pages or any web host).
4. **Tidy unused files.** `assets/forest.jpg`, `assets/nyala-lit.webp` and `tools/light-nyala.ps1` belong to the earlier forest and can be left out of the upload (or deleted).

**Should do:**

5. **Areas-to-explore lists.** The topics in the form, such as "Love and relationships" and "Career and purpose", are drafts. Replace them with the business's real lists.
6. **Menu on phones.** Readings and Reviews are visible. Revisit the compact navigation if more working pages are added.
7. **Placeholder menu links.** The Daily Card placeholder was removed (2026-11-30); the daily draw stays in `_parked/` until it is redesigned. About has been removed; Reviews now links to its draft page.
8. **Reader information and reviews.** The reader's name, photo, bio, and client reviews have not been provided. The draft `reviews.html` uses clearly marked placeholders for the three reading types. Replace them with real, permission-approved quotes and attribution, then remove the page's `noindex` meta tag when it is ready to publish. No ratings, testimonials, or client identities have been invented.
9. **Confirm the tarot formats.** The site assumes the one- and three-question tarot readings are the PDF and audio version, and the 30-minute session is the live one (see [the offering](#the-site-at-a-glance)).

**Nice to have:**

10. **A sharper logo.** A larger PNG or a vector version (SVG, AI or PDF) of the logo would make Nyala perfectly crisp at large sizes; the current file is only 436px tall.
11. **A larger paper design.** The paper design is 1920×1080; on very large or high-resolution screens a 2× version (3840×2160) from the business would look crisper.
12. **More characters in the brand font.** Adding numbers, a hyphen and an ampersand in Calligraphr would let the brand font set more headings.
13. **A lighter Anaktoria file.** The font file is about 640KB because it includes Greek and many historic characters. Trimming it to the Latin letters the site uses and converting it to WOFF2 (for example with Font Squirrel's Webfont Generator) would bring it to roughly 50KB and load faster on phones. Until then it loads in the background, and text shows in a fallback serif for a moment.
