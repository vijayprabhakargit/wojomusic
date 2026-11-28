// Theme-aware Wojo cat logo.
//
// Colours come from the design tokens. The tile and face are kept deliberately
// contrasting on every theme (dark tile · light fur · dark ink, with a dark rim
// outline) so the kitten's features stay crisp whether the theme is dark or
// light (e.g. Champagne) and a strong gold accent ties it to the brand.
export default function CatLogo({ size = 64, className, style, title = 'Wojo Music' }) {
  const fur = 'var(--logo-fur, #F5F4F8)';
  const accent = 'var(--logo-accent, #F0B357)';
  const band = 'var(--logo-band, #D89A45)';
  const ink = 'var(--logo-ink, #1B1410)';
  const line = 'var(--logo-line, rgba(12, 10, 8, 0.45))';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      style={style}
      role="img"
      aria-label={title}
    >
      {/* tile + rim so the mark reads on any background */}
      <rect width="64" height="64" rx="16" fill="var(--logo-bg, rgba(20, 20, 28, 0.55))" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" fill="none" stroke="var(--logo-rim, rgba(255, 255, 255, 0.16))" strokeWidth="1.5" />

      {/* ears (outlined) */}
      <g stroke={line} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M15 24 L11 7 L28 18 Z" fill={fur} />
        <path d="M49 24 L53 7 L36 18 Z" fill={fur} />
      </g>
      <path d="M17.2 21 L14.6 11.8 L25 18.6 Z" fill={accent} />
      <path d="M46.8 21 L49.4 11.8 L39 18.6 Z" fill={accent} />

      {/* head (outlined) */}
      <ellipse cx="32" cy="37" rx="21" ry="19" fill={fur} stroke={line} strokeWidth="1.2" />
      {/* soft gloss on the upper-left of the head */}
      <ellipse cx="24.5" cy="26.5" rx="11" ry="6.5" fill="#FFFFFF" opacity="0.20" transform="rotate(-20 24.5 26.5)" />

      {/* headphone band */}
      <path d="M11 35 C11 14 53 14 53 35" fill="none" stroke={band} strokeWidth="5" strokeLinecap="round" />
      <path d="M11 35 C11 14 53 14 53 35" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.4" strokeLinecap="round" />

      {/* ear cups */}
      <g stroke={line} strokeWidth="1.1">
        <ellipse cx="11.5" cy="37" rx="5.5" ry="9" fill={accent} />
        <ellipse cx="52.5" cy="37" rx="5.5" ry="9" fill={accent} />
      </g>

      {/* eyes */}
      <circle cx="24.5" cy="38" r="3.3" fill={ink} />
      <circle cx="39.5" cy="38" r="3.3" fill={ink} />
      <circle cx="25.7" cy="36.7" r="1.1" fill="#FFFFFF" />
      <circle cx="40.7" cy="36.7" r="1.1" fill="#FFFFFF" />

      {/* nose */}
      <path d="M32 42.5 L29.6 44.6 L34.4 44.6 Z" fill={accent} />

      {/* mouth */}
      <path
        d="M32 44.6 V46.6 M32 46.6 Q29.5 48.8 27.5 46.6 M32 46.6 Q34.5 48.8 36.5 46.6"
        fill="none"
        stroke={ink}
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* whiskers */}
      <path
        d="M17 49 L8 47 M18 52 L9 53 M47 49 L56 47 M46 52 L55 53"
        fill="none"
        stroke={band}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
