/**
 * Icone degli effetti sugli animali (sonno, rabbia, paura): stesso linguaggio delle pietre del cerchio degli spiriti, cioè contorno scuro spesso, colori pieni,
 * fondo di un colore profondo. `EffectGlyph` è il solo disegno (viewBox 48×48, da inserire in un altro SVG); `EffectMedal` è il medaglione tondo, per le sedie e per
 * il segno vicino al muso dell'animale.
 */
export type EffectKind = 'sleep' | 'rage' | 'fear';

const INK = '#1d130d';

/** Colore del fondo per ogni effetto (la pietra o il medaglione). */
export const EFFECT_BG: Record<EffectKind, string> = { sleep: '#4b57a8', rage: '#c92a1d', fear: '#6a3fa0' };
export const EFFECT_LABEL: Record<EffectKind, string> = { sleep: 'Sonno', rage: 'Rabbia', fear: 'Paura' };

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
    // tre graffi d'artiglio in diagonale: striature affusolate (larghe in alto, a punta in basso), giallo caldo con riflesso, su fondo rosso
    const slash = (x: number, y: number, len: number, k: number) => {
      const w = 7.5;
      const d = `M${x - 2} ${y} C${x + w} ${y + len * 0.2} ${x + w * 0.9} ${y + len * 0.65} ${x + 1} ${y + len} C${x - 2.5} ${y + len * 0.62} ${x - w * 0.95} ${y + len * 0.22} ${x - 2} ${y} Z`;
      return (
        <g key={k}>
          <path d={d} fill="#ffd84a" stroke={INK} strokeWidth="3" />
          <path d={`M${x - 1.2} ${y + len * 0.12} C${x + 3.4} ${y + len * 0.28} ${x + 3.4} ${y + len * 0.55} ${x + 0.4} ${y + len * 0.8}`} fill="none" stroke="#fff6c9" strokeWidth="2" />
        </g>
      );
    };
    return (
      <g strokeLinejoin="round" strokeLinecap="round" transform="rotate(32 24 24)">
        {slash(10, 3, 40, 0)}
        {slash(24, 1, 46, 1)}
        {slash(38, 3, 40, 2)}
      </g>
    );
  }
  // paura: un volto spaventato (occhi sgranati, sopracciglia alzate, bocca aperta) con una goccia di sudore freddo
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <circle cx="23" cy="26" r="18" fill="#ffe8c4" stroke={INK} strokeWidth="3.2" />
      <path d="M8.6 17.4 L18.6 12.6 M37.4 17.4 L27.4 12.6" fill="none" stroke={INK} strokeWidth="3.4" />
      <ellipse cx="16.4" cy="23" rx="5.6" ry="6.6" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="29.6" cy="23" rx="5.6" ry="6.6" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <circle cx="16.8" cy="24.4" r="1.9" fill={INK} />
      <circle cx="29.2" cy="24.4" r="1.9" fill={INK} />
      <ellipse cx="23" cy="36.4" rx="4.6" ry="4" fill="#6b1f3a" stroke={INK} strokeWidth="2.4" />
      <path d="M40 6 C44 12 44.6 15.6 41.8 18 C39 15.6 38.6 12 40 6 Z" fill="#8fd8ff" stroke={INK} strokeWidth="2" />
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
