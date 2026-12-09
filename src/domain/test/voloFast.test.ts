import { describe, expect, it } from 'vitest';
import { isOver, labApply, labMoves, labStart, type LabMove, type LabState } from '../../lab/engine';
import { mulberry } from '../../lab/stats';
import { VOLO_RULES } from '../interlock/voloBot';
import { apply, gen, keyOf, toLabMove, toSt } from '../interlock/voloFast';

const str = (m: LabMove) => JSON.stringify(m);

describe('motore compatto del Volo', () => {
  it('stesse mosse e stessi esiti del motore del laboratorio (partite a caso, 4–6 teste)', () => {
    for (const n of [4, 5, 6]) {
      const rand = mulberry(11 + n);
      let checked = 0;
      for (let g = 0; g < 60; g++) {
        let s: LabState = labStart(VOLO_RULES, n, (g % 2) as 0 | 1);
        while (!isOver(s)) {
          const lab = labMoves(VOLO_RULES, s);
          if (!s.opening) {
            const st = toSt(s);
            const fast = gen(st);
            expect(fast.map((m) => str(toLabMove(m))).sort(), JSON.stringify(s)).toEqual(lab.map(str).sort());
            for (const m of fast) {
              const t = labApply(VOLO_RULES, s, toLabMove(m));
              const nx = apply(st, m);
              if (t.winner !== -1) expect(nx.res).toBe(t.winner === s.cur ? 1 : -1);
              else if (!t.draw) {
                expect(nx.res).toBe(0);
                expect(nx.again).toBe(t.cur === s.cur);
                expect(keyOf(nx.s)).toBe(keyOf(toSt(t)));
              }
              const me = s.cur, other = me === 0 ? 1 : 0;
              expect([nx.kM, nx.kO]).toEqual([t.tok![me], t.tok![other]]);
              checked++;
            }
          }
          s = labApply(VOLO_RULES, s, lab[Math.floor(rand() * lab.length)]);
        }
      }
      expect(checked).toBeGreaterThan(1000);
    }
  }, 120_000);
});
