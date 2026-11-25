/**
 * Laboratorio «Modalità Sciamano»: prova poteri candidati per le teste con un solutore esatto, SENZA toccare il gioco.
 * Il potere appartiene a un animale (quindi a un blocco: il totem ha l'ordine fisso orso, bisonte, lupo, puma, gufo, aquila dalla
 * base) e si può usare UNA volta per partita, da chiunque muova, al posto di una mossa normale.
 *
 * Uso: npx tsx scripts/lab/shamanLab.ts [altezza] [originali|riveduti|potere,potere,...]
 */
import { totemFor } from '../../src/domain/model/constants';
import { groupInfo, isFinished, isValidStart, legalMoves } from '../../src/domain/interlock/model';

type Power = 'bear' | 'bear1' | 'bearDown' | 'bearUnlock' | 'bisonUp' | 'bison' | 'bison1' | 'wolf' | 'puma' | 'puma5' | 'owl' | 'eagle';
/** A quale animale appartiene ogni variante di potere. */
const OWNER: Record<Power, string> = { bear: 'bear', bear1: 'bear', bearDown: 'bear', bearUnlock: 'bear', bisonUp: 'bison', bison: 'bison', bison1: 'bison', wolf: 'wolf', puma: 'puma', puma5: 'puma', owl: 'owl', eagle: 'eagle' };
const ORIGINAL: Power[] = ['bear', 'bison', 'wolf', 'puma', 'owl'];
const REVISED: Power[] = ['eagle', 'wolf', 'bear1', 'bison1', 'owl', 'puma5'];
const NUOVI: Power[] = ['eagle', 'wolf', 'bearDown', 'bisonUp', 'owl', 'puma5'];
const mod6 = (x: number) => ((x % 6) + 6) % 6;

interface G { lo: number; hi: number; below: number; above: number; anchored: boolean; max: number }

class Lab {
  n: number;
  order: readonly string[];
  powers: Set<Power>;
  size: number;
  memo: Uint16Array;
  groupsCache = new Map<number, G[]>();
  pow6: number[];

  constructor(n: number, powers: Power[]) {
    this.n = n;
    this.order = totemFor(n);
    this.powers = new Set(powers);
    this.pow6 = Array.from({ length: n + 1 }, (_, i) => 6 ** i);
    this.size = this.pow6[n] * (1 << n);
    this.memo = new Uint16Array(this.size);
  }

  code(o: readonly number[]): number {
    let c = 0;
    for (let i = 0; i < this.n; i++) c += o[i] * this.pow6[i];
    return c;
  }

  groups(o: readonly number[], code: number): G[] {
    let g = this.groupsCache.get(code);
    if (g) return g;
    g = [];
    const seen = new Set<number>();
    for (let p = 0; p < this.n; p++) {
      const gi = groupInfo(o, p);
      if (seen.has(gi.lo)) continue;
      seen.add(gi.lo);
      g.push({ lo: gi.lo, hi: gi.hi, below: gi.below, above: gi.above, anchored: gi.anchored, max: gi.max });
    }
    this.groupsCache.set(code, g);
    return g;
  }

  /** Mosse da (o, mask): [nuovi orientamenti, nuova maschera, tipo]. */
  moves(o: readonly number[], mask: number): { o2: number[]; m2: number; power: boolean }[] {
    const out: { o2: number[]; m2: number; power: boolean }[] = [];
    const gs = this.groups(o, this.code(o));
    const rot = (from: number, to: number, s: number) => {
      const o2 = [...o];
      for (let j = from; j <= to; j++) o2[j] = mod6(o2[j] + s);
      return o2;
    };
    for (const g of gs) {
      if (g.anchored) continue;
      for (let s = 1; s <= g.max; s++) out.push({ o2: rot(g.lo, g.hi, s), m2: mask, power: false });
    }
    for (let p = 0; p < this.n; p++) {
      if ((mask >> p) & 1) continue;
      const kind = [...this.powers].find((k) => OWNER[k] === this.order[p]);
      if (!kind) continue;
      const a = kind;
      const m2 = mask | (1 << p);
      const g = gs.find((x) => x.lo <= p && p <= x.hi)!;
      if (a === 'eagle' && p >= 1) {
        const o2 = [...o];
        [o2[p], o2[p - 1]] = [o2[p - 1], o2[p]];
        if (o2[p] !== o[p]) out.push({ o2, m2, power: true });
      } else if (a === 'bison' && !g.anchored) {
        for (let s = g.max + 1; s <= 5; s++) out.push({ o2: rot(g.lo, g.hi, s), m2, power: true });
      } else if (a === 'bison1' && !g.anchored) {
        if (g.max + 1 <= 5) out.push({ o2: rot(g.lo, g.hi, g.max + 1), m2, power: true });
      } else if (a === 'puma' && !g.anchored) {
        const R = Math.min(6 - g.below, g.above === Infinity ? 9 : 6 - g.above);
        for (let r = 1; r <= R && r <= 5; r++) out.push({ o2: rot(g.lo, g.hi, 6 - r), m2, power: true });
      } else if (a === 'puma5' && !g.anchored) {
        for (let r = 1; r <= 5; r++) out.push({ o2: rot(g.lo, g.hi, 6 - r), m2, power: true });
      } else if (a === 'wolf' && !g.anchored && g.hi < this.n - 1) {
        const h = gs.find((x) => x.lo === g.hi + 1)!;
        const lim = Math.min(g.below, h.above === Infinity ? 9 : h.above);
        for (let s = 1; s <= lim && s <= 5; s++) out.push({ o2: rot(g.lo, h.hi, s), m2, power: true });
      } else if (a === 'owl') {
        out.push({ o2: [...o], m2, power: true });
      } else if (a === 'bearUnlock' && g.anchored) {
        // l'orso scioglie il legame col Fuoco: il gruppo ancorato si può muovere (da 1 a 5 scatti, ma entro il limite verso l'alto)
        const lim = g.above === Infinity ? 5 : Math.min(5, g.above);
        for (let s = 1; s <= lim; s++) out.push({ o2: rot(g.lo, g.hi, s), m2, power: true });
      } else if (a === 'bisonUp' && !g.anchored) {
        // il bisonte spinge tutta la pila sopra di sé: ruota il gruppo e tutti i blocchi sopra, entro il limite verso il basso
        for (let s = 1; s <= g.below && s <= 5; s++) out.push({ o2: rot(g.lo, this.n - 1, s), m2, power: true });
      } else if (a === 'bearDown' && !g.anchored && g.lo > 0) {
        // l'orso trascina anche il gruppo sotto di sé
        const h = gs.find((x) => x.hi === g.lo - 1)!;
        if (!h.anchored) {
          const lim = Math.min(h.below, g.above === Infinity ? 9 : g.above);
          for (let s = 1; s <= lim && s <= 5; s++) out.push({ o2: rot(h.lo, g.hi, s), m2, power: true });
        }
      } else if (a === 'bear' || a === 'bear1') {
        const glued = p === 0 ? o[0] === 0 : o[p] === o[p - 1];
        if (glued) for (let s = 1; s <= (a === 'bear1' ? 1 : 5); s++) out.push({ o2: rot(p, p, s), m2, power: true });
      }
    }
    return out;
  }

  /** [chi muove vince?, mezzi turni], con gioco perfetto. */
  solve(o: readonly number[], mask: number): { win: boolean; plies: number } {
    if (isFinished(o)) return { win: false, plies: 0 };
    const idx = mask * this.pow6[this.n] + this.code(o);
    const hit = this.memo[idx];
    if (hit) return { win: ((hit - 1) & 1) === 1, plies: (hit - 1) >> 1 };
    let bestWin = Infinity;
    let worstLoss = 0;
    for (const mv of this.moves(o, mask)) {
      const r = this.solve(mv.o2, mv.m2);
      if (!r.win) bestWin = Math.min(bestWin, r.plies + 1);
      else worstLoss = Math.max(worstLoss, r.plies + 1);
    }
    const res = bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
    this.memo[idx] = res.plies * 2 + (res.win ? 1 : 0) + 1;
    return res;
  }

  /** Chi inizia, con la prima mossa di un solo scatto normale, vince? */
  firstWins(o: readonly number[]): { win: boolean; plies: number } {
    let bestWin = Infinity;
    let worstLoss = 0;
    for (const m of legalMoves(o).filter((x) => x.steps === 1)) {
      const o2 = [...o];
      const g = groupInfo(o, m.pos);
      for (let j = g.lo; j <= g.hi; j++) o2[j] = mod6(o2[j] + 1);
      if (isFinished(o2)) return { win: true, plies: 1 };
      const r = this.solve(o2, 0);
      if (!r.win) bestWin = Math.min(bestWin, r.plies + 1);
      else worstLoss = Math.max(worstLoss, r.plies + 1);
    }
    return bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
  }
}

function allOrientations(n: number): number[][] {
  const out: number[][] = [];
  const rec = (a: number[]) => {
    if (a.length === n) return void out.push(a);
    for (let x = 0; x < 6; x++) rec([...a, x]);
  };
  rec([]);
  return out;
}

function evaluate(n: number, powers: Power[], base: Lab) {
  const lab = new Lab(n, powers);
  const starts = allOrientations(n).filter(isValidStart);
  let first = 0, flips = 0, pliesSum = 0;
  for (const o of starts) {
    const r = lab.firstWins(o);
    const b = base.firstWins(o);
    if (r.win) first++;
    if (r.win !== b.win) flips++;
    pliesSum += r.plies;
  }
  // posizioni qualsiasi a totem nuovo (nessun potere usato), tocca a chi muove
  let mids = 0, rescue = 0, lost = 0, winCount = 0, optionPower = 0, requiredPower = 0, bestIsPower = 0;
  for (const o of allOrientations(n)) {
    if (isFinished(o)) continue;
    mids++;
    const r = lab.solve(o, 0);
    const b = base.solve(o, 0);
    if (!b.win) {
      lost++;
      if (r.win) rescue++;
    }
    if (!r.win) continue;
    winCount++;
    const winning = lab.moves(o, 0).filter((m) => {
      if (isFinished(m.o2)) return true;
      const x = lab.solve(m.o2, m.m2);
      return !x.win;
    });
    if (winning.some((m) => m.power)) optionPower++;
    if (winning.length && winning.every((m) => m.power)) requiredPower++;
    // la mossa più rapida è un potere?
    let best = Infinity;
    let bestPower = false;
    for (const m of winning) {
      const pl = isFinished(m.o2) ? 0 : lab.solve(m.o2, m.m2).plies;
      if (pl < best || (pl === best && m.power)) { best = pl; bestPower = m.power; }
    }
    if (bestPower) bestIsPower++;
  }
  const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) : '–');
  return {
    firstPct: pct(first, starts.length),
    flipPct: pct(flips, starts.length),
    avgMoves: (pliesSum / starts.length / 2).toFixed(1),
    rescuePct: pct(rescue, lost),
    optionPct: pct(optionPower, winCount),
    requiredPct: pct(requiredPower, winCount),
    fastestPct: pct(bestIsPower, winCount),
    starts: starts.length,
    mids,
  };
}

const n = Number(process.argv[2] ?? 6);
const mode = process.argv[3] ?? 'originali';
const sets: Power[][] = mode === 'originali' ? [[], ...ORIGINAL.map((p) => [p]), ORIGINAL] : mode === 'riveduti' ? [[], ...REVISED.map((p) => [p]), REVISED] : mode === 'orso' ? [['bearUnlock'], ['bear'], ['bearUnlock', 'bisonUp', 'eagle', 'wolf', 'owl', 'puma5']] : mode === 'nuovi' ? [['bearDown'], ['bisonUp'], ['eagle', 'wolf', 'owl', 'puma5'], NUOVI] : [mode.split(',') as Power[]];
const base = new Lab(n, []);
console.log(`| poteri (altezza ${n}) | chi inizia vince | esito cambiato | mosse medie | recupero | potere tra le vincenti | potere obbligato | potere più rapido |`);
console.log('|---|---|---|---|---|---|---|---|');
for (const s of sets) {
  const t0 = Date.now();
  const r = evaluate(n, s, base);
  console.log(`| ${s.length ? s.join('+') : 'nessuno (classico)'} | ${r.firstPct}% | ${r.flipPct}% | ${r.avgMoves} | ${r.rescuePct}% | ${r.optionPct}% | ${r.requiredPct}% | ${r.fastestPct}% |`);
  console.error(`  (${s.join('+') || 'classico'}: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
