/**
 * Solutore e bot delle varianti senza effetti: «Caccia» (la doppia mossa che chiude il totem) e «Bis» (seconda mossa dopo un allineamento,
 * che non può chiudere). Valgono sia con il Caos (partenza allineata) sia da un totem casuale.
 * Gli stati sono pochi (6^n × fase × bonus): la ricerca esatta è istantanea fino a 6 teste.
 */
import { applyMove, CAOS_MAX, caosMoves, createsLock, isBisRules, inCaos, isFinished, legalMoves, movesFor, turnGroup, closingMove, doubleMoves, type IMove, type IState, type Rules } from './model';

const enc = (o: readonly number[]): number => {
  let c = 0;
  for (let i = o.length - 1; i >= 0; i--) c = c * 6 + o[i];
  return c;
};
interface Tab {
  win: Int8Array; // 0 = sconosciuto, 1 = chi muove vince, 2 = perde
  close: Int8Array; // 0 = sconosciuto, 1 = esiste una mossa che chiude, 2 = no
}
const tabs = new Map<string, Tab>();
const tabOf = (n: number, rules: Rules): Tab => {
  const key = `${n}${rules}`;
  let t = tabs.get(key);
  if (!t) {
    t = { win: new Int8Array(4 * 6 ** n), close: new Int8Array(6 ** n) };
    tabs.set(key, t);
  }
  return t;
};
/** Esiste una mossa classica che chiude il totem da `o`? (memorizzato) */
function canClose(o: readonly number[], rules: Rules): boolean {
  const t = tabOf(o.length, rules);
  const c = enc(o);
  if (t.close[c] === 0) t.close[c] = closingMove(o) ? 1 : 2;
  return t.close[c] === 1;
}

/** Una posizione: totem, fase (Ordine?) e se chi muove ha la seconda mossa della variante Bis. */
interface Pos {
  o: number[];
  ord: boolean;
  bonus: boolean;
}
interface Raw extends Pos {
  /** La mossa chiude il totem (con una mossa o con la doppia): chi l'ha giocata vince. */
  finish: boolean;
  /** Dopo la mossa muove ancora lo stesso giocatore (la seconda mossa del Bis). */
  same: boolean;
}
/** Le mosse da una posizione, in forma leggera. */
function rawMoves(p: Pos, rules: Rules): Raw[] {
  const { o, ord, bonus } = p;
  const out: Raw[] = [];
  if (!ord) {
    for (let i = 0; i < o.length; i++) {
      for (let s = 1; s <= CAOS_MAX - o[i]; s++) {
        const q = o.slice();
        q[i] += s;
        out.push({ finish: false, same: false, o: q, ord: q.every((v) => v !== 0), bonus: false });
      }
    }
    return out;
  }
  if (bonus) {
    // seconda mossa: non può chiudere; oppure si termina il turno
    const seconds: Raw[] = [];
    for (const m of legalMoves(o)) {
      const q = turnGroup(o, m);
      if (!isFinished(q)) seconds.push({ finish: false, same: false, o: q, ord: true, bonus: false });
    }
    if (rules !== 'bisobb' || !seconds.length) out.push({ finish: false, same: false, o, ord: true, bonus: false });
    out.push(...seconds);
    return out;
  }
  for (const m of legalMoves(o)) {
    const q = turnGroup(o, m);
    if (isFinished(q) || (rules === 'caccia' && canClose(q, rules))) out.push({ finish: true, same: false, o: q, ord: true, bonus: false });
    else if (isBisRules(rules) && createsLock(o, q)) out.push({ finish: false, same: true, o: q, ord: true, bonus: true });
    else out.push({ finish: false, same: false, o: q, ord: true, bonus: false });
  }
  return out;
}

/** Chi deve muovere vince con gioco perfetto? */
export function variantMustWin(p: Pos, rules: Rules): boolean {
  const t = tabOf(p.o.length, rules);
  const k = ((p.ord ? 2 : 0) + (p.bonus ? 1 : 0)) * 6 ** p.o.length + enc(p.o);
  if (t.win[k] !== 0) return t.win[k] === 1;
  let res = false;
  if (p.ord && !p.bonus && isFinished(p.o)) res = false; // l'avversario ha chiuso
  else {
    for (const r of rawMoves(p, rules)) {
      if (r.finish || (r.same ? variantMustWin(r, rules) : !variantMustWin(r, rules))) {
        res = true;
        break;
      }
    }
  }
  t.win[k] = res ? 1 : 2;
  return res;
}
/** Come sopra, per la «Caccia» senza seconda mossa (test e Caos). */
export const caosMustWin = (o: readonly number[], ord: boolean): boolean => variantMustWin({ o: [...o], ord, bonus: false }, 'caccia');

const rulesOf = (state: Pick<IState, 'rules'>): Rules => state.rules ?? 'caccia';
const posOf = (state: Pick<IState, 'o' | 'caos' | 'bonus' | 'over'>): Pos => ({ o: state.o, ord: !inCaos(state), bonus: !!state.bonus });

/** Chi deve muovere vince con gioco perfetto in questo stato? */
export const stateMustWin = (state: IState): boolean => variantMustWin(posOf(state), rulesOf(state));

/** Da questo totem, con la prima mossa di un solo scatto, chi inizia vince con gioco perfetto? (serve alle tabelle delle partenze) */
export function variantStartWins(o: readonly number[], rules: Rules): boolean {
  const g: IState = { o: [...o], current: 0, turn: 0, over: false, winner: -1, log: [], rules };
  return caosMoves(g).some((m) => isWinningMove(g, m));
}

/** La mossa porta alla vittoria di chi la gioca (anche con la doppia o la seconda mossa)? */
function isWinningMove(state: IState, m: IMove): boolean {
  const n = applyMove(state, m);
  if (n.over) return true;
  const w = variantMustWin(posOf(n), rulesOf(state));
  return n.current === state.current ? w : !w;
}

/** Mosse vincenti da qui (per il bot e per «Rivedi»). */
export function caosWinningMoves(state: IState): IMove[] {
  return caosMoves(state).filter((m) => isWinningMove(state, m));
}

// ───────────────────────────── Ricerca a profondità limitata (livelli bassi) ─────────────────────────────

const lm = new Map<number, boolean>();
const lkey = (kind: number, d: number, p: Pos, rules: Rules): number =>
  ((((kind * 64 + d) * 3 + (rules === 'caccia' ? 0 : rules === 'bis' ? 1 : 2)) * 4 + (p.ord ? 2 : 0) + (p.bonus ? 1 : 0)) * 6 ** p.o.length + enc(p.o)) * 8 + (p.o.length - 3);
/** Chi muove può forzare la vittoria entro `d` mezzi turni (il suo è il primo)? */
function winsWithin(p: Pos, d: number, rules: Rules): boolean {
  if (d <= 0) return false;
  const k = lkey(0, d, p, rules);
  const hit = lm.get(k);
  if (hit !== undefined) return hit;
  const ms = rawMoves(p, rules);
  const res = ms.some((r) => r.finish) || (d >= 2 && ms.some((r) => (r.same ? winsWithin(r, d - 1, rules) : losesWithin(r, d - 1, rules))));
  lm.set(k, res);
  return res;
}
/** Chi muove, comunque giochi, perde entro `d` mezzi turni? */
function losesWithin(p: Pos, d: number, rules: Rules): boolean {
  if (d < 2) return false;
  const k = lkey(1, d, p, rules);
  const hit = lm.get(k);
  if (hit !== undefined) return hit;
  const ms = rawMoves(p, rules);
  const res = ms.length > 0 && ms.every((r) => !r.finish && (r.same ? losesWithin(r, d - 1, rules) : winsWithin(r, d - 1, rules)));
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
  const rules = rulesOf(state);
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
      return { m, p: posOf(n), same: n.current === state.current };
    });
    const forced = kids.filter((x) => (x.same ? winsWithin(x.p, d - 1, rules) : losesWithin(x.p, d - 1, rules)));
    if (forced.length) return pick(forced).m;
    const safe = kids.filter((x) => !(x.same ? losesWithin(x.p, d - 1, rules) : winsWithin(x.p, d - 1, rules)));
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
    const q = n.current === state.current || !replies.length ? 0.5 : replies.filter((r) => isWinningMove(n, r)).length / replies.length;
    if (q < bestQ - 1e-9) {
      bestQ = q;
      best = [m];
    } else if (Math.abs(q - bestQ) <= 1e-9) best.push(m);
  }
  return pick(best);
}
