/**
 * Fuoco Sacro dell'accampamento: un vero falò fuori dalla torre, animato.
 * Disegnato nello spazio locale con l'origine nel punto di contatto col suolo;
 * le animazioni sono CSS (vedi styles/scene.css) e rispettano prefers-reduced-motion.
 */
import { INK } from '../art/AnimalEmblem';

export function SacredFireSprite({ lit = false, scale = 1 }: { lit?: boolean; scale?: number }) {
  const s = scale * (lit ? 1.45 : 1);
  return (
    <g transform={`scale(${s})`} className={lit ? 'fire fire--lit' : 'fire'} data-testid="sacred-fire">
      {/* bagliore sul terreno e nell'aria */}
      <ellipse className="fire-glow" cx={0} cy={-26} rx={92} ry={78} fill="url(#fireAir)" />
      {/* cerchio di pietre */}
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const x = Math.cos(a) * 40;
        const y = Math.sin(a) * 9 + 4;
        return <ellipse key={i} cx={x} cy={y} rx={9 + (i % 3)} ry={5.5} fill={i % 2 ? '#8a949b' : '#6c7880'} stroke={INK} strokeWidth={2.4} />;
      })}
      {/* tronchi incrociati */}
      <g strokeLinecap="round">
        <path d="M-30 4 L28 -6" stroke={INK} strokeWidth={13} />
        <path d="M-30 4 L28 -6" stroke="#9A5B34" strokeWidth={8} />
        <path d="M-26 -6 L30 5" stroke={INK} strokeWidth={13} />
        <path d="M-26 -6 L30 5" stroke="#7a4526" strokeWidth={8} />
        <circle cx={-30} cy={4} r={4.2} fill="#d9a46a" stroke={INK} strokeWidth={2} />
        <circle cx={30} cy={5} r={4.2} fill="#d9a46a" stroke={INK} strokeWidth={2} />
      </g>
      {/* fiamme: tre strati che ondeggiano con ritmi diversi */}
      <g className="flame flame--c">
        <path d="M-26 -2 Q-34 -34 -14 -52 Q-16 -34 -6 -30 Q-8 -52 8 -66 Q8 -44 18 -40 Q30 -28 24 -2 Z" fill="#E8573F" stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
      </g>
      <g className="flame flame--b">
        <path d="M-17 -2 Q-22 -26 -6 -42 Q-6 -28 2 -26 Q0 -44 11 -54 Q12 -36 18 -28 Q23 -14 17 -2 Z" fill="#F39A2E" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      </g>
      <g className="flame flame--a">
        <path d="M-9 -2 Q-12 -16 -2 -28 Q0 -18 5 -18 Q9 -12 9 -2 Z" fill="#FFE27A" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      </g>
      {/* scintille */}
      {[
        [-12, 0],
        [8, 0.9],
        [-3, 1.7],
        [14, 2.4],
        [-18, 3.1],
      ].map(([x, d], i) => (
        <circle key={i} className="spark" cx={x} cy={-40} r={2.2 + (i % 2)} fill="#FFD36B" style={{ animationDelay: `${d}s`, ['--sx' as string]: `${(i % 2 ? 1 : -1) * (6 + i * 3)}px` }} />
      ))}
    </g>
  );
}
