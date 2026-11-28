import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../hooks/useTheme';

// Full-screen wallpaper as three layers: the image, a dark atmosphere overlay
// and a vignette. When `artwork` changes (or the theme changes), the new layer
// crossfades in over the previous one (600-900ms).
function readThemeWallpaper() {
  if (typeof window === 'undefined') return '';
  try {
    return getComputedStyle(document.documentElement).getPropertyValue('--theme-wallpaper').trim();
  } catch {
    return '';
  }
}

export default function Wallpaper({ artwork }) {
  const [theme] = useTheme();
  const [themeWallpaper, setThemeWallpaper] = useState(readThemeWallpaper);

  useEffect(() => {
    setThemeWallpaper(readThemeWallpaper());
  }, [theme]);

  const target = artwork || themeWallpaper || 'none';

  const currentRef = useRef(target);
  const [current, setCurrent] = useState(target);
  const [prev, setPrev] = useState(null);
  const prevTimer = useRef(null);

  useEffect(() => {
    if (target === currentRef.current) return;
    const old = currentRef.current;
    currentRef.current = target;
    setPrev(old);
    setCurrent(target);
    if (prevTimer.current) clearTimeout(prevTimer.current);
    prevTimer.current = setTimeout(() => setPrev(null), 850);
  }, [target]);

  useEffect(() => () => { if (prevTimer.current) clearTimeout(prevTimer.current); }, []);

  return (
    <div className="wallpaper" aria-hidden="true">
      {prev && <div className="wallpaper-layer" style={{ backgroundImage: prev }} />}
      <div key={current} className="wallpaper-layer fade" style={{ backgroundImage: current }} />
      <div className="wallpaper-overlay" />
      <div className="wallpaper-vignette" />
    </div>
  );
}
