/**
 * Emblemi animali originali, vettoriali, in stile fumetto: contorni neri spessi,
 * campiture piene, ombre nette, espressioni marcate. Disegnati in un box 100×100.
 * Ogni animale ha sempre la stessa identità grafica (colori fissi per animale).
 */
import type { AnimalId } from '../../domain/model/types';

export const INK = '#1d130d';
const SW = 3.4; // spessore del contorno nel box 100×100

interface EmblemProps {
  animal: AnimalId;
  /** Colore di fondo del medaglione. */
  medallion?: string;
  ring?: string;
  showMedallion?: boolean;
}

const common = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export function AnimalEmblem({ animal, medallion = '#F4E3C1', ring = '#1F5F6B', showMedallion = true }: EmblemProps) {
  return (
    <g>
      {showMedallion && (
        <g>
          <circle cx={50} cy={50} r={47} fill={ring} {...common} />
          <circle cx={50} cy={50} r={40} fill={medallion} {...common} strokeWidth={2.4} />
          {/* raggi decorativi del medaglione */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return (
              <path
                key={i}
                d={`M${50 + Math.cos(a) * 41.5} ${50 + Math.sin(a) * 41.5} L${50 + Math.cos(a) * 45.5} ${50 + Math.sin(a) * 45.5}`}
                stroke={medallion}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}
      {ANIMALS[animal]()}
    </g>
  );
}

/** Ombra netta "cel shading": metà destra del muso più scura. */
function Shade({ d }: { d: string }) {
  return <path d={d} fill={INK} opacity={0.18} />;
}

function Glint({ cx, cy, r = 1.4 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="#fff" />;
}

const ANIMALS: Record<AnimalId, () => React.ReactElement> = {
  wolf: () => (
    <g>
      {/* orecchie */}
      <path d="M24 40 L19 9 L43 27 Z" fill="#7d8a93" {...common} />
      <path d="M76 40 L81 9 L57 27 Z" fill="#7d8a93" {...common} />
      <path d="M26 33 L23 17 L36 27 Z" fill="#E8573F" />
      <path d="M74 33 L77 17 L64 27 Z" fill="#E8573F" />
      {/* testa con ciuffi sulle guance */}
      <path
        d="M22 36 Q26 24 41 25 L59 25 Q74 24 78 36 L88 55 L76 58 L80 64 L64 70 L58 85 Q50 92 42 85 L36 70 L20 64 L24 58 L12 55 Z"
        fill="#9aa7b0"
        {...common}
      />
      <Shade d="M50 26 L59 25 Q74 24 78 36 L88 55 L76 58 L80 64 L64 70 L58 85 Q54 89 50 89 Z" />
      {/* muso chiaro */}
      <path d="M37 58 Q50 49 63 58 L58 79 Q50 86 42 79 Z" fill="#F4E3C1" {...common} strokeWidth={2.6} />
      <path d="M44 63 Q50 60 56 63 Q55 69 50 70 Q45 69 44 63 Z" fill={INK} />
      <Glint cx={47.5} cy={63.4} r={1.1} />
      <path d="M50 70 L50 75 M45 77 Q50 80 55 77" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      {/* occhi fieri */}
      <path d="M29 45 L44 49 L41 54 Q33 54 29 45 Z" fill="#F6C445" {...common} strokeWidth={2.4} />
      <path d="M71 45 L56 49 L59 54 Q67 54 71 45 Z" fill="#F6C445" {...common} strokeWidth={2.4} />
      <circle cx={38.5} cy={50.5} r={2.3} fill={INK} />
      <circle cx={61.5} cy={50.5} r={2.3} fill={INK} />
      <path d="M26 41 L45 46" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M74 41 L55 46" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      {/* segno sulla fronte */}
      <path d="M50 30 L46 38 L50 44 L54 38 Z" fill="#E8573F" stroke={INK} strokeWidth={2} />
    </g>
  ),
  bear: () => (
    <g>
      <circle cx={25} cy={27} r={12} fill="#7a4526" {...common} />
      <circle cx={75} cy={27} r={12} fill="#7a4526" {...common} />
      <circle cx={25} cy={27} r={5.5} fill="#d98a55" />
      <circle cx={75} cy={27} r={5.5} fill="#d98a55" />
      <path d="M50 20 Q84 20 86 52 Q86 82 50 88 Q14 82 14 52 Q16 20 50 20 Z" fill="#9A5B34" {...common} />
      <Shade d="M50 20 Q84 20 86 52 Q86 82 50 88 Z" />
      {/* muso */}
      <ellipse cx={50} cy={66} rx={18} ry={14} fill="#E9B98A" {...common} strokeWidth={2.6} />
      <path d="M42 58 Q50 54 58 58 Q57 65 50 66 Q43 65 42 58 Z" fill={INK} />
      <Glint cx={46} cy={58.6} r={1.3} />
      <path d="M50 66 L50 71 M43 72 Q50 77 57 72" stroke={INK} strokeWidth={2.3} fill="none" strokeLinecap="round" />
      {/* occhi allegri ma decisi */}
      <circle cx={36} cy={47} r={5} fill="#fff" {...common} strokeWidth={2.2} />
      <circle cx={64} cy={47} r={5} fill="#fff" {...common} strokeWidth={2.2} />
      <circle cx={37} cy={47.5} r={2.6} fill={INK} />
      <circle cx={63} cy={47.5} r={2.6} fill={INK} />
      <path d="M29 38 Q36 34 42 38" stroke={INK} strokeWidth={3.6} fill="none" strokeLinecap="round" />
      <path d="M58 38 Q64 34 71 38" stroke={INK} strokeWidth={3.6} fill="none" strokeLinecap="round" />
      {/* guance */}
      <circle cx={27} cy={60} r={4} fill="#E8573F" opacity={0.55} />
      <circle cx={73} cy={60} r={4} fill="#E8573F" opacity={0.55} />
      <path d="M40 27 L45 32 L50 27 L55 32 L60 27" stroke="#F39A2E" strokeWidth={2.6} fill="none" strokeLinejoin="round" />
    </g>
  ),
  owl: () => (
    <g>
      <path
        d="M18 32 L26 10 L40 25 Q50 21 60 25 L74 10 L82 32 Q92 60 76 80 Q50 96 24 80 Q8 60 18 32 Z"
        fill="#8c5a2b"
        {...common}
      />
      <Shade d="M50 23 Q60 25 60 25 L74 10 L82 32 Q92 60 76 80 Q62 89 50 90 Z" />
      {/* piume sul petto */}
      <path d="M38 76 L42 81 L46 76 M48 80 L52 85 L56 80 M54 76 L58 81 L62 76" stroke="#F4E3C1" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      {/* dischi facciali */}
      <circle cx={35} cy={47} r={15} fill="#F4E3C1" {...common} />
      <circle cx={65} cy={47} r={15} fill="#F4E3C1" {...common} />
      <circle cx={35} cy={47} r={10} fill="#F39A2E" {...common} strokeWidth={2.4} />
      <circle cx={65} cy={47} r={10} fill="#F39A2E" {...common} strokeWidth={2.4} />
      <circle cx={36} cy={48} r={5.2} fill={INK} />
      <circle cx={64} cy={48} r={5.2} fill={INK} />
      <Glint cx={34} cy={46} r={1.8} />
      <Glint cx={62} cy={46} r={1.8} />
      {/* sopracciglia a V: sguardo saggio e severo */}
      <path d="M21 33 L45 40" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M79 33 L55 40" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      {/* becco */}
      <path d="M50 52 L43 61 L50 72 L57 61 Z" fill="#F6C445" {...common} strokeWidth={2.6} />
    </g>
  ),
  eagle: () => (
    <g>
      {/* testa di profilo rivolta a destra */}
      <path
        d="M20 90 L24 78 L16 80 L22 66 L14 66 Q20 44 32 32 Q44 20 60 20 Q72 20 78 28 L82 36 Q80 44 74 50 L66 54 Q60 66 56 76 L60 90 Z"
        fill="#F4E3C1"
        {...common}
      />
      <Shade d="M56 76 L60 90 L40 90 Q44 74 56 60 Q60 66 56 76 Z" />
      {/* piume del collo più scure */}
      <path d="M20 90 L24 78 L16 80 L22 66 L14 66 Q18 56 24 50 Q30 70 42 90 Z" fill="#7a4526" {...common} strokeWidth={2.6} />
      {/* becco adunco */}
      <path d="M72 30 Q92 28 94 46 Q95 58 86 62 L85 53 Q80 56 70 52 Q74 42 72 30 Z" fill="#F6C445" {...common} />
      <path d="M72 44 Q82 46 88 44" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <circle cx={78} cy={36} r={1.8} fill={INK} />
      {/* occhio fiero */}
      <path d="M54 37 Q60 31 67 36 Q61 41 54 37 Z" fill="#F39A2E" {...common} strokeWidth={2.2} />
      <circle cx={61} cy={36.4} r={2.2} fill={INK} />
      <Glint cx={60} cy={35.4} r={0.9} />
      <path d="M50 30 Q60 26 72 31" stroke={INK} strokeWidth={4.2} fill="none" strokeLinecap="round" />
      {/* segni geometrici sulla guancia */}
      <path d="M40 48 L48 44 L46 52 Z" fill="#E8573F" stroke={INK} strokeWidth={1.8} />
      <path d="M34 58 L42 54 L40 62 Z" fill="#2F8F9D" stroke={INK} strokeWidth={1.8} />
    </g>
  ),
  bison: () => (
    <g>
      {/* corna */}
      <path d="M26 34 Q6 34 8 14 Q14 26 30 26 Z" fill="#F4E3C1" {...common} />
      <path d="M74 34 Q94 34 92 14 Q86 26 70 26 Z" fill="#F4E3C1" {...common} />
      {/* criniera */}
      <path d="M22 32 Q26 12 50 14 Q74 12 78 32 Q88 42 80 54 L20 54 Q12 42 22 32 Z" fill="#4a2a17" {...common} />
      <path d="M30 22 Q34 28 30 34 M42 17 Q46 24 42 30 M58 17 Q54 24 58 30 M70 22 Q66 28 70 34" stroke="#7a4526" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      {/* muso */}
      <path d="M28 46 Q50 38 72 46 L68 78 Q50 88 32 78 Z" fill="#7a4526" {...common} />
      <Shade d="M50 42 Q62 42 72 46 L68 78 Q60 83 50 84 Z" />
      <ellipse cx={50} cy={73} rx={13} ry={8} fill="#5a3320" {...common} strokeWidth={2.4} />
      <ellipse cx={45} cy={73} rx={2.4} ry={3} fill={INK} />
      <ellipse cx={55} cy={73} rx={2.4} ry={3} fill={INK} />
      {/* barba */}
      <path d="M38 82 L41 96 L46 88 L50 97 L54 88 L59 96 L62 82 Q50 88 38 82 Z" fill="#4a2a17" {...common} strokeWidth={2.6} />
      {/* occhi sotto sopracciglia pesanti */}
      <ellipse cx={38} cy={56} rx={4.2} ry={3.6} fill="#fff" {...common} strokeWidth={2} />
      <ellipse cx={62} cy={56} rx={4.2} ry={3.6} fill="#fff" {...common} strokeWidth={2} />
      <circle cx={39} cy={56.5} r={2.1} fill={INK} />
      <circle cx={61} cy={56.5} r={2.1} fill={INK} />
      <path d="M31 50 Q38 47 45 52" stroke={INK} strokeWidth={4.2} fill="none" strokeLinecap="round" />
      <path d="M69 50 Q62 47 55 52" stroke={INK} strokeWidth={4.2} fill="none" strokeLinecap="round" />
      <path d="M44 62 L50 66 L56 62" stroke="#F39A2E" strokeWidth={2.6} fill="none" strokeLinejoin="round" />
    </g>
  ),
  puma: () => (
    <g>
      <path d="M20 38 L22 13 L42 26 Z" fill="#C9772A" {...common} />
      <path d="M80 38 L78 13 L58 26 Z" fill="#C9772A" {...common} />
      <path d="M25 31 L26 19 L35 26 Z" fill="#9A3B2A" />
      <path d="M75 31 L74 19 L65 26 Z" fill="#9A3B2A" />
      <path d="M17 46 Q17 22 50 22 Q83 22 83 46 Q85 68 66 81 Q50 91 34 81 Q15 68 17 46 Z" fill="#E08A35" {...common} />
      <Shade d="M50 22 Q83 22 83 46 Q85 68 66 81 Q58 86 50 87 Z" />
      {/* muso */}
      <path d="M35 63 Q50 54 65 63 Q66 78 50 80 Q34 78 35 63 Z" fill="#F4E3C1" {...common} strokeWidth={2.6} />
      <path d="M44 61 L56 61 L50 68 Z" fill="#E8573F" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M50 68 L50 72 M44 74 Q47 77 50 73 Q53 77 56 74" stroke={INK} strokeWidth={2.1} fill="none" strokeLinecap="round" />
      <circle cx={40} cy={67} r={1} fill={INK} />
      <circle cx={42} cy={71} r={1} fill={INK} />
      <circle cx={60} cy={67} r={1} fill={INK} />
      <circle cx={58} cy={71} r={1} fill={INK} />
      {/* occhi a mandorla con pupilla verticale */}
      <path d="M27 47 Q35 40 44 48 Q35 53 27 47 Z" fill="#B9D36B" {...common} strokeWidth={2.3} />
      <path d="M73 47 Q65 40 56 48 Q65 53 73 47 Z" fill="#B9D36B" {...common} strokeWidth={2.3} />
      <ellipse cx={36} cy={47.4} rx={1.6} ry={3.6} fill={INK} />
      <ellipse cx={64} cy={47.4} rx={1.6} ry={3.6} fill={INK} />
      {/* segni lacrimali */}
      <path d="M43 50 Q45 56 41 62" stroke="#7a3a1a" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M57 50 Q55 56 59 62" stroke="#7a3a1a" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M26 41 L44 44" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
      <path d="M74 41 L56 44" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
      <path d="M46 30 L50 36 L54 30" stroke="#9A3B2A" strokeWidth={2.6} fill="none" strokeLinejoin="round" />
    </g>
  ),
};
