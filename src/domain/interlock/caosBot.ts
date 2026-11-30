/**
 * Solutore e bot di «Caos e Ordine» (senza effetti, con la doppia mossa di chiusura nell'Ordine).
 * Gli stati sono pochi (6^n × 2 fasi): la ricerca esatta è istantanea fino a 6 teste.
 */
import { applyMove, CAOS_MAX, caosMoves, closingMove, doubleMoves, inCaos, isFinished, legalMoves, movesFor, turnGroup, type IMove, type IState } from './model';

const enc = (o: readonly number[]): number => {
  let c = 0;
  for (let i = o.length - 1; i >= 0; i--) c = c * 6 + o[i];
  return c;
};
interface Tab {
  win: Int8Array; // 0 = sconosciuto, 1 = chi muove vince, 2 = perde (indice: codice × 2 + fase)
  close: Int8Array; // 0 = sconosciuto, 1 = esiste una mossa che chiude, 2 = no (indice: codice)
}
const tabs = new Map<number, Tab>();
const tabOf = (n: number): Tab => {
  let t = tabs.get(n);
  if (!t) {
    t = { win: new Int8Array(2 * 6 ** n), close: new Int8Array(6 ** n) };
    tabs.set(n, t);
  }
  return t;
};
/** Esiste una mossa classica che chiude il totem da `o`? (memorizzato) */
function canClose(o: readonly number[]): boolean {
  const t = tabOf(o.length);
  const c = enc(o);
  if (t.close[c] === 0) t.close[c] = closingMove(o) ? 1 : 2;
  return t.close[c] === 1;
}

/** Chi deve muovere vince con gioco perfetto? `ord` = siamo nell'Ordine (Caos finito). In Caos l'orientamento di ogni testa coincide con i suoi scatti dal Fuoco. */
export function caosMustWin(o: readonly number[], ord: boolean): boolean {
  const t = tabOf(o.length);
  const k = enc(o) * 2 + (ord ? 1 : 0);
  if (t.win[k] !== 0) return t.win[k] === 1;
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
      if (isFinished(q) || canClose(q) || !caosMustWin(q, true)) {
        res = true; // (canClose: la doppia mossa di chiusura)
        break;
      }
    }
  }
  t.win[k] = res ? 1 : 2;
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

// ───────────────────────────── Ricerca a profondità limitata (livelli bassi) ─────────────────────────────

interface Raw {
  finish: boolean;
  o: number[];
  ord: boolean;
}
/** Le mosse da una posizione; «finish» = chiude il totem (con una mossa, o con la doppia). */
function rawMoves(o: number[], ord: boolean): Raw[] {
  const out: Raw[] = [];
  if (!ord) {
    for (let i = 0; i < o.length; i++) {
      for (let s = 1; s <= CAOS_MAX - o[i]; s++) {
        const q = o.slice();
        q[i] += s;
        out.push({ finish: false, o: q, ord: q.every((v) => v !== 0) });
      }
    }
    return out;
  }
  for (const m of legalMoves(o)) {
    const q = turnGroup(o, m);
    out.push({ finish: isFinished(q) || canClose(q), o: q, ord: true });
  }
  return out;
}
const lm = new Map<number, boolean>();
const lkey = (kind: number, d: number, ord: boolean, o: readonly number[]): number => ((kind * 64 + d) * 2 + (ord ? 1 : 0)) * 6 ** o.length * 8 + enc(o) * 8 + (o.length - 3);
/** Chi muove può forzare la vittoria entro `d` mezzi turni (il suo è il primo)? */
function winsWithin(o: number[], ord: boolean, d: number): boolean {
  if (d <= 0) return false;
  const k = lkey(0, d, ord, o);
  const hit = lm.get(k);
  if (hit !== undefined) return hit;
  const ms = rawMoves(o, ord);
  const res = ms.some((r) => r.finish) || (d >= 3 && ms.some((r) => losesWithin(r.o, r.ord, d - 1)));
  lm.set(k, res);
  return res;
}
/** Chi muove, comunque giochi, perde entro `d` mezzi turni? */
function losesWithin(o: number[], ord: boolean, d: number): boolean {
  if (d < 2) return false;
  const k = lkey(1, d, ord, o);
  const hit = lm.get(k);
  if (hit !== undefined) return hit;
  const ms = rawMoves(o, ord);
  const res = ms.length > 0 && ms.every((r) => !r.finish && winsWithin(r.o, r.ord, d - 1));
  lm.set(k, res);
  return res;
}

/**
 * Livelli: quanto lontano vedono (mezzi turni) e con che probabilità giocano ragionando (altrimenti una mossa a caso).
 * Facile e Medio vedono solo poco avanti ma non regalano la vittoria in una mossa; il Difficile calcola più a fondo; il Maestro è esatto.
 */
const LEVELS = [
  { depth: 2, p: 0.1 },
  { depth: 3, p: 0.85 },
  { depth: 8, p: 0.97 },
  { depth: 99, p: 0.985 },
] as const;

/** Probabilità di accorgersi della doppia mossa che chiude (come per un giocatore: i livelli bassi spesso non la vedono). */
const DOUBLE_SEEN = [0.15, 0.5, 0.9, 1] as const;

export function botCaosMove(state: IState, level: number, rand: () => number): IMove {
  const lv = Math.min(Math.max(0, level), LEVELS.length - 1);
  const singles = movesFor(state);
  const doubles = doubleMoves(state);
  const seen = doubles.length > 0 && rand() < DOUBLE_SEEN[lv];
  const all = seen ? [...singles, ...doubles] : singles;
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const wins = all.filter((m) => applyMove(state, m).over);
  if (wins.length) return pick(wins); // chiudere il totem con una mossa o con la doppia vista si vede sempre
  if (rand() >= LEVELS[lv].p) return pick(all);
  if (lv < 3) {
    // ricerca a profondità limitata: prima le mosse che forzano la vittoria, poi quelle che non regalano all'avversario una vittoria entro l'orizzonte
    const d = LEVELS[lv].depth;
    const kids = all.map((m) => {
      const n = applyMove(state, m);
      return { m, o: n.o, ord: !inCaos(n) };
    });
    const forced = kids.filter((x) => losesWithin(x.o, x.ord, d));
    if (forced.length) return pick(forced).m;
    const safe = kids.filter((x) => !winsWithin(x.o, x.ord, d - 1));
    return pick((safe.length ? safe : kids).map((x) => x.m));
  }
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
