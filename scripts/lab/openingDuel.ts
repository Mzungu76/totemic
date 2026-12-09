/**
 * Apertura esatta nella Tre Lune: prima la Luna (come gioca l'app) o prima l'incontro? (08/12/2026) Due bot dello stesso livello e con lo
 * stesso tempo; uno sceglie l'apertura guardando prima l'incontro. Posti e chi inizia alternati.
 * Uso: npx tsx scripts/lab/openingDuel.ts <teste> <incontri> <livello> <ms a mossa> [primo incontro]
 */
import { createGameFrom } from '../../src/domain/interlock/model';
import { applySleepMove, withRounds } from '../../src/domain/interlock/sleep';
import { voloBotMove } from '../../src/domain/interlock/voloBot';
import { setOpeningOrder } from '../../src/domain/interlock/voloOpening';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 4);
const games = Number(process.argv[3] ?? 10);
const level = Number(process.argv[4] ?? 3);
const ms = Number(process.argv[5] ?? 1000);
const first = Number(process.argv[6] ?? 0);
const clock = ms * 15;
let wins = 0, lune = 0, luneWon = 0;
for (let g = first; g < first + games; g++) {
  const rand = mulberry(77_001 + g * 7919);
  const seat = (g % 2) as 0 | 1; // chi guarda prima l'incontro
  let s = withRounds(createGameFrom(new Array(N).fill(0), (g >> 1) % 2 === 0 ? 0 : 1), 2);
  for (let p = 0; !s.over && p < 3000; p++) {
    setOpeningOrder(s.current === seat ? 'match' : 'luna');
    s = applySleepMove(s, voloBotMove(s, level, rand, clock));
  }
  const pts = s.sleep!.rounds!.pts;
  lune += pts[0] + pts[1];
  luneWon += pts[seat];
  if (s.winner === seat) wins++;
}
console.log(JSON.stringify({ n: N, level, ms, first, games, incontroPrimaVince: wins, luneIncontroPrima: `${luneWon}/${lune}` }));
