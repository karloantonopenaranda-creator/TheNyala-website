// The guest book (index.html, #reviews): a book of ruled guest-book pages you can leaf through.
// - It keeps the guest book's own layout: the opening page ("Words after a reading"), then ruled ledger pages headed
//   Date, Name, Reading, Reflection. Each review is written into a page of its own, as an entry: the date, name and
//   reading in their columns, the reflection in the last column on the ruled lines.
// - Real reviews are the <li class="review"> items in .reviews-list. While there are none, the pages are blank (the
//   book still turns, to fresh pages waiting for reflections), and index.html?preview fills them with the sample
//   entries in <template id="review-samples"> instead (each marked as a sample).
// - On wide screens the book lies open at two pages and each leaf turns over in 3D, shading as it lifts; below 820px it
//   shows one page at a time and each page turns away to the left. Turn with the side arrows, by
//   clicking the left or right page (wide screens), by swiping (touch), or with the arrow keys. With reduced motion the
//   page still turns, but flat and quicker. Pages out of sight are inert, so they're neither focused nor read.
// - It is bound as an old ledger: leather corners and spine on walnut boards, the leaves curving into the
//   spine over a stack of edges, headbands, and a ribbon across the right-hand page (css "The guest book, bound").
// - The first time it comes into view it lies closed, then opens: the cover swings over the spine and a flurry of
//   leaves turns after it (see "the opening" at the end).
(() => {
  const { gsap, ScrollTrigger, NyalaMotion } = window;
  const book = document.querySelector('.guestbook .book');
  if (!book || !gsap) return;
  const list = book.querySelector('.reviews-list');
  const intro = book.querySelector('.book-page--left'), ledger = book.querySelector('.book-page--right');
  const turns = document.querySelector('.book-turns');
  const preview = new URLSearchParams(location.search).has('preview');

  let items = [...list.querySelectorAll(':scope > li.review')];
  const real = items.length > 0;
  if (!real && preview) {
    items = [...(document.getElementById('review-samples')?.content.querySelectorAll('li.review') || [])].map(li => li.cloneNode(true));
    document.querySelector('.book-preview-note').hidden = false;
  }
  book.classList.toggle('has-reviews', real);
  list.remove();

  const reduced = NyalaMotion?.reduced ?? matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const single = matchMedia('(max-width: 820px)');
  // the journal's blank leaves (assets/guestbook/, cut and measured by tools/build-guestbook-pages.mjs into pages.json):
  // the paper's proportions, and its printed rules as fractions of its height (the first, their spacing, the last, and
  // how many). Page 206 is an unruled flyleaf, stained by water: the opening page is written on it, in the same rhythm.
  const SHEETS = {
    205: { aspect: .766, firstRule: .099, ruleStep: .03856, lastRule: .9553, rules: 23 },
    203: { aspect: .766, firstRule: .099, ruleStep: .03856, lastRule: .9553, rules: 23 },
    206: { aspect: .766, ruled: false },
  };
  const RULING = SHEETS[205];
  const MIN_RULE = 25; // px: rules any closer and the writing wouldn't fit between them, so the paper is shown larger

  // ----- the pages: a ruled ledger page, blank or holding one review written in as an entry
  const ledgerPage = () => {
    const page = Object.assign(document.createElement('div'), { className: 'book-page book-page--ledger' });
    page.innerHTML = ledger.querySelector('.ledger-head').outerHTML + '<div class="ledger-lines"></div>';
    page.setAttribute('aria-hidden', 'true');
    return page;
  };
  const field = (cls, label, text) => {
    const p = Object.assign(document.createElement('p'), { className: cls });
    p.append(Object.assign(document.createElement('span'), { className: 'sr-only', textContent: `${label}: ` }), text);
    return p;
  };
  const reviewPages = items.map((li, i) => {
    const page = ledgerPage();
    page.removeAttribute('aria-hidden');
    const by = li.querySelector('.review-by'), name = by?.querySelector('b')?.textContent.trim() || '';
    const [reading = '', date = ''] = (by?.querySelector('span')?.textContent || '').split('·').map(s => s.trim());
    const entry = Object.assign(document.createElement('article'), { className: `ledger-entry${li.classList.contains('review--sample') ? ' is-sample' : ''}` });
    entry.setAttribute('aria-label', `Review ${i + 1} of ${items.length}`);
    const note = li.querySelector('.review-sample-note');
    if (note) { note.className = 'le-sample'; entry.append(note); }
    const words = li.querySelector('blockquote');
    words.className = 'le-text';
    entry.append(field('le-date', 'Date', date), field('le-name', 'Name', name), field('le-reading', 'Reading', reading), words);
    page.querySelector('.ledger-lines').append(entry);
    return page;
  });
  // the opening page, a page per review, then fresh blank pages: always at least one leaf to turn, and an even count
  const pages = reviewPages.length ? [intro, ...reviewPages, ledger] : [intro, ledger, ledgerPage(), ledgerPage()];
  if (pages.length % 2) pages.push(ledgerPage());
  pages.forEach((page, i) => {
    page.append(Object.assign(document.createElement('span'), { className: 'page-folio', textContent: i + 1 }));
    page.querySelector('.page-folio').setAttribute('aria-hidden', 'true');
    // the layer that darkens a page as it turns
    const shade = Object.assign(document.createElement('span'), { className: 'leaf-shade' });
    shade.setAttribute('aria-hidden', 'true');
    page.append(shade);
  });
  const reviewNo = page => reviewPages.indexOf(page) + 1; // 0 for pages that aren't reviews

  // the ledger's leather (css "The guest book, bound as an old ledger"): corners and spine pieces, for the open book's
  // boards and, below, for the closed cover and the back board while it opens
  const leather = (cls, parts) => {
    const el = Object.assign(document.createElement('div'), { className: cls });
    el.setAttribute('aria-hidden', 'true');
    for (const part of parts) el.append(Object.assign(document.createElement('i'), { className: `leather-${part}` }));
    return el;
  };
  const binding = leather('book-binding', ['corner leather-corner--tl', 'corner leather-corner--tr', 'corner leather-corner--bl', 'corner leather-corner--br', 'spine leather-spine--top', 'spine leather-spine--bottom']);
  const ribbon = Object.assign(document.createElement('i'), { className: 'book-ribbon', innerHTML: '<i></i>' });
  ribbon.setAttribute('aria-hidden', 'true');

  const stage = Object.assign(document.createElement('div'), { className: 'book-stage' });
  book.classList.add('is-flipbook');
  book.replaceChildren(binding, stage);
  turns.hidden = false;
  const [back, count, next] = [turns.querySelector('.book-turn--back'), turns.querySelector('.book-count'), turns.querySelector('.book-turn--next')];

  // ----- the book: bases that never move, and leaves that turn
  let leaves = [], bases = {}, turned = 0, busy = false, builtSingle = false;
  const SIDES = ['is-verso', 'is-recto', 'is-single', 'leaf-front', 'leaf-back', 'book-base', 'book-base--left', 'book-base--right'];
  const as = (page, ...cls) => { page.classList.remove(...SIDES); page.classList.add(...cls); return page; };
  const firstVisible = () => (builtSingle ? turned : turned * 2); // the page index the view starts at, in the layout last built
  // the leaves dealt out (data-sheet; the css gives each sheet its own patch of the plate's paper and its own deckle).
  // The opening page is sheet 206. Open at two pages, both sides of a leaf are one sheet and the leaves alternate 205,
  // 203, so facing pages always differ; one page at a time, the pages alternate.
  function deal() {
    pages.forEach((page, i) => {
      page.dataset.sheet = i === 0 ? 206 : ((builtSingle ? i : Math.ceil(i / 2)) % 2 ? 205 : 203);
    });
  }
  function build() {
    const at = leaves.length ? firstVisible() : 0;
    stage.replaceChildren();
    leaves = [];
    builtSingle = single.matches;
    deal();
    stage.classList.toggle('is-single', single.matches);
    book.classList.toggle('is-single', single.matches);
    if (single.matches) { // one page at a time: every page but the last turns away; the last lies underneath
      bases = { right: as(pages.at(-1), 'is-single', 'book-base') };
      stage.append(bases.right);
      pages.slice(0, -1).forEach(page => leaves.push({ front: as(page, 'is-single', 'leaf-front') }));
      turned = Math.min(at, leaves.length);
    } else { // open at two pages: the opening page and the last page lie still; each leaf in between turns over
      bases = { left: as(pages[0], 'is-verso', 'book-base', 'book-base--left'), right: as(pages.at(-1), 'is-recto', 'book-base', 'book-base--right') };
      stage.append(bases.left, bases.right);
      for (let i = 0; 2 * i + 2 <= pages.length - 2; i++) leaves.push({ front: as(pages[2 * i + 1], 'is-recto', 'leaf-front'), back: as(pages[2 * i + 2], 'is-verso', 'leaf-back') });
      turned = Math.min(Math.floor(at / 2), leaves.length);
    }
    for (const leaf of leaves) {
      leaf.el = Object.assign(document.createElement('div'), { className: 'book-leaf' });
      leaf.el.append(leaf.front, ...(leaf.back ? [leaf.back] : []));
      stage.append(leaf.el);
    }
    if (!single.matches) stage.append(ribbon); // the ribbon lies across the right-hand page (a turning leaf passes over it)
    layout();
    size();
  }
  const visible = () => single.matches
    ? [turned < leaves.length ? leaves[turned].front : bases.right]
    : [turned > 0 ? leaves[turned - 1].back : bases.left, turned < leaves.length ? leaves[turned].front : bases.right];
  function layout() {
    leaves.forEach((leaf, i) => gsap.set(leaf.el, { rotationY: i < turned ? -180 : 0, zIndex: i < turned ? 10 + i : 100 - i, '--shade': 0 }));
    const shown = visible();
    pages.forEach(page => { page.inert = !shown.includes(page); });
    back.disabled = turned === 0;
    next.disabled = turned === leaves.length;
    const nos = shown.map(reviewNo).filter(Boolean);
    count.textContent = !reviewPages.length ? (builtSingle ? `Page ${turned + 1} of ${pages.length}` : `Pages ${turned * 2 + 1}–${turned * 2 + 2} of ${pages.length}`) : nos.length ? `${nos.length > 1 ? `Reviews ${nos[0]}–${nos.at(-1)}` : `Review ${nos[0]}`} of ${reviewPages.length}` : `${reviewPages.length} ${reviewPages.length === 1 ? 'review' : 'reviews'}`;
    stage.querySelectorAll('.can-turn').forEach(el => el.classList.remove('can-turn'));
    if (!single.matches) {
      if (turned > 0) shown[0].classList.add('can-turn');
      if (turned < leaves.length) shown[1].classList.add('can-turn');
    }
  }
  function size() { // the journal's own proportions; then each page's rules, measured on the paper as shown
    const width = stage.getBoundingClientRect().width;
    const pageWidth = bases.right?.offsetWidth || (builtSingle ? width : width / 2); // the leaves sit in from the fore-edges (css --stack)
    const h = Math.round(pageWidth / RULING.aspect);
    stage.style.height = `${h}px`;
    for (const page of pages) {
      const s = SHEETS[page.dataset.sheet], r = s.ruled === false ? RULING : s;
      const sheet = h * Math.max(1, MIN_RULE / (h * r.ruleStep)); // the ruled paper's height as shown
      const rule = sheet * r.ruleStep, rule0 = sheet * r.firstRule;
      // the lines an entry may use: the rules below the first, down to the last printed one or the foot of the page
      const lines = Math.min(r.rules - 1, Math.floor((h * .975 - rule0 - rule * .26) / rule));
      page.style.setProperty('--sheet', `${(s.ruled === false ? h : sheet).toFixed(1)}px`); // the flyleaf shows whole
      page.style.setProperty('--rule', `${rule.toFixed(2)}px`);
      page.style.setProperty('--rule0', `${rule0.toFixed(2)}px`);
      page.style.setProperty('--lines', `${(rule * (lines + .26)).toFixed(1)}px`);
    }
    ScrollTrigger?.refresh();
  }

  function turn(dir) {
    const i = dir > 0 ? turned : turned - 1;
    if (busy || i < 0 || i >= leaves.length) return;
    const leaf = leaves[i];
    peekOff();
    turned += dir;
    // the leaf turns over the spine. With reduced motion it still turns, but flat (the stage drops its perspective, in
    // css), quicker and with less shading, so nothing swings out towards the viewer
    const calm = reduced.matches;
    const time = (single.matches ? .75 : .95) * (calm ? .6 : 1);
    busy = true;
    gsap.set(leaf.el, { zIndex: 300 });
    gsap.timeline({ onComplete: () => { busy = false; layout(); } })
      .to(leaf.el, { rotationY: dir > 0 ? -180 : 0, duration: time, ease: 'power2.inOut', overwrite: 'auto' }, 0)
      .to(leaf.el, { '--shade': calm ? .5 : 1, duration: time / 2, ease: 'power1.in', yoyo: true, repeat: 1 }, 0);
    // the controls and the count update at once, so the next press is ready
    back.disabled = turned === 0; next.disabled = turned === leaves.length;
  }
  back.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));

  // click a page to turn it (wide screens), leaving links on the page to work as links
  stage.addEventListener('click', e => {
    if (single.matches || e.target.closest('a, button')) return;
    const box = stage.getBoundingClientRect();
    turn(e.clientX > box.left + box.width / 2 ? 1 : -1);
  });
  // a lifted corner under the mouse says the right page turns
  let peeking = null;
  const peekOff = () => { if (peeking) { gsap.to(peeking.el, { rotationY: 0, duration: .35, ease: 'power2.out', overwrite: 'auto' }); peeking = null; } };
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || single.matches || busy || reduced.matches || !finePointer.matches) return;
    const box = stage.getBoundingClientRect(), leaf = leaves[turned];
    const onRight = leaf && e.clientX > box.left + box.width * .78;
    if (onRight && peeking !== leaf) { peekOff(); peeking = leaf; gsap.to(leaf.el, { rotationY: -7, duration: .4, ease: 'power2.out', overwrite: 'auto' }); }
    else if (!onRight) peekOff();
  });
  stage.addEventListener('pointerleave', peekOff);
  // swipe to turn on touch screens
  let startX = null, startY = null;
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { startX = e.clientX; startY = e.clientY; } });
  stage.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX, dy = e.clientY - startY; startX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) turn(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { startX = null; });
  // the arrow keys, while the guest book or its controls have focus
  document.getElementById('reviews').addEventListener('keydown', e => {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });

  single.addEventListener('change', build);
  let pending = 0;
  new ResizeObserver(() => { cancelAnimationFrame(pending); pending = requestAnimationFrame(size); }).observe(book);
  build();

  // ----- the opening: the first time the guest book comes into view it lies closed, then opens like a real book. The
  // cover swings over the spine, a flurry of blank leaves turns after it, and the book settles at its opening pages;
  // the writing on them waits (js/section-transitions.js, via NyalaGuestbook.opened). Wide screens: the closed book
  // lies on the right, its spine down the middle, and the left half stays empty until the cover lands there. One page
  // at a time: the cover lies over the page and swings away to the left, as the pages do. With reduced motion it still
  // opens, as the pages still turn: flat (nothing swings out towards the viewer), quicker, lighter and with fewer leaves.
  let markOpened;
  const opened = new Promise(resolve => { markOpened = resolve; });
  window.NyalaGuestbook = { opened };
  if (!ScrollTrigger) { markOpened(); return; }

  const cover = Object.assign(document.createElement('div'), { className: 'book-cover' });
  cover.setAttribute('aria-hidden', 'true');
  const front = leather('book-cover-face book-cover-front', ['spine']);
  front.removeAttribute('aria-hidden');
  front.insertAdjacentHTML('beforeend', `
    <div class="book-cover-design">
      <img class="book-cover-ornament" src="assets/Intake%20Form/Border%20For%20Intake.png" alt="">
      <span class="book-cover-title">Reviews</span>
      <svg class="book-cover-emblem" viewBox="0 0 600 900" aria-hidden="true" focusable="false">
        <defs><filter id="reviews-cover-ink" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
          <feComponentTransfer in="SourceAlpha" result="ink"><feFuncA type="linear" slope="4"/></feComponentTransfer>
          <feFlood flood-color="#6e1f12" result="color"/><feComposite in="color" in2="ink" operator="in"/>
        </filter></defs>
        <image href="assets/deck/embossed-high-priestess.webp" width="600" height="900" filter="url(#reviews-cover-ink)"/>
      </svg>
      <span class="book-cover-signature">TheNyala</span>
    </div>`);
  const inside = leather('book-cover-face book-cover-back', ['corner leather-corner--tl', 'corner leather-corner--bl', 'spine leather-spine--top', 'spine leather-spine--bottom']);
  inside.removeAttribute('aria-hidden');
  cover.append(front, inside);
  // the back board under the pages while the book is closed and opening (the right half, or all of it one page at a time)
  const board = leather('book-board', ['corner leather-corner--tr', 'corner leather-corner--br', 'spine leather-spine--top', 'spine leather-spine--bottom']);
  book.append(board, cover);

  function close() {
    busy = true; peekOff();
    turned = 0; layout();
    book.classList.remove('is-opening'); book.classList.add('is-closed', 'is-bare', 'has-cover');
    cover.classList.toggle('is-single', single.matches); board.classList.toggle('is-single', single.matches);
    gsap.set(pages, { clearProps: 'opacity,visibility' });
    gsap.set(cover, { rotationY: 0, zIndex: 5, autoAlpha: 1, transformPerspective: reduced.matches ? 0 : 2600, transformOrigin: 'left center' });
    gsap.set(board, { autoAlpha: 1 });
    gsap.set(front, { '--shade': 0 }); gsap.set(inside, { '--shade': .4 });
    if (!single.matches) gsap.set(bases.left, { autoAlpha: 0 });
    gsap.set(turns, { autoAlpha: 0 });
  }
  single.addEventListener('change', () => { if (book.classList.contains('is-closed')) close(); });

  function open() {
    if (!book.classList.contains('is-closed')) return;
    book.classList.replace('is-closed', 'is-opening');
    const one = single.matches, calm = reduced.matches;
    // the flurry: blank leaves lying on the first page under the cover, the last landing on the opening page's paper
    const N = calm ? 2 : one ? 3 : 5;
    const face = (cls, sheet) => {
      const p = Object.assign(document.createElement('div'), { className: `book-page ${cls}` });
      p.dataset.sheet = sheet; p.setAttribute('aria-hidden', 'true');
      p.append(Object.assign(document.createElement('span'), { className: 'leaf-shade' }));
      return p;
    };
    const flurry = Array.from({ length: N }, (_, k) => {
      const el = Object.assign(document.createElement('div'), { className: 'book-leaf is-flurry' });
      el.append(face(one ? 'is-single leaf-front' : 'is-recto leaf-front', k % 2 ? 203 : 205));
      if (!one) el.append(face('is-verso leaf-back', k === N - 1 ? 206 : (k % 2 ? 205 : 203)));
      gsap.set(el, { rotationY: 0, zIndex: 400 - k, '--shade': 0 });
      stage.append(el);
      return el;
    });

    const pace = calm ? .6 : 1, SHADE = calm ? .5 : 1;
    const COVER = (one ? 1.1 : 1.4) * pace, LEAF = (one ? .7 : .85) * pace, GAP = .14 * pace, START = COVER * .55;
    const tl = gsap.timeline({ onComplete: () => settle(flurry, one) });
    // the cover swings over the spine, shading as it rises; past upright it drops behind the leaves that follow
    tl.to(cover, {
      rotationY: -180, duration: COVER, ease: 'power2.inOut',
      onUpdate() {
        const a = -gsap.getProperty(cover, 'rotationY');
        front.style.setProperty('--shade', (Math.min(a, 90) / 90 * .45 * SHADE).toFixed(3));
        inside.style.setProperty('--shade', (Math.max(0, 180 - a) / 90 * .4 * SHADE).toFixed(3));
        cover.style.zIndex = a > 90 ? '-1' : '5';
      },
    }, 0);
    flurry.forEach((el, k) => {
      const at = START + k * GAP;
      tl.to(el, { rotationY: -180, duration: LEAF, ease: 'power2.inOut' }, at)
        .to(el, { '--shade': SHADE, duration: LEAF / 2, ease: 'power1.in', yoyo: true, repeat: 1 }, at)
        .set(el, { zIndex: 150 + k }, at + LEAF); // landed: each lies on the last
    });
  }

  // hand over from the flurry to the book itself: the book's own cloth returns beneath the boards, the landed leaves
  // give way to the opening page beneath them, and the writing begins
  function settle(flurry, one) {
    markOpened();
    book.classList.remove('is-bare');
    gsap.timeline({
      onComplete: () => {
        flurry.forEach(el => el.remove());
        book.classList.remove('is-opening', 'has-cover');
        busy = false; layout();
      },
    })
      .to(flurry, { autoAlpha: 0, duration: .45, ease: 'power1.out' }, 0)
      .to([cover, board], { autoAlpha: 0, duration: .45, ease: 'power1.out' }, 0)
      .to(one ? [] : bases.left, { autoAlpha: 1, duration: .45, ease: 'power1.out', clearProps: 'opacity,visibility' }, 0)
      .to(turns, { autoAlpha: 1, duration: .5, ease: 'power1.out' }, .15);
  }

  close();
  ScrollTrigger.create({ trigger: book, start: 'center 65%', end: 'max', once: true, onEnter: open });
})();
