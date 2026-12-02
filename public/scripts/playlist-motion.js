// A frame load is only a browser navigation event; it does not prove playback succeeded.
(() => {
  const cards = document.querySelectorAll('.music-shelf .playlist-player');
  if (!cards.length || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-entered');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 }) : null;
  for (const card of cards) {
    observer?.observe(card);
    card.querySelector('iframe')?.addEventListener('load', () => {
      card.classList.remove('is-loaded');
      void card.offsetWidth;
      card.classList.add('is-loaded');
    });
  }
})();
