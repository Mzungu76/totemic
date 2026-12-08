/**
 * Bot del Volo con il giudizio del gioco base contro quello di prima (08/12/2026): incontri a Tre Lune con le regole dell'app, stesso
 * livello, posti alternati. Uso: npx tsx scripts/lab/baseDuel.ts <teste> <incontri> <livello> <ms a mossa> [primo incontro]
 */
import { createGame } from '../../src/domain/interlock/model';
import { applySleepMove, withRounds } from '../../src/domain/interlock/sleep';
import { voloBotMove } from '../../src/domain/interlock/voloBot';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 10);
const level = Number(process.argv[4] ?? 2);
const ms = Number(process.argv[5] ?? 1000);
const first = Number(process.argv[6] ?? 0);
// l'orologio fittizio limita il tempo a mossa: al più un quindicesimo di quello che resta
const clock = ms * 15;
let wins = 0, lune = 0, luneWon = 0;
for (let g = first; g < first + games; g++) {
  const rand = mulberry(31_337 + g * 7919);
  const seat = (g % 2) as 0 | 1;
  let s = withRounds(createGame(6000 + (g >> 1), (g >> 1) % 2 === 0 ? 0 : 1, N, false), 2);
  for (let p = 0; !s.over && p < 3000; p++) s = applySleepMove(s, voloBotMove(s, level, rand, clock, s.current === seat));
  const pts = s.sleep!.rounds!.pts;
  lune += pts[0] + pts[1];
  luneWon += pts[seat];
  if (s.winner === seat) wins++;
}
console.log(JSON.stringify({ n: N, level, ms, first, games, nuovoVince: wins, luneNuovo: `${luneWon}/${lune}` }));
