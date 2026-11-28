// Theme-aware Wojo cat logo. Colours come from the design tokens so the same
// mark reads well on every theme: a soft fur fill, a strong gold accent
// (--logo-accent) for the ear cups / band / nose, and dark ink for the face.
export default function CatLogo({ size = 64, className, style, title = 'Wojo Music' }) {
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
      <rect width="64" height="64" rx="16" fill="var(--logo-bg, rgba(20, 20, 28, 0.55))" />
      {/* ears */}
      <path d="M15 24 L11 7 L28 18 Z" fill="var(--logo-fur, #F5F4F8)" />
      <path d="M49 24 L53 7 L36 18 Z" fill="var(--logo-fur, #F5F4F8)" />
      <path d="M17.2 21 L14.6 11.8 L25 18.6 Z" fill="var(--logo-accent, #F0B357)" />
      <path d="M46.8 21 L49.4 11.8 L39 18.6 Z" fill="var(--logo-accent, #F0B357)" />
      {/* head */}
      <ellipse cx="32" cy="37" rx="21" ry="19" fill="var(--logo-fur, #F5F4F8)" />
      {/* headphone band */}
      <path
        d="M11 35 C11 14 53 14 53 35"
        fill="none"
        stroke="var(--logo-band, #D89A45)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* ear cups */}
      <ellipse cx="11.5" cy="37" rx="5.5" ry="9" fill="var(--logo-accent, #F0B357)" />
      <ellipse cx="52.5" cy="37" rx="5.5" ry="9" fill="var(--logo-accent, #F0B357)" />
      {/* eyes */}
      <circle cx="24.5" cy="38" r="3.1" fill="var(--logo-ink, #1B1410)" />
      <circle cx="39.5" cy="38" r="3.1" fill="var(--logo-ink, #1B1410)" />
      <circle cx="25.6" cy="36.9" r="1" fill="#FFFFFF" />
      <circle cx="40.6" cy="36.9" r="1" fill="#FFFFFF" />
      {/* nose */}
      <path d="M32 42.5 L29.6 44.6 L34.4 44.6 Z" fill="var(--logo-accent, #F0B357)" />
      {/* mouth */}
      <path
        d="M32 44.6 V46.6 M32 46.6 Q29.5 48.8 27.5 46.6 M32 46.6 Q34.5 48.8 36.5 46.6"
        fill="none"
        stroke="var(--logo-ink, #1B1410)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* whiskers */}
      <path
        d="M17 49 L8 47 M18 52 L9 53 M47 49 L56 47 M46 52 L55 53"
        fill="none"
        stroke="var(--logo-band, #D89A45)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
