/**
 * Forza del bot senza Magie (12/12/2026). Posizioni dopo l'apertura (aperture dal Fuoco e mosse a caso), con la tabella completa come
 * verità: quante volte, da una posizione vinta, la mossa del bot tiene la vittoria.
 * Uso: npx tsx scripts/lab/senzaBotStudy.ts <n> <libera 0|1> <modo: tabella|finali|vecchio> <ms> [posizioni] [K]
 *  - tabella: il bot ha la tabella completa (4 e 5 teste: come nell'app);
 *  - vecchio: il bot di prima del 12/12/2026 (Luna Grigia, regole attuali);
 *  - finali: il bot ha solo i finali (≤ K collegamenti aperti, settimo argomento, 3 se manca) e cerca: simula il bot a 6 teste.
 */
import { createGame } from '../../src/domain/interlock/model';
import { applySleepMove, inOpening, sleepMoves, withRounds } from '../../src/domain/interlock/sleep';
import { LIBERA_RULES, SENZA_MAGIE_RULES, senzaMagieMoveOld, toLab } from '../../src/domain/interlock/voloBot';
import { loadSenzaTable, readSenzaTable, senzaWins } from '../../src/domain/interlock/senzaTables';
import { openLinks, setEndgame } from '../../src/domain/interlock/senzaEndgame';
import { senzaBotMove } from '../../src/domain/interlock/senzaBot';
import { labApply } from '../../src/lab/engine';

const n = Number(process.argv[2] ?? 5);
const libera = process.argv[3] === '1';
const mode = process.argv[4] ?? 'tabella';
const ms = Number(process.argv[5] ?? 300);
const want = Number(process.argv[6] ?? 300);
const K = Number(process.argv[7] ?? 3);
const R = libera ? LIBERA_RULES : SENZA_MAGIE_RULES;
const truth = (await readSenzaTable(n, libera))!;
if (mode === 'tabella') await loadSenzaTable(n, libera);
else setEndgame(n, libera, (s) => (openLinks(s.o) <= K ? senzaWins(truth, s) : null));
let seed = 11;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
let won = 0, kept = 0, maxMs = 0, sumMs = 0;
const byLinks: Record<number, [number, number]> = {};
for (let gi = 0; won < want && gi < 5000; gi++) {
  let g = withRounds(createGame(1000 + gi, 0, n, false), 1, 0, true, true, true, libera);
  let p = 0;
  while (!g.over && p++ < 300 && won < want) {
    if (!inOpening(g) && rand() < 0.35) {
      const s = toLab(g);
      if (senzaWins(truth, s)) {
        const t0 = performance.now();
        const m = mode === 'vecchio' ? senzaMagieMoveOld(s, 3, rand) : senzaBotMove(R, s, 3, rand, ms, libera);
        const dt = performance.now() - t0; maxMs = Math.max(maxMs, dt); sumMs += dt;
        const t = labApply(R, s, m);
        const ok = t.winner === s.cur || (t.winner === -1 && (t.cur === s.cur) === senzaWins(truth, t));
        won++; kept += ok ? 1 : 0;
        const k = openLinks(s.o); (byLinks[k] ??= [0, 0])[0]++; if (ok) byLinks[k][1]++;
      }
    }
    const legal = sleepMoves(g);
    g = applySleepMove(g, legal[Math.floor(rand() * legal.length)]);
  }
}
console.log(`n${n} ${libera ? 'libera' : 'senza'} ${mode} ${ms}ms: posizioni vinte ${won}, tenute ${(kept / won * 100).toFixed(1)}%, tempo medio ${(sumMs / won).toFixed(0)} ms, max ${maxMs.toFixed(0)} ms`);
console.log('per collegamenti aperti: ' + Object.entries(byLinks).map(([k, [a, b]]) => `${k}: ${(b / a * 100).toFixed(0)}% su ${a}`).join(', '));
