---
version: 1
slug: "book-html"
primary_target: "book.html"
related_targets: []
---

# Begin Your Reading (booking intake)

Visitor mode: Operate. Task: confirm a reading (and the tarot format), answer only what that reading needs (the client's intake spec), pick a preferred date for readings with tarot, check and send. Done rarely, once per booking, often on a phone. Constraints kept: every field, conditional rule, message and value from js/booking.js; ?reading= preselects; submissions are still not delivered anywhere (pre-launch decision); the reader confirms by email. User decisions (2026-11-24): collage paper ground like the home page; stepped structure.

## Direction contract

THESIS: The intake as a stepped notebook, one section at a time on the client's framed intake sheet, with progress drawn as an ink line through the steps; it refuses the long scroll-box form beside an illustration.

OWN-WORLD: Cream collage paper with collage stains; the sheet is the client's intake stationery (book-page paper inside the ornamental rust border); Anaktoria step titles; Hanken Grotesk labels and light fields with dark ink; a card-ink progress line with filled, ringed and open points; the framed button for Continue and Send; the hero's Vitruvian Nyala linework faint in the margin.

STORY: The visitor confirms the reading, answers one short section at a time with only that reading's questions, picks a date, sees every answer on a last page with a change link per section, sends, and the thank-you is written out.

FIRST VIEWPORT: Wordmark top left (home), "Compare the readings" top right; "Begin your reading" with one line under it; the progress line across (Reading, About you, then the reading's own steps, Check and send) with the current point ringed; the framed sheet centred, about 680px (narrow enough that the client's border keeps close to its true proportions), holding the step title, its fields, Back as a text link and Continue as the framed button.

FORM: Stepper, position 2 of my ordered list; seed:3ed7b6fa000bfff1. Signature move: the progress line inks forward from point to point as each step is completed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Selected button (29 November 2026): Fine flourish, option 3. The original frame is tinted matte rust over the page background, with centered Anaktoria text and no star, highlight, or shadow. The home, reading, contact, intake and return actions share this style. The fill is transparent in every interaction state; the dark footer uses cream ink for its border and text.

Inside of the frame (28 December 2026): the user kept the ornamental border and asked for the UI inside it to be redone. Title in the top arch, Back and Continue in the bottom arch, larger labels and fields, an even topic grid, ten numbered buttons instead of the birth-time slider. Rules in `css/intake-form.css`; the frame itself stays in `css/intake-frame.css`.
