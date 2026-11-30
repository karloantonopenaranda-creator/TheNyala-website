// Flap the original engraving's wings only while its figure is visible.
(() => {
  const butterfly = document.querySelector('.butterfly');
  if (!butterfly) return;
  let visible = false;
  const sync = () => butterfly.classList.toggle('is-flapping', visible && !document.hidden);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: .15 });
    observer.observe(butterfly);
  } else {
    visible = true;
    sync();
  }
  document.addEventListener('visibilitychange', sync);
})();
