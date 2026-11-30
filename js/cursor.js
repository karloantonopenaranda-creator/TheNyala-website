// The chosen Nyala star: a precise mouse pointer with native form controls.
(() => {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.documentElement;
  const cursor = document.createElement('div');
  cursor.className = 'nyala-cursor';
  cursor.hidden = true;
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<svg viewBox="0 0 20 20" focusable="false"><path d="M10 1c.8 5.4 3.6 8.2 9 9-5.4.8-8.2 3.6-9 9-.8-5.4-3.6-8.2-9-9 5.4-.8 8.2-3.6 9-9Z"/></svg>';
  document.body.append(cursor);

  const nativeControls = [
    'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="reset"])',
    'textarea', 'select', '[contenteditable]:not([contenteditable="false"])',
    'iframe', 'video[controls]', 'audio[controls]', ':disabled', '[aria-disabled="true"]', '[data-native-cursor]',
  ].join(',');
  const actions = 'a[href], button, summary, label, input[type="checkbox"], input[type="radio"], [role="button"], [role="link"], .book-stage';
  let x = 0, y = 0;
  let knownPosition = false;
  let frame = 0;
  const hide = () => {
    cursor.hidden = true;
    root.classList.remove('has-nyala-cursor');
  };
  const leave = () => { knownPosition = false; hide(); };
  const render = () => {
    frame = 0;
    if (!knownPosition || !finePointer.matches || document.hidden ||
      x < 0 || y < 0 || x >= root.clientWidth || y >= root.clientHeight) { hide(); return; }
    const target = document.elementFromPoint(x, y);
    if (!target || target.closest(nativeControls)) { hide(); return; }
    cursor.classList.toggle('is-interactive', !!target.closest(actions));
    cursor.classList.toggle('is-on-dark', !!target.closest('.hero-cta, .close') || target.matches('.book:not(.has-cover)'));
    cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    cursor.hidden = false;
    root.classList.add('has-nyala-cursor');
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
  const move = event => {
    if (!finePointer.matches || (event.pointerType && event.pointerType !== 'mouse')) { leave(); return; }
    x = event.clientX; y = event.clientY;
    knownPosition = true;
    schedule();
  };
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerover', move, { passive: true });
  document.addEventListener('pointerleave', leave);
  document.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse') leave(); }, { passive: true });
  document.addEventListener('contextmenu', leave);
  document.addEventListener('keydown', event => { if (event.key === 'Tab' || event.key === 'Escape') leave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  addEventListener('scroll', () => { if (knownPosition) schedule(); }, { passive: true, capture: true });
  addEventListener('resize', () => { if (knownPosition) schedule(); });
  addEventListener('blur', leave);
  addEventListener('pageshow', leave);
  finePointer.addEventListener?.('change', leave);
})();
