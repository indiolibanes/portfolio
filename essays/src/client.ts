import { cast, watchSpell } from './spell.js';

const themeKey = 'essays-theme';
const themes = ['system', 'light', 'dark'];

function savedTheme() {
  try {
    const value = localStorage.getItem(themeKey);
    return value && themes.includes(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(theme: string) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

applyTheme(savedTheme());
// Registered while the head is parsed, so it is listening before the first frame.
watchSpell();

document.addEventListener('DOMContentLoaded', () => {
  const theme = document.querySelector<HTMLSelectElement>('[data-theme-select]');
  if (theme) {
    theme.value = savedTheme();
    theme.closest<HTMLElement>('[data-theme-control]')?.removeAttribute('hidden');
    theme.addEventListener('change', () => {
      applyTheme(theme.value);
      try { localStorage.setItem(themeKey, theme.value); } catch { /* The theme still applies on this page. */ }
    });
  }

  const share = document.querySelector<HTMLElement>('[data-share]');
  const button = share?.querySelector<HTMLButtonElement>('[data-copy]');
  const status = share?.querySelector<HTMLElement>('[data-copy-status]');
  const fallback = share?.querySelector<HTMLInputElement>('[data-copy-fallback]');
  if (!share || !button || !status || !fallback) return;
  share.hidden = false;
  button.addEventListener('click', async () => {
    const link = button.dataset.copy || location.origin + location.pathname;
    try {
      await navigator.clipboard.writeText(link);
      fallback.hidden = true;
      status.textContent = button.dataset.copied || '';
    } catch {
      fallback.value = link;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = button.dataset.copyError || '';
    }
  });
});

// A page with a translation also answers a double click or double tap, as the portfolio does.
// A mouse double click selects a word, so it only counts on empty ground: never on text, links,
// controls, code or the article body. A double tap selects nothing on a touch screen, so there
// it works on any inert part of the page. The visible language link stays the primary route.
const interactive = [
  'a', 'button', 'input', 'textarea', 'select', 'summary', 'label', 'canvas', 'video', 'audio',
  'iframe', 'pre', 'code', 'img', 'svg', 'math', 'table', '[contenteditable]', '[role="button"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function inert(target: EventTarget | null) {
  return target instanceof Element && !target.closest(interactive);
}

function emptyGround(target: EventTarget | null) {
  if (!(target instanceof Element) || !inert(target) || target.closest('.prose, header, nav, dl, footer')) return false;
  return ![...target.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
}

document.addEventListener('DOMContentLoaded', () => {
  const link = document.querySelector<HTMLAnchorElement>('a[data-translation]');
  if (!link) return;
  let leaving = false;
  const go = (x: number, y: number) => {
    if (leaving) return;
    leaving = true;
    getSelection()?.removeAllRanges();
    cast(new URL(link.href), x, y, 'translate');
    location.assign(link.href);
  };

  addEventListener('dblclick', event => {
    if (!event.defaultPrevented && emptyGround(event.target)) go(event.clientX, event.clientY);
  });

  let contact: { id: number; x: number; y: number; at: number } | undefined;
  let previous: { x: number; y: number; at: number } | undefined;
  addEventListener('pointerdown', event => {
    if (!event.isPrimary || !inert(event.target) || !['touch', 'pen'].includes(event.pointerType)) {
      contact = previous = undefined;
      return;
    }
    contact = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp };
  }, { passive: true });
  addEventListener('pointercancel', () => { contact = previous = undefined; }, { passive: true });
  addEventListener('pointerup', event => {
    if (!contact || event.pointerId !== contact.id) return;
    const { clientX: x, clientY: y, timeStamp: at } = event;
    const tap = !event.defaultPrevented && inert(event.target) &&
      at - contact.at < 350 && Math.hypot(x - contact.x, y - contact.y) < 16;
    contact = undefined;
    if (tap && previous && at - previous.at < 350 && Math.hypot(x - previous.x, y - previous.y) < 38) {
      previous = undefined;
      go(x, y);
    } else {
      previous = tap ? { x, y, at } : undefined;
    }
  }, { passive: true });

  // Coming back through the history restores the page: allow the gesture again.
  addEventListener('pageshow', event => { if (event.persisted) leaving = false; });
});
