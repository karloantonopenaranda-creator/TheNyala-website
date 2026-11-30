// Smooth scrolling and the moments between places, on both pages.
// - Lenis smooths wheel scrolling (touch keeps its native feel). GSAP's ticker drives it, so ScrollTrigger and the
//   writing (js/ink.js) stay in step. Lenis follows the visitor's reduced-motion setting by itself: no smoothing and
//   instant jumps. Scroll boxes inside the page (the intake on wide screens) keep their own native scrolling.
// - Same-page links glide to their section and hand focus to it; the placeholder "#" link goes nowhere.
// - On the home page a compact bar (wordmark, Readings, Reviews) stays at the top of the window once the landing
//   menu has scrolled out of view, and marks the section in view. It doesn't hide on scrolling down: tied to scroll
//   direction it flickered with trackpads and small wheel movements.
// - Links to the other page lay a sheet of the paper over this one before leaving; the next page lifts it away
//   (css/style.css, "Page sheet"). A cross-fade with reduced motion.
// - Framed button hover/focus lives in CSS; touch and pen presses get the same ink feedback.
(() => {
  const { gsap, ScrollTrigger, Lenis } = window;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // ----- the page sheet: arriving
  const arriving = root.classList.contains('is-arriving');
  if (arriving) setTimeout(() => root.classList.remove('is-arriving'), 1000); // after the lift (css), so leaving can play
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('is-leaving', 'is-arriving'); }); // back/forward cache

  // ----- Lenis
  let lenis = null;
  if (gsap && ScrollTrigger && Lenis) {
    lenis = new Lenis({ allowNestedScroll: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // shared with the page scripts: the writing waits for the sheet to lift
  window.NyalaMotion = { lenis, reduced, finePointer, arrivalDelay: arriving ? .45 : 0 };

  // ----- same-page links glide to their section; links to the other page lay the sheet down first
  const page = url => url.pathname.replace(/index\.html$/, '') + url.search;
  const glide = (target, hash) => {
    if (lenis) lenis.scrollTo(target, { offset: target.id === 'top' ? 0 : -70, duration: 1.3, easing: t => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' });
    if (location.hash !== hash) history.pushState(null, '', hash);
    // keyboard and screen reader users carry on from the section, as with a native jump
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  const leave = url => {
    try { sessionStorage.setItem('nyala-sheet', '1'); } catch { /* storage blocked: the next page simply shows */ }
    root.classList.add('is-leaving');
    setTimeout(() => { location.href = url; }, reduced.matches ? 160 : 480);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    if (a.getAttribute('href') === '#') { e.preventDefault(); return; } // a placeholder (Daily Card): nowhere to go yet
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (page(url) === page(location)) {
      const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      glide(target, url.hash);
      return;
    }
    e.preventDefault();
    leave(url.href);
  });

  if (!gsap || !ScrollTrigger) return;

  // ----- the compact bar (home page)
  const bar = document.querySelector('.topbar'), hero = document.querySelector('.hero');
  if (bar && hero) {
    let shown = false;
    const show = on => {
      if (!on && bar.contains(document.activeElement)) return; // never pull it away from someone tabbing through it
      if (on === shown) return;
      shown = on; bar.inert = !on; bar.classList.toggle('is-shown', on);
    };
    const past = ScrollTrigger.create({ // shown from the moment the landing menu (at the hero's top) has gone, until it's back
      trigger: hero, start: 'top top-=110',
      end: () => document.documentElement.scrollHeight * 2, // never reached, so the bar stays up at the very bottom too
      onToggle: self => show(self.isActive),
    });
    bar.addEventListener('focusout', () => setTimeout(() => show(past.isActive))); // kept up while focused, then back in step
    // the section in view is marked in the bar
    for (const link of bar.querySelectorAll('nav a[href^="#"]')) {
      const section = document.querySelector(link.getAttribute('href'));
      if (!section) continue;
      ScrollTrigger.create({
        trigger: section, start: 'top 45%', end: 'bottom 45%',
        onToggle: self => { if (self.isActive) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); },
      });
    }
  }

  // Native :active is delayed on some touch browsers. A press class gives immediate feedback
  // without intercepting scrolling or clicks. Movement, cancellation and release all clear it.
  let pressedButton = null, pressX = 0, pressY = 0;
  const releaseButton = () => { pressedButton?.classList.remove('is-pressed'); pressedButton = null; };
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    releaseButton();
    const button = e.target.closest?.('.hero-cta');
    if (!button || button.matches(':disabled, [aria-disabled="true"]')) return;
    pressedButton = button; pressX = e.clientX; pressY = e.clientY;
    button.classList.add('is-pressed');
  }, { passive: true });
  addEventListener('pointermove', e => {
    if (pressedButton && Math.hypot(e.clientX - pressX, e.clientY - pressY) > 10) releaseButton();
  }, { passive: true });
  for (const event of ['pointerup', 'pointercancel', 'blur']) addEventListener(event, releaseButton);
  document.documentElement.addEventListener('pointerleave', releaseButton);
})();
