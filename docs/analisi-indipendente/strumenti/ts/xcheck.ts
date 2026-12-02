import { readFileSync } from 'node:fs';
import { createGameFrom, type IState } from '../../../../src/domain/interlock/model';
import { sleepSolve, withRounds } from '../../../../src/domain/interlock/sleep';
const lines = readFileSync(process.argv[2], 'utf8').trim().split('\n');
const out: string[] = [];
for (const l of lines) {
  const [, , o, , sl, an, inv, slm, t0] = l.split(' ');
  const oo = o.split('').map(Number);
  const g0 = withRounds(createGameFrom(oo, 0), 1);
  const iv = Number(inv), sm = Number(slm);
  const slept = oo.map((_, i) => i).filter((i) => (sm >> i) & 1);
  const s: IState = { ...g0, o: oo, turn: t0 === '1' ? 0 : 9, sleep: { ...g0.sleep!, sleeper: Number(sl), left: Number(sl) >= 0 ? 1 : 0, angry: Number(an), used: [!!(iv & 1), !!(iv & 8)], rageUsed: [!!(iv & 2), !!(iv & 16)], fearUsed: [!!(iv & 4), !!(iv & 32)], slept, fx: slept.map(() => 'z'), open: oo.map(() => 1) } };
  const r = sleepSolve(s);
  out.push(`${l} => ${r.win ? 1 : 0} ${r.plies}`);
}
console.log(out.join('\n'));
