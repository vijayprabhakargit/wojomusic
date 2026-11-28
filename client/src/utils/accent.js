// Wallpaper- / album-art-adaptive accent colour.
//
// Extract the dominant colour from an image, desaturate it and clamp its
// brightness so a neon album cover can never turn the whole player neon, then
// expose it as the accent tokens consumed by index.css.
//
// Cross-origin images that don't send CORS headers taint the canvas; the read
// throws and we resolve null so the caller keeps the theme's own accent.

const cache = new Map();

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h /= 6;
  }
  return { h: h * 360, s, l };
}

function hueToRgb(p, q, t) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hueToRgb(p, q, h) * 255),
    b: Math.round(hueToRgb(p, q, h - 1 / 3) * 255),
  };
}

const toHex = ({ r, g, b }) =>
  '#' + [r, g, b].map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('');

// Muted palette derived from a single dominant hue.
function mutedPalette(h, s, l) {
  const sat = clamp(s, 0.24, 0.42);
  const lit = clamp(l, 0.58, 0.74);
  const accent = hslToRgb(h, sat, lit);
  const strong = hslToRgb(h, sat, clamp(lit + 0.1, 0, 0.86));
  const base = { ...accent };
  return {
    accent: toHex(accent),
    accentStrong: toHex(strong),
    accentInk: '#191320',
    accentRgb: `${base.r}, ${base.g}, ${base.b}`,
  };
}

async function compute(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const size = 40;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 128) continue;
          const { s, l } = rgbToHsl(r, g, b);
          // Skip near-black, near-white and washed-out pixels so the average
          // lands on the image's actual colour identity.
          if (l < 0.12 || l > 0.92) continue;
          const w = 0.25 + s; // prefer saturated pixels
          rSum += r * w; gSum += g * w; bSum += b * w; wSum += w;
        }
        if (!wSum) return resolve(null);

        const { h, s, l } = rgbToHsl(rSum / wSum, gSum / wSum, bSum / wSum);
        resolve(mutedPalette(h, s, l));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// Resolve a muted accent palette for an image URL, or null when unavailable.
export function accentFromImage(url) {
  if (!url) return Promise.resolve(null);
  if (cache.has(url)) return cache.get(url);
  const p = compute(url);
  cache.set(url, p);
  return p;
}

// Push an accent palette (or null to reset) onto the root element.
export function applyAccent(palette) {
  const root = document.documentElement;
  if (!palette) {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-rgb');
    root.style.removeProperty('--accent-strong');
    root.style.removeProperty('--accent-hover');
    root.style.removeProperty('--accent-ink');
    return;
  }
  root.style.setProperty('--accent', palette.accent);
  root.style.setProperty('--accent-rgb', palette.accentRgb);
  root.style.setProperty('--accent-strong', palette.accentStrong);
  root.style.setProperty('--accent-hover', palette.accentStrong);
  root.style.setProperty('--accent-ink', palette.accentInk);
}
