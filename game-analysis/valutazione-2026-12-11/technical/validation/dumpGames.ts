/**
 * Harness di validazione (sola lettura del gioco): gioca partite a mosse casuali con il motore dell'app e scrive, per ogni stato,
 * lo stato completo, l'elenco delle mosse legali e la mossa scelta. Il motore C++ indipendente rigioca le stesse partite e confronta.
 * Controlla anche che il motore del laboratorio (usato dai bot) generi le stesse mosse dell'app.
 * Uso: npx tsx dumpGames.ts N partite seed target > out.txt
 */
import { createGameFrom, type IMove, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, inOpening, sleepMoves, withRounds } from '../../../../src/domain/interlock/sleep';
import { labMoves } from '../../../../src/lab/engine';
import { fromLab, rulesOf, toLab } from '../../../../src/domain/interlock/voloBot';

const [n, games, seed0, target] = process.argv.slice(2).map(Number);
let seed = seed0 >>> 0;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ms = (m: IMove) => (m.steps > 0 ? `R${m.pos}+${m.steps}` : m.steps === 0 ? `S${m.pos}` : m.steps === -1 ? `A${m.pos}` : m.steps === -4 ? `V${m.pos}>${m.to}` : m.steps === -6 ? `B${m.pos}>${m.to}` : `?${JSON.stringify(m)}`);
const animals = (s: IState, ps: number[]) => ps.map((p) => s.sleep!.perm![p]).sort().join(',');
const st = (s: IState) => {
  const sl = s.sleep!;
  return [
    `o=${s.o.join('')}`,
    `perm=${(sl.perm ?? s.o.map((_, i) => i)).join('')}`,
    `cur=${s.current}`,
    `tok=${sl.tok!.join(',')}`,
    `pts=${sl.rounds!.pts.join(',')}`,
    `lap=${sl.rounds!.lap}`,
    `open=${inOpening(s) ? 1 : 0}`,
    `sl=${sl.sleeper}`,
    `an=${sl.angry ?? -1}`,
    `fx=${animals(s, sl.slept)}`,
    `jp=${[...(sl.jumped ?? [])].sort().join(',')}`,
    `over=${s.over ? 1 : 0}`,
    `win=${s.winner}`,
  ].join(' ');
};
let labMismatch = 0;
let labChecked = 0;
for (let gi = 0; gi < games; gi++) {
  let s = withRounds(createGameFrom(new Array(n).fill(0), (gi % 2) as 0 | 1), target);
  console.log(`GAME ${gi} n=${n} target=${target} starter=${s.current}`);
  let guard = 0;
  while (!s.over && guard++ < 2000) {
    const moves = sleepMoves(s);
    const keys = moves.map(ms).sort();
    if (!inOpening(s)) {
      labChecked++;
      const lk = labMoves(rulesOf(s), toLab(s)).map((m) => ms(fromLab(m))).sort();
      if (lk.join(' ') !== keys.join(' ')) {
        labMismatch++;
        if (labMismatch <= 5) console.error(`LABDIFF ${st(s)}\n app=${keys.join(' ')}\n lab=${lk.join(' ')}`);
      }
    }
    // mosse scelte con un po' di preferenza per Magie, Voli e Balzi, per coprire meglio le regole rare
    const special = moves.filter((m) => m.steps <= 0);
    const m = special.length && rnd() < 0.35 ? special[Math.floor(rnd() * special.length)] : moves[Math.floor(rnd() * moves.length)];
    console.log(`S ${st(s)} | ${keys.join(' ')} | ${ms(m)}`);
    s = applySleepMove(s, m);
  }
  console.log(`END ${st(s)}`);
}
console.error(`lab check: ${labChecked} stati, ${labMismatch} differenze`);
