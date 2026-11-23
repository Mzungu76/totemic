/**
 * Volti frontali dipinti sulla faccia 0 (a 100 × 64): occhi, sopracciglia e decori a «formline»,
 * con contorno nero spesso. Il naso/becco/muso è in 3D (animalParts.ts) e copre il centro.
 * Più il pannello inciso (cornice con luce in alto a sinistra e ombra in basso a destra).
 */
import type { AnimalId, BlockPalette } from '../../domain/model/types';
import { shade } from '../components/color';
import { INK } from '../art/AnimalEmblem';

const SW = 2.8;

function Eye({ x, y, rx = 10, ry = 8, pupil = 4.5, color = '#fff', slant = 0 }: { x: number; y: number; rx?: number; ry?: number; pupil?: number; color?: string; slant?: number }) {
  return (
    <g transform={`rotate(${slant} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} stroke={INK} strokeWidth={SW} />
      <circle cx={x + (x < 50 ? 1.6 : -1.6)} cy={y + 1} r={pupil} fill={INK} />
      <circle cx={x + (x < 50 ? 0.4 : -2.8)} cy={y - 1} r={1.4} fill="#fff" />
    </g>
  );
}

function Zig({ y, color, n = 8, amp = 4 }: { y: number; color: string; n?: number; amp?: number }) {
  const w = 84 / n;
  let d = `M8 ${y}`;
  for (let i = 0; i < n; i++) d += ` l${w / 2} ${-amp} l${w / 2} ${amp}`;
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={6.4} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
    </>
  );
}

/** Cornice incisa: bordo scuro, luce in alto a sinistra, ombra in basso a destra. */
export function CarvedFrame({ fill }: { fill: string }) {
  return (
    <g>
      <rect x={0} y={0} width={100} height={64} fill={fill} />
      <rect x={3.5} y={4.5} width={93} height={55} rx={9} fill="none" stroke={INK} strokeWidth={3} />
      <path d="M6 14 Q6 7.5 13 7.5 H86" fill="none" stroke="#fff" strokeOpacity={0.4} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M94 50 Q94 56.5 87 56.5 H14" fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={2.4} strokeLinecap="round" />
      <Rims />
    </g>
  );
}

/** Smussi sugli spigoli del blocco: chiaro a sinistra e in alto, scuro a destra e in basso. */
export function Rims() {
  return (
    <g pointerEvents="none">
      <rect x={0} y={0} width={5.5} height={64} fill="#fff" opacity={0.22} />
      <rect x={94.5} y={0} width={5.5} height={64} fill={INK} opacity={0.28} />
      <rect x={0} y={0} width={100} height={4.5} fill="#fff" opacity={0.2} />
      <rect x={0} y={59.5} width={100} height={4.5} fill={INK} opacity={0.3} />
    </g>
  );
}

export function FrontFaceArt({ animal, pal }: { animal: AnimalId; pal: BlockPalette }) {
  switch (animal) {
    case 'eagle':
      return (
        <g>
          <CarvedFrame fill={shade(pal.body, 1.05)} />
          <polygon points="50,19 64,38 50,55 36,38" fill={pal.accent} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M36 14 L50 8 L64 14 M40 19 L50 14 L60 19" fill="none" stroke={pal.accent} strokeWidth={3} strokeLinejoin="round" />
                    <Eye x={23} y={35} />
          <Eye x={77} y={35} />
          <polygon points="10,45 28,52 12,57" fill={pal.trim} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <polygon points="90,45 72,52 88,57" fill={pal.trim} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        </g>
      );
    case 'wolf':
      return (
        <g>
          <CarvedFrame fill={shade(pal.body, 1.05)} />
          <path d="M12 12 L30 24 M88 12 L70 24" stroke={pal.accent} strokeWidth={3.4} strokeLinecap="round" />
                    <path d="M14 36 Q24 28 38 36 Q26 42 14 36 Z" fill="#F6C445" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M86 36 Q76 28 62 36 Q74 42 86 36 Z" fill="#F6C445" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <ellipse cx={26} cy={36} rx={2.2} ry={4} fill={INK} />
          <ellipse cx={74} cy={36} rx={2.2} ry={4} fill={INK} />
          <path d="M8 46 l8 6 l-2 -8 M92 46 l-8 6 l2 -8" fill={pal.accent} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M30 56 l5 -6 l5 6 l5 -6 l5 6 M50 56 l5 -6 l5 6 l5 -6 l5 6" fill="none" stroke={pal.accent} strokeWidth={2.6} strokeLinejoin="round" />
          <polygon points="46,12 50,19 54,12" fill={pal.trim} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        </g>
      );
    case 'bear':
      return (
        <g>
          <CarvedFrame fill={shade(pal.body, 1.08)} />
          <path d="M12 18 Q24 12 34 18 M88 18 Q76 12 66 18" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <Eye x={26} y={30} rx={7} ry={7} pupil={3.6} />
          <Eye x={74} y={30} rx={7} ry={7} pupil={3.6} />
          <circle cx={13} cy={44} r={6} fill={pal.accent} stroke={INK} strokeWidth={2.4} />
          <circle cx={87} cy={44} r={6} fill={pal.accent} stroke={INK} strokeWidth={2.4} />
          <path d="M40 54 Q50 59 60 54" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d="M40 12 l5 5 l5 -5 l5 5 l5 -5" fill="none" stroke={pal.accent} strokeWidth={3} strokeLinejoin="round" />
        </g>
      );
    case 'owl':
      return (
        <g>
          <CarvedFrame fill={shade(pal.body, 1.04)} />
          <circle cx={24} cy={36} r={21} fill={pal.accent} stroke={INK} strokeWidth={SW} />
          <circle cx={76} cy={36} r={21} fill={pal.accent} stroke={INK} strokeWidth={SW} />
          <circle cx={24} cy={36} r={17} fill="none" stroke={pal.trim} strokeWidth={2.4} strokeDasharray="3 4" />
          <circle cx={76} cy={36} r={17} fill="none" stroke={pal.trim} strokeWidth={2.4} strokeDasharray="3 4" />
                    <polygon points="50,24 58,40 50,52 42,40" fill={pal.trim} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M30 57 l5 -4 l5 4 M60 57 l5 -4 l5 4" fill="none" stroke={pal.accent} strokeWidth={2.6} strokeLinejoin="round" />
        </g>
      );
    case 'bison':
      return (
        <g>
          <CarvedFrame fill={shade(pal.body, 1.06)} />
                    <ellipse cx={26} cy={37} rx={8} ry={6} fill="#fff" stroke={INK} strokeWidth={SW} />
          <ellipse cx={74} cy={37} rx={8} ry={6} fill="#fff" stroke={INK} strokeWidth={SW} />
          <circle cx={27} cy={38} r={3} fill={INK} />
          <circle cx={73} cy={38} r={3} fill={INK} />
          <polygon points="50,10 58,18 50,26 42,18" fill={pal.trim} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M16 52 L24 58 M84 52 L76 58" stroke={pal.accent} strokeWidth={3.4} strokeLinecap="round" />
          <Zig y={58} color={pal.accent} n={7} amp={3} />
        </g>
      );
    case 'puma':
      return (
        <g>
          <CarvedFrame fill={shade(pal.body, 1.06)} />
                    <path d="M12 36 Q24 26 38 36 Q24 44 12 36 Z" fill="#B9D36B" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M88 36 Q76 26 62 36 Q76 44 88 36 Z" fill="#B9D36B" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <ellipse cx={26} cy={36} rx={1.8} ry={4.6} fill={INK} />
          <ellipse cx={74} cy={36} rx={1.8} ry={4.6} fill={INK} />
          <path d="M34 42 Q36 50 31 55 M66 42 Q64 50 69 55" fill="none" stroke="#7a3a1a" strokeWidth={2.8} strokeLinecap="round" />
          <polygon points="46,10 50,18 54,10" fill={pal.accent} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <circle cx={16} cy={50} r={1.6} fill={INK} />
          <circle cx={84} cy={50} r={1.6} fill={INK} />
        </g>
      );
  }
}

/** Pannello inciso per le cinque facce senza animale: cornice con rilievo sopra il motivo. */
export function CarvedSideFrame() {
  return (
    <g pointerEvents="none">
      <Rims />
      <rect x={3.5} y={11} width={93} height={42} rx={7} fill="none" stroke={INK} strokeWidth={2.4} opacity={0.55} />
      <path d="M6 17 Q6 12.5 11 12.5 H88" fill="none" stroke="#fff" strokeOpacity={0.32} strokeWidth={2} strokeLinecap="round" />
      <path d="M94 47 Q94 51.5 89 51.5 H12" fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}
