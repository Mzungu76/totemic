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
  night: { sky: ['#0b1a2e', '#17304d', '#2c4a63'], far: '#1c3a52', near: '#12293d', forest: '#0c1d2b', ground: ['#4a301f', '#2a1a10'], tent: '#d9c9a4', band: '#b8472f', band2: '#2a6f7a', sun: '#F4EBD0' },
  day: { sky: ['#4FA6BE', '#9ED3DD', '#E9F2D8'], far: '#6ea7ad', near: '#3f858c', forest: '#256a58', ground: ['#C99B58', '#9a6a3a'], tent: '#FBF1DC', band: '#E8573F', band2: '#2F8F9D' },
};

function Pine({ x, y, s = 1, c }: { x: number; y: number; s?: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -60 L16 -30 L8 -30 L22 -6 L-22 -6 L-8 -30 L-16 -30 Z" fill={c} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M-3 -6 H3 V4 H-3 Z" fill="#5A3320" stroke={INK} strokeWidth={2} />
    </g>
  );
}

export function CampBackdrop({ time }: { time: SceneTime }) {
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
            const x = (i * 97) % 400;
            const y = 14 + ((i * 53) % 360);
            return <circle key={i} className="camp-twinkle" cx={x} cy={y} r={i % 5 === 0 ? 1.8 : 1.1} fill="#fff6d8" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />;
          })}
        {p.sun && <circle cx={night ? 318 : 300} cy={night ? 118 : 430} r={night ? 28 : 46} fill={p.sun} stroke={INK} strokeWidth={3} opacity={0.96} />}
        {night && <circle cx={308} cy={112} r={24} fill={p.sky[0]} opacity={0.55} />}
        {time === 'day' && (
          <>
            <path d="M30 150 Q42 128 68 138 Q84 116 112 134 Q136 130 138 152 Z" fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M250 96 Q262 76 286 84 Q302 64 328 80 Q350 78 350 98 Z" fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </>
        )}
        {/* montagne */}
        <path d="M-20 470 L60 340 L110 410 L170 300 L240 410 L300 330 L420 470 Z" fill={p.far} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        {!night && <path d="M150 336 L170 300 L190 336 L178 328 L170 340 L162 328 Z M286 352 L300 330 L314 352 L306 346 L300 354 L294 346 Z" fill="#FBF1DC" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />}
        <path d="M-20 520 L40 430 L100 500 L150 446 L230 530 L300 420 L420 530 Z" fill={p.near} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        {/* foresta all'orizzonte */}
        {[-8, 18, 44, 70, 332, 358, 384, 410].map((x, i) => (
          <Pine key={x} x={x} y={548 - (i % 2) * 6} s={1 + (i % 3) * 0.12} c={p.forest} />
        ))}
        {/* suolo */}
        <path d="M-20 548 Q120 532 200 542 Q300 554 420 538 L420 820 L-20 820 Z" fill={`url(#gr-${time})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      </svg>
    </div>
  );
}
