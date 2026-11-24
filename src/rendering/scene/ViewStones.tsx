/**
 * Sei pietre luminose attorno al basamento, una per ogni lato dell'esagono. Pulsano piano; toccandone una la camera
 * si porta direttamente a guardare il totem da quel lato. Girano con il paesaggio (sono sul terreno), la pietra che
 * guarda la camera è «accesa» e fissa.
 */
import { INK } from '../art/AnimalEmblem';

export interface StoneSpec {
  /** Posizione sullo schermo (unità scena) e scala prospettica. */
  x: number;
  y: number;
  s: number;
  /** Lato dell'esagono (0..5, a passi di 60°). */
  side: number;
  /** Quanti passi di 60° servono per portarlo di fronte (0 = è già di fronte). */
  turns: number;
  /** Dietro il totem rispetto alla camera. */
  behind: boolean;
}

function Stone({ st, onPick }: { st: StoneSpec; onPick: (turns: number) => void }) {
  const r = 12.5 * st.s;
  const here = st.turns === 0;
  return (
    <g
      className={`view-stone${here ? ' here' : ''}${st.behind ? ' behind' : ''}`}
      transform={`translate(${st.x.toFixed(1)} ${st.y.toFixed(1)})`}
      role="button"
      tabIndex={0}
      aria-label={here ? `Lato ${st.side + 1}: stai guardando da qui` : `Guarda il totem dal lato ${st.side + 1}`}
      aria-pressed={here}
      data-testid={`view-stone-${st.side}`}
      data-here={here ? 'true' : 'false'}
      data-turns={st.turns}
      onClick={(e) => {
        e.stopPropagation();
        if (!here) onPick(st.turns);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!here) onPick(st.turns);
        }
      }}
      style={{ ['--r' as string]: `${r}px` }}
    >
      {/* alone che pulsa: due strati, più luminosi */}
      <ellipse className="view-stone__halo" rx={r * 2.6} ry={r * 1.5} cy={r * 0.2} fill="#FFC93C" />
      <ellipse className="view-stone__halo2" rx={r * 1.7} ry={r * 1.0} cy={r * 0.2} fill="#FFF3B0" />
      {/* pietra luminosa: cristallo caldo con la luce che viene da dentro */}
      <path d={`M ${-r} ${r * 0.2} L ${-r * 0.75} ${-r * 0.6} L ${-r * 0.2} ${-r * 0.98} L ${r * 0.55} ${-r * 0.82} L ${r} ${-r * 0.05} L ${r * 0.78} ${r * 0.62} L ${-r * 0.5} ${r * 0.74} Z`} fill="url(#viewStoneGrad)" stroke={INK} strokeWidth={Math.max(1.3, r * 0.12)} strokeLinejoin="round" />
      <path d={`M ${-r * 0.75} ${-r * 0.6} L ${-r * 0.2} ${-r * 0.98} L ${r * 0.55} ${-r * 0.82} L ${r * 0.15} ${-r * 0.22} Z`} fill="#FFFBE0" opacity={0.85} />
      <path className="view-stone__rune" d={`M ${-r * 0.4} ${r * 0.08} L 0 ${-r * 0.22} L ${r * 0.4} ${r * 0.08} M ${-r * 0.4} ${r * 0.4} L 0 ${r * 0.1} L ${r * 0.4} ${r * 0.4}`} fill="none" stroke="#7A3B1C" strokeWidth={Math.max(1.4, r * 0.15)} strokeLinecap="round" strokeLinejoin="round" />
      {/* area di tocco generosa */}
      <circle r={r * 1.7} fill="transparent" />
    </g>
  );
}

export function ViewStones({ stones, onPick }: { stones: readonly StoneSpec[]; onPick: (turns: number) => void }) {
  // le più lontane per prime: le vicine restano sopra
  const sorted = [...stones].sort((a, b) => Number(b.behind) - Number(a.behind) || a.y - b.y);
  return (
    <g>
      <defs>
        <radialGradient id="viewStoneGrad" cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#FFF3B0" />
          <stop offset="0.55" stopColor="#F6C445" />
          <stop offset="1" stopColor="#D9802A" />
        </radialGradient>
      </defs>
      {sorted.map((st) => (
        <Stone key={st.side} st={st} onPick={onPick} />
      ))}
    </g>
  );
}
