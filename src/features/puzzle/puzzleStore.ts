/**
 * Risultati del Makoka del giorno, salvati nel browser: stelle e serie di giorni consecutivi. Conta solo il PRIMO tentativo di ogni giorno
 * (quello ufficiale, registrato appena parte); gli allenamenti successivi non vengono mai salvati.
 */
import { readJSON, writeJSON } from '../../services/localStorage';

export interface DayResult {
  tries: number;
  solved: boolean;
  stars: number;
}
export type PuzzleDays = Record<string, DayResult>;

const KEY = 'makoka.puzzle.v1';

export const loadDays = (): PuzzleDays => readJSON<{ days?: PuzzleDays }>(KEY, {}).days ?? {};

/** Il tentativo ufficiale di oggi è già stato giocato (o iniziato)? */
export const officialSpent = (days: PuzzleDays, dateKey: string): boolean => (days[dateKey]?.tries ?? 0) > 0;

/** Parte il tentativo ufficiale: si registra subito come non riuscito, così uscire a metà non permette di ripetere. */
export function startOfficial(days: PuzzleDays, dateKey: string): PuzzleDays {
  if (officialSpent(days, dateKey)) return days;
  const out = { ...days, [dateKey]: { tries: 1, solved: false, stars: 0 } };
  writeJSON(KEY, { days: out });
  return out;
}

/** Fine del tentativo ufficiale: aggiorna l'esito registrato all'inizio. */
export function finishOfficial(days: PuzzleDays, dateKey: string, solved: boolean, stars: number): PuzzleDays {
  const prev = days[dateKey] ?? { tries: 1, solved: false, stars: 0 };
  if (prev.solved) return days; // il risultato ufficiale non cambia
  const out = { ...days, [dateKey]: { tries: prev.tries, solved, stars: solved ? stars : 0 } };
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
