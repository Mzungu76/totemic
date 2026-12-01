/**
 * Il cerchio degli spiriti: attorno alla testa scelta si accende un anello di pietre runiche, una per ogni scatto possibile.
 * Le pietre che incollano la testa a un'altra brillano (ciano ▼ = col blocco sotto, arancione ▲ = col sopra, metà e metà = in entrambi i versi), quelle fuori portata
 * restano spente. Si sceglie con un tocco su una pietra; per girare si tiene premuto sulla testa finché l'anello d'oro si
 * chiude. La pietra al centro-fronte (0) annulla la scelta. Nessun testo: parlano solo le forme e i colori.
 */
import { EFFECT_SRC } from '../../components/EffectIcon';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

export interface RingRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Props {
  /** Riquadro (px) dello sprite della testa attorno a cui si apre l'anello. */
  head: RingRect;
  /** Riquadro che copre tutto il gruppo da girare (per tenere premuto). */
  group: RingRect;
  /** Larghezza del contenitore: l'anello resta sempre dentro lo schermo. */
  stageWidth: number;
  /** Scatti possibili (1…max): le pietre fuori portata non si disegnano. */
  max: number;
  /** Direzione (gradi, 0 = verso chi guarda, positivo = verso sinistra) verso cui guarda ora la testa: le pietre stanno dove arriverà la faccia. */
  facing: number;
  /** Scatti scelti (evidenziati); null = nessuno. */
  steps: number | null;
  /** Scatti che incollano col blocco sotto / sopra (0 o Infinity = mai). */
  below: number;
  above: number;
  /** Scatti che chiudono il totem. */
  winning?: number | null;
  /** Anello di un avversario: si vede ma non si tocca. */
  watch?: boolean;
  /** Durata (ms) della pressione che conferma. */
  holdMs: number;
  onPick?: (steps: number) => void;
  onCancel?: () => void;
  onConfirm?: () => void;
  /** Variante Sonno: pietra «Zz» per addormentare l'animale toccato (presente solo se il sonno è ancora disponibile). */
  sleep?: { chosen: boolean; name: string; onPick: () => void };
  /** Variante Rabbia: la pietra «Grr» accanto a «Zz». */
  rage?: { chosen: boolean; name: string; onPick: () => void };
  /** Inseguimento: pietra «Insegui». Scelta, si tocca la testa che scappa (la seconda azione); pronta quando è scelta (o quando la seconda azione è sprecata). */
  chase?: { chosen: boolean; ready: boolean; name: string; label?: string; onPick: () => void };
  /** Variante Paura: pietra «Paura». Scelta, si tocca il posto dove spostare l'animale; pronta quando il posto è scelto. */
  fear?: { chosen: boolean; ready: boolean; name: string; label?: string; onPick: () => void };
  /** Altezza dello stage e spazio riservato ai messaggi in alto: servono a scegliere dove mettere le pietre degli effetti (in basso a sinistra, o in alto se l'anello le coprirebbe). */
  stageHeight?: number;
  dockTop?: number;
  /** Solo le pietre degli scatti: niente area su cui tenere premuto e niente colonna degli effetti (Inseguimento: un anello per ciascuna delle due teste). */
  bare?: boolean;
  /** Identificativo dell'anello nei test (di solito «ring»). */
  ringId?: string;
  /** Paura in corso: niente anello né pietre degli scatti, solo la colonna in basso con «Conferma» e «annulla»; non c'è un gruppo su cui tenere premuto. */
  dockOnly?: boolean;
}

const N = 6;
const HEX: [number, number][] = [[12, 3], [36, 3], [46, 24], [36, 45], [12, 45], [2, 24]];
const inner = (f: number) => HEX.map(([x, y]) => `${(24 + (x - 24) * f).toFixed(1)},${(24 + (y - 24) * f).toFixed(1)}`).join(' ');
const OUTER = HEX.map((q) => q.join(',')).join(' ');
const FACET = inner(0.74);
/** Due frecce curve che girano attorno alla pietra scelta: arco di 110° con punta. */
function arrowRing() {
  const c = 40;
  const r = 34;
  const arc = (a0: number, a1: number) => {
    const p = (a: number): [number, number] => [c + Math.cos((a * Math.PI) / 180) * r, c + Math.sin((a * Math.PI) / 180) * r];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    const t = ((a1 + 90) * Math.PI) / 180; // tangente in senso orario
    const tip: [number, number] = [x1 + Math.cos(t) * 9, y1 + Math.sin(t) * 9];
    const n = (a1 * Math.PI) / 180;
    const w1: [number, number] = [x1 + Math.cos(n) * 6.5, y1 + Math.sin(n) * 6.5];
    const w2: [number, number] = [x1 - Math.cos(n) * 6.5, y1 - Math.sin(n) * 6.5];
    return { d: `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`, head: `${w1.map((v) => v.toFixed(1)).join(',')} ${tip.map((v) => v.toFixed(1)).join(',')} ${w2.map((v) => v.toFixed(1)).join(',')}` };
  };
  return [arc(-70, 40), arc(110, 220)];
}
const ARROWS = arrowRing();
/** Dove arriva la faccia dopo k scatti: la direzione attuale più k passi da 60°. */

export function SpiritRing({ head, group, stageWidth, max, facing, steps, below, above, winning = null, watch = false, holdMs, onPick, onCancel, onConfirm, sleep, rage, chase, fear, stageHeight, dockTop = 200, dockOnly = false, bare = false, ringId }: Props) {
  // c'è qualcosa da confermare (scatti, sonno, rabbia; con la Paura solo dopo aver scelto il posto)
  const armed = fear?.chosen ? fear.ready : chase?.chosen ? chase.ready : steps !== null || !!sleep?.chosen || !!rage?.chosen;
  const cx = head.left + head.width / 2;
  const cy = head.top + head.height * 0.66;
  // l'anello è un esagono: le sei pietre stanno al centro dei lati (a distanza `rx`, l'apotema), i vertici sono a rx / cos 30°
  const COS30 = 0.8660254;
  const rx = Math.max(46, Math.min(head.width * 1.28, (stageWidth / 2 - 22) * COS30));
  const ry = rx * 0.34;
  const vr = rx / COS30;
  const angleOf = (k: number) => Math.PI / 2 + ((facing + k * 60) * Math.PI) / 180;
  const at = (k: number) => ({ x: cx + Math.cos(angleOf(k)) * rx, y: cy + Math.sin(angleOf(k)) * ry, back: Math.sin(angleOf(k)) < -0.2 });
  /** Punto dell'anello a metà tra le pietre: i pari sono le pietre (centri dei lati), i dispari i vertici (30° più in là). */
  const edgePt = (i: number, scale = 1) => {
    const a = angleOf(0) + (i * 30 * Math.PI) / 180;
    const r = (i % 2 === 0 ? rx : vr) * scale;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * (ry / rx) };
  };
  // le pietre degli effetti e «annulla» stanno in una colonna a sinistra: in basso, o in alto se l'anello (con la testa bassa) la coprirebbe
  const nEff = (sleep ? 1 : 0) + (rage ? 1 : 0) + (chase ? 1 : 0) + (fear ? 1 : 0);
  const dockH = nEff * 68 + 44;
  const ringTop = cy - vr * 0.34 - 24;
  const ringBottom = cy + vr * 0.34 + 24;
  const ringLeft = cx - vr - 24;
  const dockBottomY0 = (stageHeight ?? 0) - 92 - dockH;
  const dockOnTop = !dockOnly && !!stageHeight && ringLeft < 70 && ringBottom > dockBottomY0 && ringTop < (stageHeight ?? 0) - 92;
  const hexPoints = (scale: number) => Array.from({ length: 6 }, (_, j) => edgePt(2 * j + 1, scale)).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');

  // anello d'oro che si chiude tenendo premuto sulla testa
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const begin = (e: PointerEvent<HTMLDivElement>) => {
    if (watch || !armed) return;
    start.current = { x: e.clientX, y: e.clientY };
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm?.();
    }, holdMs);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (timer.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) stop();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (armed) onConfirm?.();
    }
  };

  // cometa lungo l'anello, dalla pietra 0 a quella scelta
  let comet: string | null = null;
  if (steps !== null && steps > 0) {
    const pts = Array.from({ length: 2 * steps + 1 }, (_, i) => edgePt(i));
    comet = pts.map((q, i) => `${i === 0 ? 'M' : 'L'} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ');
  }

  const hx = head.left + head.width / 2;
  const hy = head.top + head.height * 0.56;
  const hrx = head.width * 0.62;
  const hry = head.height * 0.3;
  const svgBox: CSSProperties = { position: 'absolute', left: 0, top: 0, width: stageWidth, height: Math.max(cy + ry + 60, 10), overflow: 'visible', pointerEvents: 'none' };

  const dockBlock = (
    <>
      {/* le pietre degli effetti stanno in basso a sinistra, fuori dal totem: sempre visibili, mai sotto i testi o i badge */}
      {!watch && (
        <div className={`ring__dock${dockOnTop ? ' ring__dock--top' : ''}`} data-testid="ring-dock" data-pos={dockOnTop ? 'top' : 'bottom'} style={dockOnTop ? { top: dockTop } : undefined}>
      {!watch && sleep && (
        <button
          type="button"
          className={`ring__zz${sleep.chosen ? ' is-chosen' : ''}`}
          data-testid="stone-zz"
          aria-label={sleep.chosen ? `Conferma: addormenta ${sleep.name}` : `Addormenta ${sleep.name}`}
          aria-pressed={sleep.chosen}
          onClick={() => (sleep.chosen ? onConfirm?.() : sleep.onPick())}
        >
          <img className="ring__eff" src={EFFECT_SRC.sleep} alt="" draggable={false} />
          <small>{sleep.chosen ? 'Conferma' : 'Dormi'}</small>
        </button>
      )}

      {!watch && rage && (
        <button
          type="button"
          className={`ring__zz ring__rg${rage.chosen ? ' is-chosen' : ''}`}
          data-testid="stone-rage"
          aria-label={rage.chosen ? `Conferma: fai arrabbiare ${rage.name}` : `Fai arrabbiare ${rage.name}`}
          aria-pressed={rage.chosen}
          onClick={() => (rage.chosen ? onConfirm?.() : rage.onPick())}
        >
          <img className="ring__eff" src={EFFECT_SRC.rage} alt="" draggable={false} />
          <small>{rage.chosen ? 'Conferma' : 'Rabbia'}</small>
        </button>
      )}

      {!watch && chase && (
        <button
          type="button"
          className={`ring__zz ring__ch${chase.chosen ? ' is-chosen' : ''}`}
          data-testid="stone-chase"
          aria-label={chase.ready ? 'Conferma l’inseguimento' : chase.chosen ? 'Tocca la testa che scappa' : `Inseguimento: ${chase.name} insegue`}
          aria-pressed={chase.chosen}
          onClick={() => (chase.ready ? onConfirm?.() : chase.chosen ? undefined : chase.onPick())}
        >
          <img className="ring__eff" src={EFFECT_SRC.chase} alt="" draggable={false} />
          <small>{chase.label ?? (chase.ready ? 'Conferma' : chase.chosen ? 'Chi?' : 'Insegui')}</small>
        </button>
      )}

      {!watch && fear && (
        <button
          type="button"
          className={`ring__zz ring__fe${fear.chosen ? ' is-chosen' : ''}`}
          data-testid="stone-fear"
          aria-label={fear.ready ? 'Conferma lo spostamento' : fear.chosen ? 'Tocca il posto dove spostarlo' : `Paura: ${fear.name} scappa in verticale`}
          aria-pressed={fear.chosen}
          onClick={() => (fear.ready ? onConfirm?.() : fear.chosen ? undefined : fear.onPick())}
        >
          <img className="ring__eff" src={EFFECT_SRC.fear} alt="" draggable={false} />
          <small>{fear.label ?? (fear.ready ? 'Conferma' : fear.chosen ? 'Dove?' : 'Paura')}</small>
        </button>
      )}
          <button type="button" className="ring__cancel" data-testid="stone-0" aria-label="Annulla" onClick={() => onCancel?.()}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        </div>
      )}

    </>
  );

  if (dockOnly) {
    return (
      <div className="ring" data-testid="ring" data-dock-only="true" data-fear={fear ? (fear.ready ? 'armed' : 'choosing') : undefined} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {dockBlock}
      </div>
    );
  }

  return (
    <div className={`ring${watch ? ' ring--watch' : ''}`} data-testid={watch ? 'ring-watch' : (ringId ?? 'ring')} data-steps={steps ?? ''} data-max={max} data-sleep={sleep ? (sleep.chosen ? 'armed' : 'offered') : undefined} data-rage={rage ? (rage.chosen ? 'armed' : 'offered') : undefined} data-chase={chase ? (chase.chosen ? (chase.ready ? 'armed' : 'choosing') : 'offered') : undefined} data-fear={fear ? (fear.ready ? 'armed' : fear.chosen ? 'choosing' : 'offered') : undefined} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <svg style={svgBox} aria-hidden>
        <polygon className="ring__orbit" points={hexPoints(1)} strokeLinejoin="round" />
        <polygon className="ring__orbit ring__orbit--out" points={hexPoints(1.1)} strokeLinejoin="round" />
        {comet && <path key={`${steps}`} className="ring__comet" d={comet} pathLength={1} />}
        {armed && !watch && <ellipse className="ring__press" cx={hx} cy={hy} rx={hrx} ry={hry} />}
        {holding && <ellipse key="charge" className="ring__charge" cx={hx} cy={hy} rx={hrx} ry={hry} pathLength={1} style={{ animationDuration: `${holdMs}ms` }} />}
      </svg>

      {!watch && !bare && (
        <div
          className="ring__hold"
          data-testid="ring-hold"
          data-holding={holding ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={fear?.chosen ? (`Tieni premuto per spostare ${fear.name}`) : sleep?.chosen ? `Tieni premuto per addormentare ${sleep.name}` : rage?.chosen ? `Tieni premuto per far arrabbiare ${rage.name}` : 'Tieni premuto per girare'}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
          onPointerLeave={stop}
          onKeyDown={key}
          style={{ left: group.left + group.width * 0.1, top: group.top, width: group.width * 0.8, height: group.height }}
        />
      )}

      {/* dove guarda ora la testa (con 6 scatti possibili, in Speed, lì c'è la pietra del giro intero) */}
      {max < N && (() => {
        const o = at(0);
        return <i className="ring__origin" aria-hidden style={{ left: o.x - 9, top: o.y - 9, opacity: o.back ? 0.6 : 1 }} />;
      })()}

      {/* una pietra per ogni scatto possibile, nel punto in cui la faccia arriverebbe (6 = giro intero, solo in Speed) */}
      {Array.from({ length: Math.max(0, Math.min(max, N)) }, (_, i) => i + 1).map((k) => {
        const p = at(k);
        const kind = k === winning ? 'win' : k === below && k === above ? 'both' : k === below ? 'below' : k === above ? 'above' : 'free';
        const size = p.back ? 34 : 40;
        const style: CSSProperties = { left: p.x - size / 2, top: p.y - size / 2, width: size, height: size, opacity: p.back ? 0.8 : 1, animationDelay: `${-k * 0.4}s` };
        const cls = `ring__stone ring__stone--${kind}${steps === k ? ' is-chosen' : ''}`;
        return (
          <button
            key={k}
            type="button"
            className={cls}
            style={style}
            disabled={watch}
            data-testid={`stone-${k}`}
            data-kind={kind}
            aria-label={`${k} ${k === 1 ? 'scatto' : 'scatti'}${k === N ? ' (giro intero)' : ''}${kind === 'below' ? ', si allinea al blocco sotto' : kind === 'above' ? ', si allinea al blocco sopra' : kind === 'both' ? ', si allinea sopra e sotto' : ''}`}
            aria-pressed={steps === k}
            onClick={() => (steps === k ? onConfirm?.() : onPick?.(k))}
          >
            <svg className="ring__hex" viewBox="0 0 48 48" aria-hidden>
              <defs>
                <radialGradient id={`rc${watch ? 'w' : 'p'}${k}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#fff" stopOpacity=".95" />
                  <stop offset=".45" style={{ stopColor: 'var(--glow)' }} stopOpacity=".55" />
                  <stop offset="1" style={{ stopColor: 'var(--glow)' }} stopOpacity="0" />
                </radialGradient>
                {kind === 'both' ? (
                  // allinea sotto e sopra insieme: metà ciano e metà arancione
                  <linearGradient id={`rg${watch ? 'w' : 'p'}${k}`} x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0.5" style={{ stopColor: 'var(--c1)' }} />
                    <stop offset="0.5" style={{ stopColor: 'var(--c2)' }} />
                  </linearGradient>
                ) : (
                  <linearGradient id={`rg${watch ? 'w' : 'p'}${k}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" style={{ stopColor: 'var(--c1)' }} />
                    <stop offset="1" style={{ stopColor: 'var(--c2)' }} />
                  </linearGradient>
                )}
              </defs>
              <polygon points={OUTER} fill={`url(#rg${watch ? 'w' : 'p'}${k})`} stroke="#1d130d" strokeWidth="3.2" strokeLinejoin="round" />
              <polygon points={FACET} fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.35)" strokeWidth="1.2" strokeLinejoin="round" />
              {kind !== 'free' && (
                <>
                  {/* nucleo luminoso che pulsa e un riflesso che ruota piano */}
                  <circle className="ring__core" cx="24" cy="24" r="15" fill={`url(#rc${watch ? 'w' : 'p'}${k})`} style={{ animationDelay: `${-k * 0.5}s` }} />
                  <g className="ring__sweep">
                    <path d="M24 24 L40 18 A17 17 0 0 1 40 30 Z" fill="#fff" opacity=".26" />
                  </g>
                </>
              )}
              <path d="M12 6 H36 L41 15" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>{k}</span>
            {/* un secondo segnale oltre al colore: ▼ allinea col blocco sotto, ▲ col blocco sopra */}
            {(kind === 'below' || kind === 'both') && <i className="ring__dir ring__dir--down" aria-hidden>▼</i>}
            {(kind === 'above' || kind === 'both') && <i className="ring__dir ring__dir--up" aria-hidden>▲</i>}
            {steps === k && (
              <svg className="ring__spin" viewBox="0 0 80 80" aria-hidden>
                {ARROWS.map((a, i) => (
                  <g key={i}>
                    <path d={a.d} />
                    <polygon points={a.head} />
                  </g>
                ))}
              </svg>
            )}
          </button>
        );
      })}

      {!bare && dockBlock}
    </div>
  );
}
