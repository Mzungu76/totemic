/**
 * Punti, gradi e traguardi di Makoka. Tutto è deterministico e senza server: i punti si guadagnano giocando (contro i bot, online e
 * con il Makoka del giorno) e i premi sono solo estetici (cornici e gradi), mai vantaggi nel gioco.
 */
export const BOT_WIN = [5, 10, 20, 40] as const; // Facile, Medio, Difficile, Maestro
export const BOT_LOSS = 2;
export const ONLINE_WIN = 40;
export const ONLINE_LOSS = 8;
/** Tetto giornaliero dei punti contro i bot, perché non si possa «coltivare» il livello Facile. */
export const BOT_DAILY_CAP = 120;
/** Tetto giornaliero delle partite online (ci si può sfidare tra amici, ma non allenare i punti a vicenda). */
export const ONLINE_DAILY_CAP = 160;
export const DAILY_FAIL = 5;

export type SeriesKind = { kind: 'bot'; level: number } | { kind: 'online'; /** false: solo esperienza, niente bravura né giorno di costanza (default true) */ ranked?: boolean };

/** Punti di una serie finita (una serie al meglio di tre vale una volta e mezza). */
export function seriesPoints(s: SeriesKind, won: boolean, bo3: boolean): number {
  const base = s.kind === 'bot' ? (won ? BOT_WIN[Math.max(0, Math.min(3, s.level))] : BOT_LOSS) : won ? ONLINE_WIN : ONLINE_LOSS;
  return Math.round(base * (bo3 ? 1.5 : 1));
}

/** Makoka del giorno ufficiale: 40 punti più 20 per stella; 5 anche se non riesce. */
export const dailyPoints = (solved: boolean, stars: number): number => (solved ? 40 + 20 * Math.max(1, Math.min(3, stars)) : DAILY_FAIL);

export interface Milestone {
  days: number;
  bonus: number;
  frame: 'fuoco' | 'oro' | 'luna' | 'totem' | 'cielo' | 'spirito';
  name: string;
  color: string;
}
/** Traguardi della serie: ognuno regala punti una volta sola e una cornice per il profilo. */
export const MILESTONES: readonly Milestone[] = [
  { days: 3, bonus: 50, frame: 'fuoco', name: 'Fuoco acceso', color: '#e85a42' },
  { days: 7, bonus: 150, frame: 'oro', name: 'Settimana d’oro', color: '#f3b53a' },
  { days: 14, bonus: 300, frame: 'luna', name: 'Luna piena', color: '#9fd3ff' },
  { days: 30, bonus: 600, frame: 'totem', name: 'Custode del totem', color: '#2fb08a' },
  { days: 60, bonus: 1000, frame: 'cielo', name: 'Cielo stellato', color: '#8a6bff' },
  { days: 100, bonus: 2000, frame: 'spirito', name: 'Spirito antico', color: '#ff7ad0' },
];

export interface Grade {
  name: string;
  min: number;
}
export const GRADES: readonly Grade[] = [
  { name: 'Apprendista', min: 0 },
  { name: 'Cacciatore', min: 500 },
  { name: 'Sciamano', min: 2500 },
  { name: 'Gran Sciamano', min: 8000 },
  { name: 'Spirito del Totem', min: 20000 },
];

export function gradeOf(points: number): { grade: Grade; next: Grade | null } {
  let i = 0;
  GRADES.forEach((g, k) => {
    if (points >= g.min) i = k;
  });
  return { grade: GRADES[i], next: GRADES[i + 1] ?? null };
}

export const seasonOf = (dateKey: string): string => dateKey.slice(0, 7);
