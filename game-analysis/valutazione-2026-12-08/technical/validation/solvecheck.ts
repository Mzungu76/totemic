// Valori esatti calcolati dal solutore dell'app (`sleepSolve`) su posizioni prese da partite casuali (Scintilla), per il confronto con il
// solutore indipendente. Uso: npx tsx solvecheck.ts <teste> <posizioni> <seme>
import { createGameFrom, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, inOpening, isBirdAt, sleepMoves, sleepSolve, withRounds } from '../../../../src/domain/interlock/sleep';

const [n, count, seed0] = process.argv.slice(2).map(Number);
let x = (seed0 >>> 0) || 1;
const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
const mask = (ps: readonly number[]) => ps.reduce((m, p) => (p >= 0 ? m | (1 << p) : m), 0);
const out: string[] = [];
let done = 0;
while (done < count) {
  let s: IState = withRounds(createGameFrom(new Array(n).fill(0), 0), 1);
  const stop = 4 + Math.floor(rnd() * 30);
  for (let ply = 0; ply < stop && !s.over; ply++) {
    const ms = sleepMoves(s);
    const fl = ms.filter((m) => m.steps === -4);
    const mg = ms.filter((m) => m.steps === 0 || m.steps === -1);
    const r = rnd();
    const pool = fl.length && r < 0.25 ? fl : mg.length && r < 0.4 ? mg : ms;
    s = applySleepMove(s, pool[Math.floor(rnd() * pool.length)]);
  }
  if (s.over || inOpening(s)) continue;
  const sl = s.sleep!;
  const birds = s.o.reduce((m, _, i) => (isBirdAt(s, i) ? m | (1 << i) : m), 0);
  const v = sleepSolve(s);
  out.push(['S', n, ...s.o, 0, birds, mask(sl.slept), sl.sleeper, sl.angry ?? -1, sl.tok![s.current], sl.tok![1 - s.current], v.win ? 1 : 0, v.plies].join(' '));
  done++;
}
process.stdout.write(out.join('\n') + '\n');
