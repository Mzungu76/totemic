/**
 * Frecce per girare il paesaggio: due archi scavati nel terreno attorno alla base del totem,
 * che seguono la curva della rotazione. Dentro lo scavo c'è una luce che pulsa piano, con alone.
 * Restano ferme sullo schermo mentre l'accampamento ruota.
 */
import { INK } from '../art/AnimalEmblem';

/** Nessuna definizione: niente filtri di sfocatura (pesanti sui telefoni), l'alone è fatto di contorni trasparenti. */
export function TurnArrowDefs() {
  return null;
}

export interface ArcSpec {
  /** Centro dell'ellisse (base del totem sullo schermo). */
  cx: number;
  cy: number;
  /** Semiassi dell'ellisse su cui corrono le frecce (il terreno visto di scorcio). */
  rx: number;
  ry: number;
}

const DEG = Math.PI / 180;

/** Poligono di una freccia ad arco: corpo da t0 a t1 (gradi, 90 = davanti), punta in t1. */
function arcArrow(a: ArcSpec, t0: number, t1: number, width: number, headW: number, headLen: number): string {
  const q = a.ry / a.rx;
  const pt = (t: number, d: number) => ({ x: a.cx + (a.rx + d) * Math.cos(t * DEG), y: a.cy + (a.ry + d * q) * Math.sin(t * DEG) });
  const dir = Math.sign(t1 - t0);
  const tb = t1 - dir * headLen; // dove inizia la punta
  const n = 16;
  const outer: { x: number; y: number }[] = [];
  const inner: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((tb - t0) * i) / n;
    // coda appena rastremata
    const w = width * (0.75 + 0.25 * (i / n));
    outer.push(pt(t, w / 2));
    inner.push(pt(t, -w / 2));
  }
  const head = [pt(tb, headW / 2), pt(t1, 0), pt(tb, -headW / 2)];
  const pts = [...outer, ...head, ...inner.reverse()];
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function Arrow({ arc, t0, t1, label, testId, onPress }: { arc: ArcSpec; t0: number; t1: number; label: string; testId: string; onPress: () => void }) {
  const body = arcArrow(arc, t0, t1, 26, 46, 14);
  const light = arcArrow(arc, t0 + Math.sign(t1 - t0) * 2.5, t1 - Math.sign(t1 - t0) * 2.2, 12, 24, 10);
  const core = arcArrow(arc, t0 + Math.sign(t1 - t0) * 4, t1 - Math.sign(t1 - t0) * 4, 4, 9, 6);
  return (
    <g
      className="turn-arrow"
      role="button"
      tabIndex={0}
      aria-label={label}
      data-testid={testId}
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPress();
        }
      }}
    >
      {/* alone di luce che esce dallo scavo */}
      <g className="turn-arrow__halo">
        <polygon points={body} fill="#FFC93C" opacity={0.12} stroke="#FFC93C" strokeWidth={26} strokeOpacity={0.12} strokeLinejoin="round" />
        <polygon points={body} fill="none" stroke="#FFD25A" strokeWidth={12} strokeOpacity={0.2} strokeLinejoin="round" />
      </g>
      {/* bordo inferiore illuminato (il labbro dello scavo verso di noi) */}
      <polygon points={body} transform="translate(0 2.5)" fill="#D9A160" />
      {/* lo scavo: pareti scure, la parete lontana in ombra */}
      <polygon points={body} fill="#2a170c" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      <polygon points={body} transform="translate(0 -2)" fill="#140b05" opacity={0.6} />
      {/* luce sul fondo dello scavo */}
      <polygon className="turn-arrow__glow" points={light} fill="#FFB637" stroke="#FFB637" strokeWidth={5} strokeOpacity={0.45} strokeLinejoin="round" />
      <polygon className="turn-arrow__line" points={light} fill="#FFC94A" opacity={0.85} />
      <polygon className="turn-arrow__line" points={core} fill="#FFF2B8" />
      {/* area di tocco generosa */}
      <polygon points={body} fill="transparent" stroke="transparent" strokeWidth={26} />
    </g>
  );
}

/**
 * Due frecce ad arco davanti al totem: la sinistra gira il paesaggio verso sinistra
 * (il davanti scorre a sinistra), la destra verso destra.
 */
export function TurnArrows({ onTurn, arc }: { onTurn: (dir: 1 | -1) => void; arc: ArcSpec }) {
  return (
    <g>
      <Arrow arc={arc} t0={104} t1={164} label="Gira il paesaggio a sinistra" testId="turn-left" onPress={() => onTurn(-1)} />
      <Arrow arc={arc} t0={76} t1={16} label="Gira il paesaggio a destra" testId="turn-right" onPress={() => onTurn(1)} />
    </g>
  );
}
