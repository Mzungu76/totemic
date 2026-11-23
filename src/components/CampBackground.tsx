/**
 * Sfondo illustrato dell'accampamento: montagne, foreste, tende, rocce e un fuoco.
 * Puramente decorativo (aria-hidden): nessun controllo è disegnato qui dentro.
 * Le tende e i personaggi stanno ai lati per non coprire il totem.
 */
import { INK } from '../rendering/art/AnimalEmblem';

function Pine({ x, y, s = 1, c = '#16454b' }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -60 L16 -30 L8 -30 L22 -6 L-22 -6 L-8 -30 L-16 -30 Z" fill={c} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M-3 -6 H3 V4 H-3 Z" fill="#5A3320" stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Tent({ x, y, s = 1, body = '#F4E3C1', band = '#E8573F', band2 = '#2F8F9D', flip = false }: { x: number; y: number; s?: number; body?: string; band?: string; band2?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-6 -118 L0 -96 M6 -118 L0 -96 M-14 -112 L-2 -94 M14 -112 L2 -94" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M0 -98 L46 0 L-46 0 Z" fill={body} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M-26 -42 L26 -42 L31 -32 L-31 -32 Z" fill={band} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={Array.from({ length: 6 }, (_, i) => `M${-30 + i * 10} -32 L${-25 + i * 10} -24 L${-20 + i * 10} -32`).join(' ')} fill={band2} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M-11 -74 L11 -74 L14 -68 L-14 -68 Z" fill={band2} stroke={INK} strokeWidth={2.5} />
      {/* ingresso */}
      <path d="M0 -40 Q-6 -16 -16 0 L16 0 Q6 -16 0 -40 Z" fill="#3b2414" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M0 -40 Q8 -14 24 0" fill="none" stroke={INK} strokeWidth={3} />
    </g>
  );
}

export function Campfire({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={2} rx={34} ry={8} fill="#F39A2E" opacity={0.35} />
      <g className="fire-flicker">
        <path d="M0 -46 Q18 -24 14 -10 Q22 -16 20 -26 Q32 -6 18 4 L-18 4 Q-30 -8 -20 -24 Q-20 -14 -12 -10 Q-18 -28 0 -46 Z" fill="#E8573F" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M0 -26 Q10 -14 6 -4 Q2 2 -4 -2 Q-8 -12 0 -26 Z" fill="#F6C445" stroke={INK} strokeWidth={2} />
      </g>
      <path d="M-26 6 L24 -4 M-22 -4 L26 6" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M-26 6 L24 -4 M-22 -4 L26 6" stroke="#9A5B34" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export function CampBackground({ variant = 'game' }: { variant?: 'game' | 'home' }) {
  return (
    <div className="camp-bg" aria-hidden>
      <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1F5F6B" />
            <stop offset="0.45" stopColor="#4E9AA0" />
            <stop offset="0.72" stopColor="#F2C27E" />
            <stop offset="1" stopColor="#F7DDB0" />
          </linearGradient>
          <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#C88A45" />
            <stop offset="1" stopColor="#8A5530" />
          </linearGradient>
        </defs>
        <rect width={400} height={800} fill="url(#sky)" />
        {/* sole basso */}
        <circle cx={300} cy={470} r={46} fill="#FFE3A3" stroke={INK} strokeWidth={3} opacity={0.95} />
        {/* nuvole */}
        <path d="M40 170 Q50 150 72 158 Q86 140 108 156 Q128 152 128 170 Z" fill="#F4E3C1" stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={0.9} />
        <path d="M270 110 Q282 92 302 100 Q316 84 338 98 Q358 96 356 114 Z" fill="#F4E3C1" stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={0.9} />
        {/* montagne lontane */}
        <path d="M-20 540 L60 400 L110 470 L170 360 L240 470 L300 390 L420 540 Z" fill="#3E7F86" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M150 396 L170 360 L190 396 L178 388 L170 400 L162 388 Z M286 414 L300 390 L314 414 L306 408 L300 416 L294 408 Z" fill="#FBF1DC" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        {/* montagne vicine */}
        <path d="M-20 580 L40 480 L100 560 L150 500 L230 590 L300 470 L420 590 Z" fill="#2A5F67" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        {/* foresta */}
        {[-10, 18, 46, 340, 368, 396].map((x, i) => (
          <Pine key={x} x={x} y={618 - (i % 2) * 8} s={1.05 + (i % 3) * 0.12} />
        ))}
        {[80, 110, 290, 318].map((x, i) => (
          <Pine key={x} x={x} y={600} s={0.75 + (i % 2) * 0.1} c="#1d5258" />
        ))}
        {/* terreno */}
        <path d="M-20 600 Q120 580 200 592 Q300 604 420 588 L420 820 L-20 820 Z" fill="url(#ground)" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M150 820 Q170 700 200 640 Q230 700 250 820 Z" fill="#D9A863" opacity={0.6} />
        {/* tende ai lati */}
        <Tent x={46} y={706} s={0.95} />
        <Tent x={360} y={694} s={0.82} body="#F2D9A6" band="#2F8F9D" band2="#F39A2E" flip />
        {variant === 'home' && <Tent x={110} y={640} s={0.55} body="#EBD1A0" band="#F39A2E" band2="#E8573F" />}
        {/* rocce */}
        <path d="M292 742 Q300 716 330 722 Q352 728 346 750 Z" fill="#7d8a93" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M20 770 Q26 748 48 754 Q64 760 58 776 Z" fill="#6c7880" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Campfire x={324} y={782} s={0.8} />
      </svg>
    </div>
  );
}
