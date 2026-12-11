// Starts and stops the profile-card scenes. Offscreen scenes pause their CSS
// animation; the Sophia video (when configured) is only fetched once its card
// is visible, and never with reduced motion, data saver or a hidden tab.
export function initProfileScenes(root = document) {
  const scenes = [...root.querySelectorAll('[data-profile-scene]')];
  if (!scenes.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection?.saveData);
  const visible = new Set();

  const wantsVideo = () => !reduce.matches && !saveData && !document.hidden;

  function loadVideo(video) {
    if (video.dataset.loaded) return;
    video.dataset.loaded = '1';
    const webm = video.canPlayType('video/webm; codecs="vp9"');
    video.src = (webm && video.dataset.webm) || video.dataset.mp4;
    video.load();
    // Hide the placeholder only once frames are really on screen.
    video.addEventListener('playing', () => video.parentElement.toggleAttribute('data-has-video', true), { once: true });
    const flashAt = Number(video.dataset.flashAt);
    if (!Number.isFinite(flashAt)) return;
    let previous = 0;
    video.addEventListener('timeupdate', () => {
      const now = video.currentTime;
      if (previous < flashAt && now >= flashAt) {
        const flash = video.parentElement.querySelector('.profile-scene__flash');
        flash?.classList.remove('is-flashing');
        void flash?.offsetWidth;
        flash?.classList.add('is-flashing');
      }
      previous = now;
    });
  }

  function sync(scene) {
    const on = visible.has(scene);
    scene.toggleAttribute('data-paused', !on || document.hidden);
    const video = scene.querySelector('video');
    if (!video) return;
    if (on && wantsVideo()) {
      loadVideo(video);
      video.play()?.catch(() => {});
    } else {
      video.pause();
    }
  }

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target); else visible.delete(target);
      sync(target);
    }
  }, { threshold: 0.2 });

  scenes.forEach((scene) => { scene.setAttribute('data-paused', ''); observer.observe(scene); });
  document.addEventListener('visibilitychange', () => scenes.forEach(sync));
  reduce.addEventListener?.('change', () => scenes.forEach(sync));
}
