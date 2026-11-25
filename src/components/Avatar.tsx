/** Avatar dei giocatori: gettoni con simboli originali; i bot usano l'emblema del loro livello. */
import { AnimalEmblem, INK } from '../rendering/art/AnimalEmblem';
import type { AnimalId } from '../domain/model/types';

export const HUMAN_AVATARS = ['sun', 'moon', 'mountain', 'leaf', 'star', 'river'] as const;
export const PLAYER_COLORS = ['#E8573F', '#2F8F9D', '#F6C445', '#F39A2E', '#1F5F6B', '#6F8F2F'] as const;
export const BOT_AVATAR: Record<number, AnimalId> = { 1: 'bear', 2: 'wolf', 3: 'owl', 4: 'puma', 5: 'bison' };

const SYMBOLS: Record<string, React.ReactElement> = {
  sun: (
    <g>
      <circle cx={50} cy={50} r={16} fill="#F6C445" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <path key={i} d={`M${50 + Math.cos(a) * 24} ${50 + Math.sin(a) * 24} L${50 + Math.cos(a) * 34} ${50 + Math.sin(a) * 34}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />;
      })}
    </g>
  ),
  moon: <path d="M60 18 A32 32 0 1 0 82 62 A26 26 0 1 1 60 18 Z" fill="#F4E3C1" stroke={INK} strokeWidth={5} strokeLinejoin="round" />,
  mountain: (
    <g>
      <path d="M14 76 L40 30 L54 52 L64 40 L86 76 Z" fill="#1F5F6B" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M33 42 L40 30 L47 42 L42 39 Z" fill="#fff" />
    </g>
  ),
  leaf: (
    <g>
      <path d="M24 78 Q22 30 76 22 Q80 72 24 78 Z" fill="#6F8F2F" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M26 76 Q46 52 66 32" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  ),
  star: <path d="M50 14 L60 40 L88 40 L65 56 L74 84 L50 67 L26 84 L35 56 L12 40 L40 40 Z" fill="#F6C445" stroke={INK} strokeWidth={5} strokeLinejoin="round" />,
  river: (
    <g>
      <path d="M14 36 Q30 24 46 36 T80 36 M14 54 Q30 42 46 54 T80 54 M14 72 Q30 60 46 72 T80 72" stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M14 36 Q30 24 46 36 T80 36 M14 54 Q30 42 46 54 T80 54 M14 72 Q30 60 46 72 T80 72" stroke="#2F8F9D" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    </g>
  ),
};

export function Avatar({ avatarKey, color, size = 44, bot }: { avatarKey: string; color: string; size?: number; bot?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="avatar" aria-hidden>
      <circle cx={50} cy={50} r={46} fill={color} stroke={INK} strokeWidth={6} />
      {bot || !(avatarKey in SYMBOLS) ? (
        <g transform="translate(14 14) scale(0.72)">
          <AnimalEmblem animal={(avatarKey as AnimalId) ?? 'owl'} showMedallion={false} />
        </g>
      ) : (
        <g transform="translate(12 12) scale(0.76)">
          <circle cx={50} cy={50} r={44} fill="#FBF1DC" stroke={INK} strokeWidth={4} />
          {SYMBOLS[avatarKey]}
        </g>
      )}
    </svg>
  );
}
