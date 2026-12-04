/** Vibrazione del telefono (dove c'è): brevi impulsi per gli allineamenti e un motivo più lungo a fine partita. */
export const canVibrate = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export type Haptic = 'align' | 'fire' | 'end' | 'letter' | 'title';
const PATTERNS: Record<Haptic, number | number[]> = { align: 35, fire: [30, 40, 50], end: [90, 70, 90, 70, 220], letter: 28, title: [40, 60, 90] };

export function vibrate(kind: Haptic, enabled: boolean): void {
  if (!enabled || !canVibrate()) return;
  try {
    navigator.vibrate(PATTERNS[kind]);
  } catch {
    /* alcuni browser la rifiutano finché la pagina non è stata toccata: nessun problema */
  }
}
