/**
 * Citazione dei tester. Chi vuole sceglie se essere citato con il nome o con un nickname (e il testo esatto da mostrare); la citazione vale
 * solo se il gioco sarà pubblicato e dopo `CREDIT_MIN_GAMES` partite completate. Consenso a parte, revocabile in ogni momento.
 */
import { one } from './db';

/**
 * Partite completate necessarie per essere citati (stessa definizione dei questionari: non annullate, non lasciate a metà, non in due sullo stesso
 * telefono), più il questionario dopo la 30ª partita inviato. Quel questionario esce solo dopo i questionari dovuti dei singoli contesti, quindi
 * «tutti i questionari fatti» e «questionario dopo la 30ª inviato» coincidono; i questionari saltati perché superati da uno più recente non contano.
 */
export const CREDIT_MIN_GAMES = 30;
export const CREDIT_TEXT_MAX = 40;
export type CreditMode = 'no' | 'name' | 'nick';
export interface Credit {
  mode: CreditMode;
  text: string;
}

/** Condizione SQL delle partite completate di un tester (`pt_games` con alias `g`, tester in `?`). */
export const COMPLETED_GAMES_SQL = `(SELECT COUNT(*) FROM pt_games g WHERE (g.tester0 = ?1 OR g.tester1 = ?1) AND g.void = 0 AND g.abandoned = 0 AND g.reason != 'abandon' AND g.opponent != 'locale')`;

/** Il corpo `{ mode, text }` ripulito; null se non valido. `no` cancella il testo. Niente email né indirizzi web nel testo. */
export function cleanCredit(v: unknown): Credit | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const { mode, text } = v as { mode?: unknown; text?: unknown };
  if (mode === 'no') return { mode, text: '' };
  if (mode !== 'name' && mode !== 'nick') return null;
  if (typeof text !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const t = text.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length < 2 || t.length > CREDIT_TEXT_MAX) return null;
  if (/@|https?:|www\.|\.(it|com|org|net|io)\b/i.test(t)) return null;
  return { mode, text: t };
}

/** Condizione SQL: il tester ha inviato il questionario dopo la 30ª partita (tester in `?1`). */
export const VETERAN_DONE_SQL = `EXISTS (SELECT 1 FROM pt_answers a WHERE a.tester_id = ?1 AND a.survey = 'veterano' AND a.status = 'inviato')`;

export async function veteranDone(db: D1Database, testerId: number): Promise<boolean> {
  return !!(await one<{ n: number }>(db, `SELECT ${VETERAN_DONE_SQL} AS n`, testerId))?.n;
}

export async function completedGames(db: D1Database, testerId: number): Promise<number> {
  return (await one<{ n: number }>(db, `SELECT ${COMPLETED_GAMES_SQL} AS n`, testerId))?.n ?? 0;
}
