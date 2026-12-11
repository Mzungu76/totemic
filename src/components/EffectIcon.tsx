/**
 * Icone degli effetti sugli animali: tre illustrazioni circolari (lupo che dorme per il Sonno, puma ringhiante per la Rabbia, gufo spaventato per la Paura),
 * da `src/assets/effects/`. `EffectMedal` è il medaglione tondo, per le sedie, il popup, le pietre del cerchio degli spiriti e il segno vicino al muso dell'animale.
 */
export type EffectKind = 'sleep' | 'rage' | 'fear';

export const EFFECT_LABEL: Record<EffectKind, string> = { sleep: 'Sonno', rage: 'Rabbia', fear: 'Paura' };

const FILES = import.meta.glob('../assets/effects/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** L'illustrazione di ogni effetto (circolare, con sfondo trasparente). */
export const EFFECT_SRC: Record<EffectKind, string> = {
  sleep: FILES['../assets/effects/sleep.webp'],
  rage: FILES['../assets/effects/rage.webp'],
  fear: FILES['../assets/effects/fear.webp'],
};

/** Balzo (in prova): la doppia freccia (l'azione), le frecce su e giù (dove balzare) e la doppia freccia barrata (ha già balzato in questa Luna). */
export const BALZO_SRC: string = FILES['../assets/effects/balzo.webp'];
export const BALZO_UP_SRC: string = FILES['../assets/effects/balzo-su.webp'];
export const BALZO_DOWN_SRC: string = FILES['../assets/effects/balzo-giu.webp'];
export const BALZO_DONE_SRC: string = FILES['../assets/effects/balzo-fatto.webp'];

/** Medaglione tondo con l'illustrazione. `used` lo spegne (effetto già usato o già ricevuto). */
export function EffectMedal({ kind, size = 24, used = false, title }: { kind: EffectKind; size?: number; used?: boolean; title?: string }) {
  return (
    <span className="effect-medal" style={{ position: 'relative', display: 'inline-block', width: size, height: size, lineHeight: 0, ...(used ? { filter: 'grayscale(1) opacity(.55)' } : {}) }}>
      <img src={EFFECT_SRC[kind]} alt={title ?? EFFECT_LABEL[kind]} width={size} height={size} draggable={false} style={{ display: 'block', width: size, height: size, pointerEvents: 'none' }} />
      {used && (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden style={{ position: 'absolute', inset: 0 }}>
          <path d="M9 39 L39 9" stroke="#1d130d" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
