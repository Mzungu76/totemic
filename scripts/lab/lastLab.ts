/**
 * Ultima prova «Sciamano»: poteri per testa (alcuni sempre attivi, alcuni a scatto) con ordine degli animali variabile e altezza
 * variabile (il Bisonte può eliminare il blocco di base). Solutore esatto a memoria (le mosse sono tutte irreversibili: l'Aquila
 * solo in giù, il Gufo solo in su, i poteri a scatto una volta).
 *
 * Uso: npx tsx scripts/lab/lastLab.ts [altezza] [configurazione|...]
 */
import { totemFor } from '../../src/domain/model/constants';
import { groupInfo, isFinished, isValidStart } from '../../src/domain/interlock/model';

interface Cfg {
  eagle: boolean; // verticale in giù di 2, può spezzare allineamenti
  owl: boolean; // verticale in su di 1, non può spezzare allineamenti
  wolf: boolean; // se lo allinei ruotandolo, giochi ancora
  bison: boolean; // se lo allinei ruotandolo, elimini il blocco alla base
  bear: boolean; // trascina il gruppo adiacente (sempre)
  puma: boolean; // salta il primo allineamento (una volta, solo se non allineato)
}
const NONE: Cfg = { eagle: false, owl: false, wolf: false, bison: false, bear: false, puma: false };
const FULL: Cfg = { eagle: true, owl: true, wolf: true, bison: true, bear: true, puma: true };
const CONFIGS: Record<string, Cfg> = {
  classico: NONE,
  'solo aquila': { ...NONE, eagle: true },
  'solo gufo': { ...NONE, owl: true },
  'solo lupo': { ...NONE, wolf: true },
  'solo bisonte': { ...NONE, bison: true },
  'solo orso': { ...NONE, bear: true },
  'solo puma': { ...NONE, puma: true },
  tutti: FULL,
  'tutti senza aquila': { ...FULL, eagle: false },
  'tutti senza aquila e bisonte': { ...FULL, eagle: false, bison: false },
};
const mod6 = (x: number) => ((x % 6) + 6) % 6;

interface Mv {
  an: string[];
  o: number[];
  pu: boolean; // puma già usato
  again: boolean;
  kind: 'rot' | 'power';
  steps: number;
}
type Ent = Uint16Array;

class Game {
  cfg: Cfg;
  memo = new Map<string, Ent>();
  constructor(cfg: Cfg) {
    this.cfg = cfg;
  }
  code(o: readonly number[]) {
    let c = 0;
    for (let i = o.length - 1; i >= 0; i--) c = c * 6 + o[i];
    return c;
  }
  aligned(o: readonly number[], p: number) {
    return (p === 0 ? o[0] === 0 : o[p] === o[p - 1]) || (p < o.length - 1 && o[p] === o[p + 1]);
  }
  linked(o: readonly number[], i: number) {
    // legame i: tra il blocco i-1 e i (i = 0: tra il Fuoco e il blocco 0)
    return i === 0 ? o[0] === 0 : o[i] === o[i - 1];
  }

  moves(an: string[], o: number[], pu: boolean): Mv[] {
    const m = o.length;
    const out: Mv[] = [];
    const rot = (from: number, to: number, s: number) => {
      const r = [...o];
      for (let j = from; j <= to; j++) r[j] = mod6(r[j] + s);
      return r;
    };
    const gs = new Map<number, ReturnType<typeof groupInfo>>();
    for (let p = 0; p < m; p++) {
      const g = groupInfo(o, p);
      gs.set(g.lo, g);
    }
    const cfg = this.cfg;
    const wp = an.indexOf('wolf');
    const bp = an.indexOf('bison');
    for (const g of gs.values()) {
      if (g.anchored) continue;
      for (let s = 1; s <= g.max; s++) {
        const o2 = rot(g.lo, g.hi, s);
        let an2 = an;
        let o3 = o2;
        let again = false;
        const single = g.lo === g.hi;
        if (cfg.wolf && single && g.lo === wp && !this.aligned(o, wp) && this.aligned(o2, wp)) again = true;
        if (cfg.bison && single && g.lo === bp && !this.aligned(o, bp) && this.aligned(o2, bp)) {
          an2 = an.slice(1);
          o3 = o2.slice(1);
        }
        out.push({ an: an2, o: o3, pu, again, kind: 'rot', steps: s });
      }
    }
    for (const g of gs.values()) {
      const member = (name: string) => an.indexOf(name) >= g.lo && an.indexOf(name) <= g.hi && an.indexOf(name) >= 0;
      if (cfg.bear && member('bear') && !g.anchored) {
        if (g.hi < m - 1) {
          const h = gs.get(g.hi + 1)!;
          const lim = Math.min(g.below, h.above === Infinity ? 9 : h.above);
          for (let s = 1; s <= lim && s <= 5; s++) out.push({ an, o: rot(g.lo, h.hi, s), pu, again: false, kind: 'power', steps: s });
        }
        if (g.lo > 0) {
          const h = [...gs.values()].find((x) => x.hi === g.lo - 1)!;
          if (!h.anchored) {
            const lim = Math.min(h.below, g.above === Infinity ? 9 : g.above);
            for (let s = 1; s <= lim && s <= 5; s++) out.push({ an, o: rot(h.lo, g.hi, s), pu, again: false, kind: 'power', steps: s });
          }
        }
      }
      if (cfg.puma && !pu && member('puma') && !g.anchored && g.hi === g.lo && g.above !== Infinity) {
        for (let s = Math.min(g.above, g.below) + 1; s <= Math.max(g.above, g.below); s++) out.push({ an, o: rot(g.lo, g.hi, s), pu: true, again: false, kind: 'power', steps: s });
      }
    }
    if (cfg.eagle) {
      const p = an.indexOf('eagle');
      if (p >= 2) {
        const an2 = an.filter((_, i) => i !== p);
        an2.splice(p - 2, 0, 'eagle');
        const o2 = o.filter((_, i) => i !== p);
        o2.splice(p - 2, 0, o[p]);
        out.push({ an: an2, o: o2, pu, again: false, kind: 'power', steps: 0 });
      }
    }
    if (cfg.owl) {
      const p = an.indexOf('owl');
      if (p >= 0 && p < m - 1 && !this.linked(o, p) && !this.linked(o, p + 1) && !(p + 2 < m && this.linked(o, p + 2))) {
        const an2 = [...an];
        const o2 = [...o];
        [an2[p], an2[p + 1]] = [an2[p + 1], an2[p]];
        [o2[p], o2[p + 1]] = [o2[p + 1], o2[p]];
        out.push({ an: an2, o: o2, pu, again: false, kind: 'power', steps: 0 });
      }
    }
    return out;
  }

  solve(an: string[], o: number[], pu: boolean): { win: boolean; plies: number } {
    if (o.length === 0 || isFinished(o)) return { win: false, plies: 0 };
    const key = an.join('') + (pu ? '1' : '0');
    let ent = this.memo.get(key);
    if (!ent) {
      ent = new Uint16Array(6 ** o.length);
      this.memo.set(key, ent);
    }
    const c = this.code(o);
    const hit = ent[c];
    if (hit) return { win: ((hit - 1) & 1) === 1, plies: (hit - 1) >> 1 };
    let bestWin = Infinity;
    let worstLoss = 0;
    for (const mv of this.moves(an, o, pu)) {
      const v = this.value(mv);
      if (v.win) bestWin = Math.min(bestWin, v.plies + 1);
      else worstLoss = Math.max(worstLoss, v.plies + 1);
    }
    const res = bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
    ent[c] = res.plies * 2 + (res.win ? 1 : 0) + 1;
    return res;
  }

  value(mv: Mv): { win: boolean; plies: number } {
    if (mv.o.length === 0 || isFinished(mv.o)) return { win: true, plies: 0 };
    const r = this.solve(mv.an, mv.o, mv.pu);
    return mv.again ? { win: r.win, plies: r.plies } : { win: !r.win, plies: r.plies };
  }

  /** Chi inizia, con la prima mossa di un solo scatto (rotazione normale), vince? */
  first(an: string[], o: number[]): { win: boolean; plies: number } {
    let bestWin = Infinity;
    let worstLoss = 0;
    for (const mv of this.moves(an, o, false).filter((x) => x.kind === 'rot' && x.steps === 1)) {
      const v = this.value(mv);
      if (v.win) bestWin = Math.min(bestWin, v.plies + 1);
      else worstLoss = Math.max(worstLoss, v.plies + 1);
    }
    return bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
  }

  reach() {
    let c = 0;
    for (const e of this.memo.values()) for (let i = 0; i < e.length; i++) if (e[i]) c++;
    return c;
  }
}

function allStarts(n: number): number[][] {
  const out: number[][] = [];
  const rec = (a: number[]) => {
    if (a.length === n) {
      if (isValidStart(a)) out.push(a);
      return;
    }
    for (let x = 0; x < 6; x++) rec([...a, x]);
  };
  rec([]);
  return out;
}

const n = Number(process.argv[2] ?? 6);
const names = (process.argv[3] ?? Object.keys(CONFIGS).join('|')).split('|');
const an0 = [...totemFor(n)] as string[];
const starts = allStarts(n);
const classic = new Game(NONE);
const base = starts.map((o) => classic.first(an0, o).win);
console.log(`| configurazione (altezza ${n}) | chi inizia vince | esiti cambiati | mosse medie | mosse per turno | stati raggiunti |`);
console.log('|---|---|---|---|---|---|');
for (const nm of names) {
  const t0 = Date.now();
  const g = new Game(CONFIGS[nm]);
  let first = 0, flips = 0, plySum = 0;
  starts.forEach((o, i) => {
    const r = g.first(an0, o);
    if (r.win) first++;
    if (r.win !== base[i]) flips++;
    plySum += r.plies;
  });
  let br = 0, brN = 0;
  const all: number[][] = [];
  const rec = (a: number[]) => {
    if (a.length === n) return void all.push(a);
    for (let x = 0; x < 6; x++) rec([...a, x]);
  };
  rec([]);
  for (const o of all) {
    if (isFinished(o)) continue;
    br += g.moves(an0, o, false).length;
    brN++;
  }
  console.log(`| ${nm} | ${((100 * first) / starts.length).toFixed(1)}% | ${((100 * flips) / starts.length).toFixed(1)}% | ${(plySum / starts.length / 2).toFixed(1)} | ${(br / brN).toFixed(2)} | ${g.reach()} |`);
  console.error(`  (${nm}: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
