/**
 * «Spiriti del campo»: personaggi del gioco (non persone) che fanno compagnia nella classifica finché non ci sono abbastanza
 * giocatori veri. Il campo vive in `src/data/campo.json` (si modifica a mano o con `tools/editor-campo.html`). Ogni personaggio guadagna
 * punti ogni giorno in modo deterministico: tutti vedono la stessa classifica e si azzera a ogni stagione.
 * Man mano che arrivano giocatori veri, i personaggi spariscono dall'ultimo della lista.
 */
import campo from '../../data/campo.json';
import { costanza } from './score';

export interface Spirit {
  /** Identificativo stabile: i punti dipendono da questo, quindi si può cambiare il nome senza cambiare i punteggi. */
  id: string;
  name: string;
  /** Punti medi nei giorni in cui gioca. */
  pace: number;
  /** Quanto spesso gioca: probabilità di giocare in un giorno (0–1). */
  regularity: number;
  /** Volto: indice tra i volti dei giocatori (0–19), oppure un bot per nome. */
  face: number | string;
}

export interface Campo {
  label: string;
  boardSize: number;
  realPlayers: number;
  players: Spirit[];
}

/** Controlla il file del campo: restituisce gli errori trovati (lista vuota = valido). Usato dai test e dall'editor. */
export function checkCampo(c: Partial<Campo>): string[] {
  const err: string[] = [];
  if (typeof c.label !== 'string' || !c.label.trim()) err.push('L’etichetta non può essere vuota.');
  if (!Number.isInteger(c.boardSize) || (c.boardSize as number) < 1) err.push('boardSize deve essere un intero positivo.');
  if (!Number.isInteger(c.realPlayers) || (c.realPlayers as number) < 0) err.push('realPlayers deve essere un intero da 0 in su.');
  if (!Array.isArray(c.players)) return [...err, 'Manca l’elenco dei personaggi.'];
  const ids = new Set<string>();
  const names = new Set<string>();
  c.players.forEach((p, i) => {
    const w = `Personaggio ${i + 1}`;
    if (!p || typeof p.id !== 'string' || !p.id) err.push(`${w}: manca l’id.`);
    else if (ids.has(p.id)) err.push(`${w}: id ripetuto (${p.id}).`);
    else ids.add(p.id);
    const n = typeof p?.name === 'string' ? p.name.trim().replace(/\s+/g, ' ') : '';
    if (n.length < 3 || n.length > 20) err.push(`${w}: il nome deve avere da 3 a 20 caratteri.`);
    else if (!/^[\p{L}\p{N} ._'-]+$/u.test(n)) err.push(`${w}: il nome ha caratteri non ammessi.`);
    else if (names.has(n.toLowerCase())) err.push(`${w}: nome ripetuto (${n}).`);
    else names.add(n.toLowerCase());
    if (!(p?.pace > 0)) err.push(`${w}: pace deve essere maggiore di 0.`);
    if (!(p?.regularity >= 0 && p?.regularity <= 1)) err.push(`${w}: regularity deve stare tra 0 e 1.`);
    const f = p?.face;
    if (!((Number.isInteger(f) && (f as number) >= 0 && (f as number) < 20) || (typeof f === 'string' && /^bot-(lepre|fiume|falco|nonno)$/.test(f)))) err.push(`${w}: volto non valido.`);
  });
  return err;
}

export const CAMPO = campo as unknown as Campo;
/** Etichetta accanto ai personaggi: sempre mostrata (se il file la lasciasse vuota, torna «spirito»). */
export const SPIRIT_LABEL = CAMPO.label.trim() || 'spirito';
export const BOARD_SIZE = CAMPO.boardSize;
export const SPIRITS: readonly Spirit[] = CAMPO.players;

/**
 * I personaggi ancora in campo: ogni giocatore vero (almeno chi sta giocando) toglie un posto, partendo dall'ultimo della lista.
 * `realPlayers` è il numero di giocatori veri iscritti; chi sta giocando conta sempre come uno.
 */
export function visibleSpirits(realPlayers: number = CAMPO.realPlayers, all: readonly Spirit[] = SPIRITS, size: number = BOARD_SIZE): readonly Spirit[] {
  return all.slice(0, Math.max(0, Math.min(all.length, size - Math.max(1, realPlayers))));
}

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 2 ** 32;
};

/** Punti di uno spirito nella stagione `season` («AAAA-MM») fino al giorno `upToDay` incluso (1 = primo del mese). */
export function spiritPoints(s: Spirit, season: string, upToDay: number): number {
  let sum = 0;
  for (let d = 1; d <= upToDay; d++) {
    if (hash(`${s.id}|${season}|${d}|g`) >= s.regularity) continue;
    sum += s.pace * (0.5 + hash(`${s.id}|${season}|${d}`));
  }
  return Math.round(sum);
}

/** Posizione di chi gioca: a parità di punti sta davanti. Fuori dai primi `size` non compare, ma gli si dice quanti punti mancano. */
export function boardStanding(others: readonly number[], mine: number, size: number): { rank: number; inBoard: boolean; missing: number } {
  const rank = 1 + others.filter((p) => p > mine).length;
  const inBoard = rank <= size;
  const sorted = [...others].sort((a, b) => b - a);
  return { rank, inBoard, missing: inBoard ? 0 : Math.max(1, (sorted[size - 1] ?? 0) - mine) };
}

// ── punteggio unico dei personaggi: bravura (dal ritmo) + costanza (dai giorni in cui giocano) ──
/** Bravura di un personaggio nella stagione: dal suo ritmo, con una piccola variazione di mese in mese. */
export function spiritRating(s: Spirit, season: string): number {
  return Math.round(850 + 3.2 * s.pace + (hash(`${s.id}|${season}|b`) - 0.5) * 60);
}

/** Giorni della stagione, fino a `upToDay`, in cui il personaggio ha giocato. */
export function spiritActiveDays(s: Spirit, season: string, upToDay: number): number {
  let n = 0;
  for (let d = 1; d <= upToDay; d++) if (hash(`${s.id}|${season}|${d}|g`) < s.regularity) n++;
  return n;
}

/** Bravura più costanza, come per i giocatori. */
export function spiritScore(s: Spirit, season: string, upToDay: number): number {
  return spiritRating(s, season) + costanza(spiritActiveDays(s, season, upToDay));
}
