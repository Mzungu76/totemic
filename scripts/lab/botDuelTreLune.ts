// Laboratorio: npx tsx scripts/lab/botDuelTreLune.ts (variabili H, N, L, S). Il bot nuovo (apertura risolta, effetti risparmiati) contro quello di prima.
import { applySleepMove, botSleepMove, setBotLab, withRounds } from '../../src/domain/interlock/sleep';
import { createGameFrom } from '../../src/domain/interlock/model';
// Bot «nuovo» (apertura risolta + risparmio degli effetti) contro «vecchio», stesso livello, Tre Lune; alterna chi inizia.
const N = Number(process.env.N ?? 40), H = Number(process.env.H ?? 5), L = Number(process.env.L ?? 2), T = Number(process.env.T ?? 2);
let seed = Number(process.env.S ?? 7);
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let newWins = 0, lap1Starter = 0, lap2Lap1Winner = 0, lap2n = 0;
for (let i = 0; i < N; i++) {
  const newSeat = (i % 2) as 0 | 1;
  let g = withRounds(createGameFrom(Array(H).fill(1), ((i >> 1) % 2) as 0 | 1), T);
  let lapStarter = g.current, lap1W = -1, guard = 0;
  while (!g.over && guard++ < 600) {
    const isNew = g.current === newSeat;
    setBotLab({ opening: isNew, conserve: isNew });
    const prevLap = g.sleep!.rounds!.lap;
    g = applySleepMove(g, botSleepMove(g, L, rand));
    const last = g.log[g.log.length - 1];
    if (last.lapWin !== undefined) {
      if (prevLap === 1) { lap1W = last.lapWin; if (last.lapWin === lapStarter) lap1Starter++; }
      if (prevLap === 2) { lap2n++; if (last.lapWin === lap1W) lap2Lap1Winner++; }
      lapStarter = g.current;
    }
  }
  if (g.winner === newSeat) newWins++;
}
console.log(`H=${H} L=${L}: nuovo vince ${newWins}/${N}; giro 1 vinto da chi inizia ${lap1Starter}/${N}; giro 2 vinto da chi ha vinto il giro 1 ${lap2Lap1Winner}/${lap2n}`);
