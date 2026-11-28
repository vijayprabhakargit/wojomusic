// Theme switching. Themes are defined in index.css as token blocks keyed by
// :root[data-theme="..."]. This helper just sets the attribute and remembers
// the choice. Add a theme by adding a token block there and an entry here.
export const THEMES = [
  { id: '', label: 'System', mode: 'auto' },
  { id: 'sage-brass', label: 'Sage & Brass', mode: 'dark' },
  { id: 'sage-brass-light', label: 'Sage & Brass (Light)', mode: 'light' },
  { id: 'rose-camel', label: 'Rose & Camel', mode: 'dark' },
  { id: 'rose-camel-light', label: 'Rose & Camel (Light)', mode: 'light' },
];

const KEY = 'wojo:theme';

export function getTheme() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function applyTheme(id) {
  try {
    if (id) document.documentElement.setAttribute('data-theme', id);
    else document.documentElement.removeAttribute('data-theme');
  } catch {
    /* ignore */
  }
}

export function setTheme(id) {
  try {
    localStorage.setItem(KEY, id || '');
  } catch {
    /* ignore */
  }
  applyTheme(id);
}

export function initTheme() {
  applyTheme(getTheme());
}
