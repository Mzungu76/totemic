// Partite casuali giocate dal motore dell'app (sola lettura): per ogni posizione scrive lo stato, le mosse legali e la mossa giocata.
// Uso: npx tsx dump.ts <teste> <partite> <target 1|2> <seme> > file
import { createGameFrom, type IMove, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, inOpening, isBirdAt, sleepMoves, withRounds } from '../../../../src/domain/interlock/sleep';

const [n, games, target, seed0] = process.argv.slice(2).map(Number);
let x = (seed0 >>> 0) || 1;
const rnd = () => {
  x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
  return x / 4294967296;
};
const mask = (ps: readonly number[]) => ps.reduce((m, p) => (p >= 0 ? m | (1 << p) : m), 0);
const kindOf = (s: IState, m: IMove): string => {
  if (m.steps > 0) return `${inOpening(s) ? 1 : 0} ${m.pos} ${m.steps}`;
  if (m.steps === 0) return `2 ${m.pos} 0`;
  if (m.steps === -1) return `3 ${m.pos} 0`;
  if (m.steps === -4) return `4 ${m.pos} ${m.to}`;
  throw new Error('mossa sconosciuta ' + JSON.stringify(m));
};
const stateLine = (s: IState): string => {
  const sl = s.sleep!;
  const birds = s.o.reduce((m, _, i) => (isBirdAt(s, i) ? m | (1 << i) : m), 0);
  if (inOpening(s)) s.o.forEach((v, i) => { if (sl.open![sl.perm?.[i] ?? i] !== v) throw new Error('apertura: open ≠ o'); });
  return ['S', s.o.length, ...s.o, inOpening(s) ? 1 : 0, birds, mask(sl.slept), sl.sleeper, sl.angry ?? -1, sl.tok![0], sl.tok![1], s.current, sl.rounds!.pts[0], sl.rounds!.pts[1], sl.rounds!.lap, s.over ? 1 : 0, s.winner].join(' ');
};
const out: string[] = [];
for (let g = 0; g < games; g++) {
  let s = withRounds(createGameFrom(new Array(n).fill(0), (g % 2) as 0 | 1), target);
  out.push(`G ${g}`);
  for (let ply = 0; ply < 2000; ply++) {
    out.push(stateLine(s));
    if (s.over) break;
    const ms = sleepMoves(s);
    out.push(['M', ms.length, ...ms.map((m) => kindOf(s, m)).sort()].join(' '));
    const fl = ms.filter((m) => m.steps === -4);
    const mg = ms.filter((m) => m.steps === 0 || m.steps === -1);
    const r = rnd();
    const pool = fl.length && r < 0.3 ? fl : mg.length && r < 0.45 ? mg : ms;
    const m = pool[Math.floor(rnd() * pool.length)];
    out.push(`P ${kindOf(s, m)}`);
    s = applySleepMove(s, m);
    const last = s.log[s.log.length - 1];
    if (last.skipped !== undefined) out.push(`K ${last.skipped}`);
    if (last.stuck !== undefined) out.push(`T ${last.stuck}`);
  }
}
process.stdout.write(out.join('\n') + '\n');
