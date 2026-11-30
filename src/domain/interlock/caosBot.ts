/**
 * Solutore e bot di «Caos e Ordine» (senza effetti, con la doppia mossa di chiusura nell'Ordine).
 * Gli stati sono pochi (6^n × 2 fasi): la ricerca esatta è istantanea fino a 6 teste.
 */
import { applyMove, CAOS_MAX, caosMoves, closingMove, doubleMoves, inCaos, isFinished, legalMoves, movesFor, turnGroup, type IMove, type IState } from './model';

const memo = new Map<string, boolean>();

/** Chi deve muovere vince con gioco perfetto? `ord` = siamo nell'Ordine (Caos finito). In Caos l'orientamento di ogni testa coincide con i suoi scatti dal Fuoco. */
export function caosMustWin(o: readonly number[], ord: boolean): boolean {
  const k = o.join('') + (ord ? 'o' : 'c');
  const hit = memo.get(k);
  if (hit !== undefined) return hit;
  let res = false;
  if (!ord) {
    outer: for (let i = 0; i < o.length; i++) {
      for (let s = 1; s <= CAOS_MAX - o[i]; s++) {
        const q = o.slice();
        q[i] += s;
        if (!caosMustWin(q, q.every((v) => v !== 0))) {
          res = true;
          break outer;
        }
      }
    }
  } else if (isFinished(o)) {
    res = false; // l'avversario ha chiuso
  } else {
    for (const m of legalMoves(o)) {
      const q = turnGroup(o, m);
      if (isFinished(q) || closingMove(q) || !caosMustWin(q, true)) {
        res = true; // (closingMove: la doppia mossa di chiusura)
        break;
      }
    }
  }
  memo.set(k, res);
  return res;
}

/** La mossa porta alla vittoria (anche con la doppia mossa) o lascia all'avversario una posizione persa? */
function isWinningMove(state: IState, m: IMove): boolean {
  const n = applyMove(state, m);
  return n.over || !caosMustWin(n.o, !inCaos(n));
}

/** Mosse vincenti da qui (per il bot e per «Rivedi»). */
export function caosWinningMoves(state: IState): IMove[] {
  return caosMoves(state).filter((m) => isWinningMove(state, m));
}

/** Probabilità di giocare la mossa migliore, per livello (Facile, Medio, Difficile, Maestro); il Maestro ha una piccola svista. */
const SHARP = [0.2, 0.7, 0.92, 0.985] as const;

/** Probabilità di accorgersi della doppia mossa che chiude (come per un giocatore: i livelli bassi spesso non la vedono). */
const DOUBLE_SEEN = [0.15, 0.5, 0.9, 1] as const;

export function botCaosMove(state: IState, level: number, rand: () => number): IMove {
  const singles = movesFor(state);
  const doubles = doubleMoves(state);
  const seen = doubles.length > 0 && rand() < DOUBLE_SEEN[Math.min(level, DOUBLE_SEEN.length - 1)];
  const all = seen ? [...singles, ...doubles] : singles;
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const wins = all.filter((m) => applyMove(state, m).over);
  if (wins.length) return pick(wins); // chiudere il totem con una mossa o con la doppia vista si vede sempre
  if (rand() >= SHARP[Math.min(level, SHARP.length - 1)]) return pick(all);
  const good = all.filter((m) => isWinningMove(state, m));
  if (good.length) return pick(good);
  // posizione persa: si gioca la mossa che lascia all'avversario la quota più bassa di risposte vincenti (più occasioni di sbagliare)
  let best: IMove[] = [];
  let bestQ = Infinity;
  for (const m of all) {
    const n = applyMove(state, m);
    const replies = caosMoves(n);
    const q = replies.length ? replies.filter((r) => isWinningMove(n, r)).length / replies.length : 1;
    if (q < bestQ - 1e-9) {
      bestQ = q;
      best = [m];
    } else if (Math.abs(q - bestQ) <= 1e-9) best.push(m);
  }
  return pick(best);
}
