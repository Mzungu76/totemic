/** Simbolo originale del Fuoco Sacro: fiamma stilizzata su tre braci, in un box 100×100. */
import { INK } from './AnimalEmblem';

export function SacredFireSymbol({ lit = false }: { lit?: boolean }) {
  return (
    <g>
      <circle cx={50} cy={52} r={44} fill={lit ? '#FFE08A' : '#F4E3C1'} stroke={INK} strokeWidth={3.4} />
      {lit && <circle cx={50} cy={52} r={44} fill="url(#fireGlow)" />}
      <path d="M50 12 Q70 34 66 54 Q72 48 72 40 Q86 62 70 80 L30 80 Q14 62 28 40 Q28 48 34 54 Q30 34 50 12 Z" fill="#E8573F" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
      <path d="M50 34 Q62 50 58 62 Q64 58 62 52 Q70 66 60 78 L40 78 Q30 66 38 52 Q38 58 42 62 Q38 50 50 34 Z" fill="#F39A2E" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <path d="M50 52 Q56 62 54 70 Q50 76 46 70 Q44 62 50 52 Z" fill="#F6C445" stroke={INK} strokeWidth={2} />
      <path d="M22 86 L78 86" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <path d="M22 86 L78 86" stroke="#9A5B34" strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}
