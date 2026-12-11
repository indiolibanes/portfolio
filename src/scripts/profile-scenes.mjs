// Starts and stops the profile-card scenes. Offscreen scenes pause their CSS
// animation; the Sophia video (when configured) is only fetched once the page
// has loaded and its card is visible, and never with reduced motion, data saver
// or a hidden tab. In those cases, and when autoplay is blocked, the card shows the
// still poster instead; a blocked video retries on the first touch.
export function initProfileScenes(root = document) {
  const scenes = [...root.querySelectorAll('[data-profile-scene]')];
  if (!scenes.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection?.saveData);
  const visible = new Set();

  const wantsVideo = () => !reduce.matches && !saveData && !document.hidden && document.readyState === 'complete';
  if (document.readyState !== 'complete') {
    addEventListener('load', () => scenes.forEach(sync), { once: true });
  }

  // Still frame for visitors who should not get motion or the download.
  function showPoster(video) {
    if (!video.dataset.poster) return;
    video.poster = video.dataset.poster;
    video.parentElement.toggleAttribute('data-has-video', true);
  }

  // Autoplay refused: try again on the visitor's first touch or click.
  function retryOnGesture(video, scene) {
    if (video.dataset.retry) return;
    video.dataset.retry = '1';
    document.addEventListener('pointerdown', () => {
      delete video.dataset.retry;
      if (visible.has(scene) && wantsVideo()) video.play()?.catch(() => {});
    }, { once: true, passive: true });
  }

  function loadVideo(video) {
    if (video.dataset.loaded) return;
    video.dataset.loaded = '1';
    video.poster = video.dataset.poster || '';
    // Show the poster right away: if the browser blocks autoplay (data saver,
    // battery saver) the card still shows Sophia instead of the placeholder.
    video.parentElement.toggleAttribute('data-has-video', true);
    const webm = video.canPlayType('video/webm; codecs="vp9"');
    video.src = (webm && video.dataset.webm) || video.dataset.mp4;
    video.load();
    const flashAt = Number(video.dataset.flashAt);
    if (!Number.isFinite(flashAt)) return;
    let previous = 0;
    const check = (now) => {
      if (previous < flashAt && now >= flashAt) {
        const flash = video.parentElement.querySelector('.profile-scene__flash');
        flash?.classList.remove('is-flashing');
        void flash?.offsetWidth;
        flash?.classList.add('is-flashing');
      }
      previous = now;
    };
    // Frame-accurate where supported, so the flash lands on the shutter glint.
    if ('requestVideoFrameCallback' in video) {
      const tick = (_now, meta) => { check(meta.mediaTime); video.requestVideoFrameCallback(tick); };
      video.requestVideoFrameCallback(tick);
    } else {
      video.addEventListener('timeupdate', () => check(video.currentTime));
    }
  }

  function sync(scene) {
    const on = visible.has(scene);
    scene.toggleAttribute('data-paused', !on || document.hidden);
    const video = scene.querySelector('video');
    if (!video) return;
    if (on && wantsVideo()) {
      loadVideo(video);
      video.play()?.catch(() => retryOnGesture(video, scene));
    } else {
      video.pause();
      if (on && (reduce.matches || saveData)) showPoster(video);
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
