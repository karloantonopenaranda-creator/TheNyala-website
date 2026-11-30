// Keep just one section video decoding at a time as the page scrolls.
// The printed plate, guest book, and all text remain still.
(() => {
  const sections = [...document.querySelectorAll('.readings, .guestbook')];
  if (!sections.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const videos = sections.map(section => section.querySelector('.ambient-paper__video'));
  videos.forEach(video => { video.muted = true; });
  const sync = () => {
    let current = -1;
    let mostVisible = Math.min(120, innerHeight * .15);
    if (!document.hidden) sections.forEach((section, index) => {
      const box = section.getBoundingClientRect();
      const visible = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0));
      if (visible > mostVisible) { mostVisible = visible; current = index; }
    });
    videos.forEach((video, index) => {
      video.playbackRate = reduced.matches ? .65 : 1;
      if (index === current && video.paused) video.play().catch(() => {});
      if (index !== current && !video.paused) video.pause();
    });
  };
  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    setTimeout(() => { pending = false; sync(); }, 0);
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener?.('change', sync);
  sync();
})();
