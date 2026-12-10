// RHEA language switch: the page is written in English; a double tap (or double
// click) turns every letter clockwise into Brazilian Portuguese, and the next one
// turns them back counter-clockwise. A visible button does the same for people
// who cannot double tap.
//
// Markup contract:
//   data-pt="…"               the Portuguese for this element's own text
//   data-pt-aria-label="…"    the Portuguese for its aria-label
// English stays in the HTML (search engines, no-JS); Portuguese lives in attributes.
//
// The choice is remembered in localStorage (rhea.lang by default; other pages pass their own key).

import { motionOn, readOwnText, turn } from './rhea-kinetic.mjs';

const root = document.documentElement;
const IGNORE = 'a, button, input, textarea, select, summary, label, pre, code, [contenteditable]';

/**
 * @param {{ button?: HTMLElement|null, onChange?: (lang: 'en'|'pt', dir: 1|-1, animate: boolean) => void, storageKey?: string }} options
 */
export function initRheaLang({ button = null, onChange, storageKey = 'rhea.lang' } = {}) {
  const hosts = [...document.querySelectorAll('[data-pt]')];
  const labelled = [...document.querySelectorAll('[data-pt-aria-label]')];
  const english = new Map(hosts.map((host) => [host, readOwnText(host)]));
  const englishLabels = new Map(labelled.map((node) => [node, node.getAttribute('aria-label')]));

  let lang = 'en';
  let busy = false;
  let lastAt = -Infinity;

  const reflect = () => {
    root.lang = lang === 'pt' ? 'pt-BR' : 'en';
    if (!button) return;
    // The button names the language it will switch to, in that language.
    button.textContent = lang === 'pt' ? 'EN' : 'PT';
    button.lang = lang === 'pt' ? 'en' : 'pt-BR';
    button.setAttribute('aria-label', lang === 'pt' ? 'Read this page in English' : 'Ler esta página em português');
  };

  async function set(next, { animate = true } = {}) {
    if (next === lang || busy) return;
    busy = true;
    lang = next;
    const dir = next === 'pt' ? 1 : -1;
    reflect();
    for (const node of labelled) {
      node.setAttribute('aria-label', next === 'pt' ? node.dataset.ptAriaLabel : englishLabels.get(node));
    }
    try {
      onChange?.(next, dir, animate);
      await Promise.all(
        hosts.map((host) => turn(host, next === 'pt' ? host.dataset.pt : english.get(host), animate ? dir : 0)),
      );
    } finally {
      busy = false;
    }
    try {
      localStorage.setItem(storageKey, next);
    } catch {}
  }

  const toggle = () => {
    const now = performance.now();
    if (busy || now - lastAt < 700) return;
    lastAt = now;
    getSelection()?.removeAllRanges();
    set(lang === 'en' ? 'pt' : 'en');
  };

  // Mouse: double click. Touch/pen: two completed, nearby primary taps.
  // Track the contact so scrolling, dragging and cancelled touches do not switch languages.
  const isBackground = (event) =>
    !event.defaultPrevented && typeof event.target?.closest === 'function' && !event.target.closest(IGNORE);
  addEventListener('dblclick', (event) => {
    if (event.sourceCapabilities?.firesTouchEvents || ['touch', 'pen'].includes(event.pointerType)) return;
    if (isBackground(event)) toggle();
  });
  let contact;
  let previousTap;
  addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    if (!event.isPrimary || !['touch', 'pen'].includes(event.pointerType) || !isBackground(event)) {
      contact = previousTap = undefined;
      return;
    }
    contact = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp };
  }, { passive: true });
  addEventListener('pointercancel', () => {
    contact = previousTap = undefined;
  }, { passive: true });
  addEventListener('pointerup', (event) => {
    if (!contact || contact.id !== event.pointerId) return;
    const { clientX: x, clientY: y, timeStamp: at } = event;
    const tap = isBackground(event) && at - contact.at < 350 &&
      Math.hypot(x - contact.x, y - contact.y) < 16;
    contact = undefined;
    if (tap && previousTap && at - previousTap.at < 350 &&
        Math.hypot(x - previousTap.x, y - previousTap.y) < 40) {
      previousTap = undefined;
      toggle();
    } else {
      previousTap = tap ? { x, y, at } : undefined;
    }
  }, { passive: true });

  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => {
      lastAt = performance.now();
      set(lang === 'en' ? 'pt' : 'en');
    });
  }
  reflect();

  let saved = null;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {}
  if (saved === 'pt') set('pt', { animate: false });

  return { get lang() { return lang; }, set, toggle, motionOn };
}
