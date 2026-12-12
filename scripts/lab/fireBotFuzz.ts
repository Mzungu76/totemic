// Sonda (12/12/2026): stati d'apertura «dal Fuoco» raggiunti con mosse a caso (anche nelle Lune 2 e 3, dopo voli e balzi);
// per ogni livello, la mossa del bot è legale?
import { createGame } from '../../src/domain/interlock/model';
import { applySleepMove, inOpening, sleepMoves, withRounds } from '../../src/domain/interlock/sleep';
import { voloBotMove } from '../../src/domain/interlock/voloBot';

const n = Number(process.argv[2] ?? 6);
const games = Number(process.argv[3] ?? 30);
let seed = 5;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
let checked = 0, bad = 0;
for (let gi = 0; gi < games; gi++) {
  let g = withRounds(createGame(300 + gi, gi % 2 as 0 | 1, n, false), 2, 0, true, true, true);
  let plies = 0;
  while (!g.over && plies++ < 400) {
    const legal = sleepMoves(g);
    if (inOpening(g)) {
      for (let level = 0; level <= 3; level++) {
        const t0 = Date.now();
        let m;
        try { m = voloBotMove(g, level, rand, 10 * 60_000); } catch (e) { console.log('ECCEZIONE', level, String(e)); bad++; continue; }
        const dt = Date.now() - t0;
        checked++;
        const ok = legal.some((x) => x.pos === m.pos && x.steps === m.steps && x.to === m.to);
        if (!ok || dt > 3000) {
          bad++;
          console.log(`${ok ? 'LENTA' : 'ILLEGALE'} liv ${level} ${dt}ms mossa ${JSON.stringify(m)} o=${g.o.join('')} open=${g.sleep!.open!.join('')} perm=${(g.sleep!.perm ?? []).join('')} pts=${g.sleep!.rounds!.pts} legali=${legal.map((x) => `p${x.pos}+${x.steps}`).join(' ')}`);
        }
      }
    }
    g = applySleepMove(g, legal[Math.floor(rand() * legal.length)]);
  }
}
console.log(`controllate ${checked}, problemi ${bad}`);
