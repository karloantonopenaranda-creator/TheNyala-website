// The original shell stirs around its attachment; its twig stays still.
(() => {
  const cocoon = document.querySelector('.chrysalis');
  const gsap = window.gsap;
  if (!cocoon || !gsap) return;
  const shell = cocoon.querySelector('.chrysalis-shell');
  const pressure = cocoon.querySelector('.cocoon-pressure');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let motion;
  const sync = () => {
    const active = visible && !document.hidden && (!window.NyalaExperience || window.NyalaExperience.allowsMotion());
    cocoon.classList.toggle('is-stirring', active);
    if (active) motion.play();
    else motion.pause();
  };
  const build = () => {
    motion?.kill();
    const calm = reduced.matches;
    const angle = calm ? .35 : 1;
    const bulge = calm ? .6 : 1;
    gsap.set(shell, { svgOrigin: '274 126', rotation: 0 });
    gsap.set(pressure, { attr: { scale: 0 } });
    motion = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'sine.inOut' } })
      .to(pressure, { attr: { scale: 28 * bulge }, duration: .18 }, .7)
      .to(shell, { rotation: -2.4 * angle, duration: .1 }, .74)
      .to(shell, { rotation: 2.8 * angle, duration: .16 }, .84)
      .to(shell, { rotation: -1.2 * angle, duration: .16 }, 1)
      .to(shell, { rotation: .4 * angle, duration: .2 }, 1.16)
      .to(shell, { rotation: 0, duration: .35 }, 1.36)
      .to(pressure, { attr: { scale: 9 * bulge }, duration: .18 }, 1.02)
      .to(pressure, { attr: { scale: 30 * bulge }, duration: .14 }, 1.2)
      .to(pressure, { attr: { scale: 0 }, duration: .42 }, 1.34)
      .to(pressure, { attr: { scale: 23 * bulge }, duration: .18 }, 2.7)
      .to(shell, { rotation: 1.6 * angle, duration: .12 }, 2.72)
      .to(shell, { rotation: -1.4 * angle, duration: .16 }, 2.84)
      .to(shell, { rotation: 0, duration: .4 }, 3.05)
      .to(pressure, { attr: { scale: 0 }, duration: .45 }, 2.98)
      .to(shell, { rotation: 0, duration: .95 }, 3.45);
    motion.timeScale(calm ? .8 : 1);
    sync();
  };
  build();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: .15 });
    observer.observe(cocoon);
  } else {
    visible = true;
    sync();
  }
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('nyala-motion-change', sync);
  reduced.addEventListener?.('change', build);
})();
