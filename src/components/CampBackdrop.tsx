/**
 * Sfondo dell'accampamento a tutto schermo. Tre atmosfere dello stesso luogo:
 *  dusk  — tramonto, cielo arancio e turchese
 *  night — notte stellata, i tepee brillano dall'interno
 *  day   — giorno pieno, cielo aperto e nuvole
 * Mondo immaginario con motivi originali; nessun simbolo sacro reale.
 * Solo decorazione (aria-hidden): i comandi non stanno mai qui dentro.
 */
import { INK } from '../rendering/art/AnimalEmblem';
import type { SceneTime } from '../rendering/scene/worldScene';
import { scenery } from '../rendering/sprites/scenery';

interface Palette {
  sky: [string, string, string];
  far: string;
  near: string;
  forest: string;
  ground: [string, string];
  tent: string;
  band: string;
  band2: string;
  sun?: string;
}

const PAL: Record<SceneTime, Palette> = {
  dusk: { sky: ['#1F5F6B', '#E9A15A', '#F7D79A'], far: '#4a8a92', near: '#2b6169', forest: '#16454b', ground: ['#C88A45', '#8A5530'], tent: '#F4E3C1', band: '#E8573F', band2: '#2F8F9D', sun: '#FFE3A3' },
  night: { sky: ['#0c1f43', '#1a3a6b', '#33669b'], far: '#1c3a52', near: '#12293d', forest: '#0c1d2b', ground: ['#9a6230', '#7a4a26'], tent: '#d9c9a4', band: '#b8472f', band2: '#2a6f7a', sun: '#F4EBD0' },
  day: { sky: ['#4FA6BE', '#9ED3DD', '#E9F2D8'], far: '#6ea7ad', near: '#3f858c', forest: '#256a58', ground: ['#C99B58', '#9a6a3a'], tent: '#FBF1DC', band: '#E8573F', band2: '#2F8F9D' },
};

/** Stelle a quattro punte: [ascissa, quota, raggio]. */
const SPARKLES: [number, number, number][] = [[52, 210, 9], [118, 98, 7], [196, 288, 6], [260, 62, 7], [338, 238, 9], [372, 140, 6], [24, 330, 6], [160, 360, 7], [300, 330, 6]];

/** Nuvole: [sprite, ascissa, quota, altezza]. */
const CLOUDS: [string, number, number, number][] = [
  ['cloud-0', 40, 200, 34],
  ['cloud-2', 250, 150, 22],
  ['cloud-1', 430, 250, 44],
  ['cloud-4', 610, 178, 32],
  ['cloud-5', 730, 120, 40],
];

/** Striscia panoramica che si ripete (già specchiata nel file: nessuna giunzione). `offset` la fa scorrere. */
function Strip({ name, width, bottom, offset, dim }: { name: string; width: number; bottom: number; offset: number; dim: number }) {
  const img = scenery(name);
  const h = (width * img.h) / img.w;
  const x0 = wrapX(offset, -width, width);
  return (
    <g style={dim < 1 ? { filter: `brightness(${dim})` } : undefined}>
      {[0, 1, 2].map((i) => (
        <image key={i} href={img.href} x={x0 + (i - 1) * width + (i === 0 ? 0 : 0)} y={bottom - h} width={width + 1} height={h} preserveAspectRatio="none" />
      ))}
    </g>
  );
}

/** Porta `x` nell'intervallo [lo, lo+period): il cielo si ripete dopo un giro completo del paesaggio. */
const wrapX = (x: number, lo: number, period: number) => ((((x - lo) % period) + period) % period) + lo;

/** Luna piena, gialla e luminosa, con un alone che sfuma nel cielo. Sta in un punto fisso dell'orizzonte. */
function Moon({ x, y, time }: { x: number; y: number; time: SceneTime }) {
  const id = `moon-${time}`;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y})`}>
      <defs>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFF0B0" stopOpacity="0.85" />
          <stop offset="0.28" stopColor="#FFE27A" stopOpacity="0.5" />
          <stop offset="0.62" stopColor="#F6C445" stopOpacity="0.16" />
          <stop offset="1" stopColor="#F6C445" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-disc`} cx="40%" cy="36%" r="70%">
          <stop offset="0" stopColor="#FFF6C8" />
          <stop offset="0.6" stopColor="#FFE680" />
          <stop offset="1" stopColor="#F7C94B" />
        </radialGradient>
      </defs>
      <g className="moon-halo">
        <circle r={230} fill={`url(#${id}-halo)`} />
        <circle r={120} fill={`url(#${id}-halo)`} />
      </g>
      {/* anelli di luce, appena accennati */}
      <circle r={96} fill="none" stroke="#FFE9A0" strokeWidth={1.6} opacity={0.22} />
      <circle r={132} fill="none" stroke="#FFE9A0" strokeWidth={1.2} strokeDasharray="2 9" opacity={0.28} />
      <circle r={58} fill={`url(#${id}-disc)`} stroke={INK} strokeWidth={4} />
      {/* crateri e riflesso, a tinte piatte */}
      <g fill="#F0C040" opacity={0.85}>
        <ellipse cx={-18} cy={-14} rx={11} ry={9} />
        <ellipse cx={20} cy={4} rx={14} ry={11} />
        <ellipse cx={-6} cy={26} rx={8} ry={6.5} />
        <ellipse cx={26} cy={-28} rx={6} ry={5} />
      </g>
      <g fill="#FFF6C8" opacity={0.9}>
        <path d="M-36 -30 Q-22 -46 -4 -48 Q-24 -40 -34 -22 Z" />
      </g>
      <path d="M40 22 Q30 44 6 52 Q36 52 46 26 Z" fill="#E8B83A" opacity={0.7} />
    </g>
  );
}

export function CampBackdrop({ time, yaw = 0 }: { time: SceneTime; yaw?: number }) {
  const p = PAL[time];
  const night = time === 'night';
  return (
    <div className="camp-scene" aria-hidden data-time={time}>
      <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id={`sky-${time}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.sky[0]} />
            <stop offset="0.5" stopColor={p.sky[1]} />
            <stop offset="0.78" stopColor={p.sky[2]} />
          </linearGradient>
          <linearGradient id={`gr-${time}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.ground[0]} />
            <stop offset="1" stopColor={p.ground[1]} />
          </linearGradient>
        </defs>
        <rect width={400} height={800} fill={`url(#sky-${time})`} />
        {night &&
          Array.from({ length: 46 }, (_, i) => {
            const x = wrapX((i * 97) % 400 + yaw * (400 / 360), 0, 400);
            const y = 14 + ((i * 53) % 360);
            return <circle key={i} className="camp-twinkle" cx={x} cy={y} r={i % 5 === 0 ? 1.8 : 1.1} fill="#fff6d8" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />;
          })}
        {night && <Moon x={wrapX(284 + yaw * 3.3, -330, 1188)} y={128} time={time} />}
        {/* stelle a quattro punte, grandi e brillanti */}
        {night &&
          SPARKLES.map(([x0, y, s], i) => {
            const x = wrapX(x0 + yaw * (400 / 360), 0, 400);
            return (
              <path
                key={i}
                className="camp-twinkle"
                d={`M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z`}
                fill="#FFF3C4"
                style={{ animationDelay: `${(i % 5) * 0.6}s` }}
              />
            );
          })}
        {p.sun && !night && <circle cx={wrapX(300 + yaw * 3.3, -330, 1188)} cy={430} r={46} fill={p.sun} stroke={INK} strokeWidth={3} opacity={0.96} />}
        {time === 'day' && (
          <>
            <path d="M30 150 Q42 128 68 138 Q84 116 112 134 Q136 130 138 152 Z" fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M250 96 Q262 76 286 84 Q302 64 328 80 Q350 78 350 98 Z" fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </>
        )}
        {/* nuvole: nel cielo, scorrono piano */}
        {CLOUDS.map(([name, base, y, h], i) => {
          const img = scenery(name);
          const w = (h * img.w) / img.h;
          return <image key={i} href={img.href} x={wrapX(base + yaw * 2.2, -140, 792) - w / 2} y={y} width={w} height={h} opacity={night ? 0.78 : 0.95} preserveAspectRatio="none" />;
        })}
        {/* montagne e foresta: strisce che si ripetono, più vicine = più veloci */}
        <Strip name="mountains" width={2400} bottom={552} offset={yaw * 4} dim={night ? 0.92 : 1} />
        <Strip name="forest" width={1200} bottom={568} offset={yaw * 5.5} dim={night ? 0.88 : 1} />
        {/* suolo */}
        <path d="M-20 548 Q120 532 200 542 Q300 554 420 538 L420 820 L-20 820 Z" fill={`url(#gr-${time})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      </svg>
    </div>
  );
}
