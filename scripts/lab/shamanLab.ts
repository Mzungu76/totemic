/**
 * Laboratorio «Modalità Sciamano»: prova poteri candidati per le teste con un solutore esatto, SENZA toccare il gioco.
 * Il potere appartiene a un animale (quindi a un blocco: il totem ha l'ordine fisso orso, bisonte, lupo, puma, gufo, aquila dalla
 * base) e si può usare UNA volta per partita, da chiunque muova, al posto di una mossa normale.
 *
 * Uso: npx tsx scripts/lab/shamanLab.ts [altezza] [originali|riveduti|potere,potere,...]
 */
import { totemFor } from '../../src/domain/model/constants';
import { groupInfo, isFinished, isValidStart, legalMoves } from '../../src/domain/interlock/model';

type Power = 'bear' | 'bear1' | 'bearDown' | 'bearUnlock' | 'bisonUp' | 'bison' | 'bison1' | 'wolf' | 'puma' | 'puma5' | 'owl' | 'eagle' | 'wolf2' | 'bearDrag' | 'owlBack' | 'puma2' | 'bisonOut' | 'eagleFly' | 'bisonSkip' | 'bisonDouble' | 'bisonDoubleA' | 'owlDecline';
/** A quale animale appartiene ogni variante di potere. */
const OWNER: Record<Power, string> = { bear: 'bear', bear1: 'bear', bearDown: 'bear', bearUnlock: 'bear', bisonUp: 'bison', bison: 'bison', bison1: 'bison', wolf: 'wolf', puma: 'puma', puma5: 'puma', owl: 'owl', eagle: 'eagle', wolf2: 'wolf', bearDrag: 'bear', owlBack: 'owl', puma2: 'puma', bisonOut: 'bison', eagleFly: 'eagle', bisonSkip: 'bison', bisonDouble: 'bison', bisonDoubleA: 'bison', owlDecline: 'owl' };
/** Poteri passivi: cambiano le mosse normali, non si «usano». */
const PASSIVE = new Set<Power>(['wolf2', 'bisonSkip', 'owlDecline']);
const NUOVI4: Power[] = ['wolf2', 'eagleFly', 'bearDrag', 'owlDecline', 'puma2', 'bisonDouble'];
const NUOVI3: Power[] = ['wolf2', 'eagleFly', 'bearDrag', 'owlBack', 'puma2', 'bisonSkip'];
const NUOVI2: Power[] = ['wolf2', 'eagle', 'bearDrag', 'owlBack', 'puma2', 'bisonOut'];
const ORIGINAL: Power[] = ['bear', 'bison', 'wolf', 'puma', 'owl'];
const REVISED: Power[] = ['eagle', 'wolf', 'bear1', 'bison1', 'owl', 'puma5'];
const NUOVI: Power[] = ['eagle', 'wolf', 'bearDown', 'bisonUp', 'owl', 'puma5'];
/** Chi può usare un potere: libero · solo se la testa non è allineata · un solo potere per gruppo allineato (condiviso) · solo teste allineate, uno per gruppo. */
type Rule = 'free' | 'lose' | 'share' | 'aligned';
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

  ow = -1;
  sub?: Lab;
  eagleSubs = new Map<number, Lab>();
  rule: Rule;

  constructor(n: number, powers: Power[], order: readonly string[] = totemFor(n), rule: Rule = 'free') {
    this.n = n;
    this.rule = rule;
    this.order = order;
    this.powers = new Set(powers);
    this.pow6 = Array.from({ length: n + 1 }, (_, i) => 6 ** i);
    this.size = this.pow6[n] * (1 << (n + 2)); // maschera: n bit «potere usato» + 2 bit «allineamento rifiutato dal gufo»
    this.ow = this.powers.has('owlDecline') ? order.indexOf('owl') : -1;
    this.memo = new Uint16Array(this.size);
  }

  code(o: readonly number[]): number {
    let c = 0;
    for (let i = 0; i < this.n; i++) c += o[i] * this.pow6[i];
    return c;
  }

  /** Gruppi (blocchi allineati e legati). `fr`: legami del gufo lasciati liberi (bit0 = col blocco sotto, bit1 = col blocco sopra). */
  groups(o: readonly number[], fr: number): G[] {
    const key = this.code(o) * 4 + fr;
    let g = this.groupsCache.get(key);
    if (g) return g;
    g = [];
    const n = this.n;
    const linked = (i: number) => o[i] === o[i + 1] && !(this.ow >= 0 && ((i === this.ow - 1 && (fr & 1)) || (i === this.ow && (fr & 2))));
    let lo = 0;
    while (lo < n) {
      let hi = lo;
      while (hi < n - 1 && linked(hi)) hi++;
      const anchored = lo === 0 && o[0] === 0;
      const d = ((o[lo] - (lo === 0 ? 0 : o[lo - 1])) % 6 + 6) % 6;
      const below = anchored ? 0 : 6 - d;
      const up = hi < n - 1 ? ((o[hi + 1] - o[hi]) % 6 + 6) % 6 || 6 : Infinity;
      g.push({ lo, hi, below, above: up, anchored, max: anchored ? 0 : Math.min(below, up, 5) });
      lo = hi + 1;
    }
    this.groupsCache.set(key, g);
    return g;
  }

  /** Mosse da (o, mask): [nuovi orientamenti, nuova maschera, tipo]. */
  moves(o: readonly number[], mask: number): { o2: number[]; m2: number; power: boolean; lab: Lab; again?: boolean }[] {
    const out: { o2: number[]; m2: number; power: boolean; lab: Lab; again?: boolean }[] = [];
    const fr = (mask >> this.n) & 3;
    const gs = this.groups(o, fr);
    const rot = (from: number, to: number, s: number) => {
      const o2 = [...o];
      for (let j = from; j <= to; j++) o2[j] = mod6(o2[j] + s);
      return o2;
    };
    for (const g of gs) {
      if (g.anchored) continue;
      const wp = this.order.indexOf('wolf');
      const heavy = this.powers.has('wolf2') && wp >= g.lo && wp <= g.hi && g.hi === g.lo;
      for (let s = heavy ? 2 : 1; s <= g.max; s++) out.push({ o2: rot(g.lo, g.hi, s), m2: mask, power: false, lab: this });
    }
    for (let p = 0; p < this.n; p++) {
      if ((mask >> p) & 1) continue;
      const kind = [...this.powers].find((k) => OWNER[k] === this.order[p] && !PASSIVE.has(k));
      if (!kind) continue;
      const a = kind;
      const m2 = mask | (1 << p);
      const g = gs.find((x) => x.lo <= p && p <= x.hi)!;
      const isAligned = g.hi > g.lo || g.anchored;
      if (this.rule === 'lose' && isAligned) continue;
      if (this.rule === 'aligned' && !isAligned) continue;
      if (this.rule === 'share' || this.rule === 'aligned') {
        let taken = false;
        for (let q = g.lo; q <= g.hi; q++) if ((mask >> q) & 1) taken = true;
        if (taken) continue;
      }
      if (a === 'eagle' && p >= 1) {
        const o2 = [...o];
        [o2[p], o2[p - 1]] = [o2[p - 1], o2[p]];
        if (o2[p] !== o[p]) out.push({ o2, m2, power: true, lab: this });
      } else if (a === 'bison' && !g.anchored) {
        for (let s = g.max + 1; s <= 5; s++) out.push({ o2: rot(g.lo, g.hi, s), m2, power: true, lab: this });
      } else if (a === 'bison1' && !g.anchored) {
        if (g.max + 1 <= 5) out.push({ o2: rot(g.lo, g.hi, g.max + 1), m2, power: true, lab: this });
      } else if (a === 'puma' && !g.anchored) {
        const R = Math.min(6 - g.below, g.above === Infinity ? 9 : 6 - g.above);
        for (let r = 1; r <= R && r <= 5; r++) out.push({ o2: rot(g.lo, g.hi, 6 - r), m2, power: true, lab: this });
      } else if (a === 'puma5' && !g.anchored) {
        for (let r = 1; r <= 5; r++) out.push({ o2: rot(g.lo, g.hi, 6 - r), m2, power: true, lab: this });
      } else if (a === 'wolf' && !g.anchored && g.hi < this.n - 1) {
        const h = gs.find((x) => x.lo === g.hi + 1)!;
        const lim = Math.min(g.below, h.above === Infinity ? 9 : h.above);
        for (let s = 1; s <= lim && s <= 5; s++) out.push({ o2: rot(g.lo, h.hi, s), m2, power: true, lab: this });
      } else if (a === 'eagleFly') {
        // l'aquila si sposta dove vuole nel totem (anche in mezzo a blocchi allineati, spezzandoli) tenendo il proprio orientamento
        for (let e = 0; e < this.n; e++) {
          if (e === p) continue;
          const order2 = this.order.filter((_, i) => i !== p);
          order2.splice(e, 0, this.order[p]);
          let sub = this.eagleSubs.get(e);
          if (!sub) {
            sub = new Lab(this.n, [...this.powers], order2, this.rule);
            this.eagleSubs.set(e, sub);
          }
          let m3 = 1 << e;
          order2.forEach((name, k) => {
            const oi = this.order.indexOf(name);
            if (oi !== p && (mask >> oi) & 1) m3 |= 1 << k;
          });
          const o2 = o.filter((_, i) => i !== p);
          o2.splice(e, 0, o[p]);
          out.push({ o2, m2: m3, power: true, lab: sub, again: false });
        }
      } else if (a === 'bisonDouble' && !g.anchored) {
        // il bisonte muove due volte: ruota il suo gruppo e poi chi ha mosso gioca ancora (anche se si è appena allineato)
        for (let st = 1; st <= g.max; st++) out.push({ o2: rot(g.lo, g.hi, st), m2, power: true, lab: this, again: true });
      } else if (a === 'bisonDoubleA' && !g.anchored) {
        // come il doppio movimento, ma il bis scatta solo se la mossa allinea il gruppo del bisonte
        for (let st = 1; st <= g.max; st++) if (st === g.below || st === g.above) out.push({ o2: rot(g.lo, g.hi, st), m2, power: true, lab: this, again: true });
      } else if (a === 'puma2' && !g.anchored && g.above !== Infinity) {
        // il puma salta il primo allineamento e si ferma al più al secondo
        for (let st = Math.min(g.above, g.below) + 1; st <= Math.max(g.above, g.below); st++) out.push({ o2: rot(g.lo, g.hi, st), m2, power: true, lab: this });
      } else if (a === 'owlBack' && !g.anchored) {
        out.push({ o2: rot(g.lo, g.hi, 5), m2, power: true, lab: this });
      } else if (a === 'bisonOut') {
        const gb = p === 0 ? o[0] === 0 : o[p] === o[p - 1];
        const ga = p < this.n - 1 && o[p] === o[p + 1];
        if (!gb && !ga && this.n > 1) {
          this.sub ??= new Lab(this.n - 1, [...this.powers], this.order.filter((_, i) => i !== p), this.rule);
          const m3 = (mask & ((1 << p) - 1)) | ((mask >> (p + 1)) << p);
          out.push({ o2: o.filter((_, i) => i !== p), m2: m3, power: true, lab: this.sub });
        }
      } else if (a === 'bearDrag' && !g.anchored) {
        if (g.hi < this.n - 1) {
          const h = gs.find((x) => x.lo === g.hi + 1)!;
          const lim = Math.min(g.below, h.above === Infinity ? 9 : h.above);
          for (let st = 1; st <= lim && st <= 5; st++) out.push({ o2: rot(g.lo, h.hi, st), m2, power: true, lab: this });
        }
        if (g.lo > 0) {
          const h = gs.find((x) => x.hi === g.lo - 1)!;
          if (!h.anchored) {
            const lim = Math.min(h.below, g.above === Infinity ? 9 : g.above);
            for (let st = 1; st <= lim && st <= 5; st++) out.push({ o2: rot(h.lo, g.hi, st), m2, power: true, lab: this });
          }
        }
      } else if (a === 'owl') {
        out.push({ o2: [...o], m2, power: true, lab: this });
      } else if (a === 'bearUnlock' && g.anchored) {
        // l'orso scioglie il legame col Fuoco: il gruppo ancorato si può muovere (da 1 a 5 scatti, ma entro il limite verso l'alto)
        const lim = g.above === Infinity ? 5 : Math.min(5, g.above);
        for (let s = 1; s <= lim; s++) out.push({ o2: rot(g.lo, g.hi, s), m2, power: true, lab: this });
      } else if (a === 'bisonUp' && !g.anchored) {
        // il bisonte spinge tutta la pila sopra di sé: ruota il gruppo e tutti i blocchi sopra, entro il limite verso il basso
        for (let s = 1; s <= g.below && s <= 5; s++) out.push({ o2: rot(g.lo, this.n - 1, s), m2, power: true, lab: this });
      } else if (a === 'bearDown' && !g.anchored && g.lo > 0) {
        // l'orso trascina anche il gruppo sotto di sé
        const h = gs.find((x) => x.hi === g.lo - 1)!;
        if (!h.anchored) {
          const lim = Math.min(h.below, g.above === Infinity ? 9 : g.above);
          for (let s = 1; s <= lim && s <= 5; s++) out.push({ o2: rot(h.lo, g.hi, s), m2, power: true, lab: this });
        }
      } else if (a === 'bear' || a === 'bear1') {
        const glued = p === 0 ? o[0] === 0 : o[p] === o[p - 1];
        if (glued) for (let s = 1; s <= (a === 'bear1' ? 1 : 5); s++) out.push({ o2: rot(p, p, s), m2, power: true, lab: this });
      }
    }
    if (this.ow >= 0) {
      const w = this.ow;
      const nn = this.n;
      const usedBits = (1 << nn) - 1;
      const owlG = gs.find((x) => x.lo <= w && w <= x.hi)!;
      const owlFree = !((mask >> w) & 1) && !(this.rule === 'lose' && (owlG.hi > owlG.lo || owlG.anchored));
      const valid = (o2: readonly number[], f: number) => (f & 1 && w > 0 && o2[w] === o2[w - 1] ? 1 : 0) | (f & 2 && w < nn - 1 && o2[w] === o2[w + 1] ? 2 : 0);
      const extra: typeof out = [];
      for (const m of out) {
        if (m.lab !== this) continue;
        const keep = valid(m.o2, (m.m2 >> nn) & 3);
        if (owlFree && !((m.m2 >> w) & 1) && !isFinished(m.o2)) {
          const newB = w > 0 && m.o2[w] === m.o2[w - 1] && o[w] !== o[w - 1] ? 1 : 0;
          const newA = w < nn - 1 && m.o2[w] === m.o2[w + 1] && o[w] !== o[w + 1] ? 2 : 0;
          if (newB | newA) extra.push({ ...m, power: true, m2: (m.m2 & usedBits) | (1 << w) | ((keep | newB | newA) << nn) });
        }
        m.m2 = (m.m2 & usedBits) | (keep << nn);
      }
      out.push(...extra);
    }
    if (this.powers.has('bisonSkip')) {
      const before = this.bisonAligned(o);
      for (const m of out) m.again = !before && m.lab.bisonAligned(m.o2);
    }
    return out;
  }

  /** Il bisonte è allineato (con il blocco sotto o sopra)? */
  bisonAligned(o: readonly number[]): boolean {
    const b = this.order.indexOf('bison');
    if (b < 0) return false;
    const below = b === 0 ? o[0] === 0 : o[b] === o[b - 1];
    return below || (b < o.length - 1 && o[b] === o[b + 1]);
  }

  /** Valore di una mossa per chi la gioca: vince? e mezzi turni dopo la mossa. */
  value(m: { o2: number[]; m2: number; lab: Lab; again?: boolean }): { win: boolean; plies: number } {
    if (isFinished(m.o2)) return { win: true, plies: 0 };
    const r = m.lab.solve(m.o2, m.m2);
    return m.again ? { win: r.win, plies: r.plies } : { win: !r.win, plies: r.plies };
  }

  reach(): number {
    let c = 0;
    for (let i = 0; i < this.memo.length; i++) if (this.memo[i]) c++;
    for (const l of this.eagleSubs.values()) c += l.reach();
    return c + (this.sub ? this.sub.reach() : 0);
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
      const v = this.value(mv);
      if (v.win) bestWin = Math.min(bestWin, v.plies + 1);
      else worstLoss = Math.max(worstLoss, v.plies + 1);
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
      const wp = this.order.indexOf('wolf');
      if (this.powers.has('wolf2') && wp >= g.lo && wp <= g.hi && g.hi === g.lo) continue;
      for (let j = g.lo; j <= g.hi; j++) o2[j] = mod6(o2[j] + 1);
      const v = this.value({ o2, m2: 0, lab: this, again: this.powers.has('bisonSkip') && !this.bisonAligned(o) && this.bisonAligned(o2) });
      if (v.win) bestWin = Math.min(bestWin, v.plies + 1);
      else worstLoss = Math.max(worstLoss, v.plies + 1);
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

function evaluate(n: number, powers: Power[], base: Lab, rule: Rule) {
  const lab = new Lab(n, powers, totemFor(n), rule);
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
  let branchSum = 0;
  let mids = 0, rescue = 0, lost = 0, winCount = 0, optionPower = 0, requiredPower = 0, bestIsPower = 0;
  for (const o of allOrientations(n)) {
    if (isFinished(o)) continue;
    mids++;
    branchSum += lab.moves(o, 0).length;
    const r = lab.solve(o, 0);
    const b = base.solve(o, 0);
    if (!b.win) {
      lost++;
      if (r.win) rescue++;
    }
    if (!r.win) continue;
    winCount++;
    const winning = lab.moves(o, 0).filter((m) => lab.value(m).win);
    if (winning.some((m) => m.power)) optionPower++;
    if (winning.length && winning.every((m) => m.power)) requiredPower++;
    // la mossa più rapida è un potere?
    let best = Infinity;
    let bestPower = false;
    for (const m of winning) {
      const pl = lab.value(m).plies;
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
    branch: (branchSum / mids).toFixed(2),
    reach: lab.reach(),
    starts: starts.length,
    mids,
  };
}

const n = Number(process.argv[2] ?? 6);
const mode = process.argv[3] ?? 'originali';
const sets: Power[][] = mode === 'originali' ? [[], ...ORIGINAL.map((p) => [p]), ORIGINAL] : mode === 'riveduti' ? [[], ...REVISED.map((p) => [p]), REVISED] : mode === 'nuovi5' ? [['bisonDoubleA'], ['wolf2', 'eagleFly', 'bearDrag', 'owlDecline', 'puma2', 'bisonDoubleA']] : mode === 'nuovi4' ? [[], ...NUOVI4.map((x) => [x]), NUOVI4] : mode === 'nuovi3' ? [[], ...NUOVI3.map((x) => [x]), NUOVI3] : mode === 'nuovi2' ? [[], ...NUOVI2.map((x) => [x]), NUOVI2] : mode === 'orso' ? [['bearUnlock'], ['bear'], ['bearUnlock', 'bisonUp', 'eagle', 'wolf', 'owl', 'puma5']] : mode === 'nuovi' ? [['bearDown'], ['bisonUp'], ['eagle', 'wolf', 'owl', 'puma5'], NUOVI] : [mode.split(',') as Power[]];
const base = new Lab(n, []);
console.log(`| poteri (altezza ${n}) | chi inizia vince | esito cambiato | mosse medie | recupero | potere tra le vincenti | potere obbligato | potere più rapido | mosse per turno | posizioni raggiunte |`);
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const s of sets) {
  const t0 = Date.now();
  const r = evaluate(n, s, base, (process.argv[4] ?? 'free') as Rule);
  console.log(`| ${s.length ? s.join('+') : 'nessuno (classico)'} | ${r.firstPct}% | ${r.flipPct}% | ${r.avgMoves} | ${r.rescuePct}% | ${r.optionPct}% | ${r.requiredPct}% | ${r.fastestPct}% | ${r.branch} | ${r.reach} |`);
  console.error(`  (${s.join('+') || 'classico'}: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
