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
  const r = 22 * st.s;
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
      {/* alone che pulsa */}
      <ellipse className="view-stone__halo" rx={r * 1.9} ry={r * 1.05} cy={r * 0.25} fill="#FFC93C" />
      <ellipse className="view-stone__halo2" rx={r * 1.35} ry={r * 0.78} cy={r * 0.25} fill="#FFE9A0" />
      {/* ombra sul terreno */}
      <ellipse rx={r * 1.15} ry={r * 0.5} cy={r * 0.62} fill={INK} opacity={0.3} />
      {/* pietra: massa scura con spigoli, faccia superiore chiara */}
      <path d={`M ${-r} ${r * 0.25} L ${-r * 0.78} ${-r * 0.55} L ${-r * 0.2} ${-r * 0.95} L ${r * 0.55} ${-r * 0.8} L ${r} ${-r * 0.05} L ${r * 0.8} ${r * 0.6} L ${-r * 0.5} ${r * 0.72} Z`} fill="#6e4a2e" stroke={INK} strokeWidth={Math.max(1.6, r * 0.14)} strokeLinejoin="round" />
      <path d={`M ${-r * 0.78} ${-r * 0.55} L ${-r * 0.2} ${-r * 0.95} L ${r * 0.55} ${-r * 0.8} L ${r * 0.18} ${-r * 0.25} Z`} fill="#a87a4e" opacity={0.9} />
      {/* luce incisa: due chevron, come i motivi del totem */}
      <path className="view-stone__rune" d={`M ${-r * 0.42} ${r * 0.1} L ${0} ${-r * 0.22} L ${r * 0.42} ${r * 0.1} M ${-r * 0.42} ${r * 0.42} L ${0} ${r * 0.1} L ${r * 0.42} ${r * 0.42}`} fill="none" stroke="#FFE9A0" strokeWidth={Math.max(1.6, r * 0.16)} strokeLinecap="round" strokeLinejoin="round" />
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
      {sorted.map((st) => (
        <Stone key={st.side} st={st} onPick={onPick} />
      ))}
    </g>
  );
}
