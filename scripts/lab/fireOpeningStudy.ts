// Studio (12/12/2026): come giocano i bot l'apertura «dal Fuoco» (partite senza Magie). Per livello: quanti scatti scelgono, quante volte
// tengono la vittoria quando ce l'hanno (calcolo esatto dalle tabelle di chiusura), tempo per mossa.
import { createGame } from '../../src/domain/interlock/model';
import { applySleepMove, inOpening, withRounds } from '../../src/domain/interlock/sleep';
import { voloBotMove } from '../../src/domain/interlock/voloBot';
import { fireClosingWins, fireOpeningWins } from '../../src/domain/interlock/fireOpening';

const n = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 200);
let seed = 17;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
console.log('livello,decisioni,scatti_1,scatti_2,scatti_3,scatti_4,scatti_5,vinte,tenute,quota_tenute,ms_medi,ms_max');
for (let level = 0; level <= 3; level++) {
  const steps = [0, 0, 0, 0, 0, 0];
  let dec = 0, had = 0, kept = 0, ms = 0, mx = 0;
  for (let gi = 0; gi < games; gi++) {
    let g = withRounds(createGame(500 + gi, (gi % 2) as 0 | 1, n, false), 2, 0, true, true, true);
    while (inOpening(g)) {
      const t0 = Date.now();
      const m = voloBotMove(g, level, rand, 0);
      const dt = Date.now() - t0;
      ms += dt; mx = Math.max(mx, dt); dec++; steps[m.steps]++;
      if (fireOpeningWins(g.o)) {
        had++;
        const o2 = g.o.map((v, i) => (i === m.pos ? m.steps : v));
        if (o2.every((v) => v > 0) ? !fireClosingWins(o2) : !fireOpeningWins(o2)) kept++;
      }
      g = applySleepMove(g, m);
    }
  }
  console.log([level, dec, ...steps.slice(1), had, kept, (kept / had).toFixed(3), (ms / dec).toFixed(1), mx].join(','));
}
