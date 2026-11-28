/**
 * Icone degli effetti sugli animali (sonno, rabbia, inseguimento): stesso linguaggio delle pietre del cerchio degli spiriti, cioè contorno scuro spesso, colori pieni,
 * fondo di un colore profondo. `EffectGlyph` è il solo disegno (viewBox 48×48, da inserire in un altro SVG); `EffectMedal` è il medaglione tondo, per le sedie e per
 * il segno vicino al muso dell'animale.
 */
export type EffectKind = 'sleep' | 'rage' | 'chase';

const INK = '#1d130d';

/** Colore del fondo per ogni effetto (la pietra o il medaglione). */
export const EFFECT_BG: Record<EffectKind, string> = { sleep: '#4b57a8', rage: '#8a2d12', chase: '#1f6f78' };
export const EFFECT_LABEL: Record<EffectKind, string> = { sleep: 'Sonno', rage: 'Rabbia', chase: 'Inseguimento' };

/** Solo il disegno, centrato in un riquadro 48×48. */
export function EffectGlyph({ kind }: { kind: EffectKind }) {
  if (kind === 'sleep') {
    // luna crescente e una stellina
    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M27 6.5 A17.5 17.5 0 1 0 41.5 31 A14 14 0 0 1 27 6.5 Z" fill="#ffd95a" stroke={INK} strokeWidth="3" />
        <path d="M17 17 q2.6 2.4 5.6 1.4" fill="none" stroke="#c98a1c" strokeWidth="1.8" />
        <path d="M37 9 L38.7 13.6 L43.4 15.2 L38.7 16.8 L37 21.4 L35.3 16.8 L30.6 15.2 L35.3 13.6 Z" fill="#fff3b8" stroke={INK} strokeWidth="1.8" />
      </g>
    );
  }
  if (kind === 'rage') {
    // tre graffi d'artiglio
    const claw = (x: number, y: number, k: number) => (
      <path key={k} d={`M${x} ${y} q9 2 9.5 12 q-1 12 -6.5 23 q-6 -10 -6.5 -22 q0 -9 3.5 -13 Z`} fill="#ffa63d" stroke={INK} strokeWidth="2.6" />
    );
    return (
      <g strokeLinejoin="round" strokeLinecap="round" transform="rotate(-14 24 24)">
        {claw(5, 6, 0)}
        {claw(17.5, 4, 1)}
        {claw(30, 6, 2)}
      </g>
    );
  }
  // inseguimento: due frecce che si rincorrono
  return (
    <g strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d="M8 12 L22 24 L8 36" stroke={INK} strokeWidth="9" />
      <path d="M8 12 L22 24 L8 36" stroke="#7fe3ea" strokeWidth="4.4" />
      <path d="M25 12 L39 24 L25 36" stroke={INK} strokeWidth="9" />
      <path d="M25 12 L39 24 L25 36" stroke="#e8fbff" strokeWidth="4.4" />
    </g>
  );
}

/** Medaglione tondo con l'icona: fondo scuro, bordo scuro, anello chiaro. `used` lo spegne (effetto già usato o già ricevuto). */
export function EffectMedal({ kind, size = 24, used = false, title }: { kind: EffectKind; size?: number; used?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} role="img" aria-label={title ?? EFFECT_LABEL[kind]} style={used ? { filter: 'grayscale(1) opacity(.55)' } : undefined}>
      <circle cx="24" cy="24" r="21.5" fill={EFFECT_BG[kind]} stroke={INK} strokeWidth="3.4" />
      <circle cx="24" cy="24" r="17.2" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1.6" />
      <g transform="translate(8.5 8.5) scale(.646)">
        <EffectGlyph kind={kind} />
      </g>
      {used && <path d="M9 39 L39 9" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />}
    </svg>
  );
}
