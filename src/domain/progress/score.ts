/**
 * Due misure distinte, che non si sommano:
 *  · Bravura (punteggio di classifica): stile Elo. Parte da 1000 e cambia a ogni serie classificata in base al risultato e alla forza dell'avversario.
 *  · Costanza (assiduità): +5 per ogni giorno del mese in cui si è giocato (fino a 150). Si azzera a ogni stagione.
 *    Non entra nella classifica: è un parametro a parte.
 * I bot sono avversari a livello fisso (calibrato facendoli giocare tra loro); il Makoka del giorno vale come un avversario che cresce
 * con la difficoltà del giorno; online conta il livello dichiarato dall'avversario (da convalidare con il server quando ci saranno gli account).
 */
import { expectedScore } from '../rating/elo';

export const START_RATING = 1000;
export const PROVISIONAL_SERIES = 20;
export const K_PROVISIONAL = 40;
export const K_SETTLED = 24;
export const RATING_MIN = 400;
export const RATING_MAX = 3000;

/** Facile, Medio, Difficile, Maestro (distanze misurate: il Maestro batte il Difficile nel 97–99% delle partite). */
export const BOT_RATING = [800, 1200, 1500, 2100] as const;

/** Livello del Makoka del giorno (1–7) come avversario: da 900 a 1500. */
export const puzzleRating = (level: number): number => 800 + 100 * Math.max(1, Math.min(7, Math.round(level)));
/** Risultato del Makoka del giorno: tre stelle valgono una vittoria piena, nessuna una sconfitta. */
export const puzzleScore = (solved: boolean, stars: number): number => (solved ? [0.7, 0.7, 0.85, 1][Math.max(0, Math.min(3, Math.round(stars)))] : 0);

export const COSTANZA_PER_DAY = 5;
export const COSTANZA_MAX = 150;
export const costanza = (activeDays: number): number => Math.min(COSTANZA_MAX, COSTANZA_PER_DAY * Math.max(0, activeDays));

export interface Bravura {
  rating: number;
  /** Serie già giocate: finché sono poche, il livello è provvisorio e si muove di più. */
  games: number;
}

export const kFactor = (games: number): number => (games < PROVISIONAL_SERIES ? K_PROVISIONAL : K_SETTLED);
export const clampRating = (r: number): number => Math.max(RATING_MIN, Math.min(RATING_MAX, r));

/** Nuova bravura dopo una serie contro un avversario di livello `opp`; `score` da 0 (sconfitta) a 1 (vittoria). */
export function applyScore(me: Bravura, opp: number, score: number): { next: Bravura; delta: number } {
  const e = expectedScore(me.rating, clampRating(opp));
  const raw = Math.round(kFactor(me.games) * (score - e));
  const next = clampRating(me.rating + raw);
  return { next: { rating: next, games: me.games + 1 }, delta: next - me.rating };
}

export const isProvisional = (b: Bravura): boolean => b.games < PROVISIONAL_SERIES;
/** Punteggio di classifica: la sola bravura (la costanza è un parametro a parte). */
export const totalScore = (b: Bravura): number => b.rating;
