/**
 * Apertura «dal Fuoco» (partite senza Magie, dal 12/12/2026) giocata col calcolo esatto. Ogni testa lascia il Fuoco una volta sola (1–5
 * scatti), senza collegamenti fra teste già girate (`fireOpenLinks`: due vicine girate non guardano dalla stessa parte); l'apertura finisce quando tutte le teste sono girate e poi muove
 * l'avversario di chi l'ha chiusa. Il valore di ogni totem di chiusura (senza Magie, con Volo e Balzo) è in `fireOpeningTables.ts`; da lì
 * il valore di ogni posizione dell'apertura si calcola a ritroso (al più 6^n stati, pochi millisecondi).
 *
 * Senza Magie le Lune sono indipendenti (vincere la Luna è sempre meglio: chi la perde inizia la successiva, che a 5 teste è uno
 * svantaggio), quindi conta solo la Luna.
 *
 * Prima di questo modulo l'apertura senza Magie la giocava il modello compatto del gioco base (`spezzaBot.ts`), che non conosce Volo e
 * Balzo: giudicava i totem di chiusura con le regole sbagliate.
 */
import type { IMove, IState } from './model';
import { FIRE_CLOSING_TABLES, FIRE_CLOSING_TABLES_LIBERA } from './fireOpeningTables';

const decoded = new Map<string, Uint8Array>();
/** Tabella delle chiusure: regole attuali o «variante libera» (Volo e Balzo anche da allineati). */
function table(n: number, libera = false): Uint8Array | null {
  const b64 = (libera ? FIRE_CLOSING_TABLES_LIBERA : FIRE_CLOSING_TABLES)[n];
  if (!b64) return null;
  const k = `${libera ? 'l' : 's'}${n}`;
  if (!decoded.has(k)) {
    const bin = atob(b64);
    const t = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) t[i] = bin.charCodeAt(i);
    decoded.set(k, t);
  }
  return decoded.get(k)!;
}

/** Collegamenti permessi in apertura fra teste già girate (come `fireOpenLinks` in `sleep.ts`: nessuno). */
const maxLinks = (_n: number): number => 0;

/** Chi muove dopo la chiusura (totem `o`, ogni testa su 1..5) vince la Luna? null se per quest'altezza non c'è tabella. */
export function fireClosingWins(o: readonly number[], libera = false): boolean | null {
  const t = table(o.length, libera);
  if (!t) return null;
  let c = 0;
  for (let i = o.length - 1; i >= 0; i--) c = c * 5 + (o[i] - 1);
  return ((t[c >> 3] >> (c & 7)) & 1) === 1;
}

/** Mosse dell'apertura dal Fuoco sullo stato compatto (o[p] = scatti già fatti dalla testa in p, 0 = ancora al Fuoco). */
export function fireMoves(o: readonly number[]): IMove[] {
  const n = o.length;
  const out: IMove[] = [];
  for (let p = 0; p < n; p++) {
    if (o[p] !== 0) continue;
    for (let s = 1; s <= 5; s++) {
      let links = 0;
      for (let q = 0; q + 1 < n; q++) {
        const a = q === p ? s : o[q];
        const b = q + 1 === p ? s : o[q + 1];
        if (a !== 0 && a === b) links++;
      }
      if (links <= maxLinks(n)) out.push({ pos: p, steps: s });
    }
  }
  return out;
}

const after = (o: readonly number[], m: IMove): number[] => o.map((v, i) => (i === m.pos ? m.steps : v));
const closed = (o: readonly number[]) => o.every((v) => v > 0);

const memo = new Map<string, Uint8Array>();
const code = (o: readonly number[]) => o.reduce((c, v, i) => c + v * 6 ** i, 0);

/** Chi muove nell'apertura (stato compatto `o`) vince la Luna con gioco perfetto? */
export function fireOpeningWins(o: readonly number[], libera = false): boolean {
  const n = o.length;
  const mk = `${libera ? 'l' : 's'}${n}`;
  if (!memo.has(mk)) memo.set(mk, new Uint8Array(6 ** n));
  const m = memo.get(mk)!;
  const k = code(o);
  if (m[k]) return m[k] === 2;
  const win = fireMoves(o).some((mv) => moveWins(o, mv, libera));
  m[k] = win ? 2 : 1;
  return win;
}
/** La mossa `mv` vince per chi la gioca? (Chiudere l'apertura lascia la mossa all'avversario.) */
function moveWins(o: readonly number[], mv: IMove, libera = false): boolean {
  const o2 = after(o, mv);
  return closed(o2) ? !fireClosingWins(o2, libera)! : !fireOpeningWins(o2, libera);
}

/**
 * Mossa d'apertura esatta: una a caso tra quelle vincenti. Se sono tutte perse, quella che lascia all'avversario la frazione più piccola di
 * risposte vincenti (più facile che sbagli); chiudere da perdente è l'ultima scelta. null se non c'è la tabella o lo stato non torna.
 */
export function fireOpeningMove(o: readonly number[], rand: () => number, libera = false): IMove | null {
  if (!table(o.length, libera) || closed(o)) return null;
  const moves = fireMoves(o);
  if (!moves.length) return null;
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
  const wins = moves.filter((mv) => moveWins(o, mv, libera));
  if (wins.length) return pick(wins);
  const score = (mv: IMove): number => {
    const o2 = after(o, mv);
    if (closed(o2)) return 2;
    const replies = fireMoves(o2);
    return replies.filter((r) => moveWins(o2, r, libera)).length / replies.length;
  };
  const s = moves.map(score);
  const min = Math.min(...s);
  return pick(moves.filter((_, i) => s[i] === min));
}

/** Per l'app: la mossa d'apertura esatta nello stato (null se non si applica: non è l'apertura dal Fuoco senza Magie). */
export function fireOpeningMoveFor(state: IState, rand: () => number): IMove | null {
  const sl = state.sleep;
  // le tabelle sono del gioco con Volo e Balzo, senza Magie
  if (!sl?.fireOpen || !sl.open || !sl.volo || !sl.balzo || (sl.tok ?? [0, 0]).some((k) => k > 0)) return null;
  // in apertura nessuno vola: la testa in p è l'animale p, e il suo orientamento è il numero di scatti fatti
  return fireOpeningMove(state.o, rand, !!sl.libera);
}
