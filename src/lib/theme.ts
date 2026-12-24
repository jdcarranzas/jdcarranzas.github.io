/** One theme for the whole site: `light` is stored, dark is the default. Base.astro applies it before the first paint. */
export type Theme = 'light' | 'dark';

let current: Theme = document.documentElement.dataset['theme'] === 'light' ? 'light' : 'dark';

/** Applies the stored theme and returns it. Without storage (blocked by the browser) the choice lasts for the page. */
export function applyTheme(): Theme {
  try {
    current = localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
  } catch {
    // Storage is blocked: keep the current one.
  }
  document.documentElement.dataset['theme'] = current;
  return current;
}

export function setTheme(theme: Theme) {
  current = theme;
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage is blocked: applyTheme keeps `current`.
  }
}
