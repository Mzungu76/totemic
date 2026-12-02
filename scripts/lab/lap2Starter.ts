// Laboratorio: npx tsx scripts/lab/lap2Starter.ts (variabili H, N, L, S, WS=1 per far iniziare il giro 2 a chi ha vinto il giro 1).
import { applySleepMove, botSleepMove, setBotLab, withRounds } from '../../src/domain/interlock/sleep';
import { createGameFrom } from '../../src/domain/interlock/model';
// Bot contro bot (stesso livello, bot nuovi), Tre Lune: chi vince il giro 2? Con WS=1 il giro 2 lo inizia chi ha vinto il giro 1.
const N = Number(process.env.N ?? 60), H = Number(process.env.H ?? 4), L = Number(process.env.L ?? 2);
let seed = Number(process.env.S ?? 11);
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
setBotLab({ winnerStarts: process.env.WS === '1' });
let lap1Starter = 0, lap2W1 = 0, lap2n = 0, effW = 0, effL = 0, gameW1 = 0;
for (let i = 0; i < N; i++) {
  let g = withRounds(createGameFrom(Array(H).fill(1), (i % 2) as 0 | 1), 2);
  let lapStarter = g.current, lap1W = -1, guard = 0;
  while (!g.over && guard++ < 800) {
    const prevLap = g.sleep!.rounds!.lap;
    g = applySleepMove(g, botSleepMove(g, L, rand));
    const last = g.log[g.log.length - 1];
    if (last.lapWin !== undefined) {
      if (prevLap === 1) {
        lap1W = last.lapWin;
        if (lap1W === lapStarter) lap1Starter++;
        const sl = g.sleep!;
        const used = (p: number) => +sl.used[p] + +sl.rageUsed![p] + +sl.fearUsed![p];
        effW += used(lap1W); effL += used(1 - lap1W);
      }
      if (prevLap === 2) { lap2n++; if (last.lapWin === lap1W) lap2W1++; }
      lapStarter = g.current;
    }
  }
  if (g.winner === lap1W) gameW1++;
}
console.log(`H=${H} L=${L} ${process.env.WS === '1' ? 'inizia chi VINCE' : 'inizia chi PERDE'}: giro 1 a chi inizia ${lap1Starter}/${N}; giro 2 a chi ha vinto il giro 1 ${lap2W1}/${lap2n}; effetti usati nel giro 1: vincitore ${(effW / N).toFixed(2)}, perdente ${(effL / N).toFixed(2)}; partita a chi vince il giro 1 ${gameW1}/${N}`);
