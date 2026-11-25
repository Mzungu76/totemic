/** Logo TOTEM: insegna in legno intagliato con piume e motivi geometrici originali. */
import { INK } from '../rendering/art/AnimalEmblem';

function Feather({ x, y, rot, color }: { x: number; y: number; rot: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 0 L0 46" stroke={INK} strokeWidth={3} />
      <path d="M0 4 Q14 18 6 44 Q0 48 -6 44 Q-14 18 0 4 Z" fill="#FBF1DC" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M0 26 Q9 31 5 42 Q0 46 -5 42 Q-9 31 0 26 Z" fill={color} stroke={INK} strokeWidth={2.4} />
      <path d="M0 10 V40" stroke={INK} strokeWidth={1.6} />
    </g>
  );
}

export function Logo({ width = 300 }: { width?: number }) {
  return (
    <svg viewBox="0 0 320 150" width={width} className="logo" role="img" aria-label="TOTEM">
      <defs>
        <linearGradient id="logoWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B5733F" />
          <stop offset="1" stopColor="#7A4526" />
        </linearGradient>
        <linearGradient id="logoLetters" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="0.55" stopColor="#F6C445" />
          <stop offset="1" stopColor="#E08A35" />
        </linearGradient>
      </defs>
      {/* cordicelle */}
      <path d="M40 30 L28 74 M280 30 L292 74" stroke={INK} strokeWidth={3} />
      <Feather x={28} y={74} rot={8} color="#E8573F" />
      <Feather x={292} y={74} rot={-8} color="#2F8F9D" />
      {/* tavola */}
      <path d="M36 22 L284 22 Q298 22 298 36 L292 106 Q290 118 276 118 L44 118 Q30 118 28 106 L22 36 Q22 22 36 22 Z" fill="url(#logoWood)" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
      <path d="M46 40 Q120 34 190 42 T276 38 M50 100 Q130 94 200 102 T272 98" stroke="#5A3320" strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.7} />
      {/* fascia geometrica */}
      <path d="M40 112 L280 112" stroke={INK} strokeWidth={3} />
      <path d={Array.from({ length: 20 }, (_, i) => `M${44 + i * 12} 118 L${50 + i * 12} 128 L${56 + i * 12} 118`).join(' ')} fill="#2F8F9D" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <text x={160} y={95} textAnchor="middle" fontFamily="var(--font-display)" fontSize={78} letterSpacing={4} fill={INK} transform="translate(0 5)">
        TOTEM
      </text>
      <text x={160} y={95} textAnchor="middle" fontFamily="var(--font-display)" fontSize={78} letterSpacing={4} fill="url(#logoLetters)" stroke={INK} strokeWidth={4} paintOrder="stroke fill">
        TOTEM
      </text>
      {/* rombi intagliati */}
      <path d="M160 6 L170 16 L160 26 L150 16 Z" fill="#E8573F" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}
