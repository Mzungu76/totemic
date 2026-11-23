/**
 * Oggetti dell'accampamento nello spazio 3D del Totem: suolo, fuoco sacro e pietre
 * sono proiettati con la STESSA camera della torre, quindi ruotando il piatto il fuoco
 * resta nella sua posizione vera (davanti al blocco 1, nella direzione dello 0°).
 */
import type { ReactNode } from 'react';
import { INK } from '../art/AnimalEmblem';
import type { Camera } from '../geometry/cameraPresets';
import { cameraBasis, project, type CameraBasis, type Vec3 } from '../geometry/projections';
import { SacredFireSprite } from './SacredFire';

export type SceneTime = 'dusk' | 'night' | 'day';

export interface SceneOptions {
  time: SceneTime;
  /** Distanza del fuoco dal centro della torre, nella direzione 0° (davanti). */
  fireDistance: number;
  /** Raggio del suolo battuto dell'accampamento. */
  groundRadius: number;
}

export const DEFAULT_SCENE: SceneOptions = { time: 'dusk', fireDistance: 140, groundRadius: 250 };

const GROUND_FILL: Record<SceneTime, [string, string, string]> = {
  dusk: ['#E6B877', '#D49A5A', '#8a5530'],
  night: ['#6b4630', '#533524', '#2c1b12'],
  day: ['#E8C88A', '#D9AE6A', '#9a6a3a'],
};

function circle(basis: CameraBasis, cx: number, cz: number, r: number, n = 56): string {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const p = project({ x: cx + Math.cos(a) * r, y: 0, z: cz + Math.sin(a) * r }, basis);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export function SceneDefs({ time }: { time: SceneTime }) {
  const g = GROUND_FILL[time];
  return (
    <>
      <radialGradient id="groundGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor={g[0]} />
        <stop offset="0.7" stopColor={g[1]} />
        <stop offset="1" stopColor={g[2]} />
      </radialGradient>
      <radialGradient id="fireAir" cx="50%" cy="55%" r="50%">
        <stop offset="0" stopColor="#FFD27A" stopOpacity={time === 'night' ? 0.85 : 0.6} />
        <stop offset="0.55" stopColor="#F39A2E" stopOpacity={time === 'night' ? 0.35 : 0.2} />
        <stop offset="1" stopColor="#F39A2E" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="fireGround" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#FFB84D" stopOpacity={time === 'night' ? 0.75 : 0.45} />
        <stop offset="1" stopColor="#FFB84D" stopOpacity="0" />
      </radialGradient>
    </>
  );
}

/** Suolo battuto dell'accampamento: sempre sotto a tutto. */
export function SceneGround({ cam, opts }: { cam: Camera; opts: SceneOptions }) {
  const basis = cameraBasis(cam);
  const g = GROUND_FILL[opts.time];
  return (
    <g aria-hidden>
      <polygon points={circle(basis, 0, 0, opts.groundRadius)} fill="url(#groundGrad)" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
      <polygon points={circle(basis, 0, 0, opts.groundRadius * 0.72)} fill="none" stroke={g[2]} strokeWidth={2.2} strokeDasharray="3 9" opacity={0.7} />
      {/* bagliore del fuoco sul suolo */}
      <GroundGlow cam={cam} opts={opts} />
    </g>
  );
}

function GroundGlow({ cam, opts }: { cam: Camera; opts: SceneOptions }) {
  const basis = cameraBasis(cam);
  const f = project({ x: 0, y: 0, z: opts.fireDistance }, basis);
  const k = Math.max(0.12, Math.sin((cam.pitchDeg * Math.PI) / 180));
  return <ellipse className="fire-ground" cx={f.x} cy={f.y} rx={150} ry={150 * k} fill="url(#fireGround)" />;
}

interface Item {
  depth: number;
  node: ReactNode;
}

const STONES: [number, number, number][] = [
  [0.4, 1.0, 17],
  [1.35, 0.7, 13],
  [2.2, 1.1, 19],
  [3.3, 0.8, 14],
  [4.1, 1.0, 16],
  [5.2, 0.75, 12],
];

/**
 * Fuoco sacro e pietre, divisi in «dietro la torre» e «davanti alla torre» in base alla
 * profondità rispetto alla camera. Il fuoco è sempre nella direzione 0° (davanti al blocco 1).
 */
export function SceneObjects({ cam, opts, lit, where }: { cam: Camera; opts: SceneOptions; lit: boolean; where: 'behind' | 'front' }) {
  const basis = cameraBasis(cam);
  const fp: Vec3 = { x: 0, y: 0, z: opts.fireDistance };
  const fire = project(fp, basis);
  const items: Item[] = [];
  // Pietre sparse nell'accampamento, oltre al cerchio del fuoco.
  STONES.forEach(([a, d, size], i) => {
    const r = opts.groundRadius * (0.62 + 0.3 * d * 0.5);
    const p = project({ x: Math.cos(a * 1.1 + 2.1) * r, y: 0, z: Math.sin(a * 1.1 + 2.1) * r }, basis);
    items.push({
      depth: p.depth,
      node: (
        <g key={`s${i}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
          <ellipse cx={0} cy={0} rx={size} ry={size * 0.5} fill="#7d8a93" stroke={INK} strokeWidth={3} />
          <ellipse cx={-size * 0.25} cy={-size * 0.15} rx={size * 0.4} ry={size * 0.2} fill="#a9b3b9" opacity={0.7} />
        </g>
      ),
    });
  });
  items.push({
    depth: fire.depth,
    node: (
      <g key="fire" transform={`translate(${fire.x.toFixed(1)} ${fire.y.toFixed(1)})`}>
        <SacredFireSprite lit={lit} />
      </g>
    ),
  });
  const mine = items.filter((it) => (where === 'front' ? it.depth > 0 : it.depth <= 0)).sort((a, b) => a.depth - b.depth);
  return <g aria-hidden={where === 'behind'}>{mine.map((it) => it.node)}</g>;
}

export function sceneViewBox(cam: Camera, opts: SceneOptions, totalHeightUnits: number, towerRadius: number): { x: number; y: number; w: number; h: number } {
  const p = (Math.min(cam.pitchDeg, 85) * Math.PI) / 180;
  const half = 120;
  const minY = -(totalHeightUnits * Math.cos(p) + towerRadius * Math.sin(p)) - 14;
  const maxY = Math.max(opts.fireDistance * Math.sin(p), 40) + 30;
  return { x: -half, y: minY, w: half * 2, h: maxY - minY };
}
