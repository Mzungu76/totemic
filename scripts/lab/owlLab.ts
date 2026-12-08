/**
 * Gufo al posto del puma (08/12/2026): con il Volo ufficiale, il gufo parte terzo dall'alto (lontano dall'aquila) invece che sotto l'aquila.
 * Confronto con la disposizione di oggi: analisi esatta (4 teste) e incontri interi a Tre Lune tra bot forti (5 e 6 teste).
 * Uso: npx tsx scripts/lab/owlLab.ts exact [teste] [magie]   |   npx tsx scripts/lab/owlLab.ts match <teste> <incontri> [ms]
 */
import { isOver, labApply, labMoves, labSearchMove, labStart, type LabRules, type LabState } from '../../src/lab/engine';
import { codeOf, exactStats, indexOf, moveValue, solve, type Solution } from '../../src/lab/solver';
import { mulberry } from '../../src/lab/stats';
import { roundStarter } from '../../src/domain/interlock/sleep';
import { VOLO_RULES } from '../../src/domain/interlock/voloBot';

const mode = process.argv[2] ?? 'exact';
const N = Number(process.argv[3] ?? 4);
const VARIANTS: Record<string, { name: string; owlLow?: boolean; birdOrder?: boolean; owlFly?: LabRules['owlFly'] }> = {
  base: { name: 'Oggi (gufo sotto l’aquila)' },
  low: { name: 'Gufo al posto del puma', owlLow: true },
  order: { name: 'Uccelli in fila (gufo su e giù)', birdOrder: true },
  orderlow: { name: 'Uccelli in fila, gufo al posto del puma', birdOrder: true, owlLow: true },
  short: { name: 'Gufo vola corto (un posto)', owlFly: 'short' },
  align: { name: 'Gufo si posa solo incastrandosi', owlFly: 'align' },
  up: { name: 'Gufo sale, aquila scende (gufo al posto del puma)', owlFly: 'up', owlLow: true },
};
const chosen = (process.env.VARS ?? 'base,low').split(',');
const rulesOf = (v: string, magic = 3): LabRules => ({ ...VOLO_RULES, magic, owlLow: !!VARIANTS[v].owlLow, birdOrder: !!VARIANTS[v].birdOrder, owlFly: VARIANTS[v].owlFly, id: v, name: VARIANTS[v].name });

/**
 * Peso dei voli col gioco perfetto: nelle posizioni vinte (dopo l'apertura) quante mosse vincenti sono voli, e in quante posizioni si vince
 * SOLO volando (il volo è necessario).
 */
function flyStats(r: LabRules, sol: Solution, start: LabState) {
  const seen = new Set<number>([codeOf(start, sol.lay)]);
  const stack: LabState[] = [start];
  let won = 0, winMoves = 0, winFly = 0, onlyFly = 0, anyFly = 0;
  while (stack.length) {
    const s = stack.pop()!;
    const ms = labMoves(r, s);
    const nexts = ms.map((m) => labApply(r, s, m));
    if (!s.opening && sol.value[indexOf(sol, codeOf(s, sol.lay))] === 1) {
      won++;
      let w = 0, wf = 0;
      ms.forEach((m, k) => {
        if (moveValue(sol, s, nexts[k]).value !== 1) return;
        w++;
        if (m.k === 'shift') wf++;
      });
      winMoves += w;
      winFly += wf;
      if (wf > 0) anyFly++;
      if (wf > 0 && wf === w) onlyFly++;
    }
    for (const t of nexts) {
      if (isOver(t) || t.blocked) continue;
      const c = codeOf(t, sol.lay);
      if (!seen.has(c)) { seen.add(c); stack.push(t); }
    }
  }
  return { flyShareOfWinningMoves: +(winFly / winMoves).toFixed(3), wonWithFlyWinning: +(anyFly / won).toFixed(3), wonOnlyByFly: +(onlyFly / won).toFixed(3) };
}

if (mode === 'exact') {
  const magic = Number(process.argv[4] ?? 3);
  for (const v of chosen) {
    const r = rulesOf(v, magic);
    const t = Date.now();
    const sol = solve(r, N, labStart(r, N, 0), undefined, 20_000_000, 400_000_000);
    if (!sol) {
      console.log(r.name, 'troppo grande');
      continue;
    }
    const e = exactStats(r, sol);
    console.log(JSON.stringify({ name: r.name, n: N, magic, states: e.states, playStates: e.playStates, branchPlay: +e.branchingPlay.toFixed(2), start: e.startValue, perfect: e.perfectLength, first: `${e.firstWinning}/${e.firstMoves}`, precision: +e.precision.toFixed(3), onlyMove: +e.onlyMoveShare.toFixed(3), winShare: +e.winShare.toFixed(3), drawShare: +e.drawShare.toFixed(3), matters: +e.matters.toFixed(3), safe: +e.safeShare.toFixed(3), avgDepth: +e.avgDepth.toFixed(1), maxDepth: e.maxDepth, ...(process.env.FLY ? flyStats(r, sol, labStart(r, N, 0)) : {}), s: ((Date.now() - t) / 1000).toFixed(0) }));
  }
} else {
  const games = Number(process.argv[4] ?? 40);
  const ms = Number(process.argv[5] ?? 20);
  for (const v of chosen) {
    const r = rulesOf(v);
    const acc = { draws: 0, lune: 0, plies: 0, branch: 0, logs: [] as number[], starterWins: 0, lunes: 0, eagleFly: 0, owlFly: 0, eagleCan: 0, owlCan: 0, turns: 0, birdsGlued: 0, magic: 0, lunaPlies: 0 };
    for (let g = 0; g < games; g++) {
      const seed = 90_000 + g * 7919;
      const rand = mulberry(seed);
      let starter: 0 | 1 = seed % 2 === 0 ? 0 : 1;
      const pts = [0, 0];
      let lune = 0;
      let plies = 0;
      let bsum = 0;
      while (pts[0] < 2 && pts[1] < 2 && lune < 5) {
        let s: LabState = labStart(r, N, starter, seed + lune * 7919);
        lune++;
        let lp = 0;
        while (!isOver(s)) {
          const mv = labMoves(r, s);
          bsum += mv.length;
          if (!s.opening) {
            acc.turns++;
            const e = s.perm.indexOf(N - 1);
            const o = s.perm.indexOf(N - 2);
            if (mv.some((m) => m.k === 'shift' && m.from === e)) acc.eagleCan++;
            if (mv.some((m) => m.k === 'shift' && m.from === o)) acc.owlCan++;
            if (Math.abs(e - o) === 1 && s.o[e] === s.o[o]) acc.birdsGlued++;
          }
          const m = mv.length === 1 ? mv[0] : labSearchMove(r, s, ms, rand);
          if (m.k === 'shift') {
            if (s.perm[m.from] === N - 1) acc.eagleFly++;
            else acc.owlFly++;
          }
          if (m.k === 'sleep' || m.k === 'rage') acc.magic++;
          s = labApply(r, s, m);
          plies++;
          lp++;
        }
        acc.lunes++;
        acc.lunaPlies += lp;
        if (s.winner === -1) {
          acc.draws++;
          starter = starter === 0 ? 1 : 0;
          continue;
        }
        if (s.winner === starter) acc.starterWins++;
        pts[s.winner]++;
        starter = roundStarter(s.winner);
      }
      acc.lune += lune;
      acc.plies += plies;
      acc.branch += bsum;
      acc.logs.push(plies * Math.log10(bsum / plies));
    }
    const mean = acc.logs.reduce((a, x) => a + x, 0) / games;
    const err = Math.sqrt(acc.logs.reduce((a, x) => a + (x - mean) ** 2, 0) / (games - 1) / games);
    console.log(JSON.stringify({ name: r.name, n: N, games, lune: +(acc.lune / games).toFixed(2), plies: +(acc.plies / games).toFixed(1), lunaPlies: +(acc.lunaPlies / acc.lunes).toFixed(1), branch: +(acc.branch / acc.plies).toFixed(2), tree: `10^${mean.toFixed(1)} ±${err.toFixed(1)}`, starterWinsLuna: +(acc.starterWins / acc.lunes).toFixed(3), drawLune: acc.draws, eagleFlyPerLuna: +(acc.eagleFly / acc.lunes).toFixed(2), owlFlyPerLuna: +(acc.owlFly / acc.lunes).toFixed(2), magicPerLuna: +(acc.magic / acc.lunes).toFixed(2), eagleCan: +(acc.eagleCan / acc.turns).toFixed(3), owlCan: +(acc.owlCan / acc.turns).toFixed(3), birdsGlued: +(acc.birdsGlued / acc.turns).toFixed(3) }));
  }
}
