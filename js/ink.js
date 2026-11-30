// The pen: writes a piece of the page onto the paper, as a paused GSAP timeline. Shared by the home page
// (js/section-transitions.js) and the booking page (js/booking-motion.js).
// Headings are written letter by letter and other text word by word, each stroke inked in from left to right over
// three strokes' time, in reading order through the piece. Blocks are drawn as a whole: the framed buttons across, the
// plate's engravings sketched in on a slant (a soft mask sweeping over them) with their figure numbers after, and the
// guest book's ruled lines drawn across the page.
// Nothing is hidden until a piece is prepared, and each stroke's inline styles are cleared once it has been written,
// so nothing is left behind. These are in-place reveals (no movement), so they also play with reduced motion.
window.Ink = (() => {
  const gsap = window.gsap;
  if (!gsap) return null;

  // the steps inside a piece, in document order: text to write, and blocks that are drawn as a whole
  const STEPS = 'h1, h2, h3, p, li, .specimen-fig, .hero-cta, .ledger-lines';
  const BLOCKS = '.specimen-fig, .hero-cta, .ledger-lines'; // nothing inside these is written separately
  const LETTERS = 'h1, h2, h3'; // written letter by letter; the rest word by word
  const STEP_TIME = { letter: .025, word: .03 }; // seconds between strokes
  const BLOCK_TIME = { 'specimen-fig': .45, 'hero-cta': .3, 'ledger-lines': .3 }; // drawing runs on while the next line is written
  const GAP = .05; // a breath between one line of text and the next

  const UNWRITTEN = 'inset(-30% 100% -30% -12%)', WRITTEN = 'inset(-30% -12% -30% -12%)';
  const UNDRAWN = 'inset(-40% 100% -40% -40%)', DRAWN = 'inset(-40% -40% -40% -40%)';
  const PEN = 'power2.inOut'; // a drawing hand: eases in, travels, settles

  // Wraps each word (or each letter, in words that never break) in a span that can be inked in; returns the strokes.
  const split = (el, byLetter) => {
    const units = [];
    const walk = node => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          if (parts.every(p => !p.trim())) continue;
          const frag = document.createDocumentFragment();
          for (const part of parts) {
            if (!part) continue;
            if (!part.trim()) { frag.append(part); continue; }
            const word = document.createElement('span');
            if (byLetter) {
              word.className = 'ink-word';
              for (const ch of part) {
                const letter = document.createElement('span');
                letter.className = 'ink-unit'; letter.textContent = ch;
                word.append(letter); units.push(letter);
              }
            } else {
              word.className = 'ink-unit'; word.textContent = part; units.push(word);
            }
            frag.append(word);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches('br, svg, img, .ink-unit')) {
          walk(child);
        }
      }
    };
    walk(el);
    return units;
  };

  const across = (tl, el, at, duration) => {
    gsap.set(el, { clipPath: UNDRAWN });
    tl.to(el, { clipPath: DRAWN, duration, ease: PEN, clearProps: 'clipPath' }, at);
  };
  const BLOCK = {
    'specimen-fig': (tl, el, t) => { // the engraving sketched in on a slant, then its figure number
      const art = el.querySelector('img');
      if (art) {
        art.classList.add('is-sketching'); gsap.set(art, { '--sketch': 1 });
        tl.to(art, { '--sketch': 0, duration: 1.1, ease: 'power2.inOut', onComplete: () => art.classList.remove('is-sketching') }, t);
      }
      const no = el.querySelector('figcaption');
      if (no) { gsap.set(no, { opacity: 0 }); tl.to(no, { opacity: 1, duration: .5, ease: 'power1.out', clearProps: 'opacity' }, t + .7); }
    },
    'hero-cta': (tl, el, t) => across(tl, el, t, .7),
    'ledger-lines': (tl, el, t) => across(tl, el, t, 1.4),
  };

  // Prepares a piece (hides what is still to be written) and returns its paused timeline.
  const write = piece => {
    const tl = gsap.timeline({ paused: true });
    let t = 0;
    // a piece is written step by step; one with no steps inside (a single line, like the booking page's #pane-sub) is
    // written as itself. (The specimens are <li>s, but they hold steps.)
    const inner = piece.querySelectorAll(STEPS);
    const steps = inner.length ? [...inner] : piece.matches(STEPS) ? [piece] : [];
    for (const el of steps) {
      if (el.closest('details:not([open])')) continue;
      const inBlock = el.parentElement?.closest(BLOCKS);
      if (inBlock && piece.contains(inBlock)) continue;
      const block = Object.keys(BLOCK).find(name => el.classList.contains(name));
      if (block) { BLOCK[block](tl, el, t); t += BLOCK_TIME[block]; continue; }
      const byLetter = el.matches(LETTERS);
      if (byLetter && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      const units = split(el, byLetter);
      if (!units.length) continue;
      const step = byLetter ? STEP_TIME.letter : STEP_TIME.word;
      gsap.set(units, { clipPath: UNWRITTEN, opacity: .45 });
      tl.to(units, { clipPath: WRITTEN, opacity: 1, duration: step * 3, ease: 'none', stagger: step, clearProps: 'clipPath,opacity' }, t);
      if (el.matches('.specimen-notes li')) { gsap.set(el, { '--star': 0 }); tl.to(el, { '--star': 1, duration: .3, ease: 'power1.out' }, t); } // each star with its own line
      t += units.length * step + GAP;
    }
    return tl;
  };

  return { write, split };
})();
