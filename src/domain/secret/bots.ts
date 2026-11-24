/**
 * Bot per la variante «identità segrete». Ogni bot vede SOLO ciò che può vedere un giocatore (SView).
 *  L1 casuale · L2 avido (massimizza i punti della propria testa) ·
 *  L3 deduce le identità dalle scelte degli altri e accusa quando è molto sicuro ·
 *  L4 come L3, ma evita le mosse che lo smascherano (mascheramento semplice) ·
 *  L5 BLUFFA: tiene il conto di quanto gli altri sospettano di lui (stesso ragionamento che usa per gli altri) e sceglie
 *     mosse che lo tengono ambiguo, anche rinunciando a punti; inoltre sa che gli altri possono fingere, quindi non si fida
 *     ciecamente degli indizi.
 *
 * Deduzione: si assume che chi gioca preferisca mosse che fanno segnare la propria testa (scelta «softmax»).
 * Dalle mosse osservate si ricava la probabilità di ogni assegnazione giocatore→testa (tutte diverse).
 */
import { createRng } from '../model/rng';
import type { Rng } from '../model/rng';
import { groupBounds, stepsToAlignment } from '../rules/kernel';
import { legalFromView, NUM, rotationGains, type SAction, type SView } from './model';

export interface SecretBot {
  level: number;
  /** Osserva un'azione altrui: `pre` è la vista di questo bot PRIMA dell'azione. */
  observe(pre: SView, actor: number, action: SAction): void;
  act(v: SView): SAction;
}

export interface BotParams {
  /** Rendimento atteso delle posizioni: (frequenza × valore). */
  beta: number;
  /** Soglia di sicurezza per accusare. */
  accuseAt: number;
  /** Vantaggio (punti) da cui si piazza il segnalino. */
  closeLead: number;
  /** Il segnalino non si piazza prima di questa frazione dei round (0..1): la fase libera deve durare. */
  closeAtFraction: number;
  /** Peso del mascheramento (solo L4). */
  disguise: number;
  /** L5: quanto pesa il sospetto che gli altri hanno su di lui (punti sacrificati per restare ambiguo). */
  bluff: number;
  /** L5: probabilità che un avversario faccia una mossa «di depistaggio» (rende gli indizi meno affidabili). */
  decoyRate: number;
}

export const DEFAULT_BOT: BotParams = { beta: 0.6, accuseAt: 0.85, closeLead: 4, closeAtFraction: 0.6, disguise: 0.5, bluff: 12, decoyRate: 0.2 };

/** Valore atteso (per mossa) di avere la propria testa in una posizione. */
const posValue = (v: Pick<SView, 'rules'>, pos: number) => ((pos + 1) / NUM) * v.rules.values[pos];

/** Utilità «per la testa h» di un'azione libera. */
function utility(v: SView, a: SAction, h: number): number {
  if (a.kind === 'rotate') return rotationGains(v, a.pos, a.steps)[h];
  if (a.kind === 'swap') {
    const i = v.order.indexOf(h);
    if (i === a.pos) return posValue(v, a.pos + 1) - posValue(v, a.pos);
    if (i === a.pos + 1) return posValue(v, a.pos) - posValue(v, a.pos + 1);
  }
  return 0;
}

function nimMove(v: SView, rng: Rng): SAction {
  const acts = legalFromView(v).filter((x) => x.kind === 'rotate') as Extract<SAction, { kind: 'rotate' }>[];
  // mucchi: un collegamento mancante per gruppo, altezza = scatti all'allineamento
  const groups = new Map<number, number>();
  for (const x of acts) groups.set(groupBounds(v.locked, x.pos)[0], stepsToAlignment(v.o, v.locked, x.pos));
  const heaps = [...groups.values()];
  const X = heaps.reduce((a, b) => a ^ b, 0);
  const finishing = heaps.length === 1 ? acts.find((x) => x.steps === heaps[0]) : undefined;
  if (finishing) return finishing;
  if (X !== 0) {
    for (const [lo, h] of groups) {
      const target = h ^ X;
      if (target < h) return { kind: 'rotate', pos: lo, steps: h - target };
    }
  }
  return acts[rng.int(acts.length)];
}

export function makeSecretBot(level: number, player: number, seed: number, params: BotParams = DEFAULT_BOT): SecretBot {
  const rng = createRng((seed ^ Math.imul(player + 1, 0x9e3779b1)) >>> 0);
  /** ll[giocatore][testa]: log-verosimiglianza che il giocatore abbia quella testa. */
  const ll: number[][] = Array.from({ length: 8 }, () => new Array<number>(NUM).fill(0));

  const observe: SecretBot['observe'] = (pre, actor, action) => {
    if (level < 3 || pre.phase !== 'free' || action.kind === 'accuse' || actor === player) return;
    const alts = legalFromView({ ...pre, me: actor, myHead: -1 }).filter((x) => x.kind !== 'accuse');
    for (let h = 0; h < NUM; h++) {
      if (h === pre.myHead) continue;
      let z = 0;
      for (const x of alts) z += Math.exp(params.beta * utility(pre, x, h));
      const base = Math.exp(params.beta * utility(pre, action, h)) / z;
      const eps = level >= 5 ? params.decoyRate : 0;
      ll[actor][h] += Math.log((1 - eps) * base + eps / alts.length);
    }
  };

  /** Probabilità congiunte → marginali p[giocatore][testa] sugli avversari vivi. */
  const posterior = (v: SView): number[][] | null => {
    const opp: number[] = [];
    for (let p = 0; p < v.players; p++) if (p !== v.me && v.alive[p]) opp.push(p);
    if (!opp.length) return null;
    const taken = new Set<number>([v.myHead, ...v.revealed.filter((h) => h >= 0)]);
    const marg = Array.from({ length: v.players }, () => new Array<number>(NUM).fill(0));
    let total = 0;
    const rec = (i: number, used: Set<number>, w: number, pick: number[]) => {
      if (i === opp.length) {
        total += w;
        opp.forEach((p, k) => (marg[p][pick[k]] += w));
        return;
      }
      for (let h = 0; h < NUM; h++) {
        if (taken.has(h) || used.has(h)) continue;
        used.add(h);
        pick.push(h);
        rec(i + 1, used, w * Math.exp(ll[opp[i]][h]), pick);
        pick.pop();
        used.delete(h);
      }
    };
    rec(0, new Set(), 1, []);
    if (!total) return null;
    for (const p of opp) for (let h = 0; h < NUM; h++) marg[p][h] /= total;
    return marg;
  };

  /** ll_me[h]: quanto un osservatore attribuirebbe a me la testa h, in base alle MIE mosse passate (L5). */
  const llMe = new Array<number>(NUM).fill(0);
  const deltaMe = (v: SView, a: SAction, alts: SAction[]): number[] => {
    const d = new Array<number>(NUM).fill(0);
    for (let h = 0; h < NUM; h++) {
      let z = 0;
      for (const x of alts) z += Math.exp(params.beta * utility(v, x, h));
      d[h] = params.beta * utility(v, a, h) - Math.log(z);
    }
    return d;
  };
  const softmaxP = (x: number[]) => {
    const m = Math.max(...x);
    const e = x.map((y) => Math.exp(y - m));
    const z = e.reduce((a, b) => a + b, 0);
    return e.map((y) => y / z);
  };

  const exposure = (v: SView, a: SAction): number => {
    // quanto l'azione fa pensare che la mia testa sia la mia: rapporto di verosimiglianza rispetto alle altre teste
    let others = 0;
    let n = 0;
    for (let h = 0; h < NUM; h++) if (h !== v.myHead) {
      others += utility(v, a, h);
      n++;
    }
    return Math.max(0, params.beta * (utility(v, a, v.myHead) - others / n));
  };

  const act: SecretBot['act'] = (v) => {
    const acts = legalFromView(v);
    if (acts.length === 1) return acts[0];
    if (level === 1) {
      const rot = acts.filter((x) => x.kind === 'rotate');
      if (v.phase === 'final') return rot[rng.int(rot.length)];
      return rng.next() < 0.04 ? ({ kind: 'close' } as SAction) : rot[rng.int(rot.length)];
    }
    if (v.phase === 'final') return nimMove(v, rng);
    if (acts.length === 1) return acts[0];

    // accusa se molto sicuro
    if (level >= 3) {
      const m = posterior(v);
      if (m) {
        let best: { p: number; t: number; h: number } | null = null;
        for (const x of acts) if (x.kind === 'accuse' && m[x.target][x.head] > (best?.p ?? 0)) best = { p: m[x.target][x.head], t: x.target, h: x.head };
        if (best && best.p >= params.accuseAt) return { kind: 'accuse', target: best.t, head: best.h };
      }
    }
    // segnalino se sono in vantaggio
    const mine = v.points[v.myHead];
    const rival = Math.max(...v.points.filter((_, h) => h !== v.myHead));
    if (mine - rival >= params.closeLead && v.round >= Math.ceil(v.rules.freeRounds * params.closeAtFraction)) return { kind: 'close' };

    let bestA: SAction = acts[0];
    let bestS = -Infinity;
    const free = acts.filter((x) => x.kind !== 'accuse' && x.kind !== 'close');
    const pNow = level >= 5 ? softmaxP(llMe)[v.myHead] : 0;
    for (const a of acts) {
      if (a.kind === 'accuse' || a.kind === 'close') continue;
      const gains = a.kind === 'rotate' ? rotationGains(v, a.pos, a.steps) : new Array<number>(NUM).fill(0);
      const mineG = a.kind === 'rotate' ? gains[v.myHead] : utility(v, a, v.myHead) * 3;
      const others = gains.reduce((x, y) => x + y, 0) - gains[v.myHead];
      let sc = mineG - 0.3 * others + rng.next() * 0.01;
      if (level === 4) sc -= params.disguise * exposure(v, a) * 3;
      if (level >= 5) {
        const d = deltaMe(v, a, free);
        const pNew = softmaxP(llMe.map((x, h) => x + d[h]))[v.myHead];
        // sospetto: costo crescente quando gli altri sono già molto sicuri
        sc -= params.bluff * Math.max(0, pNew * pNew - pNow * pNow);
      }
      if (sc > bestS) {
        bestS = sc;
        bestA = a;
      }
    }
    if (level >= 5) {
      const d = deltaMe(v, bestA, free);
      d.forEach((x, h) => (llMe[h] += x));
    }
    return bestA;
  };
  return { level, observe, act };
}
