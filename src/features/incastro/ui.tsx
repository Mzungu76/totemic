/** Piccoli componenti condivisi dalle schermate del nuovo gioco. */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ANIMAL_IDS, ANIMAL_NAMES_IT } from '../../domain/model/constants';
import { ATLAS_COLS, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';

type Ico = 'home' | 'menu' | 'rot' | 'swap' | 'acc' | 'flag' | 'eye' | 'book' | 'x' | 'lock' | 'crown' | 'fire' | 'back' | 'help' | 'gear' | 'replay' | 'download' | 'share' | 'puzzle';

const PATHS: Record<Ico, ReactNode> = {
  home: <path d="M3 11 L12 3 L21 11 M5 10 V20 H10 V14 H14 V20 H19 V10" />,
  menu: <path d="M4 7 H20 M4 12 H20 M4 17 H20" />,
  // freccia circolare in senso orario: la punta segue la tangente alla fine dell'arco
  rot: <path d="M19 12 A7 7 0 1 1 15.5 5.94 M13.6 1.86 L15.5 5.94 L11 6.4" />,
  swap: <path d="M8 20 V5 M4 9 L8 5 L12 9 M16 4 V19 M12 15 L16 19 L20 15" />,
  acc: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M15 15 L21 21 M10 7 V10.5 M10 13 V13.2" />
    </>
  ),
  flag: <path d="M6 21 V4 M6 5 H18 L15 9 L18 13 H6" />,
  eye: (
    <>
      <path d="M2 12 Q12 3 22 12 Q12 21 2 12 Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  book: <path d="M4 5 H11 V20 H4 Z M13 5 H20 V20 H13 Z" />,
  x: <path d="M5 5 L19 19 M19 5 L5 19" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11 V8 A4 4 0 0 1 16 8 V11" />
    </>
  ),
  crown: <path d="M4 18 L3 7 L8 11 L12 5 L16 11 L21 7 L20 18 Z" />,
  fire: <path d="M12 3 Q6 9 8 15 Q9 18 12 20 Q16 18 16 14 Q16 11 14 9 Q14 12 12 12 Q13 8 12 3 Z" />,
  back: <path d="M15 5 L8 12 L15 19" />,
  help: <path d="M9.4 9.2a2.7 2.7 0 1 1 3.7 2.5c-.9.4-1.2 1-1.2 1.9M12 17.4v.1" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
    </>
  ),
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />,
  share: <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />,
  puzzle: <path d="M12 3l2.5 5.200 5.700.8-4.100 4 1 5.700L12 16l-5.100 2.700 1-5.700-4.100-4 5.700-.8z" />,
  replay: <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2" />,
};

export function MIcon({ name, size = 22 }: { name: Ico; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

export function MIconButton({ icon, label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: Ico; label: string }) {
  return (
    <button type="button" className="mibtn" aria-label={label} title={label} {...rest}>
      <MIcon name={icon} size={20} />
    </button>
  );
}

export function MButton({ tone = 'cre', small, className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'pri' | 'tea' | 'gld' | 'cre'; small?: boolean }) {
  return (
    <button type="button" className={`mbtn ${tone} ${small ? 'sm' : ''} ${className}`} {...rest}>
      {children}
    </button>
  );
}

/** Testa di un animale, ritagliata dall'atlante (senza la colonna). `full` mostra anche il palo. */
export function HeadImg({ head, width, full }: { head: number; width: number; full?: boolean }) {
  const animal = ANIMAL_IDS[head];
  const atlas = BLOCK_SPRITES[animal];
  const h = (width * TILE_H) / TILE_W;
  return (
    <span
      role="img"
      aria-label={ANIMAL_NAMES_IT[animal]}
      style={{ display: 'block', width, height: full ? h : h * 0.72, backgroundImage: atlas ? `url(${atlas.href})` : undefined, backgroundSize: `${ATLAS_COLS * width}px auto`, backgroundPosition: '0 0', backgroundRepeat: 'no-repeat' }}
    />
  );
}

export const animalName = (head: number) => ANIMAL_NAMES_IT[ANIMAL_IDS[head]];

export const SEAT_COLORS = ['#E8573F', '#2F8F9D', '#9A5B34', '#1F5F6B', '#F39A2E', '#6F8F2F'] as const;

export function SeatAvatar({ name, seat, size = 34 }: { name: string; seat: number; size?: number }) {
  return (
    <span className="mav" style={{ background: SEAT_COLORS[seat % SEAT_COLORS.length], width: size, height: size, fontSize: size * 0.48 }} aria-hidden>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
