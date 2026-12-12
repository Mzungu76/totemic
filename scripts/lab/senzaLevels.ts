/**
 * Scala dei livelli del bot senza Magie (12/12/2026): Lune intere (apertura dal Fuoco compresa) fra due livelli, chi inizia alternato.
 * Uso: npx tsx scripts/lab/senzaLevels.ts <n> <libera 0|1> <lune per coppia>
 */
import { createGame } from '../../src/domain/interlock/model';
import { applySleepMove, withRounds } from '../../src/domain/interlock/sleep';
import { voloBotMove } from '../../src/domain/interlock/voloBot';
import { ensureSenzaData } from '../../src/domain/interlock/senzaTables';

const n = Number(process.argv[2] ?? 5);
const libera = process.argv[3] === '1';
const G = Number(process.argv[4] ?? 100);
let seed = 21;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
const names = ['Lepre', 'Fiume', 'Falco', 'Luna Grigia'];
await ensureSenzaData(withRounds(createGame(1, 0, n, false), 1, 0, true, true, true, libera));
const pairs: [number, number][] = [[3, 2], [3, 1], [3, 0], [2, 1], [2, 0], [1, 0]];
for (const [a, b] of pairs) {
  let winA = 0, plies = 0;
  for (let g = 0; g < G; g++) {
    const starter = (g % 2) as 0 | 1; // 0 = a inizia
    let s = withRounds(createGame(5000 + g, starter, n, false), 1, 0, true, true, true, libera);
    let p = 0;
    while (!s.over && p++ < 400) {
      const lv = s.current === 0 ? a : b;
      s = applySleepMove(s, voloBotMove(s, lv, rand, 0));
      plies++;
    }
    if (s.over && s.sleep!.rounds!.pts[0] > s.sleep!.rounds!.pts[1]) winA++;
  }
  console.log(`${names[a]} contro ${names[b]}: vince ${names[a]} ${(winA / G * 100).toFixed(0)}% (${G} Lune), mezze mosse medie ${(plies / G).toFixed(1)}`);
}
