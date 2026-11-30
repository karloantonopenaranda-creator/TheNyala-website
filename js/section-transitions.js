// Writes and draws each home-page piece onto the paper as it comes into view (the pen itself is js/ink.js; the hidden
// states it needs are in css/style.css, "Scroll writing"). ScrollTrigger starts each piece once, in reading order, with
// pieces arriving together starting a moment apart; on arrival from the booking page the first ones wait for the
// paper sheet to lift.
// On the readings plate, a dotted line climbs from the caterpillar to the chrysalis to the butterfly, drawn as the
// plate scrolls through view (shown whole with reduced motion, and left out where the figures stack).
(() => {
  const { gsap, ScrollTrigger, Ink, NyalaMotion } = window;
  const root = document.documentElement;
  const ready = () => root.classList.remove('ink-pending'); // shows the pieces held back until they were prepared
  if (!gsap || !ScrollTrigger || !Ink) { ready(); return; }

  const PIECES = [
    '.hero--collage .hero-frame', '.readings .plate-head', '.readings .specimen', '.readings .plate-note',
    '.guestbook .book-page--left', '.guestbook .book-page--right',
  ].join(', ');
  const STAGGER = .12; // seconds between pieces that arrive together
  const reduced = NyalaMotion?.reduced ?? matchMedia('(prefers-reduced-motion: reduce)');

  const pieces = [...document.querySelectorAll(PIECES)];
  const timelines = new Map(pieces.map(p => [p, Ink.write(p)]));
  ready();

  const inOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  let wait = NyalaMotion?.arrivalDelay || 0; // only the first batch waits for the sheet
  // the guest book's pages are written once the book has opened (js/guestbook.js)
  const inBook = el => el.closest('.guestbook .book');
  (window.NyalaGuestbook?.opened ?? Promise.resolve()).then(() =>
    pieces.filter(inBook).sort(inOrder).forEach((el, n) => gsap.delayedCall(.1 + n * STAGGER, () => timelines.get(el).play())));
  ScrollTrigger.batch(pieces.filter(el => !inBook(el)), {
    start: 'top 90%', once: true,
    onEnter: batch => {
      batch.sort(inOrder).forEach((el, n) => gsap.delayedCall(wait + n * STAGGER, () => timelines.get(el).play()));
      wait = 0;
    },
  });

  // ----- the growth line on the plate
  const sheet = document.querySelector('.plate-sheet'), svg = sheet?.querySelector('.plate-path');
  if (!sheet || !svg) return;
  const wide = matchMedia('(min-width: 1101px)');
  const NS = 'http://www.w3.org/2000/svg';
  let line = null;
  const draw = () => {
    line?.scrollTrigger?.kill(); line?.kill(); line = null;
    svg.replaceChildren();
    if (!wide.matches) return;
    const box = sheet.getBoundingClientRect();
    const figs = [...sheet.querySelectorAll('.specimen-art')].map(img => {
      const r = img.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, y: r.top - box.top + r.height / 2 };
    });
    if (figs.length < 3) return;
    // the line leaves each figure on its right and reaches the next on its left, so it never crosses a drawing
    const points = [[figs[0].l - 70, figs[0].y + 46, figs[0].l - 16, figs[0].y]];
    for (let i = 0; i < figs.length - 1; i++) points.push([figs[i].r + 16, figs[i].y, figs[i + 1].l - 16, figs[i + 1].y]);
    points.push([figs.at(-1).r + 16, figs.at(-1).y, figs.at(-1).r + 74, figs.at(-1).y - 52]);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const defs = document.createElementNS(NS, 'defs');
    const reveals = [];
    points.forEach(([x1, y1, x2, y2], i) => {
      const dx = (x2 - x1) * .55;
      const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const mask = document.createElementNS(NS, 'mask');
      mask.id = `plate-path-reveal-${i}`;
      mask.setAttribute('maskUnits', 'userSpaceOnUse');
      const reveal = document.createElementNS(NS, 'path');
      reveal.setAttribute('d', d); reveal.setAttribute('pathLength', '1'); reveal.setAttribute('class', 'plate-path-mask');
      mask.append(reveal); defs.append(mask); reveals.push(reveal);
      const dots = document.createElementNS(NS, 'path');
      dots.setAttribute('d', d); dots.setAttribute('class', 'plate-path-line'); dots.setAttribute('mask', `url(#${mask.id})`);
      svg.append(dots);
    });
    svg.prepend(defs);
    if (reduced.matches) return; // shown whole
    gsap.set(reveals, { strokeDasharray: '1 1', strokeDashoffset: 1 });
    line = gsap.timeline({ scrollTrigger: { trigger: sheet, start: 'top 75%', end: 'bottom 85%', scrub: .8 } })
      .to(reveals, { strokeDashoffset: 0, ease: 'none', duration: 1, stagger: 1 });
  };
  let pending = 0;
  const redraw = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(draw); };
  new ResizeObserver(redraw).observe(sheet);
  wide.addEventListener('change', redraw);
  reduced.addEventListener('change', redraw);
})();
