/** Icone vettoriali semplici con tratto spesso, coerenti con lo stile fumetto. */
export type IconName = 'home' | 'help' | 'gear' | 'back' | 'plus' | 'minus' | 'rotate' | 'lock' | 'link' | 'trophy' | 'close' | 'chart' | 'book' | 'play' | 'eye';

const P: Record<IconName, React.ReactElement> = {
  home: <path d="M3 11 L12 3 L21 11 M6 9 V20 H10 V14 H14 V20 H18 V9" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5 Q9.5 6.5 12 6.5 Q14.5 6.5 14.5 9 Q14.5 11 12 12 V14" />
      <circle cx="12" cy="17.5" r="0.6" fill="currentColor" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5 V5.5 M12 18.5 V21.5 M2.5 12 H5.5 M18.5 12 H21.5 M5.3 5.3 L7.4 7.4 M16.6 16.6 L18.7 18.7 M5.3 18.7 L7.4 16.6 M16.6 7.4 L18.7 5.3" />
      <circle cx="12" cy="12" r="6.5" />
    </>
  ),
  back: <path d="M15 4 L7 12 L15 20" />,
  plus: <path d="M12 5 V19 M5 12 H19" />,
  minus: <path d="M5 12 H19" />,
  rotate: (
    <>
      <path d="M19 12 A7 7 0 1 1 12 5 H16" />
      <path d="M13 2 L16.5 5 L13 8" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5 V7.5 A4 4 0 0 1 16 7.5 V10.5" />
    </>
  ),
  link: (
    <>
      <rect x="2.5" y="8.5" width="10" height="7" rx="3.5" />
      <rect x="11.5" y="8.5" width="10" height="7" rx="3.5" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4 H17 V9 A5 5 0 0 1 7 9 Z" />
      <path d="M7 6 H4 Q4 10 7.5 10.5 M17 6 H20 Q20 10 16.5 10.5 M12 14 V18 M8 20.5 H16" />
    </>
  ),
  close: <path d="M6 6 L18 18 M18 6 L6 18" />,
  chart: <path d="M4 20 V10 M10 20 V4 M16 20 V13 M22 20 H2" />,
  book: <path d="M4 5 Q8 3.5 12 6 Q16 3.5 20 5 V19 Q16 17.5 12 20 Q8 17.5 4 19 Z M12 6 V20" />,
  play: <path d="M8 5 L19 12 L8 19 Z" />,
  eye: (
    <>
      <path d="M2.5 12 Q12 3 21.5 12 Q12 21 2.5 12 Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

export function Icon({ name, size = 24, title }: { name: IconName; size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {P[name]}
    </svg>
  );
}
