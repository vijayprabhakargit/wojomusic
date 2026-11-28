import { THEMES } from '../utils/theme';
import { useTheme } from '../hooks/useTheme';

// Reusable theme chooser. Instant apply, no reload. Used on the landing page
// (pick a look before you enter a room) and from the room's top bar.
export default function ThemePicker() {
  const [theme, setTheme] = useTheme();

  return (
    <div className="theme-grid">
      {THEMES.map((t) => {
        const active = t.id === theme;
        return (
          <button
            key={t.id}
            type="button"
            className={`theme-swatch${active ? ' active' : ''}`}
            onClick={() => setTheme(t.id)}
            title={t.label}
            aria-pressed={active}
          >
            <span className="preview" style={{ background: t.preview }}>
              <span className="dots">
                {(t.dots || [t.accent]).slice(0, 3).map((c, i) => (
                  <span key={i} className="minidot" style={{ background: c }} />
                ))}
              </span>
            </span>
            <span className="label">{t.label}</span>
            {active && <span className="check">✓</span>}
          </button>
        );
      })}
    </div>
  );
}
