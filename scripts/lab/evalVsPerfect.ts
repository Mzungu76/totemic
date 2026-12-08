/**
 * Ricerca con il giudizio imparato contro la ricerca di oggi, misurate sul gioco perfetto a 4 teste con 3 Magie (08/12/2026).
 * Uso: npx tsx scripts/lab/evalVsPerfect.ts <ms> <lune> <posizioni> <bot: oggi|giudizio|ibrido|mcts> [pesi.json]
 */
import { readFileSync } from 'node:fs';
import { isOver, labApply, labMoves, labSearchMove, labStart, type LabMove, type LabState } from '../../src/lab/engine';
import { evalFeatures, evalProb, evalSearchMove, mctsMove, type EvalModel } from '../../src/lab/evalBot';
import { codeOf, indexOf, moveValue, perfectMove, solve } from '../../src/lab/solver';
import { mulberry } from '../../src/lab/stats';
import { judge, VOLO_RULES, voloLabMove } from '../../src/domain/interlock/voloBot';

const ms = Number(process.argv[2] ?? 1000);
const lune = Number(process.argv[3] ?? 20);
const positions = Number(process.argv[4] ?? 150);
const bot = process.argv[5] ?? 'giudizio';
const LOGIT: EvalModel = { w: [-0.1, 16.03, 0.95, -8.03, -2.38, 1.96, 0.77, 0.12, 1.01, -1.03, 0.04, -0.52, -0.01, 0, -0.07, 0.48, -1.2, 1.68, 0, 0.26, -0.32, -1.86, 0.39, -0.19] };
const model: EvalModel = process.argv[6] ? JSON.parse(readFileSync(process.argv[6], 'utf8')) : LOGIT;
const N = 4;
const r = VOLO_RULES;
const sol = solve(r, N, labStart(r, N, 0), undefined, 20_000_000, 400_000_000)!;
const val = (s: LabState) => sol.value[indexOf(sol, codeOf(s, sol.lay))];
/** Giudizio imparato come spareggio della ricerca di oggi: probabilità che chi muove vinca dopo la mossa. */
const learnedTie = (s: LabState) => (m: LabMove) => {
  const t = labApply(r, s, m);
  if (t.winner !== -1) return t.winner === s.cur ? 1e9 : -1e9;
  const p = evalProb(model, evalFeatures(r, t));
  return t.cur === s.cur ? p : 1 - p;
};
const choose = (s: LabState, rand: () => number): LabMove =>
  bot === 'oggi' ? labSearchMove(r, s, ms, rand, judge(s)) : bot === 'mcts' ? mctsMove(r, s, ms, rand) : bot === 'ibrido' ? labSearchMove(r, s, ms, rand, learnedTie(s)) : evalSearchMove(r, s, ms, rand, model);

let botWins = 0;
for (let k = 0; k < lune; k++) {
  const rand = mulberry(700 + k * 7919);
  let s = labStart(r, N, 0, 900 + k);
  while (!isOver(s)) s = labApply(r, s, s.cur === 0 ? choose(s, rand) : perfectMove(r, sol, s, rand, (a, b) => labApply(r, a, b)));
  if (s.winner === 0) botWins++;
}
const rand = mulberry(4242);
let tested = 0, kept = 0;
for (let g = 0; tested < positions && g < 10_000; g++) {
  let s = labStart(r, N, (g % 2) as 0 | 1, 5000 + g);
  while (!isOver(s) && tested < positions) {
    if (!s.opening && val(s) === 1 && rand() < 0.3) {
      tested++;
      if (moveValue(sol, s, labApply(r, s, choose(s, rand))).value === 1) kept++;
    }
    s = labApply(r, s, voloLabMove(s, 1, rand));
  }
}
console.log(JSON.stringify({ bot, ms, luneBotInizia: lune, botVince: botWins, posizioniVinte: tested, tieneVittoria: +(kept / tested).toFixed(3) }));
