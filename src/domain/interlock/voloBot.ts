/**
 * Bot della modalità «Volo». L'apertura è quella di sempre, quindi la gioca il bot dell'app (`botSleepMove`). Dopo l'apertura usa il
 * motore del laboratorio, dove la stessa versione («Ufficiale + uccelli in giù») è stata misurata e dove i bot sanno già volare: lo stato
 * dell'app si traduce in quello del laboratorio e la mossa scelta torna indietro. Le mosse sono le stesse nei due motori (verificato nei test).
 */
import { labApply, labBotMove, labMoves, labSearchMove, labStart, type LabMove, type LabRules, type LabState } from '../../lab/engine';
import { codeOf, indexOf, solve, type Solution } from '../../lab/solver';
import type { IMove, IState } from './model';
import { botSleepMove, inOpening } from './sleep';
import { exactMove } from './voloExact';
import { exactOpeningMove, openingCtx, voloOpeningMove, type OpeningCtx } from './voloOpening';

/** «Ufficiale + uccelli in giù · si vola nel Sonno» del laboratorio: Magie una alla volta, solo gli uccelli scendono, senza limiti, anche nel Sonno. */
export const VOLO_RULES: LabRules = { id: 'volo', name: 'Volo', kind: 'lab', opening: true, shift: 'down', shiftWho: 'birds', shiftBreaks: true, shiftLimit: 0, magic: 3, magicStack: 'one', shiftAsleep: 'slide' };

const maskOf = (ps: readonly number[]): number => ps.reduce((m, p) => (p >= 0 ? m | (1 << p) : m), 0);

/** Lo stato dell'app (fuori dall'apertura) come stato del laboratorio. */
export function toLab(s: IState): LabState {
  const sl = s.sleep!;
  return {
    o: [...s.o],
    perm: sl.perm ? [...sl.perm] : s.o.map((_, i) => i),
    opening: inOpening(s),
    cur: s.current,
    ply: 0,
    winner: -1,
    draw: false,
    shifts: [0, 0],
    last: null,
    tok: sl.tok ? [sl.tok[0], sl.tok[1]] : [0, 0],
    fx: maskOf(sl.slept),
    zz: maskOf([sl.sleeper]),
    aa: maskOf([sl.angry ?? -1]),
  };
}

export function fromLab(m: LabMove): IMove {
  if (m.k === 'turn') return { pos: m.pos, steps: m.steps };
  if (m.k === 'sleep') return { pos: m.pos, steps: 0 };
  if (m.k === 'rage') return { pos: m.pos, steps: -1 };
  return { pos: m.from, steps: -4, to: m.to };
}

/**
 * Livelli (0 Facile … 3 Maestro), come nell'app: con probabilità `smart` il bot ragiona (ricerca a tempo per `ms`, con l'orologio al più
 * una parte del tempo che gli resta, e a parità di esito il giudizio di `judge`); altrimenti gioca d'istinto (prende la vittoria, non la
 * regala subito e non spende Magie). Misure dell'08/12/2026 (5 teste, Tre Lune, posti alternati): Fiume batte Lepre 31 su 40, Falco batte
 * Fiume 14 su 16, Luna Grigia batte Falco 13 su 20; il Falco nuovo batte quello di prima 38 su 40. Col giudizio del gioco
 * base (`baseJudge`): Fiume batte Lepre 17 su 20, Falco batte Fiume 15 su 16, Luna Grigia batte Falco 14 su 20. Contro un avversario fisso
 * (ricerca di 1,5 s, sempre ragionata) Falco vince 5 incontri su 16, quello fino al 07/12 1 su 16 (`scripts/lab/falcoCheck.ts`).
 */
export const VOLO_LEVELS = [
  { smart: 0.3, ms: 150, instinct: 1 },
  { smart: 0.65, ms: 600, instinct: 1 },
  { smart: 0.96, ms: 2500, instinct: 2 },
  { smart: 0.99, ms: 6000, instinct: 2 },
] as const;
/**
 * Quanto costa spendere una Magia o un volo quando non cambia l'esito trovato: valgono di più tenuti per dopo. Le Magie sono 3 per tutto
 * l'incontro: con costo 3 una Magia toglieva quasi sempre più risposte sicure di quanto costasse e i bot le spendevano nella prima Luna
 * (misure dell'08/12/2026 in `docs/laboratorio.md`, «I bot sprecano le Magie»).
 */
export const MAGIC_COST = 8;
const FLY_COST = 1;
const isMagic = (m: LabMove): boolean => m.k === 'sleep' || m.k === 'rage';

/**
 * Giudizio di una mossa quando la ricerca non trova né vittorie né sconfitte: meno risposte «sicure» lasciate all'avversario (quelle dopo
 * cui non si vince subito) è meglio, come nel Nim. Magie e voli si tengono per quando servono.
 */
export function judge(s: LabState): (m: LabMove) => number {
  const me = s.cur;
  const winsNow = (t: LabState) => labMoves(VOLO_RULES, t).some((x) => labApply(VOLO_RULES, t, x).winner === me);
  return (m) => {
    const n = labApply(VOLO_RULES, s, m);
    if (n.winner !== -1) return n.winner === me ? 1000 : -1000;
    let safe = 0;
    if (n.cur !== me)
      for (const r of labMoves(VOLO_RULES, n)) {
        const a = labApply(VOLO_RULES, n, r);
        if (a.winner !== -1) continue;
        if (a.cur !== me || !winsNow(a)) safe++;
      }
    return -safe - (isMagic(m) ? MAGIC_COST : 0) - (m.k === 'shift' ? FLY_COST : 0);
  };
}

/** Mosse del bot che restano da giocare, per dividere l'orologio: una partita intera a Tre Lune ne conta circa 30 a testa (5 teste). */
const CLOCK_MOVES = 15;

/**
 * Tempo di ragionamento di una mossa: quello del livello; con l'orologio (`clockMs` = tempo che resta al bot, 0 = senza orologio) al più
 * una parte del tempo rimasto, così il bot pensa meno quando ne ha poco.
 */
export function thinkMs(level: number, clockMs = 0): number {
  const base = VOLO_LEVELS[Math.max(0, Math.min(3, level))].ms;
  return clockMs > 0 ? Math.max(100, Math.min(base, Math.floor(clockMs / CLOCK_MOVES))) : base;
}

/** Il gioco base (senza Volo e senza Magie), risolto una volta per altezza: 4 teste 1 966 posizioni, 5 → 12 426, 6 → 77 685 (< 1 s). */
const BASE_RULES: LabRules = { ...VOLO_RULES, magic: 0, shift: 'none' };
const baseSol = new Map<number, Solution | null>();
function baseSolution(n: number): Solution | null {
  if (!baseSol.has(n)) baseSol.set(n, solve(BASE_RULES, n, labStart(BASE_RULES, n, 0), undefined, 2_000_000, 60_000_000));
  return baseSol.get(n)!;
}
/**
 * Chi vincerebbe da questa posizione se da qui nessuno usasse più Magie né voli (valore esatto del gioco base, per chi muove: 1, −1;
 * 0 se non si sa)? Le teste che dormono o sono arrabbiate contano come libere.
 */
export function baseValue(s: LabState): number {
  const sol = baseSolution(s.o.length);
  if (!sol || s.opening) return 0;
  const plain: LabState = { ...s, tok: undefined, fx: undefined, zz: undefined, aa: undefined, sleeper: -1 };
  const u = indexOf(sol, codeOf(plain, sol.lay));
  return u < 0 ? 0 : sol.value[u];
}
/**
 * Giudizio con il gioco base (dall'08/12/2026): prima la mossa dopo cui, senza più Magie né voli, l'avversario perderebbe; a parità, il
 * giudizio di `judge`. A 4 teste, in posizioni vinte, la ricerca tiene la vittoria nel 90% dei casi invece dell'84%.
 */
export function baseJudge(s: LabState): (m: LabMove) => number {
  const j = judge(s);
  return (m) => {
    const t = labApply(VOLO_RULES, s, m);
    if (t.winner !== -1) return t.winner === s.cur ? 1e6 : -1e6;
    const v = baseValue(t);
    return (t.cur === s.cur ? v : -v) * 100 + j(m);
  };
}

/**
 * Probabilità di giocare l'apertura col calcolo esatto (`voloOpening.ts`) invece che col bot di sempre, per livello. Il Maestro non sbaglia
 * mai l'apertura; il Difficile quasi mai.
 */
export const OPENING_BOOK = [0, 0.25, 0.9, 1] as const;
/** Solo per il laboratorio: spegnere apertura e gioco esatti (il bot di prima dell'08/12 sera) e sapere com'è andato il calcolo esatto. */
const voloLab = { book: true, exact: true };
export const setVoloLab = (o: Partial<typeof voloLab>): void => {
  Object.assign(voloLab, o);
};
let lastExactResult: 'win' | 'lost' | 'timeout' | 'none' = 'none';
/** Esito del calcolo esatto nell'ultima mossa del bot ('none' = non provato). */
export const lastExact = (): typeof lastExactResult => lastExactResult;
const bookTurn = (level: number, rand: () => number) => voloLab.book && rand() < OPENING_BOOK[Math.max(0, Math.min(3, level))];

/**
 * Probabilità di giocare dopo l'apertura col gioco esatto (`voloExact.ts`), per livello, se il calcolo finisce nel tempo della mossa
 * (altrimenti, o se la posizione è persa, il bot ragiona come prima).
 */
export const EXACT_PLAY = [0, 0, 0.85, 1] as const;

export function voloBotMove(state: IState, level: number, rand: () => number, clockMs = 0, withBase = true): IMove {
  const { ctx, meLeads } = openingCtx(state);
  // le tabelle della Tre Lune valgono con il Volo e 3 Magie a testa
  const standard = !!state.sleep?.volo && !(state.sleep.tok ?? [0]).some((k) => k > 3);
  if (inOpening(state)) {
    const m = (bookTurn(level, rand) ? voloOpeningMove(state, rand) : null) ?? botSleepMove(state, level, rand);
    if (standard && voloLab.exact && EXACT_PLAY[Math.max(0, Math.min(3, level))] > 0) ponderClosings(state, m, ctx.kind, meLeads, thinkMs(level, clockMs), rand);
    return m;
  }
  return fromLab(voloLabMove(toLab(state), level, rand, clockMs, withBase, standard ? { ctx: ctx.kind, lead: meLeads } : null));
}

/**
 * In apertura la mossa è subito pronta: il tempo del livello si usa per risolvere in anticipo i totem con cui l'avversario può chiudere
 * l'apertura subito dopo, così la prima mossa del gioco (quella in cui il calcolo esatto non finiva quasi mai a 6 teste) è già calcolata.
 */
function ponderClosings(state: IState, m: IMove, ctx: OpeningCtx['kind'], meLeads: boolean, ms: number, rand: () => number): void {
  const open = state.sleep!.open!.map((u, i) => (i === m.pos ? u + m.steps : u));
  if (open.every((u) => u > 0)) return; // la chiude il bot: muove l'avversario
  const zeros = open.flatMap((u, i) => (u === 0 ? [i] : []));
  if (zeros.length !== 1) return; // l'avversario non può ancora chiudere
  const me = state.current;
  const base = toLab(state);
  const deadline = Date.now() + ms;
  for (let k = 1; k <= 5 && Date.now() < deadline; k++) {
    const o = open.map((u, i) => (i === zeros[0] ? k : u));
    exactMove({ ...base, o, opening: false, cur: me }, ctx, meLeads, deadline - Date.now(), rand);
  }
}

/**
 * La scelta del bot sullo stato del laboratorio: la usano l'app e le misure. `match`: dove si gioca nella Tre Lune (null = regole diverse da
 * quelle delle tabelle: niente calcolo esatto).
 */
export function voloLabMove(s: LabState, level: number, rand: () => number, clockMs = 0, withBase = true, match: { ctx: OpeningCtx['kind']; lead: boolean } | null = { ctx: 'luna', lead: false }): LabMove {
  const L = Math.max(0, Math.min(3, level));
  const lv = VOLO_LEVELS[L];
  if (s.opening && s.tok && match && bookTurn(level, rand)) {
    const m = exactOpeningMove(s.o, s.tok[s.cur], s.tok[1 - s.cur], rand);
    if (m) return { k: 'turn', pos: m.pos, steps: m.steps };
  }
  const ms = thinkMs(level, clockMs);
  lastExactResult = 'none';
  if (!s.opening && match && voloLab.exact && rand() < EXACT_PLAY[L]) {
    const r = exactMove(s, match.ctx, match.lead, ms, rand);
    lastExactResult = !r ? 'timeout' : r.win ? 'win' : 'lost';
    if (r?.win) return r.move;
    // se il calcolo non finisce si ragiona come prima, con tutto il tempo del livello (la mossa dura al più il doppio)
  }
  if (rand() < lv.smart) return labSearchMove(VOLO_RULES, s, ms, rand, withBase ? baseJudge(s) : judge(s));
  return instinctMove(s, rand, lv.instinct);
}

/**
 * D'istinto: prende la vittoria e non la regala subito (`depth` 1: guarda la risposta; 2: tre mezze mosse); una Magia solo se vince subito
 * (altrimenti si tiene per dopo).
 */
function instinctMove(s: LabState, rand: () => number, depth: number): LabMove {
  const win = labMoves(VOLO_RULES, s).find((m) => labApply(VOLO_RULES, s, m).winner === s.cur);
  if (win) return win;
  if (!s.tok || s.tok[s.cur] === 0) return labBotMove(VOLO_RULES, s, depth, rand);
  const noMagic: LabState = { ...s, tok: s.cur === 0 ? [0, s.tok[1]] : [s.tok[0], 0] };
  return labBotMove(VOLO_RULES, labMoves(VOLO_RULES, noMagic).length ? noMagic : s, depth, rand);
}

/** Il bot di prima (per i confronti): profondità 2 e 3 per Facile e Medio, poi ricerca a tempo senza giudizio. */
export function voloBotMoveOld(state: IState, level: number, rand: () => number): IMove {
  if (inOpening(state)) return botSleepMove(state, level, rand);
  const s = toLab(state);
  return fromLab(level >= 2 ? labSearchMove(VOLO_RULES, s, [0, 0, 400, 1200][Math.min(3, level)], rand) : labBotMove(VOLO_RULES, s, level + 1, rand));
}
