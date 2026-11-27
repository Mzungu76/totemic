/**
 * Advanced: un'azione unica per ogni animale, come l'Aquila. Ogni azione si può usare UNA volta in tutta la partita (condivisa: chi la usa la toglie all'altro)
 * e solo se la testa dell'animale non è allineata. Misura con il solutore esatto (le azioni sono tutte consumabili: la partita resta finita).
 *
 * Uso: npx tsx scripts/lab/animalLab.ts <altezza> [serie|serie|...]   (serie: classico, ognuno da solo, tutti)
 */
import { totemFor } from '../../src/domain/model/constants';
import { groupInfo, isFinished, isValidStart } from '../../src/domain/interlock/model';

const mod6 = (x: number) => ((x % 6) + 6) % 6;
const ANIMALS = ['bear', 'bison', 'wolf', 'puma', 'owl', 'eagle'] as const;
type A = (typeof ANIMALS)[number];
const NAME: Record<A, string> = { bear: 'Orso · Abbraccio', bison: 'Bisonte · Carica', wolf: 'Lupo · Branco', puma: 'Puma · Balzo', owl: 'Gufo · Veglia', eagle: 'Aquila · Volo' };

const glued = (o: readonly number[], i: number): boolean => (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i] === o[i + 1]);
const rot = (o: readonly number[], from: number, to: number, s: number): number[] => {
  const r = [...o];
  for (let j = from; j <= to; j++) r[j] = mod6(r[j] + s);
  return r;
};

interface Mv {
  o: number[];
  e: number;
  mask: number;
}

class Game {
  n: number;
  six: number;
  enabled: Set<A>;
  requireFree: boolean;
  memo: Uint16Array;
  others: string[];
  constructor(n: number, enabled: A[], requireFree = true) {
    this.n = n;
    this.six = 6 ** n;
    this.enabled = new Set(enabled);
    this.requireFree = requireFree;
    this.memo = new Uint16Array(this.six * 64 * 8);
    this.others = (totemFor(n) as readonly string[]).filter((a) => a !== 'eagle');
  }
  order(e: number): string[] {
    return [...this.others.slice(0, e), 'eagle', ...this.others.slice(e)];
  }
  code(o: readonly number[]): number {
    return o.reduce((c, x, i) => c + x * 6 ** i, 0);
  }
  moves(o: number[], e: number, mask: number): Mv[] {
    const n = this.n;
    const out: Mv[] = [];
    const order = this.order(e);
    const groups = new Map<number, ReturnType<typeof groupInfo>>();
    for (let p = 0; p < n; p++) {
      const g = groupInfo(o, p);
      groups.set(g.lo, g);
    }
    for (const g of groups.values()) {
      if (g.anchored) continue;
      for (let s = 1; s <= g.max; s++) out.push({ o: rot(o, g.lo, g.hi, s), e, mask });
    }
    for (const a of ANIMALS) {
      const bit = 1 << ANIMALS.indexOf(a);
      if (!this.enabled.has(a) || (mask & bit)) continue;
      const hp = order.indexOf(a);
      if (hp < 0 || (this.requireFree && glued(o, hp))) continue;
      const g = groupInfo(o, hp);
      const m2 = mask | bit;
      if (a === 'eagle') {
        for (let t = 0; t < n; t++) {
          if (t === e) continue;
          const o2 = o.filter((_, i) => i !== e);
          o2.splice(t, 0, o[e]);
          out.push({ o: o2, e: t, mask: m2 });
        }
      } else if (a === 'bear' && !g.anchored) {
        // Abbraccio: il gruppo si porta dietro il gruppo sopra o quello sotto
        if (g.hi < n - 1) {
          const h = groups.get(g.hi + 1)!;
          const lim = Math.min(g.below, h.above === Infinity ? 9 : h.above, 5);
          for (let s = 1; s <= lim; s++) out.push({ o: rot(o, g.lo, h.hi, s), e, mask: m2 });
        }
        if (g.lo > 0) {
          const h = [...groups.values()].find((x) => x.hi === g.lo - 1)!;
          if (!h.anchored) {
            const lim = Math.min(h.below, g.above === Infinity ? 9 : g.above, 5);
            for (let s = 1; s <= lim; s++) out.push({ o: rot(o, h.lo, g.hi, s), e, mask: m2 });
          }
        }
      } else if (a === 'bison' && !g.anchored) {
        // Carica: spinge il proprio gruppo e tutto ciò che sta sopra, fino al primo allineamento col blocco sotto
        for (let s = 1; s <= Math.min(g.below, 5); s++) out.push({ o: rot(o, g.lo, n - 1, s), e, mask: m2 });
      } else if (a === 'wolf' && !g.anchored) {
        // Branco: dopo una rotazione normale, un altro gruppo ruota di 1 scatto
        const seen = new Set<number>();
        for (const g1 of groups.values()) {
          if (g1.anchored) continue;
          for (let s = 1; s <= g1.max; s++) {
            const o1 = rot(o, g1.lo, g1.hi, s);
            for (let p = 0; p < n; p++) {
              if (p >= g1.lo && p <= g1.hi) continue;
              const g2 = groupInfo(o1, p);
              if (g2.anchored || g2.max < 1 || (g2.lo >= g1.lo && g2.lo <= g1.hi)) continue;
              const o2 = rot(o1, g2.lo, g2.hi, 1);
              const k = this.code(o2);
              if (!seen.has(k)) {
                seen.add(k);
                out.push({ o: o2, e, mask: m2 });
              }
            }
          }
        }
      } else if (a === 'puma' && !g.anchored && g.above !== Infinity) {
        // Balzo: salta il primo allineamento e si ferma al più al secondo
        for (let s = Math.min(g.above, g.below) + 1; s <= Math.max(g.above, g.below); s++) out.push({ o: rot(o, g.lo, g.hi, s), e, mask: m2 });
      } else if (a === 'owl') {
        // Veglia: passa il turno
        out.push({ o: [...o], e, mask: m2 });
      }
    }
    return out;
  }
  solve(o: number[], e: number, mask: number): { win: boolean; plies: number } {
    if (isFinished(o)) return { win: false, plies: 0 };
    const idx = this.code(o) + this.six * (mask + 64 * e);
    const hit = this.memo[idx];
    if (hit) return { win: ((hit - 1) & 1) === 1, plies: (hit - 1) >> 1 };
    let bestWin = Infinity;
    let worstLoss = 0;
    for (const mv of this.moves(o, e, mask)) {
      const r = this.solve(mv.o, mv.e, mv.mask);
      const win = isFinished(mv.o) || !r.win;
      if (win) bestWin = Math.min(bestWin, (isFinished(mv.o) ? 0 : r.plies) + 1);
      else worstLoss = Math.max(worstLoss, r.plies + 1);
    }
    const res = bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
    this.memo[idx] = res.plies * 2 + (res.win ? 1 : 0) + 1;
    return res;
  }
}

const n = Number(process.argv[2] ?? 5);
const sets: Record<string, A[]> = { classico: [] };
const present = (totemFor(n) as readonly string[]);
for (const a of ANIMALS) if (present.includes(a)) sets[NAME[a]] = [a];
const all = ANIMALS.filter((a) => present.includes(a));
sets['tutti insieme'] = [...all];
sets['tutti tranne il Gufo'] = all.filter((a) => a !== 'owl');
const names = (process.argv[3] ?? Object.keys(sets).join('|')).split('|');
const subsetMode = process.argv[3] === 'sottoinsiemi';

const starts: number[][] = [];
for (let c = 0; c < 6 ** n; c++) {
  const o = Array.from({ length: n }, (_, i) => Math.floor(c / 6 ** i) % 6);
  if (isValidStart(o)) starts.push(o);
}
if (subsetMode) {
  // tutte le coppie e le terne di animali: quanto cambiano gli esiti con 2 o 3 azioni in gioco (come se si sorteggiassero a inizio partita)
  const baseG = new Game(n, []);
  const baseR = starts.map((o) => baseG.solve(o, n - 1, 0).win);
  const combos = (arr: A[], k: number): A[][] => (k === 0 ? [[]] : arr.flatMap((x, i) => combos(arr.slice(i + 1), k - 1).map((r) => [x, ...r])));
  for (const k of [1, 2, 3]) {
    const rows: { fl: number; mv: number; ch: number; pl: number }[] = [];
    for (const sub of combos(all, k)) {
      const g = new Game(n, sub);
      let fl = 0, mv = 0, br = 0, pl = 0;
      starts.forEach((o, i) => {
        const r = g.solve(o, n - 1, 0);
        if (r.win !== baseR[i]) fl++;
        if (r.win) mv++;
        br += g.moves(o, n - 1, 0).length;
        pl += r.plies;
      });
      rows.push({ fl: (100 * fl) / starts.length, mv: (100 * mv) / starts.length, ch: br / starts.length, pl: pl / starts.length });
    }
    const avg = (f: (r: (typeof rows)[0]) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
    console.log(`${k} azioni in gioco (${rows.length} combinazioni): esiti cambiati ${Math.min(...rows.map((r) => r.fl)).toFixed(1)}–${Math.max(...rows.map((r) => r.fl)).toFixed(1)}% (media ${avg((r) => r.fl).toFixed(1)}%), chi muove vince ${avg((r) => r.mv).toFixed(1)}%, scelte alla partenza ${avg((r) => r.ch).toFixed(1)}, mezzi turni ${avg((r) => r.pl).toFixed(1)}`);
  }
  process.exit(0);
}
console.log(`| azione (altezza ${n}) | chi muove vince | esiti cambiati | mezzi turni | scelte per turno (partenza) |`);
console.log('|---|---|---|---|---|');
let baseRes: boolean[] = [];
for (const nm of names) {
  const t0 = Date.now();
  const g = new Game(n, sets[nm] ?? []);
  let win = 0, flips = 0, plies = 0, br = 0;
  const res: boolean[] = [];
  starts.forEach((o, i) => {
    const r = g.solve(o, n - 1, 0);
    res.push(r.win);
    if (r.win) win++;
    plies += r.plies;
    br += g.moves(o, n - 1, 0).length;
    if (nm !== 'classico' && r.win !== baseRes[i]) flips++;
  });
  if (nm === 'classico') baseRes = res;
  console.log(`| ${nm} | ${((100 * win) / starts.length).toFixed(1)}% | ${nm === 'classico' ? '–' : ((100 * flips) / starts.length).toFixed(1) + '%'} | ${(plies / starts.length).toFixed(1)} | ${(br / starts.length).toFixed(1)} |`);
  console.error(`  (${nm}: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
