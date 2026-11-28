import { useEffect, useRef, useState } from 'react';
import ThemePicker from './ThemePicker';

function PaletteIcon({ size = 19 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a9 9 0 1 0 0 18h1.4a2.6 2.6 0 0 0 2.6-2.6c0-.7-.3-1.3-.8-1.8-.4-.4-.7-1-.7-1.7a2.6 2.6 0 0 1 2.6-2.6H19a2 2 0 0 0 2-2A9 9 0 0 0 12 3Z" />
      <circle cx="7.6" cy="11.4" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="9.8" cy="7.6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="7.2" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="17.4" cy="10.2" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Compact theme switcher: a small icon button that opens a glass panel with the
 * theme picker. Used in the corner of the landing window and in the room top bar.
 */
export default function ThemeMenu({ className }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`theme-menu${className ? ` ${className}` : ''}`} ref={ref}>
      <button
        type="button"
        className="icon-btn ghost theme-menu-btn"
        onClick={() => setOpen((o) => !o)}
        title="Theme"
        aria-label="Change theme"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <PaletteIcon />
      </button>
      {open && (
        <div className="theme-menu-panel aero" role="dialog" aria-label="Choose your look">
          <div className="theme-menu-title">Choose your look</div>
          <ThemePicker />
        </div>
      )}
    </div>
  );
}
