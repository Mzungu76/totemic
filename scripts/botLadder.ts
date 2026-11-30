/**
 * Scala di bravura dei bot nel gioco (Sonno, Rabbia e Inseguimento, partenza casuale valida, prima mossa di un solo scatto): percentuale di vittorie del livello più alto contro quello
 * immediatamente sotto, alternando chi ha il livello alto e chi inizia.
 * Uso: npx tsx scripts/botLadder.ts gioco [teste] [partite] [livelloAlto livelloBasso]
 * Previsione (docs/regole-nim-a-incastro.md): Medio–Facile ≈ 90%, Difficile–Medio ≈ 85%, Maestro–Difficile ≈ 85–95%.
 */
import { createGameFrom, randomStart } from '../src/domain/interlock/model';
import { applySleepMove, botSleepMove, withSleep } from '../src/domain/interlock/sleep';
import { createRng } from '../src/domain/model/rng';

const mode = 'gioco';
const heads = Number(process.argv[3] ?? 4);
const games = Number(process.argv[4] ?? 20);
const pairs: [number, number][] = process.argv.length > 6 ? [[Number(process.argv[5]), Number(process.argv[6])]] : [[1, 0], [2, 1], [3, 2]];
const NAMES = ['Facile', 'Medio', 'Difficile', 'Maestro'];

for (const [hi, lo] of pairs) {
  let wins = 0;
  let maxMs = 0;
  let totMs = 0;
  let moves = 0;
  for (let i = 0; i < games; i++) {
    const hiSeat = (i % 2) as 0 | 1;
    const levels = hiSeat === 0 ? [hi, lo] : [lo, hi];
    const rng = createRng(1000 + i);
    let g = process.env.MULTI ? withSleep(createGameFrom(randomStart(5000 + i, heads), ((i >> 1) % 2) as 0 | 1), false, true, false, false, false, true) : withSleep(createGameFrom(randomStart(5000 + i, heads), ((i >> 1) % 2) as 0 | 1), false, true, false, false, true);
    let guard = 0;
    while (!g.over && guard++ < 300) {
      const t = performance.now();
      const m = botSleepMove(g, levels[g.current], () => rng.next());
      const dt = performance.now() - t;
      maxMs = Math.max(maxMs, dt);
      totMs += dt;
      moves++;
      g = applySleepMove(g, m);
    }
    if (g.over && g.winner === hiSeat) wins++;
  }
  console.log(`${mode} ${heads} teste: ${NAMES[hi]} contro ${NAMES[lo]}: ${((wins / games) * 100).toFixed(0)}% (${wins}/${games}); mossa media ${(totMs / Math.max(1, moves)).toFixed(0)} ms, massima ${maxMs.toFixed(0)} ms`);
}
