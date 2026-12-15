import { mountObservatory } from './observatory.mjs';

try {
  if (localStorage.getItem('portfolio.lang') === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'Sophia ✦ Lunar observatory';
    for (const node of document.querySelectorAll('[data-en]')) node.textContent = node.dataset.en;
    for (const node of document.querySelectorAll('[data-en-label]')) {
      node.setAttribute(node.tagName === 'IMG' ? 'alt' : 'aria-label', node.dataset.enLabel);
    }
  }
} catch {}

const model = document.querySelector('#model');
const loadModel = () => Uint8Array.from(atob(model.textContent), (character) => character.charCodeAt(0)).buffer;
mountObservatory(document.querySelector('main'), loadModel, { standalone: true })
  .catch((error) => console.warn('The observatory is using its still image.', error));
