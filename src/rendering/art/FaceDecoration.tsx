/**
 * Motivi geometrici originali per le facce laterali senza emblema.
 * Disegnati nel box della faccia (FACE_ART_W × FACE_ART_H = 100 × 64).
 * Nessun simbolo sacro reale: solo zigzag, rombi, gradini e triangoli.
 */
import type { BlockPalette } from '../../domain/model/types';
import { INK } from './AnimalEmblem';

const H = 64;

export function FaceBands({ palette }: { palette: BlockPalette }) {
  return (
    <g>
      <rect x={0} y={0} width={100} height={9} fill={palette.trim} />
      <rect x={0} y={H - 9} width={100} height={9} fill={palette.trim} />
      <path d={`M0 9 H100 M0 ${H - 9} H100`} stroke={INK} strokeWidth={2.2} />
      {/* piccoli denti sulla banda inferiore */}
      <path
        d={Array.from({ length: 10 }, (_, i) => `M${i * 10 + 2} ${H - 9} L${i * 10 + 5} ${H - 3} L${i * 10 + 8} ${H - 9}`).join(' ')}
        fill={palette.accent}
        stroke={INK}
        strokeWidth={1.2}
      />
    </g>
  );
}

export function FaceDecoration({ faceIndex, palette }: { faceIndex: number; palette: BlockPalette }) {
  const variant = faceIndex % 3;
  return (
    <g>
      <FaceBands palette={palette} />
      {variant === 1 && (
        <g>
          {/* rombi concatenati */}
          {[18, 50, 82].map((cx) => (
            <g key={cx}>
              <path d={`M${cx} 15 L${cx + 13} 32 L${cx} 49 L${cx - 13} 32 Z`} fill={palette.accent} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
              <path d={`M${cx} 24 L${cx + 6} 32 L${cx} 40 L${cx - 6} 32 Z`} fill={palette.trim} stroke={INK} strokeWidth={1.6} />
            </g>
          ))}
        </g>
      )}
      {variant === 2 && (
        <g>
          {/* doppio zigzag */}
          <path d="M2 26 L14 16 L26 26 L38 16 L50 26 L62 16 L74 26 L86 16 L98 26" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M2 26 L14 16 L26 26 L38 16 L50 26 L62 16 L74 26 L86 16 L98 26" fill="none" stroke={palette.accent} strokeWidth={3} strokeLinejoin="round" />
          <path d="M2 46 L14 36 L26 46 L38 36 L50 46 L62 36 L74 46 L86 36 L98 46" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M2 46 L14 36 L26 46 L38 36 L50 46 L62 36 L74 46 L86 36 L98 46" fill="none" stroke={palette.trim} strokeWidth={3} strokeLinejoin="round" />
        </g>
      )}
      {variant === 0 && (
        <g>
          {/* gradini contrapposti e sole centrale */}
          <path d="M4 48 H16 V40 H26 V32 H34 V24" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M4 48 H16 V40 H26 V32 H34 V24" fill="none" stroke={palette.accent} strokeWidth={3} strokeLinejoin="round" />
          <path d="M96 48 H84 V40 H74 V32 H66 V24" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M96 48 H84 V40 H74 V32 H66 V24" fill="none" stroke={palette.accent} strokeWidth={3} strokeLinejoin="round" />
          <circle cx={50} cy={32} r={10} fill={palette.trim} stroke={INK} strokeWidth={2.4} />
          <circle cx={50} cy={32} r={4} fill={palette.accent} stroke={INK} strokeWidth={1.6} />
        </g>
      )}
    </g>
  );
}
