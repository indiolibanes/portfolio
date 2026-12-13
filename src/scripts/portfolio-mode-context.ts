// Keep a valid deep link even if the visitor has scrolled back to the mode menu.
// With no deep link, resolve the section at the current reading line.
export function visibleContext(anchors: string[], fallback: string) {
  let hash = '';
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch { /* A malformed bookmark should still have a safe destination. */ }
  if (anchors.includes(hash) && document.getElementById(hash)) return hash;

  let context = fallback;
  let nearest = -Infinity;
  const readingLine = innerHeight * 0.38;
  for (const anchor of anchors) {
    const rect = document.getElementById(anchor)?.getBoundingClientRect();
    if (rect && rect.top <= readingLine && rect.bottom > 0 && rect.top > nearest) {
      nearest = rect.top;
      context = anchor;
    }
  }
  return context;
}
