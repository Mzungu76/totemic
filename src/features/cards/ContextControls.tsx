/**
 * Comandi contestuali disegnati NELLO spazio della torre (stesso SVG, stessa camera):
 * compaiono vicino al blocco scelto solo quando servono, con frecce animate.
 *  - freccia circolare attorno al gruppo che ruota (in senso orario)
 *  - fumetto / anello / pulsante con scatti e gradi; tocco = Ruota
 *  - ▲ ▼ per lo spostamento verticale quando le carte scelte formano un tris
 *  - dado applicato al blocco interessato
 */
import type { ReactNode } from 'react';
import { INK } from '../../rendering/art/AnimalEmblem';
import type { OverlayCtx } from '../../rendering/components/TotemRenderer';
import { horizontalDir } from '../../rendering/geometry/projections';
import type { Plan } from './useCardsGame';

export type ControlStyle = 'bubble' | 'ring' | 'stack';

interface Opts {
  plan: Plan;
  /** Posizioni (dal basso) dei blocchi che ruotano. */
  moving: readonly number[];
  /** Posizione del blocco scelto con la prima carta. */
  headPos: number | null;
  dieAnimal: string | null;
  style: ControlStyle;
  showStepsLeft: boolean;
  enabled: boolean;
  onPlay: () => void;
  onSwap: (dir: 1 | -1) => void;
}

const VB_HALF = 120;

/** Arco sul lato della camera, attorno al blocco `pos`, alla quota `y`. */
function arcPoints(ctx: OverlayCtx, yWorld: number, radius: number, span = 74, step = 8) {
  const center = ctx.cam.yawDeg;
  const pts: { x: number; y: number }[] = [];
  for (let a = center - span; a <= center + span + 0.01; a += step) {
    const d = horizontalDir(a);
    const p = ctx.project({ x: d.x * radius, y: yWorld, z: d.z * radius });
    pts.push({ x: p.x, y: p.y });
  }
  return pts;
}

function Arc({ ctx, lo }: { ctx: OverlayCtx; lo: number }) {
  const y = ctx.blockBaseY(lo) + 3;
  const pts = arcPoints(ctx, y, ctx.towerRadius * 1.2);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  // Verso positivo = antiorario visto dall'alto = verso sinistra davanti: la punta è all'ultimo punto.
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const hx = (r: number, t: number) => `${(b.x + Math.cos(ang + t) * r).toFixed(1)},${(b.y + Math.sin(ang + t) * r).toFixed(1)}`;
  const head = `${hx(16, 0)} ${hx(15, 2.5)} ${hx(15, -2.5)}`;
  return (
    <g className="ctx-arc" aria-hidden>
      <path d={d} fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#F6C445" strokeWidth={6} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#fff6c8" strokeWidth={3} strokeLinecap="round" strokeDasharray="2 16" className="ctx-arc__flow" />
      <polygon points={head} fill="#F6C445" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
    </g>
  );
}

function Bubble({ x, y, w, h, tail, fill, children, onClick, testid, label }: { x: number; y: number; w: number; h: number; tail: 'left' | 'right'; fill: string; children: ReactNode; onClick?: () => void; testid: string; label: string }) {
  const tx = tail === 'left' ? 0 : w;
  const dir = tail === 'left' ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y - h / 2})`}>
    <g
      className={`ctx-pop ${onClick ? 'ctx-btn' : ''}`}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={label}
      data-testid={testid}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <path d={`M${tx} ${h / 2 - 9} L${tx + dir * 11} ${h / 2} L${tx} ${h / 2 + 9} Z`} fill={fill} stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
      <rect x={0} y={0} width={w} height={h} rx={14} fill={fill} stroke={INK} strokeWidth={3.6} />
      <path d={`M${tx} ${h / 2 - 7} L${tx} ${h / 2 + 7}`} stroke={fill} strokeWidth={5} />
      {children}
    </g>
    </g>
  );
}

function StepsText({ plan, w, h, showStepsLeft }: { plan: Plan; w: number; h: number; showStepsLeft: boolean }) {
  const ok = plan.state === 'ok';
  const main = ok ? `↻ ${plan.steps}` : plan.state === 'anchored' ? '🔒' : plan.state === 'max' ? `max ${plan.maxSteps}` : plan.state === 'need' ? `+${plan.missing}` : '';
  const sub = ok ? `${plan.steps * 60}°` : plan.state === 'anchored' ? 'bloccato' : plan.state === 'max' ? 'meno carte' : plan.state === 'need' ? (plan.missing === 1 ? 'carta' : 'carte') : '';
  return (
    <>
      <text x={w / 2} y={h / 2 + 2} textAnchor="middle" fontSize={ok ? 26 : 22} fontWeight={800} fill={INK} fontFamily="var(--font-display)">
        {main}
      </text>
      <text x={w / 2} y={h - 9} textAnchor="middle" fontSize={11} fontWeight={800} fill={INK}>
        {sub}
        {showStepsLeft && ok && plan.maxSteps !== null ? ` · max ${plan.maxSteps}` : ''}
      </text>
    </>
  );
}

function Die({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden>
    <g className="ctx-die">
      <rect x={-13} y={-13} width={26} height={26} rx={6} fill="#fff" stroke={INK} strokeWidth={3} />
      {[
        [-5, -5],
        [5, -5],
        [0, 0],
        [-5, 5],
        [5, 5],
      ].map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={2.4} fill={INK} />
      ))}
      <circle cx={13} cy={-13} r={9} fill="#E8573F" stroke={INK} strokeWidth={2.4} />
      <text x={13} y={-9.5} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff">
        +1
      </text>
    </g>
    </g>
  );
}

export function buildOverlay(o: Opts) {
  return function overlay(ctx: OverlayCtx): ReactNode {
    const dieBlock = o.dieAnimal ? ctx.blocks.find((b) => b.animal === o.dieAnimal) : null;
    const head = o.headPos !== null ? ctx.blocks.find((b) => b.pos === o.headPos) : null;
    const lo = o.moving.length ? o.moving[0] : null;
    const anchored = o.plan.state === 'anchored';
    const showMove = !!head && o.enabled && lo !== null && !anchored;
    const w = 80;
    const h = 56;
    let content: ReactNode = null;
    if (head) {
      const rightRoom = VB_HALF - head.maxX - 12;
      const onRight = rightRoom >= w + 4 || head.center.x < 0;
      const bx = onRight ? head.maxX + 12 : head.minX - 12 - w;
      const ok = o.plan.state === 'ok';
      const fill = ok ? '#F6C445' : anchored ? '#d8cbb4' : '#F4E3C1';
      const act = ok ? o.onPlay : undefined;
      if (o.style === 'ring') {
        // Anello: la freccia porta un pulsante tondo alla sua punta, con gli scatti scelti come tacche.
        const pts = arcPoints(ctx, ctx.blockBaseY(lo ?? 0) + 3, ctx.towerRadius * 1.2);
        const tip = pts[pts.length - 1];
        const steps = Math.min(5, Math.max(0, o.plan.steps));
        content = (
          <g className="ctx-pop">
            {pts.length > 5 &&
              [0, 1, 2, 3, 4].map((i) => {
                const p = pts[Math.round(((i + 0.5) / 5) * (pts.length - 1))];
                return <circle key={i} cx={p.x} cy={p.y} r={5.2} fill={i < steps ? '#fff6c8' : '#6b5b4a'} stroke={INK} strokeWidth={2.4} />;
              })}
            <g transform={`translate(${tip.x - 24} ${tip.y - 8})`} className={ok ? 'ctx-btn' : ''} role={ok ? 'button' : undefined} tabIndex={ok ? 0 : undefined} aria-label={ok ? `Ruota di ${o.plan.steps} scatti` : 'Comando di rotazione'} data-testid="ctx-play" onClick={act}>
              <circle r={29} fill={fill} stroke={INK} strokeWidth={4} />
              <text y={ok ? 9 : 7} textAnchor="middle" fontSize={ok ? 27 : 20} fontWeight={800} fill={INK} fontFamily="var(--font-display)">
                {ok ? `↻${o.plan.steps}` : anchored ? '🔒' : o.plan.state === 'max' ? `max ${o.plan.maxSteps}` : `+${o.plan.missing}`}
              </text>
            </g>
          </g>
        );
      } else if (o.style === 'stack') {
        // Pulsante tondo accanto al blocco, con gli scatti scelti come tacche in colonna.
        const cx = onRight ? head.maxX + 12 + 32 : head.minX - 12 - 32;
        const steps = Math.min(5, Math.max(0, o.plan.steps));
        content = (
          <g transform={`translate(${cx} ${head.center.y})`}>
          <g className="ctx-pop">
            <g className={ok ? 'ctx-btn' : ''} role={ok ? 'button' : undefined} tabIndex={ok ? 0 : undefined} aria-label={ok ? `Ruota di ${o.plan.steps} scatti` : 'Comando di rotazione'} data-testid="ctx-play" onClick={act}>
              <circle r={31} fill={fill} stroke={INK} strokeWidth={4} />
              <circle r={25} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="3 4" opacity={0.5} />
              <text y={ok ? 5 : 3} textAnchor="middle" fontSize={ok ? 27 : 19} fontWeight={800} fill={INK} fontFamily="var(--font-display)">
                {ok ? `↻${o.plan.steps}` : anchored ? '🔒' : o.plan.state === 'max' ? `max ${o.plan.maxSteps}` : `+${o.plan.missing}`}
              </text>
              {ok && (
                <text y={20} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={INK}>
                  {o.plan.steps * 60}°
                </text>
              )}
            </g>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={0} cy={46 + i * 13} r={4.8} fill={i < steps ? '#F6C445' : '#6b5b4a'} stroke={INK} strokeWidth={2.2} />
            ))}
          </g>
          </g>
        );
      } else {
        content = (
          <Bubble x={bx} y={head.center.y} w={w} h={h} tail={onRight ? 'left' : 'right'} fill={fill} onClick={act} testid="ctx-play" label={ok ? `Ruota di ${o.plan.steps} scatti` : 'Comando di rotazione'}>
            <StepsText plan={o.plan} w={w} h={h} showStepsLeft={o.showStepsLeft} />
          </Bubble>
        );
      }
    }
    const trio = head && o.plan.trio && o.enabled ? o.plan.trio : null;
    // Le frecce dello spostamento stanno dal lato opposto al comando di rotazione, oltre il dado.
    const bubbleOnRight = head ? VB_HALF - head.maxX - 12 >= 84 || head.center.x < 0 : true;
    return (
      <g className="ctx" pointerEvents="none">
        {dieBlock && <Die x={dieBlock.minX - 18} y={dieBlock.topY + 18} />}
        {showMove && lo !== null && <Arc ctx={ctx} lo={lo} />}
        <g pointerEvents="auto">{content}</g>
        {trio && head && (
          <g pointerEvents="auto" className="ctx-pop" data-testid="ctx-swap">
            {([1, -1] as const).map((dir) => {
              const allowed = trio.dirs.includes(dir) && trio.missing === 0;
              // L'anello ha il suo pulsante a sinistra (punta della freccia): le frecce vanno a destra.
              const cx = bubbleOnRight && o.style !== 'ring' ? head.minX - 56 : head.maxX + 30;
              const cy = head.center.y + (dir === 1 ? -26 : 26);
              if (!trio.dirs.includes(dir)) return null;
              return (
                <g key={dir} transform={`translate(${cx} ${cy})`} className={allowed ? 'ctx-btn' : ''} role="button" aria-label={dir === 1 ? 'Sposta in alto' : 'Sposta in basso'} data-testid={dir === 1 ? 'ctx-swap-up' : 'ctx-swap-down'} onClick={allowed ? () => o.onSwap(dir) : undefined}>
                  <circle r={19} fill={allowed ? '#2F8F9D' : '#d8cbb4'} stroke={INK} strokeWidth={3.4} />
                  <path d={dir === 1 ? 'M0 -9 L10 6 L-10 6 Z' : 'M0 9 L10 -6 L-10 -6 Z'} fill={allowed ? '#fff' : '#6b5b4a'} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
                  {!allowed && trio.missing > 0 && (
                    <text y={30} textAnchor="middle" fontSize={10} fontWeight={800} fill={INK}>
                      +{trio.missing}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}
      </g>
    );
  };
}
