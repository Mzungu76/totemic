/**
 * Falco Notturno è più facile? (08/12/2026) Varianti di Falco contro un avversario fisso (ricerca pura di 1,5 s, sempre ragionata, giudizio
 * di oggi), Tre Lune, posti alternati. Uso: npx tsx scripts/lab/falcoCheck.ts <teste> <incontri> <variante>
 * Varianti: prima (fino al 07/12: 93%, 0,6 s, Magia costo 3), oggi (88%, 2,5 s, costo 8), forte (96%, 2,5 s, costo 8, istinto a 3 mezze mosse).
 */
import { createGame, type IMove, type IState } from '../../src/domain/interlock/model';
import { applySleepMove, botSleepMove, inOpening, withRounds } from '../../src/domain/interlock/sleep';
import { fromLab, judge, toLab, VOLO_RULES } from '../../src/domain/interlock/voloBot';
import { labApply, labBotMove, labMoves, labSearchMove, type LabMove, type LabState } from '../../src/lab/engine';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 16);
const variant = process.argv[4] ?? 'oggi';
const isMagic = (m: LabMove) => m.k === 'sleep' || m.k === 'rage';
const CFG: Record<string, { smart: number; ms: number; cost: number; instinct: 'any' | 'noMagic'; depth: number }> = {
  prima: { smart: 0.93, ms: 600, cost: 3, instinct: 'any', depth: 1 },
  oggi: { smart: 0.88, ms: 2500, cost: 8, instinct: 'noMagic', depth: 1 },
  forte: { smart: 0.96, ms: 2500, cost: 8, instinct: 'noMagic', depth: 2 },
};
const cfg = CFG[variant];
/** Il giudizio di oggi con un altro costo della Magia. */
const judgeCost = (s: LabState, cost: number) => {
  const j = judge(s);
  return (m: LabMove) => j(m) + (isMagic(m) ? 8 - cost : 0);
};
function variantMove(state: IState, rand: () => number): IMove {
  if (inOpening(state)) return botSleepMove(state, 2, rand);
  const s = toLab(state);
  if (rand() < cfg.smart) return fromLab(labSearchMove(VOLO_RULES, s, cfg.ms, rand, judgeCost(s, cfg.cost)));
  const win = labMoves(VOLO_RULES, s).find((m) => labApply(VOLO_RULES, s, m).winner === s.cur);
  if (win) return fromLab(win);
  if (cfg.instinct === 'any' || !s.tok || s.tok[s.cur] === 0) return fromLab(labBotMove(VOLO_RULES, s, cfg.depth, rand));
  const nm: LabState = { ...s, tok: s.cur === 0 ? [0, s.tok[1]] : [s.tok[0], 0] };
  return fromLab(labBotMove(VOLO_RULES, labMoves(VOLO_RULES, nm).length ? nm : s, cfg.depth, rand));
}
function refMove(state: IState, rand: () => number): IMove {
  if (inOpening(state)) return botSleepMove(state, 2, rand);
  const s = toLab(state);
  return fromLab(labSearchMove(VOLO_RULES, s, 1500, rand, judge(s)));
}
let wins = 0, lune = 0, luneWon = 0;
for (let g = 0; g < games; g++) {
  const rand = mulberry(123_000 + g * 7919);
  const seat = (g % 2) as 0 | 1;
  let s = withRounds(createGame(4000 + (g >> 1), (g >> 1) % 2 === 0 ? 0 : 1, N, false), 2);
  for (let ply = 0; !s.over && ply < 3000; ply++) s = applySleepMove(s, s.current === seat ? variantMove(s, rand) : refMove(s, rand));
  const pts = s.sleep!.rounds!.pts;
  lune += pts[0] + pts[1];
  luneWon += pts[seat];
  if (s.winner === seat) wins++;
}
console.log(JSON.stringify({ variant, cfg, n: N, games, vinti: wins, quota: +(wins / games).toFixed(2), luneVinte: `${luneWon}/${lune}` }));
