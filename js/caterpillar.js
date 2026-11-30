// Keep the engraving's little walking cycle local to the visible figure.
(() => {
  const caterpillar = document.querySelector('.caterpillar');
  if (!caterpillar) return;
  let visible = false;
  const sync = () => caterpillar.classList.toggle('is-crawling', visible && !document.hidden);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: .15 });
    observer.observe(caterpillar);
  } else {
    visible = true;
    sync();
  }
  document.addEventListener('visibilitychange', sync);
})();
