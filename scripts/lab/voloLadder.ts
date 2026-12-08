/**
 * Scala dei livelli del bot del Volo con le regole dell'app (Tre Lune, 3 Magie per l'incontro): il livello più alto contro quello sotto,
 * posti alternati, e quando si spendono le Magie. Uso: npx tsx scripts/lab/voloLadder.ts <teste> <incontri> <livello basso> <livello alto> [primo incontro]
 */
import { createGame } from '../../src/domain/interlock/model';
import { applySleepMove, withRounds } from '../../src/domain/interlock/sleep';
import { voloBotMove } from '../../src/domain/interlock/voloBot';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 30);
const lo = Number(process.argv[4] ?? 1);
const hi = Number(process.argv[5] ?? 2);
const first = Number(process.argv[6] ?? 0);
const NAMES = ['Lepre Veloce', 'Fiume Calmo', 'Falco Notturno', 'Luna Grigia'];
let hiWins = 0;
const magic = { [lo]: [0, 0, 0, 0], [hi]: [0, 0, 0, 0] } as Record<number, number[]>;
for (let g = first; g < first + games; g++) {
  const rand = mulberry(55_000 + g * 7919);
  const hiSeat = (g % 2) as 0 | 1;
  let s = withRounds(createGame(9000 + (g >> 1), (g >> 1) % 2 === 0 ? 0 : 1, N, false), 2);
  let luna = 1;
  for (let ply = 0; !s.over && ply < 3000; ply++) {
    const lv = s.current === hiSeat ? hi : lo;
    const m = voloBotMove(s, lv, rand);
    if (m.steps === 0 || m.steps === -1) magic[lv][Math.min(3, luna)]++;
    const before = s.sleep!.rounds!.pts.join();
    s = applySleepMove(s, m);
    if (s.sleep!.rounds!.pts.join() !== before) luna++;
  }
  if (s.winner === hiSeat) hiWins++;
}
const per = (lv: number) => magic[lv].slice(1).map((x) => +(x / games).toFixed(2));
console.log(JSON.stringify({ n: N, games, first, alto: NAMES[hi], basso: NAMES[lo], altoVince: hiWins, quota: +(hiWins / games).toFixed(2), magieAltoPerLuna: per(hi), magieBassoPerLuna: per(lo) }));
