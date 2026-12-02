// Dump di partite casuali dal motore TS ufficiale, per validare il motore C++ indipendente.
import { createGameFrom, type IMove, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, sleepMoves, withRounds, inOpening } from '../../../../src/domain/interlock/sleep';
import { createRng } from '../../../../src/domain/model/rng';
import { writeFileSync } from 'node:fs';

const canon = (s: IState) => {
  const sl = s.sleep!;
  const c = s.current, d = c === 0 ? 1 : 0;
  const inv = (sl.used[c] ? 1 : 0) | (sl.rageUsed![c] ? 2 : 0) | (sl.fearUsed![c] ? 4 : 0) | (sl.used[d] ? 8 : 0) | (sl.rageUsed![d] ? 16 : 0) | (sl.fearUsed![d] ? 32 : 0);
  const slm = sl.slept.reduce((m, p) => m | (1 << p), 0);
  return [s.o.length, s.o.join(''), inOpening(s) ? 1 : 0, sl.sleeper, sl.angry ?? -1, inv, slm, s.turn === 0 ? 1 : 0, sl.rounds!.pts[c], sl.rounds!.pts[d], sl.rounds!.target ?? 2, c].join(' ');
};
const mv = (m: IMove) => {
  const t = m.steps > 0 ? 0 : m.steps === 0 ? 1 : m.steps === -1 ? 2 : 3;
  return `${t},${m.pos},${m.steps},${m.to ?? -1}`;
};
const out: string[] = [];
const games = Number(process.argv[2] ?? 1500);
for (const n of [4, 5, 6]) for (const target of [1, 2]) {
  const rng = createRng(1000 * n + target);
  for (let g = 0; g < games; g++) {
    let s = withRounds(createGameFrom(Array(n).fill(1), (g % 2) as 0 | 1), target);
    const pFx = [0.05, 0.2, 0.5][g % 3];
    let guard = 0;
    while (!s.over && guard++ < 2000) {
      const all = sleepMoves(s);
      const rots = all.filter((m) => m.steps > 0);
      const fx = all.filter((m) => m.steps <= 0);
      const m = fx.length && (rng.next() < pFx || !rots.length) ? fx[Math.floor(rng.next() * fx.length)] : rots[Math.floor(rng.next() * rots.length)];
      const n2 = applySleepMove(s, m);
      const moves = all.map(mv).sort().join(' ');
      const res = n2.over ? `OVER ${n2.winner === s.current ? 1 : 0}` : `NEXT ${canon(n2)}`;
      out.push(`S ${canon(s)}|M ${moves}|C ${mv(m)}|${res}`);
      s = n2;
    }
  }
}
writeFileSync(process.argv[3] ?? 'dump.txt', out.join('\n') + '\n');
console.log('righe', out.length);
