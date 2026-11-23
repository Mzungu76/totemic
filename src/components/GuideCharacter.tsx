/**
 * Lumi, la guida: personaggio cartoon di un mondo immaginario, con poncho a
 * motivi geometrici originali. Box 0 0 120 170.
 */
import { INK } from '../rendering/art/AnimalEmblem';

export function GuideCharacter({ pose = 'wave', size = 120 }: { pose?: 'wave' | 'point'; size?: number }) {
  const skin = '#B9734A';
  return (
    <svg viewBox="0 0 120 170" width={size} height={(size * 170) / 120} className="guide" aria-hidden>
      {/* bastone intagliato */}
      <path d="M100 40 L94 166" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M100 40 L94 166" stroke="#9A5B34" strokeWidth={4} strokeLinecap="round" />
      <path d="M96 44 L104 36 L108 46 Z" fill="#2F8F9D" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      {/* gambe */}
      <path d="M46 140 L44 164 M66 140 L68 164" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M46 140 L44 164 M66 140 L68 164" stroke="#5A3320" strokeWidth={6} strokeLinecap="round" />
      <path d="M36 166 H52 M60 166 H76" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      {/* poncho */}
      <path d="M24 146 L34 92 Q56 80 78 92 L90 146 Z" fill="#E8573F" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M28 128 L86 128" stroke={INK} strokeWidth={3} />
      <path d={Array.from({ length: 7 }, (_, i) => `M${30 + i * 8} 128 L${34 + i * 8} 136 L${38 + i * 8} 128`).join(' ')} fill="#F6C445" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M44 104 L56 96 L68 104 L56 112 Z" fill="#2F8F9D" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      {/* braccio: saluta o indica */}
      {pose === 'wave' ? (
        <g>
          <path d="M80 100 Q94 90 98 70" stroke={INK} strokeWidth={11} strokeLinecap="round" fill="none" />
          <path d="M80 100 Q94 90 98 70" stroke="#E8573F" strokeWidth={6} strokeLinecap="round" fill="none" />
          <circle cx={98} cy={66} r={7} fill={skin} stroke={INK} strokeWidth={3} />
        </g>
      ) : (
        <g>
          <path d="M80 100 L108 96" stroke={INK} strokeWidth={11} strokeLinecap="round" />
          <path d="M80 100 L108 96" stroke="#E8573F" strokeWidth={6} strokeLinecap="round" />
          <circle cx={111} cy={95} r={6.5} fill={skin} stroke={INK} strokeWidth={3} />
        </g>
      )}
      {/* testa */}
      <path d="M30 56 Q30 30 56 28 Q82 30 82 56 Q82 84 56 86 Q30 84 30 56 Z" fill={skin} stroke={INK} strokeWidth={4} />
      {/* capelli e trecce */}
      <path d="M28 58 Q24 24 56 22 Q88 24 84 58 Q80 40 56 38 Q32 40 28 58 Z" fill="#2A1A12" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M30 56 Q24 76 28 98" stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d="M82 56 Q88 76 84 98" stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
      <circle cx={28} cy={100} r={4} fill="#F6C445" stroke={INK} strokeWidth={2} />
      <circle cx={84} cy={100} r={4} fill="#F6C445" stroke={INK} strokeWidth={2} />
      {/* fascia sulla fronte */}
      <path d="M30 44 Q56 34 82 44" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M30 44 Q56 34 82 44" stroke="#F6C445" strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* occhi grandi ed espressivi */}
      <ellipse cx={46} cy={58} rx={5.5} ry={7} fill="#fff" stroke={INK} strokeWidth={2.6} />
      <ellipse cx={66} cy={58} rx={5.5} ry={7} fill="#fff" stroke={INK} strokeWidth={2.6} />
      <circle cx={47} cy={59.5} r={3} fill={INK} />
      <circle cx={65} cy={59.5} r={3} fill={INK} />
      <circle cx={46} cy={58} r={1} fill="#fff" />
      <circle cx={64} cy={58} r={1} fill="#fff" />
      <path d="M39 48 Q46 44 52 48 M60 48 Q66 44 73 48" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* sorriso aperto */}
      <path d="M45 70 Q56 82 67 70 Q56 74 45 70 Z" fill="#7a2a1a" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <circle cx={38} cy={68} r={3.5} fill="#E8573F" opacity={0.5} />
      <circle cx={74} cy={68} r={3.5} fill="#E8573F" opacity={0.5} />
    </svg>
  );
}
