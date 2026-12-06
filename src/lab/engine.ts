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
 * Magie (`magic` = quante a testa per la Luna, ognuna a scelta Sonno o Rabbia, come nell'app): solo dopo l'apertura, al posto di una
 * mossa; ogni testa ne riceve al massimo una per Luna. Sonno: la testa dorme per la mossa dell'avversario (come sopra). Rabbia: se la testa è
 * allineata si stacca di uno scatto (non si può se così si allineerebbe con qualcosa); nella mossa dell'avversario nessuna mossa può chiudere
 * un suo collegamento (sotto o sopra); chi resta senza mosse per la Rabbia perde. `magicStack`: 'one' (app) una alla volta, mai mentre ne
 * agisce un'altra; 'reply' si può giocare una Magia anche mentre agisce quella dell'avversario; 'pair' (Magie insieme) come 'reply' e in
 * più, nella stessa mossa, quante Magie si vuole (fino a quelle in mano) su teste diverse, di qualsiasi tipo: agiscono tutte insieme e non
 * si annullano (più teste addormentate = più muri, più teste arrabbiate = più divieti). Ogni Magia dura come nell'app: la mossa dell'avversario.
 *
 * Le partite infinite sono possibili (lo spostamento può far tornare il totem com'era): dopo `MAX_PLY` mosse la Luna è patta.
 */
import { mod6 } from '../domain/model/orientation';

export type ShiftDir = 'none' | 'up' | 'down' | 'any';
export type MagicStack = 'one' | 'reply' | 'pair';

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
  /** Magie a testa per la Luna (Sonno o Rabbia a scelta); 0 o assente = niente Magie. */
  magic?: number;
  /** Magie contemporanee: 'one' una alla volta (app), 'reply' anche in risposta, 'pair' anche più Magie insieme nella stessa mossa. */
  magicStack?: MagicStack;
  /** Regolamenti già pronti: non si cancellano (si possono duplicare). */
  builtin?: boolean;
}

export type LabMove =
  | { k: 'turn'; pos: number; steps: number }
  | { k: 'shift'; from: number; to: number }
  | { k: 'sleep'; pos: number }
  | { k: 'rage'; pos: number }
  /** Più Magie nella stessa mossa: teste addormentate e teste arrabbiate (maschere di bit delle posizioni, disgiunte). */
  | { k: 'multi'; zz: number; aa: number };
export const isMagicMove = (m: LabMove): boolean => m.k === 'sleep' || m.k === 'rage' || m.k === 'multi';
const bitsOf = (mask: number): number[] => {
  const out: number[] = [];
  for (let i = 0; mask >> i; i++) if ((mask >> i) & 1) out.push(i);
  return out;
};
export { bitsOf };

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
  /** Magie ancora in mano a ciascun giocatore (con `magic`). */
  tok?: [number, number];
  /** Teste (posizioni, maschera di bit) che hanno già ricevuto una Magia. */
  fx?: number;
  /** Teste addormentate dalle Magie durante questa mossa (maschera di posizioni). */
  zz?: number;
  /** Teste arrabbiate durante questa mossa (maschera di posizioni). */
  aa?: number;
  /** Luna vinta perché l'avversario è rimasto senza mosse per la Rabbia. */
  stuck?: boolean;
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
  const mg = rules.magic ?? 0;
  return { o, perm: o.map((_, i) => i), opening: rules.opening, cur: starter, ply: 0, winner: -1, draw: false, shifts: [0, 0], last: null, ...(mg > 0 ? { tok: [mg, mg] as [number, number], fx: 0, zz: 0, aa: 0 } : {}) };
}

/** Teste che dormono adesso (maschera): la testa spostata che dorme e quelle addormentate dalle Magie. Sono muri. */
export const wallsOf = (s: Pick<LabState, 'sleeper' | 'zz'>): number => (s.zz ?? 0) | ((s.sleeper ?? -1) >= 0 ? 1 << s.sleeper! : 0);
const isWall = (walls: number, i: number): boolean => i >= 0 && ((walls >> i) & 1) === 1;

/** locked[i]: la testa i è allineata con quella sotto (la base: con il Fuoco). In apertura nessuna; chi dorme non ha legami. */
export function lockedOf(o: readonly number[], opening: boolean, walls = 0): boolean[] {
  return o.map((v, i) => !opening && !isWall(walls, i) && (i === 0 ? v === 0 : !isWall(walls, i - 1) && v === o[i - 1]));
}

/** La testa i è allineata (sotto, sopra o con il Fuoco)? */
export function isAligned(o: readonly number[], i: number): boolean {
  return (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i + 1] === o[i]);
}

/** Gruppi che possono girare: estremi e scatti massimi (si ferma al primo allineamento). Le teste che dormono (`walls`, maschera) sono muri. */
export function movableGroups(o: readonly number[], walls = 0): { lo: number; hi: number; max: number }[] {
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
  // tratti tra un muro e l'altro: il primo poggia sul Fuoco, gli altri su una testa che dorme (nessun limite dal basso)
  let a = 0;
  let fromBase = true;
  for (let i = 0; i <= n; i++)
    if (i === n || isWall(walls, i)) {
      if (i > a) scan(a, i, fromBase);
      a = i + 1;
      fromBase = false;
    }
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

/** Il collegamento l (tra la testa l−1 e la testa l; 0 = con il Fuoco) è chiuso? */
const linkClosed = (o: readonly number[], l: number): boolean => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
/** Da `o` a `o2` si chiude un collegamento (sotto o sopra) di una delle teste arrabbiate (`aa`, maschera)? */
export function closesAngry(o: readonly number[], o2: readonly number[], aa: number): boolean {
  return bitsOf(aa).some((an) => [an, an + 1].some((l) => l < o.length && !linkClosed(o, l) && linkClosed(o2, l)));
}
/** Staccandosi di uno scatto la testa i si allineerebbe con qualcosa (sotto, sopra o il Fuoco)? Allora la Rabbia non si può usare su di lei. */
export function detachAligns(o: readonly number[], i: number): boolean {
  const v = mod6(o[i] + 1);
  return (i > 0 && o[i - 1] === v) || (i < o.length - 1 && o[i + 1] === v) || (i === 0 && v === 0);
}
/** Magie che chi muove può usare adesso (0 = nessuna: non ce ne sono, apertura, o ne agisce già una e si gioca una alla volta). */
export function magicNow(rules: LabRules, s: LabState): number {
  if (!((rules.magic ?? 0) > 0) || s.opening || isOver(s)) return 0;
  if ((rules.magicStack ?? 'one') === 'one' && (wallsOf(s) !== 0 || (s.aa ?? 0) !== 0)) return 0;
  return s.tok?.[s.cur] ?? 0;
}
const hasFx = (s: LabState, i: number): boolean => (((s.fx ?? 0) >> i) & 1) === 1;

export function canShiftNow(rules: LabRules, s: LabState): boolean {
  return rules.shift !== 'none' && !s.opening && !isOver(s) && wallsOf(s) === 0 && (rules.shiftLimit <= 0 || s.shifts[s.cur] < rules.shiftLimit);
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
  const walls = wallsOf(s);
  const an = s.aa ?? 0;
  for (const g of movableGroups(s.o, walls))
    for (let k = 1; k <= g.max; k++) {
      // aquila in cima per chiudere: niente rotazioni che allineano tutto con l'aquila altrove
      if (eagleRule === 'top' && eagleAt !== n - 1 && s.o.every((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + k) : v) === 0)) continue;
      // Rabbia: nessun collegamento della testa arrabbiata si chiude
      if (an && closesAngry(s.o, s.o.map((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + k) : v)), an)) continue;
      out.push({ k: 'turn', pos: g.lo, steps: k });
    }
  if (canShiftNow(rules, s))
    for (let i = 0; i < n; i++) {
      if (eagleRule === 'fixed' && i === eagleAt) continue;
      for (let j = 0; j < n; j++) {
        if (!shiftAllowed(rules, s.o, i, j)) continue;
        if (an && closesAngry(s.o, shiftIds(n, i, j).map((k) => s.o[k]), an)) continue;
        out.push({ k: 'shift', from: i, to: j });
      }
    }
  const t = magicNow(rules, s);
  if (t > 0) {
    for (let i = 0; i < n; i++) if (!hasFx(s, i)) out.push({ k: 'sleep', pos: i });
    for (let i = 0; i < n; i++) if (!hasFx(s, i) && !detachAligns(s.o, i)) out.push({ k: 'rage', pos: i });
    if (t >= 2 && rules.magicStack === 'pair') {
      // più Magie insieme: ogni testa libera riceve niente, Sonno o Rabbia; da 2 Magie fino a quelle in mano
      const choices = (i: number): number[] => (hasFx(s, i) ? [0] : detachAligns(s.o, i) ? [0, 1] : [0, 1, 2]);
      const rec = (i: number, zz: number, aa: number, k: number) => {
        if (i === n) {
          if (k >= 2) out.push({ k: 'multi', zz, aa });
          return;
        }
        for (const c of choices(i)) {
          if (c && k >= t) continue;
          rec(i + 1, c === 1 ? zz | (1 << i) : zz, c === 2 ? aa | (1 << i) : aa, k + (c ? 1 : 0));
        }
      };
      rec(0, 0, 0, 0);
    }
  }
  return out;
}

/** Il gruppo che contiene la posizione `pos` (fuori dall'apertura); la testa che dorme non fa gruppo con nessuno. */
export function groupOf(o: readonly number[], pos: number, walls = 0): { lo: number; hi: number } {
  let lo = pos;
  let hi = pos;
  if (isWall(walls, pos)) return { lo, hi };
  while (lo > 0 && !isWall(walls, lo - 1) && o[lo - 1] === o[pos]) lo--;
  while (hi < o.length - 1 && !isWall(walls, hi + 1) && o[hi + 1] === o[pos]) hi++;
  return { lo, hi };
}

export const sameMove = (a: LabMove, b: LabMove): boolean => JSON.stringify(a) === JSON.stringify(b);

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
  const walls = wallsOf(s);
  let sleeper = -1;
  let zz = 0;
  let aa = 0;
  let tok = s.tok;
  let fx = s.fx ?? 0;
  if (m.k === 'sleep' || m.k === 'rage' || m.k === 'multi') {
    // Magie: niente rotazione; agiscono nella mossa dell'avversario (quelle dell'avversario finiscono comunque adesso, come nell'app)
    o = [...s.o];
    zz = m.k === 'sleep' ? 1 << m.pos : m.k === 'multi' ? m.zz : 0;
    aa = m.k === 'rage' ? 1 << m.pos : m.k === 'multi' ? m.aa : 0;
    fx |= zz | aa;
    // le teste arrabbiate allineate si staccano di uno scatto (tutte insieme)
    for (const r of bitsOf(aa)) if (isAligned(s.o, r)) o[r] = mod6(o[r] + 1);
    const cost = bitsOf(zz | aa).length;
    const t0 = tok ?? [0, 0];
    tok = me === 0 ? [t0[0] - cost, t0[1]] : [t0[0], t0[1] - cost];
  } else if (m.k === 'shift') {
    if (rules.shiftSleep) sleeper = m.to;
    const ids = shiftIds(s.o.length, m.from, m.to);
    o = ids.map((k) => s.o[k]);
    perm = ids.map((k) => s.perm[k]);
    shifts = me === 0 ? [s.shifts[0] + 1, s.shifts[1]] : [s.shifts[0], s.shifts[1] + 1];
    // le Magie già ricevute restano alla testa, ovunque vada
    if (fx) fx = ids.reduce((acc, k, pos) => acc | (((fx >> k) & 1) << pos), 0);
  } else if (s.opening) {
    o = s.o.map((v, i) => (i === m.pos ? v + m.steps : v));
    if (o.every((v) => v > 0)) opening = false;
  } else {
    const g = groupOf(s.o, m.pos, walls);
    o = s.o.map((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + m.steps) : v));
  }
  const done = !opening && allZero(o);
  // totem completo mentre una testa dormiva: la Luna è di chi l'ha addormentata (l'avversario di chi ha mosso)
  const winner: -1 | 0 | 1 = done ? (walls ? other : me) : -1;
  const ply = s.ply + 1;
  const mg = (rules.magic ?? 0) > 0;
  let next: LabState = { o, perm, opening, cur: done ? winner as 0 | 1 : other, ply, winner, draw: false, shifts, last: m, ...(sleeper >= 0 ? { sleeper } : {}), ...(mg ? { tok, fx, zz, aa } : {}) };
  if (!done && ply >= MAX_PLY) next.draw = true;
  if (!isOver(next) && aa && labMoves(rules, next).length === 0) {
    // Rabbia: l'avversario non ha mosse che non chiudano un collegamento della testa arrabbiata, quindi perde
    next = { ...next, winner: me, cur: me, stuck: true };
  }
  // chi dovrebbe muovere non ha mosse: salta il turno (la testa che dorme si sveglia) e muove ancora chi ha appena mosso
  if (!isOver(next) && labMoves(rules, next).length === 0) {
    next = { ...next, cur: me, sleeper: -1, skipped: true, ...(mg ? { zz: 0, aa: 0 } : {}) };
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
  const key = `${s.o.join('')}${s.opening ? 'a' : 'g'}${s.shifts[s.cur]}.${s.shifts[s.cur === 0 ? 1 : 0]}.${s.sleeper ?? -1}.${s.tok ? `${s.tok[s.cur]}.${s.tok[1 - s.cur]}.${s.fx}.${s.zz}.${s.aa}` : ''}.${depth}`;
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
