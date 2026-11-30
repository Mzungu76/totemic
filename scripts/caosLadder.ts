/**
 * Scala dei bot di «Caos e Ordine»: ogni coppia gioca N partite alternando chi inizia.
 * Uso: npx tsx scripts/caosLadder.ts [teste] [partite] [caccia|bis] [caos|casuale]
 */
import { applyMove, balancedStartVariant, createCaosGame, createGameFrom, type Rules } from '../src/domain/interlock/model';
import { botCaosMove } from '../src/domain/interlock/caosBot';

const heads = Number(process.argv[2] ?? 4);
const games = Number(process.argv[3] ?? 200);
const rules = (process.argv[4] ?? 'caccia') as Rules;
const caos = (process.argv[5] ?? 'caos') === 'caos';
let seed = 12345;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

function play(a: number, b: number, starter: 0 | 1): 0 | 1 {
  let g = caos ? createCaosGame(heads, starter, rules) : createGameFrom(balancedStartVariant(Math.floor(rand() * 2 ** 32), heads, rules), starter, rules);
  const lv = [a, b];
  let guard = 0;
  while (!g.over && guard++ < 500) g = applyMove(g, botCaosMove(g, lv[g.current], rand));
  return g.winner as 0 | 1;
}
for (const [hi, lo] of [[1, 0], [2, 1], [3, 2], [3, 0]] as const) {
  let wins = 0;
  for (let i = 0; i < games; i++) {
    const starter = (i % 2) as 0 | 1;
    if (play(hi, lo, starter) === 0) wins++;
  }
  console.log(`${rules} ${caos ? 'Caos' : 'casuale'}, ${heads} teste: livello ${hi} contro ${lo}: ${Math.round((100 * wins) / games)}%`);
}
