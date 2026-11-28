// Theme registry + switching. Themes are defined in index.css as token blocks
// keyed by :root[data-theme="..."]. This helper sets the attribute, remembers
// the choice, and notifies subscribers (see hooks/useTheme.js).
//
// To add a theme: add a token block in index.css and an entry here (the
// `accent`/`preview` fields power the swatch preview, which is independent of
// the active theme).
export const DEFAULT_THEME_ID = 'midnight-aero';

export const THEMES = [
  {
    id: 'midnight-aero',
    label: 'Midnight Aero',
    mode: 'dark',
    accent: '#B8A5E8',
    dots: ['#6E5CC8', '#8F7CE0', '#3E63C8'],
    preview:
      'radial-gradient(60% 60% at 20% 15%, rgba(150,122,214,0.85), transparent 60%), radial-gradient(70% 70% at 85% 20%, rgba(96,138,214,0.7), transparent 60%), linear-gradient(160deg, #17161f, #0c0b12)',
  },
  {
    id: 'mocha',
    label: 'Mocha',
    mode: 'dark',
    accent: '#E0B584',
    dots: ['#8B5E3C', '#D4A373', '#F5E3C8'],
    preview:
      'radial-gradient(60% 60% at 60% 34%, rgba(224,168,96,0.75), transparent 60%), radial-gradient(60% 60% at 22% 20%, rgba(139,94,60,0.7), transparent 60%), linear-gradient(160deg, #2a1d12, #150d07)',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    mode: 'dark',
    accent: '#7FD3CE',
    dots: ['#5FE0D0', '#57C9D6', '#C46FB8'],
    preview:
      'radial-gradient(60% 60% at 22% 18%, rgba(96,214,202,0.85), transparent 60%), radial-gradient(70% 70% at 82% 22%, rgba(196,92,176,0.6), transparent 60%), linear-gradient(160deg, #0a1a20, #04101a)',
  },
  {
    id: 'tide',
    label: 'Ocean',
    mode: 'dark',
    accent: '#8FD3E8',
    dots: ['#38A8D8', '#63C6E8', '#A6E1F0'],
    preview:
      'radial-gradient(60% 60% at 74% 18%, rgba(150,210,236,0.85), transparent 60%), radial-gradient(70% 70% at 22% 30%, rgba(46,120,168,0.65), transparent 60%), linear-gradient(160deg, #071426, #04080f)',
  },
  {
    id: 'ember',
    label: 'Ember',
    mode: 'dark',
    accent: '#E6A85C',
    dots: ['#CE762C', '#E6A85C', '#F5CE8F'],
    preview:
      'radial-gradient(60% 60% at 50% 80%, rgba(240,172,92,0.85), transparent 62%), radial-gradient(60% 60% at 82% 24%, rgba(206,118,44,0.6), transparent 60%), linear-gradient(160deg, #1d130a, #0d0704)',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    mode: 'dark',
    accent: '#F0915E',
    dots: ['#E8663F', '#F2914E', '#F5C15C'],
    preview:
      'radial-gradient(60% 60% at 50% 68%, rgba(242,145,78,0.9), transparent 62%), radial-gradient(60% 60% at 78% 24%, rgba(226,102,63,0.7), transparent 60%), linear-gradient(160deg, #3a1330, #1a0f12)',
  },
  {
    id: 'dusk',
    label: 'Purple',
    mode: 'dark',
    accent: '#C9A6F0',
    dots: ['#7C4DF0', '#A855F7', '#E06BC0'],
    preview:
      'radial-gradient(60% 60% at 66% 14%, rgba(224,107,192,0.75), transparent 60%), radial-gradient(60% 60% at 24% 24%, rgba(139,92,246,0.8), transparent 60%), linear-gradient(160deg, #1c1334, #0e0a1a)',
  },
  {
    id: 'sage',
    label: 'Forest',
    mode: 'dark',
    accent: '#9EC77F',
    dots: ['#2E6B3E', '#4E8C57', '#8FC49A'],
    preview:
      'radial-gradient(60% 60% at 24% 16%, rgba(158,199,127,0.8), transparent 60%), radial-gradient(60% 60% at 82% 20%, rgba(78,140,87,0.7), transparent 60%), linear-gradient(160deg, #0f1712, #070d0a)',
  },
  {
    id: 'noir',
    label: 'Noir',
    mode: 'dark',
    accent: '#D9B26A',
    dots: ['#6E6A62', '#D9B26A', '#E8E4DA'],
    preview:
      'radial-gradient(60% 60% at 30% 18%, rgba(206,178,130,0.5), transparent 60%), radial-gradient(60% 60% at 82% 26%, rgba(120,120,128,0.5), transparent 60%), linear-gradient(160deg, #131316, #08080a)',
  },
  {
    id: 'champagne',
    label: 'Champagne',
    mode: 'light',
    accent: '#B57A45',
    dots: ['#CBB088', '#B57A45', '#FBF5EA'],
    preview:
      'radial-gradient(60% 60% at 20% 16%, rgba(240,223,196,0.95), transparent 60%), radial-gradient(60% 60% at 84% 20%, rgba(217,194,154,0.95), transparent 60%), linear-gradient(160deg, #FBF5EA, #EADFCB)',
  },
];

const KEY = 'wojo:theme';

const listeners = new Set();

export function subscribeTheme(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  listeners.forEach((fn) => {
    try { fn(); } catch { /* ignore */ }
  });
}

export function getTheme() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function applyTheme(id) {
  try {
    const resolved = id || DEFAULT_THEME_ID;
    document.documentElement.setAttribute('data-theme', resolved);
  } catch {
    /* ignore */
  }
}

export function setTheme(id) {
  try {
    localStorage.setItem(KEY, id || DEFAULT_THEME_ID);
  } catch {
    /* ignore */
  }
  applyTheme(id);
  emit();
}

export function initTheme() {
  applyTheme(getTheme() || DEFAULT_THEME_ID);
}

// Order the picker deterministically by the THEMES array.
export function themeIds() {
  return THEMES.map((t) => t.id);
}
