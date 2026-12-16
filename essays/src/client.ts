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
