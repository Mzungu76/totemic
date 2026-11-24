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
import { legalFromView, NUM, rotationGains, valueAt, type SAction, type SView } from './model';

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
  /** Peso del mascheramento (solo L4). */
  disguise: number;
  /** L5: quanto pesa il sospetto che gli altri hanno su di lui (punti sacrificati per restare ambiguo). */
  bluff: number;
  /** L5: probabilità che un avversario faccia una mossa «di depistaggio» (rende gli indizi meno affidabili). */
  decoyRate: number;
}

export const DEFAULT_BOT: BotParams = { beta: 0.6, accuseAt: 0.85, disguise: 0.5, bluff: 12, decoyRate: 0.2 };

/** Valore atteso (per mossa) di avere la propria testa in una posizione. */
const posValue = (v: Pick<SView, 'rules' | 'order'>, pos: number) => ((pos + 1) / v.order.length) * valueAt(v.rules.values, v.order.length, pos);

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

function makeIdentityBot(level: number, player: number, seed: number, params: BotParams = DEFAULT_BOT): SecretBot {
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
      return rot[rng.int(rot.length)];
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
    let bestA: SAction = acts[0];
    let bestS = -Infinity;
    const free = acts.filter((x) => x.kind !== 'accuse');
    const pNow = level >= 5 ? softmaxP(llMe)[v.myHead] : 0;
    for (const a of acts) {
      if (a.kind === 'accuse') continue;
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

// ───────────────────────────── Scommessa ─────────────────────────────

export interface BetParams {
  /** Probabilità richiesta di vittoria della testa scelta al primo round (scende linearmente fino a 0 all'ultimo round). */
  betP0: number;
  /** Quanto si evitano le teste su cui probabilmente ha già puntato qualcuno (rischio di accusa). */
  crowdPenalty: number;
  /** Probabilità (stimata) che una testa abbia un votante, oltre la quale si accusa. */
  accuseAt: number;
  /** Variazione casuale della soglia di puntata (i bot non puntano tutti insieme). */
  jitter: number;
  /** Peso delle mosse degli altri come indizio. */
  beta: number;
  /** L5: quota di mosse «di depistaggio» attese. */
  decoyRate: number;
  /** Quanto la testa scelta da chi punta (verosimilmente una che sembra vincere) è un indizio. */
  betSharp: number;
  /** Esponente con cui si pesa la scelta della testa su cui puntare (più alto = più prevedibile). */
  pickSharp: number;
  pickSharp5: number;
  /** L5: peso del sospetto che gli altri hanno su di me nella scelta delle mosse (punti sacrificati per restare ambiguo). */
  bluffBet: number;
  /** L5: probabilità attribuita alla mia testa oltre la quale rischio l'accusa (centro della curva di rischio). */
  riskAt: number;
  /** L5: quanto si fida degli indizi (puntata e mosse) degli altri, sapendo che si camuffano (1 = come L3). */
  trust5: number;
  /** L5: quanto si fida della testa che l'altro ha scelto al momento della puntata (le Volpi scelgono teste imprevedibili). */
  trustBet5: number;
  /** L5: soglia di accusa. */
  accuseAt5: number;
}

export const DEFAULT_BET: BetParams = { betP0: 0.55, crowdPenalty: 0.7, accuseAt: 0.75, jitter: 0.12, beta: 0.6, decoyRate: 0.2, betSharp: 2, pickSharp: 4, pickSharp5: 1.3, bluffBet: 8, riskAt: 0.55, trust5: 1, trustBet5: 0, accuseAt5: 0.8 };

/**
 * Bot per la scommessa. L1 casuale · L2 punta quando la sua testa preferita è abbastanza probabile e gioca per farla vincere ·
 * L3 in più deduce chi ha puntato su cosa (dalle mosse dopo la puntata) ed evita le teste affollate, accusa se molto sicuro ·
 * L5 come L3 ma tiene conto dei depistaggi.
 */
/** Probabilità di vittoria di ogni testa sul totem (stima: punti + guadagno atteso nel tempo che resta). */
const winProbOf = (v: SView): number[] => {
  const n = v.order.length;
  const aliveN = v.alive.filter(Boolean).length;
  const horizon = Math.max(0, v.rules.freeRounds - v.round) * aliveN;
  const score = v.order.map((h, k) => v.points[h] + horizon * ((k + 1) / n) * 0.2 * valueAt(v.rules.values, n, k));
  const T = 1.5 + 0.9 * Math.sqrt(horizon);
  const m = Math.max(...score);
  const e = score.map((x) => Math.exp((x - m) / T));
  const z = e.reduce((a, b) => a + b, 0);
  const out = new Array<number>(NUM).fill(0);
  v.order.forEach((h, k) => (out[h] = e[k] / z));
  return out;
};


function makeBetBot(level: number, player: number, seed: number, params: BetParams = DEFAULT_BET): SecretBot {
  const rng = createRng((seed ^ Math.imul(player + 11, 0x85ebca6b)) >>> 0);
  const ll: number[][] = Array.from({ length: 8 }, () => new Array<number>(NUM).fill(0));
  const myJitter = (rng.next() * 2 - 1) * params.jitter;
  const myBetRound = level === 1 ? rng.int(8) : -1;
  /** llMe[h]: quanto un osservatore (che ragiona come me) attribuirebbe a me la testa h, in base alle mie puntate e mosse. */
  const llMe = new Array<number>(NUM).fill(0);
  const softmaxOver = (v: SView, x: number[]): number[] => {
    const out = new Array<number>(NUM).fill(0);
    const m = Math.max(...v.order.map((h) => x[h]));
    let z = 0;
    for (const h of v.order) z += out[h] = Math.exp(x[h] - m);
    for (const h of v.order) out[h] /= z;
    return out;
  };
  /** Come cambierebbero le convinzioni di un osservatore vedendo me fare `a`. */
  const deltaFor = (v: SView, a: SAction, alts: SAction[]): number[] => {
    const d = new Array<number>(NUM).fill(0);
    const eps = params.decoyRate;
    for (const h of v.order) {
      let z = 0;
      for (const x of alts) z += Math.exp(params.beta * utility(v, x, h));
      const base = Math.exp(params.beta * utility(v, a, h)) / z;
      d[h] = Math.log((1 - eps) * base + eps / alts.length);
    }
    return d;
  };
  const riskOf = (e: number) => 1 / (1 + Math.exp(-(e - params.riskAt) / 0.08));

  const observe: SecretBot['observe'] = (pre, actor, action) => {
    if (level < 3 || pre.phase !== 'free' || actor === player) return;
    if (action.kind === 'bet') {
      // chi punta sceglie, di solito, una testa che sembra vincere: la scelta è un indizio (la testa resta segreta)
      const P = winProbOf(pre);
      const tr = level >= 5 ? params.trustBet5 : 1;
      for (const h of pre.order) ll[actor][h] += tr * params.betSharp * Math.log(Math.max(1e-3, P[h]));
      return;
    }
    if (!pre.hasBet[actor]) return;
    if (action.kind !== 'rotate' && action.kind !== 'swap') return;
    const alts = legalFromView({ ...pre, me: actor, myHead: -1 }).filter((x) => x.kind === 'rotate' || x.kind === 'swap');
    const eps = level >= 5 ? params.decoyRate : 0;
    for (const h of pre.order) {
      let z = 0;
      for (const x of alts) z += Math.exp(params.beta * utility(pre, x, h));
      const base = Math.exp(params.beta * utility(pre, action, h)) / z;
      ll[actor][h] += (level >= 5 ? params.trust5 : 1) * Math.log((1 - eps) * base + eps / alts.length);
    }
  };

  /** Probabilità che almeno un giocatore vivo (non io) abbia puntato su ogni testa. */
  const pHasBettor = (v: SView): number[] => {
    const out = new Array<number>(NUM).fill(0);
    const none = new Array<number>(NUM).fill(1);
    for (let p = 0; p < v.players; p++) {
      if (p === v.me || !v.alive[p] || !v.hasBet[p]) continue;
      let z = 0;
      const w = new Array<number>(NUM).fill(0);
      for (const h of v.order) {
        w[h] = Math.exp(ll[p][h]);
        z += w[h];
      }
      for (const h of v.order) none[h] *= 1 - w[h] / z;
    }
    for (const h of v.order) out[h] = 1 - none[h];
    return out;
  };

  const act: SecretBot['act'] = (v) => {
    const acts = legalFromView(v);
    if (acts.length === 1) return acts[0];
    if (v.phase === 'final') return nimMove(v, rng);
    const rot = acts.filter((x) => x.kind === 'rotate');
    const R = v.rules.freeRounds;

    // 1) puntata (gratis, all'inizio del turno)
    if (!v.hasBet[v.me]) {
      if (level === 1) {
        if (v.round >= myBetRound || v.round >= R - 1) return { kind: 'bet', head: v.order[rng.int(v.order.length)] };
      } else {
        const P = winProbOf(v);
        const crowd = level >= 3 ? pHasBettor(v) : new Array<number>(NUM).fill(0);
        // si sceglie a sorte tra le teste buone, pesando di più le migliori: più imprevedibile (la Volpe lo è di più)
        const k = level >= 5 ? params.pickSharp5 : params.pickSharp;
        // L5: un osservatore dedurrebbe da questa scelta che ho puntato su h con probabilità ~ P^sharp: se è troppo alta rischio l'accusa
        const Pk = v.order.map((h) => Math.pow(Math.max(1e-3, P[h]), params.betSharp));
        const Pz = Pk.reduce((x, y) => x + y, 0);
        const w = v.order.map((h, i) => Math.pow(Math.max(1e-6, P[h] * (1 - params.crowdPenalty * crowd[h]) * (level >= 5 ? 1 - riskOf(Pk[i] / Pz) : 1)), k));
        let r = rng.next() * w.reduce((x, y) => x + y, 0);
        let bestH = v.order[v.order.length - 1];
        for (let i = 0; i < v.order.length; i++) {
          r -= w[i];
          if (r <= 0) {
            bestH = v.order[i];
            break;
          }
        }
        const need = Math.max(0, params.betP0 * (1 - v.round / Math.max(1, R - 1)) + myJitter);
        if (Math.max(...v.order.map((h) => P[h])) >= need || v.round >= R - 1) {
          if (level >= 5) for (const h of v.order) llMe[h] += params.betSharp * Math.log(Math.max(1e-3, P[h]));
          return { kind: 'bet', head: bestH };
        }
      }
    }

    // 2) accusa se molto sicuro che qualcuno abbia puntato su una testa
    if (level >= 3 && v.round >= v.rules.accuseFrom) {
      const pb = pHasBettor(v);
      let best = -1;
      let bp = level >= 5 ? params.accuseAt5 : params.accuseAt;
      for (const h of v.order) if (h !== v.myHead && pb[h] >= bp) {
        bp = pb[h];
        best = h;
      }
      if (best >= 0) return { kind: 'accuseHead', head: best };
    }

    // 3) mossa
    if (level === 1 || v.myHead < 0) return rot[rng.int(rot.length)];
    let bestA: SAction = rot[0];
    let bestS = -Infinity;
    const alts = acts.filter((x) => x.kind === 'rotate' || x.kind === 'swap');
    const eNow = level >= 5 ? softmaxOver(v, llMe)[v.myHead] : 0;
    for (const a of acts) {
      if (a.kind !== 'rotate' && a.kind !== 'swap') continue;
      const gains = a.kind === 'rotate' ? rotationGains(v, a.pos, a.steps) : new Array<number>(NUM).fill(0);
      const mineG = a.kind === 'rotate' ? gains[v.myHead] : utility(v, a, v.myHead) * 3;
      const others = gains.reduce((x, y) => x + y, 0) - gains[v.myHead];
      let sc = mineG - 0.3 * others + rng.next() * 0.01;
      if (level >= 5) {
        const d = deltaFor(v, a, alts);
        const eNew = softmaxOver(v, llMe.map((x, h) => x + d[h]))[v.myHead];
        sc -= params.bluffBet * (riskOf(eNew) - riskOf(eNow)) * 3;
      }
      if (sc > bestS) {
        bestS = sc;
        bestA = a;
      }
    }
    if (level >= 5 && (bestA.kind === 'rotate' || bestA.kind === 'swap')) {
      const d = deltaFor(v, bestA, alts);
      d.forEach((x, h) => (llMe[h] += x));
    }
    return bestA;
  };
  return { level, observe, act };
}

/** Bot per la partita: sceglie da solo il comportamento (identità o scommessa) dalla vista che riceve. */
export function makeSecretBot(level: number, player: number, seed: number, params: BotParams = DEFAULT_BOT, betParams: BetParams = DEFAULT_BET): SecretBot {
  const identity = makeIdentityBot(level, player, seed, params);
  const bet = makeBetBot(level, player, seed, betParams);
  return {
    level,
    observe: (pre, actor, action) => (pre.rules.mode === 'bet' ? bet : identity).observe(pre, actor, action),
    act: (v) => (v.rules.mode === 'bet' ? bet : identity).act(v),
  };
}
