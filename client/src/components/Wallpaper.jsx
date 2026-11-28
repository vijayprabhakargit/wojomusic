import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../hooks/useTheme';

// Full-screen wallpaper, layered for a calm Aero backdrop:
//   1. the active theme's landscape scene — ALWAYS present, so there is always
//      a blurred backdrop (landing AND room),
//   2. the current album art blended gently over it when a song has artwork,
//   3. a dark atmosphere overlay, then a vignette.
// Changing the theme or the artwork crossfades (600-900ms).
function readThemeWallpaper() {
  if (typeof window === 'undefined') return '';
  try {
    return getComputedStyle(document.documentElement).getPropertyValue('--theme-wallpaper').trim();
  } catch {
    return '';
  }
}

// Keep the previous value during a change so CSS can crossfade old -> new.
function useCrossfade(value) {
  const currentRef = useRef(value);
  const [state, setState] = useState({ current: value, prev: null });

  useEffect(() => {
    if (value === currentRef.current) return undefined;
    const old = currentRef.current;
    currentRef.current = value;
    setState({ current: value, prev: old });
    const t = setTimeout(() => {
      setState((s) => (s.current === value ? { ...s, prev: null } : s));
    }, 850);
    return () => clearTimeout(t);
  }, [value]);

  return state;
}

export default function Wallpaper({ artwork }) {
  const [theme] = useTheme();
  const [themeWallpaper, setThemeWallpaper] = useState(readThemeWallpaper);

  useEffect(() => {
    setThemeWallpaper(readThemeWallpaper());
  }, [theme]);

  const base = useCrossfade(themeWallpaper);
  const art = useCrossfade(artwork);

  return (
    <div className="wallpaper" aria-hidden="true">
      {/* Theme landscape (base, always visible) */}
      {base.prev && <div className="wallpaper-layer" style={{ backgroundImage: base.prev }} />}
      <div key={base.current} className="wallpaper-layer fade" style={{ backgroundImage: base.current }} />

      {/* Album art blended over the landscape when a song has artwork */}
      {art.prev && <div className="wallpaper-layer wallpaper-art" style={{ backgroundImage: `url("${art.prev}")` }} />}
      {art.current && <div key={art.current} className="wallpaper-layer wallpaper-art fade" style={{ backgroundImage: `url("${art.current}")` }} />}

      <div className="wallpaper-overlay" />
      <div className="wallpaper-vignette" />
    </div>
  );
}
