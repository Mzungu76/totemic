/**
 * Laboratorio delle regole: un motore separato da quello ufficiale (`src/domain/interlock/sleep.ts`), per provare regolamenti nuovi senza
 * toccare l'app. Una Luna sola, senza Magie: apertura a teste singole (facoltativa), poi rotazioni dei gruppi allineati come nel gioco base,
 * più la mossa nuova «Sposta» (facoltativa).
 *
 * Regole base (identiche al gioco ufficiale senza Magie):
 * - Totem di n teste sopra il Fuoco; orientamenti 0..5 (0 = verso il Fuoco). Due teste vicine con lo stesso orientamento sono allineate; la
 *   base con 0 è allineata al Fuoco e non si muove più.
 * - Apertura: finché una testa non ha mai lasciato il Fuoco si gira una testa sola, di 1..5 scatti in tutto (non torna al Fuoco).
 * - Poi una mossa gira un gruppo allineato in senso orario e si ferma al primo allineamento (sotto, sopra o con il Fuoco).
 * - Chi allinea tutto il totem (tutte le teste a 0) vince la Luna.
 *
 * «Sposta» (solo dopo l'apertura): una testa NON allineata (né con la testa sotto o il Fuoco, né con la testa sopra) si toglie e si infila a
 * un'altra altezza mantenendo l'orientamento; le teste in mezzo scivolano di un posto. `shift` dice in che direzione può andare la testa
 * scelta: 'up' solo più in alto, 'down' solo più in basso, 'any' ovunque. Con `shiftBreaks` falso non si può infilare tra due teste allineate
 * (né sotto una base allineata al Fuoco). `shiftLimit` = spostamenti per giocatore nella Luna (0 = senza limite).
 *
 * Con `shiftSleep` la testa spostata **si addormenta** per la mossa dell'avversario, come il Sonno ufficiale: non gira, non si allinea con
 * nessuno ed è un muro (chi sta sopra non ha limiti dal basso e non si allinea al Fuoco attraverso di lei); mentre dorme non si sposta
 * niente. Se l'avversario completa il totem mentre dorme, la Luna è di chi l'ha addormentata. Chi non ha mosse salta il turno.
 *
 * Aquila (`eagle`, conta solo con «Sposta»): 'free' come le altre; 'top' può essere spostata, ma il totem si chiude (Makoka) solo con
 * l'aquila in cima: le rotazioni che allineerebbero tutto con l'aquila altrove non sono permesse; 'fixed' non si sposta mai di sua
 * iniziativa (le altre teste possono però infilarsi sopra di lei e farla scendere).
 * Chi non ha mosse salta il turno; se non ne ha nessuno dei due la Luna è patta (totem bloccato).
 *
 * Le partite infinite sono possibili (lo spostamento può far tornare il totem com'era): dopo `MAX_PLY` mosse la Luna è patta.
 */
import { mod6 } from '../domain/model/orientation';

export type ShiftDir = 'none' | 'up' | 'down' | 'any';

export interface LabRules {
  id: string;
  name: string;
  note?: string;
  /** 'official' = il regolamento dell'app (con le Magie), solo come riferimento nelle misure; 'lab' = motore del laboratorio. */
  kind: 'lab' | 'official';
  opening: boolean;
  shift: ShiftDir;
  shiftBreaks: boolean;
  shiftLimit: number;
  /** La testa spostata dorme per la mossa dell'avversario (come il Sonno). */
  shiftSleep?: boolean;
  /** Aquila: 'free' (assente) come le altre, 'top' deve stare in cima per chiudere il totem, 'fixed' non si sposta. */
  eagle?: 'free' | 'top' | 'fixed';
  /** Regolamenti già pronti: non si cancellano (si possono duplicare). */
  builtin?: boolean;
}

export type LabMove = { k: 'turn'; pos: number; steps: number } | { k: 'shift'; from: number; to: number };

export interface LabState {
  /** Orientamento della testa in ogni posizione (0 = base). */
  o: number[];
  /** perm[posizione] = animale (indice nell'ordine di partenza, 0 = base) che sta lì: cambia con «Sposta». */
  perm: number[];
  /** Apertura in corso. */
  opening: boolean;
  cur: 0 | 1;
  ply: number;
  winner: -1 | 0 | 1;
  draw: boolean;
  /** Spostamenti già fatti da ciascun giocatore. */
  shifts: [number, number];
  last: LabMove | null;
  /** Testa (posizione) che dorme durante questa mossa, −1 o assente = nessuna (con `shiftSleep`). */
  sleeper?: number;
  /** La mossa precedente è stata saltata da chi doveva muovere (non aveva mosse). */
  skipped?: boolean;
  /** Luna patta perché nessuno dei due ha mosse (totem bloccato). */
  blocked?: boolean;
}

export const MAX_PLY = 200;
export const OPEN_MAX = 5;

export const isOver = (s: LabState): boolean => s.winner !== -1 || s.draw;
const allZero = (o: readonly number[]): boolean => o.every((v) => v === 0);

/** Totem iniziale: tutte le teste sul Fuoco (con l'apertura) oppure, senza apertura, un totem a caso senza allineamenti. */
export function labStart(rules: LabRules, n: number, starter: 0 | 1, seed = 1): LabState {
  let o = new Array<number>(n).fill(0);
  if (!rules.opening) {
    let x = seed >>> 0 || 1;
    const rnd = () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
    o = [];
    for (let i = 0; i < n; i++) {
      let v: number;
      do v = Math.floor(rnd() * 6);
      while (i === 0 ? v === 0 : v === o[i - 1]);
      o.push(v);
    }
  }
  return { o, perm: o.map((_, i) => i), opening: rules.opening, cur: starter, ply: 0, winner: -1, draw: false, shifts: [0, 0], last: null };
}

/** locked[i]: la testa i è allineata con quella sotto (la base: con il Fuoco). In apertura nessuna; chi dorme non ha legami. */
export function lockedOf(o: readonly number[], opening: boolean, sleeper = -1): boolean[] {
  return o.map((v, i) => !opening && i !== sleeper && (i === 0 ? v === 0 : i - 1 !== sleeper && v === o[i - 1]));
}

/** La testa i è allineata (sotto, sopra o con il Fuoco)? */
export function isAligned(o: readonly number[], i: number): boolean {
  return (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i + 1] === o[i]);
}

/** Gruppi che possono girare: estremi e scatti massimi (si ferma al primo allineamento). La testa che dorme (`sleeper`) è un muro. */
export function movableGroups(o: readonly number[], sleeper = -1): { lo: number; hi: number; max: number }[] {
  const out: { lo: number; hi: number; max: number }[] = [];
  const n = o.length;
  const scan = (a: number, b: number, fromBase: boolean) => {
    for (let lo = a; lo < b; ) {
      const v = o[lo];
      let hi = lo;
      while (hi + 1 < b && o[hi + 1] === v) hi++;
      if (!(fromBase && lo === 0 && v === 0)) {
        const below = lo === a && !fromBase ? 99 : mod6((lo === 0 ? 0 : o[lo - 1]) - v);
        const above = hi < b - 1 ? mod6(o[hi + 1] - v) : 99;
        const max = Math.min(below, above, 5);
        if (max > 0) out.push({ lo, hi, max });
      }
      lo = hi + 1;
    }
  };
  scan(0, sleeper >= 0 ? sleeper : n, true);
  if (sleeper >= 0 && sleeper < n - 1) scan(sleeper + 1, n, false);
  return out;
}

/** Nuovo ordine dopo aver spostato la testa `from` in `to`: ids[k] = posizione di prima della testa che finisce in k. */
export function shiftIds(n: number, from: number, to: number): number[] {
  const ids = Array.from({ length: n }, (_, k) => k);
  ids.splice(from, 1);
  ids.splice(to, 0, from);
  return ids;
}

/** Lo spostamento `from` → `to` è permesso da queste regole (direzione, testa non allineata, allineamenti da non rompere)? */
export function shiftAllowed(rules: Pick<LabRules, 'shift' | 'shiftBreaks'>, o: readonly number[], from: number, to: number): boolean {
  const n = o.length;
  if (from === to || to < 0 || to >= n) return false;
  if (rules.shift === 'none' || (rules.shift === 'up' && to < from) || (rules.shift === 'down' && to > from)) return false;
  if (isAligned(o, from)) return false;
  const ids = shiftIds(n, from, to);
  const o2 = ids.map((k) => o[k]);
  if (o2.every((v, k) => v === o[k])) return false; // niente mosse a vuoto
  if (!rules.shiftBreaks) {
    // le due teste tra cui si infila erano vicine (e allineate?) prima dell'inserimento; sotto la base: la base allineata al Fuoco
    if (to === 0 && o2[1] === 0) return false;
    if (to > 0 && to < n - 1 && o2[to - 1] === o2[to + 1]) return false;
  }
  return true;
}

export function canShiftNow(rules: LabRules, s: LabState): boolean {
  return rules.shift !== 'none' && !s.opening && !isOver(s) && (s.sleeper ?? -1) < 0 && (rules.shiftLimit <= 0 || s.shifts[s.cur] < rules.shiftLimit);
}

/** Mosse permesse. */
export function labMoves(rules: LabRules, s: LabState): LabMove[] {
  if (isOver(s)) return [];
  const out: LabMove[] = [];
  const n = s.o.length;
  if (s.opening) {
    for (let p = 0; p < n; p++) for (let k = 1; k <= OPEN_MAX - s.o[p]; k++) out.push({ k: 'turn', pos: p, steps: k });
    return out;
  }
  const eagleRule = rules.shift === 'none' ? 'free' : (rules.eagle ?? 'free');
  const eagleAt = eagleRule === 'free' ? -1 : s.perm.indexOf(n - 1);
  const sl = s.sleeper ?? -1;
  for (const g of movableGroups(s.o, sl))
    for (let k = 1; k <= g.max; k++) {
      // aquila in cima per chiudere: niente rotazioni che allineano tutto con l'aquila altrove
      if (eagleRule === 'top' && eagleAt !== n - 1 && s.o.every((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + k) : v) === 0)) continue;
      out.push({ k: 'turn', pos: g.lo, steps: k });
    }
  if (canShiftNow(rules, s))
    for (let i = 0; i < n; i++) {
      if (eagleRule === 'fixed' && i === eagleAt) continue;
      for (let j = 0; j < n; j++) if (shiftAllowed(rules, s.o, i, j)) out.push({ k: 'shift', from: i, to: j });
    }
  return out;
}

/** Il gruppo che contiene la posizione `pos` (fuori dall'apertura); la testa che dorme non fa gruppo con nessuno. */
export function groupOf(o: readonly number[], pos: number, sleeper = -1): { lo: number; hi: number } {
  let lo = pos;
  let hi = pos;
  if (pos === sleeper) return { lo, hi };
  while (lo > 0 && lo - 1 !== sleeper && o[lo - 1] === o[pos]) lo--;
  while (hi < o.length - 1 && hi + 1 !== sleeper && o[hi + 1] === o[pos]) hi++;
  return { lo, hi };
}

export const sameMove = (a: LabMove, b: LabMove): boolean => (a.k === 'turn' && b.k === 'turn' ? a.pos === b.pos && a.steps === b.steps : a.k === 'shift' && b.k === 'shift' ? a.from === b.from && a.to === b.to : false);

/** Applica una mossa (deve essere legale: si controlla). */
export function labPlay(rules: LabRules, s: LabState, m: LabMove): LabState {
  if (!labMoves(rules, s).some((x) => sameMove(x, m))) throw new Error(`Mossa non permessa: ${JSON.stringify(m)}`);
  return labApply(rules, s, m);
}

/** Applica una mossa senza controllarla (per la ricerca). */
export function labApply(rules: LabRules, s: LabState, m: LabMove): LabState {
  const me = s.cur;
  const other: 0 | 1 = me === 0 ? 1 : 0;
  let o: number[];
  let perm = s.perm;
  let opening = s.opening;
  let shifts = s.shifts;
  const slept = s.sleeper ?? -1;
  let sleeper = -1;
  if (m.k === 'shift') {
    if (rules.shiftSleep) sleeper = m.to;
    const ids = shiftIds(s.o.length, m.from, m.to);
    o = ids.map((k) => s.o[k]);
    perm = ids.map((k) => s.perm[k]);
    shifts = me === 0 ? [s.shifts[0] + 1, s.shifts[1]] : [s.shifts[0], s.shifts[1] + 1];
  } else if (s.opening) {
    o = s.o.map((v, i) => (i === m.pos ? v + m.steps : v));
    if (o.every((v) => v > 0)) opening = false;
  } else {
    const g = groupOf(s.o, m.pos, slept);
    o = s.o.map((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + m.steps) : v));
  }
  const done = !opening && allZero(o);
  // totem completo mentre una testa dormiva: la Luna è di chi l'ha addormentata (l'avversario di chi ha mosso)
  const winner: -1 | 0 | 1 = done ? (slept >= 0 ? other : me) : -1;
  const ply = s.ply + 1;
  let next: LabState = { o, perm, opening, cur: done ? winner as 0 | 1 : other, ply, winner, draw: false, shifts, last: m, ...(sleeper >= 0 ? { sleeper } : {}) };
  if (!done && ply >= MAX_PLY) next.draw = true;
  // chi dovrebbe muovere non ha mosse: salta il turno (la testa che dorme si sveglia) e muove ancora chi ha appena mosso
  if (!isOver(next) && labMoves(rules, next).length === 0) {
    next = { ...next, cur: me, sleeper: -1, skipped: true };
    // nemmeno chi ha mosso ha mosse: totem bloccato, patta
    if (labMoves(rules, next).length === 0) next = { ...next, draw: true, blocked: true };
  }
  return next;
}

// ───────────────────────────── Bot ─────────────────────────────

export const LAB_LEVELS = ['Casuale', 'Facile', 'Medio', 'Perfetto'] as const;

const pick = <T>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)];

/** Valore per chi muove con una ricerca a profondità limitata: 1 vince di sicuro, −1 perde di sicuro, 0 non si sa. */
function negamax(rules: LabRules, s: LabState, depth: number, memo: Map<string, number>): number {
  if (s.winner !== -1) return s.winner === s.cur ? 1 : -1;
  if (s.draw || depth === 0) return 0;
  const key = `${s.o.join('')}${s.opening ? 'a' : 'g'}${s.shifts[s.cur]}.${s.shifts[s.cur === 0 ? 1 : 0]}.${s.sleeper ?? -1}.${depth}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  let best = -1;
  for (const m of labMoves(rules, s)) {
    const n = labApply(rules, s, m);
    const v = n.winner !== -1 ? (n.winner === s.cur ? 1 : -1) : n.cur === s.cur ? negamax(rules, n, depth - 1, memo) : -negamax(rules, n, depth - 1, memo);
    if (v > best) best = v;
    if (best === 1) break;
  }
  memo.set(key, best);
  return best;
}

/**
 * Bot senza tavola esatta: 0 casuale; 1 prende la vittoria immediata ed evita di regalarla; 2 (e 3 senza tavola) cerca a 3 mezze mosse.
 * Il livello 3 con la tavola esatta sta in `solver.ts` (`perfectMove`).
 */
export function labBotMove(rules: LabRules, s: LabState, level: number, rand: () => number): LabMove {
  const ms = labMoves(rules, s);
  if (ms.length === 0) throw new Error('Nessuna mossa');
  if (level <= 0) return pick(ms, rand);
  const depth = level === 1 ? 2 : 3;
  const memo = new Map<string, number>();
  let best = -2;
  let bestMs: LabMove[] = [];
  for (const m of ms) {
    const n = labApply(rules, s, m);
    const v = n.winner !== -1 ? (n.winner === s.cur ? 1 : -1) : n.cur === s.cur ? negamax(rules, n, depth - 1, memo) : -negamax(rules, n, depth - 1, memo);
    if (v > best) {
      best = v;
      bestMs = [m];
    } else if (v === best) bestMs.push(m);
    if (best === 1 && level === 1) break;
  }
  return pick(bestMs, rand);
}
