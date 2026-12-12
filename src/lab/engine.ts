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
 * (né sotto una base allineata al Fuoco). `shiftLimit` = spostamenti per giocatore nella Luna (0 = senza limite). Con `shiftAlign` la testa si
 * sposta solo per incastrarsi: dove arriva deve allinearsi (con la testa sotto, con quella sopra o, in fondo, con il Fuoco). Con `shiftWho`
 * 'birds' si spostano solo gli uccelli (aquila e gufo, gli ultimi due animali dell'ordine di partenza) e nessuno dei due può finire al posto
 * dell'altro (niente scambio): si ferma al posto di un'altra testa, anche scavalcando l'altro uccello.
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
 * agisce un'altra; 'reply' (Magie insieme) una Magia per turno, anche mentre ne agiscono altre, su una testa che non ne ha mai ricevuta una:
 * le Magie non si annullano tra loro. Ogni Magia dura come nell'app (la mossa dell'avversario), quindi chi muove trova attiva al più quella
 * dell'avversario.
 *
 * Opzioni di rotazione e di fine (provate dal generatore): `openMax` scatti massimi per uscire dal Fuoco in apertura (5 di norma);
 * `maxSteps` scatti massimi di una rotazione (5 = solo il primo allineamento ferma); `turnExact` il gruppo gira solo fino al primo
 * allineamento (né più né meno); `bothWays` si gira anche in senso antiorario (fermandosi al primo allineamento in quel verso);
 * `fireLast` la base non si allinea al Fuoco finché il resto non è allineato (se non c'è altra mossa, sì); `misere` chi completa il totem
 * perde la Luna; `magicTypes` quali Magie esistono ('both', solo 'sleep', solo 'rage').
 *
 * Testa appena spostata (`shiftRest`, per frenare gli spostamenti senza contarli): non cambia altezza in nessun modo, né spostandola né
 * spostando un'altra testa che la farebbe scivolare. 'next' vale per la mossa subito dopo (dell'avversario); 'mine' per il turno dopo di
 * chi l'ha spostata; 'both' per un giro intero (nessuno dei due). Vale solo per l'altezza: girarla con il suo gruppo si può sempre.
 *
 * Le partite infinite sono possibili (lo spostamento può far tornare il totem com'era): dopo `MAX_PLY` mosse la Luna è patta.
 */
import { mod6 } from '../domain/model/orientation';

export type ShiftDir = 'none' | 'up' | 'down' | 'any';
export type MagicStack = 'one' | 'reply';
export type ShiftRest = 'none' | 'next' | 'mine' | 'both';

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
  /** Magie contemporanee: 'one' una alla volta (app), 'reply' anche mentre ne agiscono altre. */
  magicStack?: MagicStack;
  /** Scatti massimi per lasciare il Fuoco in apertura (assente = 5). */
  openMax?: number;
  /** Scatti massimi di una rotazione (assente = 5). */
  maxSteps?: number;
  /** Il gruppo gira solo fino al primo allineamento, esattamente. */
  turnExact?: boolean;
  /** Si gira anche in senso antiorario. */
  bothWays?: boolean;
  /** Il Fuoco per ultimo: la base non si allinea al Fuoco finché il resto non è allineato (se non c'è altra mossa, sì). */
  fireLast?: boolean;
  /** Chi completa il totem perde. */
  misere?: boolean;
  /** Quali Magie: entrambe (assente), solo Sonno, solo Rabbia. */
  magicTypes?: 'both' | 'sleep' | 'rage';
  /** La testa si sposta solo dove si allinea (sotto, sopra o con il Fuoco). */
  shiftAlign?: boolean;
  /** Chi si sposta: tutte le teste (assente) o solo gli uccelli (aquila e gufo), che non finiscono mai uno al posto dell'altro. */
  shiftWho?: 'all' | 'birds';
  /** La testa appena spostata non cambia altezza (né direttamente né facendola scivolare): nessun freno (assente), nella mossa dell'avversario subito dopo, nel turno dopo di chi l'ha spostata, per un giro intero. */
  shiftRest?: ShiftRest;
  /** Si vola anche mentre una testa dorme (Sonno): la testa che dorme non vola; 'slide' scivola con le altre, 'still' non cambia altezza (come una testa ferma). Assente = niente voli mentre qualcuno dorme. */
  shiftAsleep?: 'slide' | 'still';
  /** Gufo e puma si scambiano il posto di partenza: il gufo parte terzo dall'alto, lontano dall'aquila (prova dell'08/12/2026). */
  owlLow?: boolean;
  /**
   * Uccelli in fila (prova dell'08/12/2026): il gufo vola in su o in giù ma resta sempre sotto l'aquila; l'aquila vola solo in giù e resta
   * sempre sopra il gufo. Con il gufo che risale la Luna può girare in tondo (patte).
   */
  birdOrder?: boolean;
  /**
   * Volo del gufo diverso da quello dell'aquila (prova dell'08/12/2026; l'aquila resta com'è): 'short' il gufo vola di un posto solo;
   * 'align' il gufo si posa solo dove si allinea (con la testa sotto, con quella sopra o, in fondo, con il Fuoco); 'up' il gufo vola solo in
   * su (l'aquila resta solo in giù).
   */
  owlFly?: 'short' | 'align' | 'up';
  /**
   * Balzo (nel gioco ufficiale dal 12/12/2026, come `SleepState.balzo`): dopo l'apertura un animale di terra non allineato e sveglio si scambia
   * con la testa subito sopra o sotto (anche un uccello), una volta per Luna; poi resta bloccato e chi balza lo scavalca (anche più di uno).
   */
  balzo?: boolean;
  /** Chi chiude l'apertura (muove l'ultima testa ancora ferma) muove anche per primo nel gioco (prova del 12/12/2026). */
  closerStarts?: boolean;
  /** Regolamenti già pronti: non si cancellano (si possono duplicare). */
  builtin?: boolean;
}

export type LabMove =
  | { k: 'turn'; pos: number; steps: number }
  | { k: 'shift'; from: number; to: number }
  | { k: 'sleep'; pos: number }
  | { k: 'rage'; pos: number }
  | { k: 'balzo'; from: number; to: number };
export const isMagicMove = (m: LabMove): boolean => m.k === 'sleep' || m.k === 'rage';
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
  /** Balzo: animali (indici nell'ordine di partenza, maschera di bit) che hanno già balzato in questa Luna. */
  bz?: number;
  /** Con `shiftRest`: posizione della testa che ciascun giocatore ha spostato nella sua ultima mossa (−1 = la sua ultima mossa non era uno spostamento). */
  moved?: [number, number];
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
  const perm = o.map((_, i) => i);
  if (rules.owlLow && n >= 3) [perm[n - 3], perm[n - 2]] = [perm[n - 2], perm[n - 3]];
  return { o, perm, opening: rules.opening, cur: starter, ply: 0, winner: -1, draw: false, shifts: [0, 0], last: null, ...(mg > 0 ? { tok: [mg, mg] as [number, number], fx: 0, zz: 0, aa: 0 } : {}), ...(restOf(rules) !== 'none' ? { moved: [-1, -1] as [number, number] } : {}) };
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
export function movableGroups(o: readonly number[], walls = 0): { lo: number; hi: number; max: number; back: number }[] {
  const out: { lo: number; hi: number; max: number; back: number }[] = [];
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
        // in senso antiorario: fino al primo allineamento all'indietro
        const bBelow = lo === a && !fromBase ? 99 : mod6(v - (lo === 0 ? 0 : o[lo - 1]));
        const bAbove = hi < b - 1 ? mod6(v - o[hi + 1]) : 99;
        if (max > 0) out.push({ lo, hi, max, back: Math.min(bBelow, bAbove, 5) });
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

/** Scambio diretto delle teste in `a` e `b` (Balzo): ids[k] = posizione di prima della testa che finisce in k. */
export function swapIds(n: number, a: number, b: number): number[] {
  return Array.from({ length: n }, (_, k) => (k === a ? b : k === b ? a : k));
}

/** Lo spostamento `from` → `to` è permesso da queste regole (direzione, testa non allineata, allineamenti da non rompere)? */
export function shiftAllowed(rules: Pick<LabRules, 'shift' | 'shiftBreaks' | 'shiftAlign'>, o: readonly number[], from: number, to: number): boolean {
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
  // per incastrarsi: dove arriva si allinea con qualcosa
  if (rules.shiftAlign && !((to === 0 ? o2[0] === 0 : o2[to - 1] === o2[to]) || (to < n - 1 && o2[to + 1] === o2[to]))) return false;
  return true;
}

/** Il collegamento l (tra la testa l−1 e la testa l; 0 = con il Fuoco) è chiuso? */
const linkClosed = (o: readonly number[], l: number): boolean => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
/** Da `o` a `o2` si chiude un collegamento (sotto o sopra) di una delle teste arrabbiate (`aa`, maschera)? */
export function closesAngry(o: readonly number[], o2: readonly number[], aa: number): boolean {
  return bitsOf(aa).some((an) => [an, an + 1].some((l) => l < o.length && !linkClosed(o, l) && linkClosed(o2, l)));
}
/**
 * Dopo uno spostamento (`ids[k]` = posizione di prima della testa che finisce in k) la testa arrabbiata `an` (posizione di prima) si trova
 * allineata con una testa (o con il Fuoco) con cui prima non lo era? Come nell'app (`shiftClosesAngry` in sleep.ts).
 */
export function shiftClosesAngry(o: readonly number[], o2: readonly number[], ids: readonly number[], an: number): boolean {
  const b = ids.indexOf(an);
  const before = (l: number): boolean => (l === 0 ? ids[0] === 0 && o[0] === 0 : Math.abs(ids[l] - ids[l - 1]) === 1 && linkClosed(o, Math.max(ids[l], ids[l - 1])));
  return [b, b + 1].some((l) => l < o.length && linkClosed(o2, l) && !before(l));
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

/** In posizione i c'è un uccello (aquila o gufo: gli ultimi due animali dell'ordine di partenza)? */
export const isBird = (perm: readonly number[], i: number): boolean => perm[i] >= perm.length - 2;

/** Il freno sulla testa appena spostata (conta solo con «Sposta»). */
export const restOf = (rules: Pick<LabRules, 'shift' | 'shiftRest'>): ShiftRest => (rules.shift === 'none' ? 'none' : (rules.shiftRest ?? 'none'));
/** Teste (posizioni) che adesso non possono cambiare altezza per il freno `shiftRest`. */
export function restingOf(rules: Pick<LabRules, 'shift' | 'shiftRest'>, s: Pick<LabState, 'moved' | 'cur'>): number[] {
  const r = restOf(rules);
  if (r === 'none' || !s.moved) return [];
  const out: number[] = [];
  if (r !== 'mine' && s.moved[s.cur === 0 ? 1 : 0] >= 0) out.push(s.moved[s.cur === 0 ? 1 : 0]);
  if (r !== 'next' && s.moved[s.cur] >= 0) out.push(s.moved[s.cur]);
  return out;
}

export function canShiftNow(rules: LabRules, s: LabState): boolean {
  return rules.shift !== 'none' && !s.opening && !isOver(s) && (!!rules.shiftAsleep || wallsOf(s) === 0) && (rules.shiftLimit <= 0 || s.shifts[s.cur] < rules.shiftLimit);
}

/** Regole di volo per la testa in `i`: con `owlFly` il gufo ha le sue. */
function owlRules(rules: LabRules, perm: readonly number[], i: number, n: number): LabRules {
  if (!rules.owlFly || perm[i] !== n - 2) return rules;
  if (rules.owlFly === 'align') return { ...rules, shiftAlign: true };
  if (rules.owlFly === 'up') return { ...rules, shift: 'up' };
  return rules;
}

/** Mosse permesse. */
export function labMoves(rules: LabRules, s: LabState): LabMove[] {
  if (isOver(s)) return [];
  const out: LabMove[] = [];
  const n = s.o.length;
  if (s.opening) {
    const om = rules.openMax ?? OPEN_MAX;
    for (let p = 0; p < n; p++) for (let k = 1; k <= om - s.o[p]; k++) out.push({ k: 'turn', pos: p, steps: k });
    return out;
  }
  const eagleRule = rules.shift === 'none' ? 'free' : (rules.eagle ?? 'free');
  const eagleAt = eagleRule === 'free' ? -1 : s.perm.indexOf(n - 1);
  const birds = rules.shift !== 'none' && rules.shiftWho === 'birds';
  const walls = wallsOf(s);
  const an = s.aa ?? 0;
  const cap = rules.maxSteps ?? 5;
  // Fuoco per ultimo: le rotazioni che portano la base sul Fuoco senza completare il totem si tengono da parte
  const held: LabMove[] = [];
  const turn = (g: { lo: number; hi: number }, k: number) => {
    const o2 = s.o.map((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + k) : v));
    const all = o2.every((v) => v === 0);
    // aquila in cima per chiudere: niente rotazioni che allineano tutto con l'aquila altrove
    if (eagleRule === 'top' && eagleAt !== n - 1 && all) return;
    // Rabbia: nessun collegamento della testa arrabbiata si chiude
    if (an && closesAngry(s.o, o2, an)) return;
    if (rules.fireLast && g.lo === 0 && o2[0] === 0 && !all) held.push({ k: 'turn', pos: g.lo, steps: k });
    else out.push({ k: 'turn', pos: g.lo, steps: k });
  };
  for (const g of movableGroups(s.o, walls)) {
    const max = Math.min(g.max, cap);
    for (let k = 1; k <= max; k++) if (!rules.turnExact || k === max) turn(g, k);
    if (rules.bothWays) {
      const back = Math.min(g.back, cap);
      for (let k = 1; k <= back; k++) if (!rules.turnExact || k === back) turn(g, -k);
    }
  }
  if (canShiftNow(rules, s)) {
    const resting = restingOf(rules, s);
    // si vola mentre qualcuno dorme: chi dorme non vola e, con 'still', non scivola
    if (rules.shiftAsleep === 'still') for (let i = 0; i < n; i++) if (isWall(walls, i)) resting.push(i);
    for (let i = 0; i < n; i++) {
      if (eagleRule === 'fixed' && i === eagleAt) continue;
      if (isWall(walls, i)) continue;
      if (birds && !isBird(s.perm, i)) continue;
      const order = birds && rules.birdOrder ? { eagle: s.perm.indexOf(n - 1), owl: s.perm.indexOf(n - 2) } : null;
      for (let j = 0; j < n; j++) {
        // un uccello non finisce al posto dell'altro
        if (birds && j !== i && isBird(s.perm, j)) continue;
        // uccelli in fila: l'aquila scende restando sopra il gufo; il gufo sale o scende restando sotto l'aquila
        if (order) {
          if (i === order.eagle && !(j < i && j > order.owl)) continue;
          if (i === order.owl && !(j !== i && j < order.eagle)) continue;
          if (i === order.owl && !shiftAllowed({ ...rules, shift: 'any' }, s.o, i, j)) continue;
          else if (i !== order.owl && !shiftAllowed(rules, s.o, i, j)) continue;
          if (an) {
            const ids = shiftIds(n, i, j);
            const o2 = ids.map((k) => s.o[k]);
            if (bitsOf(an).some((a) => shiftClosesAngry(s.o, o2, ids, a))) continue;
          }
          if (resting.some((r) => r >= Math.min(i, j) && r <= Math.max(i, j))) continue;
          out.push({ k: 'shift', from: i, to: j });
          continue;
        }
        // una testa ferma non cambia altezza: né spostata, né fatta scivolare (le teste tra i e j scivolano di un posto)
        if (resting.some((r) => r >= Math.min(i, j) && r <= Math.max(i, j))) continue;
        if (!shiftAllowed(owlRules(rules, s.perm, i, n), s.o, i, j)) continue;
        if (birds && rules.owlFly === 'short' && s.perm[i] === n - 2 && Math.abs(j - i) !== 1) continue;
        if (an) {
          const ids = shiftIds(n, i, j);
          const o2 = ids.map((k) => s.o[k]);
          if (bitsOf(an).some((a) => shiftClosesAngry(s.o, o2, ids, a))) continue;
        }
        out.push({ k: 'shift', from: i, to: j });
      }
    }
  }
  if (rules.balzo) {
    // Balzo: un animale di terra sveglio, non allineato e non ancora balzato si scambia con la prima testa libera sopra o sotto
    const bz = s.bz ?? 0;
    const blocked = (j: number) => !isBird(s.perm, j) && ((bz >> s.perm[j]) & 1) === 1;
    for (let i = 0; i < n; i++) {
      if (isWall(walls, i) || isBird(s.perm, i) || blocked(i) || isAligned(s.o, i)) continue;
      for (const d of [-1, 1]) {
        let j = i + d;
        while (j >= 0 && j < n && blocked(j)) j += d;
        if (j < 0 || j >= n) continue;
        if (an) {
          const ids = swapIds(n, i, j);
          const o2 = ids.map((k) => s.o[k]);
          if (bitsOf(an).some((a) => shiftClosesAngry(s.o, o2, ids, a))) continue;
        }
        out.push({ k: 'balzo', from: i, to: j });
      }
    }
  }
  const t = magicNow(rules, s);
  if (t > 0) {
    const types = rules.magicTypes ?? 'both';
    if (types !== 'rage') for (let i = 0; i < n; i++) if (!hasFx(s, i)) out.push({ k: 'sleep', pos: i });
    if (types !== 'sleep') for (let i = 0; i < n; i++) if (!hasFx(s, i) && !detachAligns(s.o, i)) out.push({ k: 'rage', pos: i });
  }
  return out.length || !held.length ? out : held;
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
  let bz = s.bz;
  /** Con `closerStarts`: la mossa che chiude l'apertura non passa il turno. */
  let keep = false;
  // freno sulla testa appena spostata: chi muove ora dimentica la sua ultima (la rimette sotto se sposta)
  let moved: [number, number] | undefined = s.moved ? (me === 0 ? [-1, s.moved[1]] : [s.moved[0], -1]) : undefined;
  if (m.k === 'sleep' || m.k === 'rage') {
    // Magia: niente rotazione; agisce nella mossa dell'avversario (quella dell'avversario, se c'era, finisce adesso come nell'app: dura una mossa)
    o = [...s.o];
    zz = m.k === 'sleep' ? 1 << m.pos : 0;
    aa = m.k === 'rage' ? 1 << m.pos : 0;
    fx |= zz | aa;
    // la testa arrabbiata, se allineata, si stacca di uno scatto
    if (aa && isAligned(s.o, m.pos)) o[m.pos] = mod6(o[m.pos] + 1);
    const cost = 1;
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
    // la testa spostata dall'avversario nella sua ultima mossa scivola con le altre
    if (moved) {
      const theirs = moved[other] >= 0 ? ids.indexOf(moved[other]) : -1;
      moved = me === 0 ? [m.to, theirs] : [theirs, m.to];
    }
  } else if (m.k === 'balzo') {
    const ids = swapIds(s.o.length, m.from, m.to);
    o = ids.map((k) => s.o[k]);
    perm = ids.map((k) => s.perm[k]);
    bz = (s.bz ?? 0) | (1 << s.perm[m.from]);
    if (fx) fx = ids.reduce((acc, k, pos) => acc | (((fx >> k) & 1) << pos), 0);
  } else if (s.opening) {
    o = s.o.map((v, i) => (i === m.pos ? v + m.steps : v));
    if (o.every((v) => v > 0)) {
      opening = false;
      if (rules.closerStarts) keep = true;
    }
  } else {
    const g = groupOf(s.o, m.pos, walls);
    o = s.o.map((v, i) => (i >= g.lo && i <= g.hi ? mod6(v + m.steps) : v));
  }
  const done = !opening && allZero(o);
  // totem completo mentre una testa dormiva: la Luna è di chi l'ha addormentata (l'avversario di chi ha mosso)
  // chi completa il totem vince (a gioco rovescio perde); se una testa dormiva vale per chi l'ha addormentata
  const closerWins = !walls !== !!rules.misere;
  const winner: -1 | 0 | 1 = done ? (closerWins ? me : other) : -1;
  const ply = s.ply + 1;
  const mg = (rules.magic ?? 0) > 0;
  let next: LabState = { o, perm, opening, cur: done ? winner as 0 | 1 : keep ? me : other, ply, winner, draw: false, shifts, last: m, ...(sleeper >= 0 ? { sleeper } : {}), ...(mg ? { tok, fx, zz, aa } : {}), ...(moved ? { moved } : {}), ...(bz !== undefined ? { bz } : {}) };
  if (!done && ply >= MAX_PLY) next.draw = true;
  if (!isOver(next) && aa && labMoves(rules, next).length === 0) {
    // Rabbia: l'avversario non ha mosse che non chiudano un collegamento della testa arrabbiata, quindi perde
    next = { ...next, winner: me, cur: me, stuck: true };
  }
  // chi dovrebbe muovere non ha mosse: salta il turno (la testa che dorme si sveglia) e muove ancora chi ha appena mosso
  if (!isOver(next) && labMoves(rules, next).length === 0) {
    // chi salta il turno non ha spostato niente
    next = { ...next, cur: me, sleeper: -1, skipped: true, ...(mg ? { zz: 0, aa: 0 } : {}), ...(next.moved ? { moved: (other === 0 ? [-1, next.moved[1]] : [next.moved[0], -1]) as [number, number] } : {}) };
    // nemmeno chi ha mosso ha mosse: totem bloccato, patta
    if (labMoves(rules, next).length === 0) next = { ...next, draw: true, blocked: true };
  }
  return next;
}

// ───────────────────────────── Bot ─────────────────────────────

export const LAB_LEVELS = ['Casuale', 'Facile', 'Medio', 'Perfetto'] as const;

const pick = <T>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)];

/** Valore per chi muove con una ricerca a profondità limitata: 1 vince di sicuro, −1 perde di sicuro, 0 non si sa. */
function negamax(rules: LabRules, s: LabState, depth: number, memo: Map<string, number>, lim?: Limit): number {
  if (s.winner !== -1) return s.winner === s.cur ? 1 : -1;
  if (s.draw || depth === 0) return 0;
  if (lim && (++lim.nodes & 255) === 0 && performance.now() > lim.until) throw TIMEOUT;
  const who = rules.shift !== 'none' && (rules.shiftWho === 'birds' || (rules.eagle ?? 'free') !== 'free') ? s.perm.join('') : '';
  const key = `${who}${s.o.join('')}${s.opening ? 'a' : 'g'}${s.shifts[s.cur]}.${s.shifts[s.cur === 0 ? 1 : 0]}.${s.sleeper ?? -1}.${s.tok ? `${s.tok[s.cur]}.${s.tok[1 - s.cur]}.${s.fx}.${s.zz}.${s.aa}` : ''}.${s.moved ? `${s.moved[s.cur]}.${s.moved[1 - s.cur]}` : ''}.${s.bz ?? ''}.${depth}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  let best = -1;
  for (const m of labMoves(rules, s)) {
    const n = labApply(rules, s, m);
    const v = n.winner !== -1 ? (n.winner === s.cur ? 1 : -1) : n.cur === s.cur ? negamax(rules, n, depth - 1, memo, lim) : -negamax(rules, n, depth - 1, memo, lim);
    if (v > best) best = v;
    if (best === 1) break;
  }
  memo.set(key, best);
  return best;
}

/** Tempo massimo di una ricerca (`until`, come performance.now()) e nodi visitati. */
type Limit = { until: number; nodes: number };
const TIMEOUT = new Error('tempo scaduto');

/**
 * Bot a tempo (come lo Sciamano dell'app): ricerca sempre più profonda finché c'è tempo. Prende la vittoria più rapida che trova; se
 * tutte le mosse perdono alla profondità raggiunta, sceglie tra quelle che resistevano più a lungo; altrimenti una a caso tra quelle che
 * non perdono. Con `tieBreak` il giudizio del bot sceglie tra le mosse dallo stesso esito (anche tra più mosse vincenti).
 */
export function labSearchMove(rules: LabRules, s: LabState, budgetMs: number, rand: () => number, tieBreak?: (m: LabMove) => number): LabMove {
  const ms = labMoves(rules, s);
  if (ms.length === 0) throw new Error('Nessuna mossa');
  if (ms.length === 1) return ms[0];
  const lim: Limit = { until: performance.now() + budgetMs, nodes: 0 };
  const memo = new Map<string, number>();
  let best = ms;
  for (let depth = 1; depth <= MAX_PLY; depth++) {
    const vals: number[] = [];
    try {
      for (const m of ms) {
        const n = labApply(rules, s, m);
        vals.push(n.winner !== -1 ? (n.winner === s.cur ? 1 : -1) : n.cur === s.cur ? negamax(rules, n, depth - 1, memo, lim) : -negamax(rules, n, depth - 1, memo, lim));
      }
    } catch (e) {
      if (e === TIMEOUT) break;
      throw e;
    }
    const top = Math.max(...vals);
    if (top === 1) {
      const wins = ms.filter((_, i) => vals[i] === 1);
      if (!tieBreak || wins.length < 2) return pick(wins, rand);
      // più mosse vincenti: decide il giudizio del bot (per esempio, vincere senza spendere una Magia)
      const ws = wins.map(tieBreak);
      const whi = Math.max(...ws);
      return pick(wins.filter((_, i) => ws[i] === whi), rand);
    }
    if (top === -1) break;
    best = ms.filter((_, i) => vals[i] === 0);
    if (performance.now() > lim.until) break;
  }
  if (!tieBreak || best.length < 2) return pick(best, rand);
  // a parità di esito (nessuna vittoria né sconfitta trovata) decide il giudizio del bot
  const sc = best.map(tieBreak);
  const hi = Math.max(...sc);
  return pick(best.filter((_, i) => sc[i] === hi), rand);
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
