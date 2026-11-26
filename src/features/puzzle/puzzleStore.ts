/** Risultati dei puzzle del giorno, salvati nel browser: tentativi, stelle e serie di giorni consecutivi. */
import { readJSON, writeJSON } from '../../services/localStorage';

export interface DayResult {
  tries: number;
  solved: boolean;
  stars: number;
}
export type PuzzleDays = Record<string, DayResult>;

const KEY = 'makoka.puzzle.v1';

export const loadDays = (): PuzzleDays => readJSON<{ days?: PuzzleDays }>(KEY, {}).days ?? {};

export function recordTry(days: PuzzleDays, dateKey: string, solved: boolean, stars: number): PuzzleDays {
  const prev = days[dateKey];
  // una volta risolto, il risultato migliore resta
  const next: DayResult = {
    tries: (prev?.tries ?? 0) + 1,
    solved: prev?.solved || solved,
    stars: Math.max(prev?.stars ?? 0, solved ? stars : 0),
  };
  const out = { ...days, [dateKey]: next };
  writeJSON(KEY, { days: out });
  return out;
}

const addDays = (dateKey: string, n: number): string => new Date(Date.parse(`${dateKey}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Giorni consecutivi risolti, contando da oggi (o da ieri se oggi non è ancora risolto). */
export function streakOf(days: PuzzleDays, today: string): number {
  let d = days[today]?.solved ? today : addDays(today, -1);
  let n = 0;
  while (days[d]?.solved) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Gli ultimi 7 giorni, dal più vecchio a oggi. */
export function lastDays(days: PuzzleDays, today: string): { key: string; result: DayResult | null }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6);
    return { key, result: days[key] ?? null };
  });
}
