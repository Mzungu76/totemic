/**
 * Frecce per girare il paesaggio: incise sul terreno davanti al totem, illuminate da una luce
 * leggermente pulsante con alone. Restano ferme sullo schermo mentre l'accampamento ruota.
 */
import { INK } from '../art/AnimalEmblem';

const ARROW = 'M-30 -9 H6 V-19 L34 0 L6 19 V9 H-30 Z';

export function TurnArrowDefs() {
  return (
    <>
      <radialGradient id="arrowHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#FFD27A" stopOpacity="0.9" />
        <stop offset="0.5" stopColor="#F6C445" stopOpacity="0.35" />
        <stop offset="1" stopColor="#F6C445" stopOpacity="0" />
      </radialGradient>
      <filter id="arrowBlur" x="-30%" y="-60%" width="160%" height="220%">
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
    </>
  );
}

function Arrow({ x, y, dir, label, testId, onPress }: { x: number; y: number; dir: 1 | -1; label: string; testId: string; onPress: () => void }) {
  return (
    <g
      className="turn-arrow"
      transform={`translate(${x} ${y}) scale(${dir * 1.2} 0.78)`}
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
      <ellipse className="turn-arrow__halo" cx={0} cy={0} rx={62} ry={44} fill="url(#arrowHalo)" />
      {/* incisione: bordo scuro in basso a destra e incavo */}
      <path d={ARROW} transform="translate(2.5 4)" fill={INK} opacity={0.6} />
      <path d={ARROW} fill="#4a2c18" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={ARROW} transform="scale(0.8)" fill="none" stroke="#2a180d" strokeWidth={2} strokeLinejoin="round" opacity={0.8} />
      <path className="turn-arrow__glow" d={ARROW} transform="scale(0.8)" fill="#F6C445" fillOpacity={0.28} stroke="#FFE08A" strokeWidth={2.4} strokeLinejoin="round" filter="url(#arrowBlur)" />
      <path className="turn-arrow__line" d={ARROW} transform="scale(0.8)" fill="none" stroke="#FFE08A" strokeWidth={1.6} strokeLinejoin="round" />
      <rect x={-48} y={-34} width={96} height={68} fill="transparent" />
    </g>
  );
}

/** Due frecce ai lati del fuoco: la sinistra porta il paesaggio verso sinistra. */
export function TurnArrows({ onTurn, y = 62 }: { onTurn: (dir: 1 | -1) => void; y?: number }) {
  return (
    <g>
      <Arrow x={-92} y={y} dir={-1} label="Gira il paesaggio a sinistra" testId="turn-left" onPress={() => onTurn(-1)} />
      <Arrow x={92} y={y} dir={1} label="Gira il paesaggio a destra" testId="turn-right" onPress={() => onTurn(1)} />
    </g>
  );
}
