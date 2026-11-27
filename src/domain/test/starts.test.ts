import { describe, expect, it } from 'vitest';
import { balancedStart, isFinished, isValidStart, movesFor, solve, startCode, startFavorsFirst, startingPlayerWins, turnGroup } from '../interlock/model';
import { quickPlies, START_CLASSES } from '../interlock/startClasses';

const bitOf = (b64: string, code: number) => ((Buffer.from(b64, 'base64')[code >> 3] >> (code & 7)) & 1) === 1;
const decode = (code: number, n: number) => Array.from({ length: n }, (_, i) => Math.floor(code / 6 ** i) % 6);

function startPlies(o: number[]): number {
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const m of movesFor({ o, turn: 0 })) {
    const t = turnGroup(o, m);
    if (isFinished(t)) return 1;
    const r = solve(t);
    if (!r.win) bestWin = Math.min(bestWin, r.plies + 1);
    else worstLoss = Math.max(worstLoss, r.plies + 1);
  }
  return bestWin < Infinity ? bestWin : worstLoss;
}

describe('classi dei totem di partenza (tabelle generate)', () => {
  it('le tabelle coincidono con il solutore (se fallisce: npx tsx scripts/genStarts.ts)', () => {
    for (const n of [3, 4, 5, 6]) {
      const size = 6 ** n;
      const stride = n === 6 ? 13 : 1; // a 6 blocchi si controlla un campione fitto di totem
      for (let code = 0; code < size; code += stride) {
        const o = decode(code, n);
        if (!isValidStart(o)) continue;
        expect(bitOf(START_CLASSES[n].first, code), `${n} blocchi, ${o.join(',')}`).toBe(startingPlayerWins(o));
        expect(bitOf(START_CLASSES[n].quick, code), `${n} blocchi, ${o.join(',')}`).toBe(startPlies(o) <= quickPlies(n));
      }
    }
  }, 120_000);
});

describe('partenze equilibrate', () => {
  it('da 3 a 6 blocchi chi inizia vince circa una volta su due, e nessun totem è già deciso in pochi mezzi turni', () => {
    for (const n of [3, 4, 5, 6]) {
      let first = 0;
      const N = 4000;
      for (let seed = 1; seed <= N; seed++) {
        const o = balancedStart(seed, n);
        expect(isValidStart(o)).toBe(true);
        expect(bitOf(START_CLASSES[n].quick, startCode(o))).toBe(false);
        if (startFavorsFirst(o)) first++;
      }
      expect(first / N, `${n} blocchi`).toBeGreaterThan(0.47);
      expect(first / N, `${n} blocchi`).toBeLessThan(0.53);
    }
  });
  it('a parità di seme esce sempre lo stesso totem, e la tabella coincide con il solutore su quel totem', () => {
    for (const n of [3, 5, 6]) {
      for (const seed of [1, 7, 99]) {
        expect(balancedStart(seed, n)).toEqual(balancedStart(seed, n));
      }
      const o = balancedStart(12345, n);
      expect(startFavorsFirst(o)).toBe(startingPlayerWins(o));
    }
  });
});
