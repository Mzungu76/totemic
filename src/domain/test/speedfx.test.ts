import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canChase, canSleep, chaseTargets, groupAt, isSpeedFx, sleepMoves, withSpeedFx } from '../interlock/sleep';
import { progressOfState } from '../interlock/laps';
import { sfxNexts, sfxSolve, sfxValueAfter, type SfxSt } from '../interlock/speedfx';
import { createRng } from '../model/rng';

const game = (n: number, starter: 0 | 1 = 0): IState => withSpeedFx(createGameFrom(Array.from({ length: n }, () => 1), starter));
/** Partita con un avanzamento dato (0..12 per testa); `closed` se il primo giro è già chiuso. */
const at = (c: number[], opt: { closed?: boolean; current?: 0 | 1 } = {}): IState => {
  const g = game(c.length, opt.current ?? 0);
  return { ...g, o: c.map((x) => x % 6), turn: 9, sleep: { ...g.sleep!, laps: c.map((x) => Math.floor(x / 6)), ...(opt.closed ? { closed: true } : {}) } };
};

describe('Speed con effetti: regole', () => {
  it('parte come Speed; tutti e due hanno il Sonno, ma nel primo giro non si usa', () => {
    const g = game(4);
    expect(isSpeedFx(g)).toBe(true);
    expect(progressOfState(g)).toEqual([0, 0, 0, 0]);
    const s = at([2, 4, 5, 1]);
    expect(canSleep(s)).toBe(false);
    expect(canChase(s)).toBe(false);
    expect(sleepMoves(s).every((m) => m.steps > 0)).toBe(true);
  });

  it('chi chiude il primo giro sceglie il premio: tiene il Sonno o prende l’Inseguimento', () => {
    const s = at([6, 6, 5, 7]);
    const n = applySleepMove(s, { pos: 2, steps: 1 }); // l'ultima testa arriva al Fuoco
    expect(n.log.at(-1)!.closeLap).toBe(true);
    expect(n.current).toBe(0); // resta di turno per scegliere
    expect(n.sleep!.pick).toBe(0);
    expect(sleepMoves(n)).toEqual([{ pos: 0, steps: -6, to: 0 }, { pos: 0, steps: -6, to: 1 }]);
    const swap = applySleepMove(n, { pos: 0, steps: -6, to: 1 });
    expect(swap.current).toBe(1);
    expect(swap.sleep!.used).toEqual([true, false]); // il Sonno è stato scambiato
    expect(swap.sleep!.chaseUsed).toEqual([false, true]);
    expect(swap.log.at(-1)!.pick).toBe('chase');
    // ora l'avversario può usare il suo Sonno
    expect(canSleep(swap)).toBe(true);
    const keep = applySleepMove(n, { pos: 0, steps: -6, to: 0 });
    expect(keep.sleep!.used).toEqual([false, false]);
    expect(keep.sleep!.chaseUsed).toEqual([true, true]);
  });

  it("il Sonno: l'animale non c'è per la mossa dell'avversario, sopra di lui nessun limite dal basso; poi si sveglia", () => {
    const s = at([8, 10, 7, 9], { closed: true });
    const n = applySleepMove(s, { pos: 1, steps: 0 });
    expect(n.sleep!.sleeper).toBe(1);
    expect(groupAt(n, 1)).toBeNull();
    expect(groupAt(n, 2)!.max).toBe(2); // 7 → al massimo 9 (la testa sopra)
    const m = applySleepMove(n, { pos: 2, steps: 2 });
    expect(m.sleep!.sleeper).toBe(-1);
  });

  it("l'Inseguimento: una testa gira da sola, poi una sopra di lei (non arrivata); scatti liberi", () => {
    const s0 = at([8, 12, 7, 9], { closed: true });
    const s: IState = { ...s0, sleep: { ...s0.sleep!, used: [true, false], chaseUsed: [false, true] } };
    expect(canChase(s)).toBe(true);
    expect(chaseTargets(s, 0)).toEqual([2, 3]); // la testa arrivata (12) non si insegue
    const n = applySleepMove(s, { pos: 0, steps: -4, to: 3, r: [4, 3] });
    expect(progressOfState(n)).toEqual([12, 12, 7, 12]);
    expect(n.sleep!.chaseUsed).toEqual([true, true]);
    expect(() => applySleepMove(s, { pos: 0, steps: -4, to: 3, r: [5, 1] })).toThrow(); // oltre l'arrivo
  });

  it('le partite casuali finiscono sempre con tutte le teste a 12', () => {
    const rng = createRng(21);
    for (const n of [4, 5]) {
      for (let k = 0; k < 30; k++) {
        let s = game(n, (k % 2) as 0 | 1);
        let guard = 0;
        while (!s.over && guard++ < 400) {
          const ms = sleepMoves(s);
          expect(ms.length).toBeGreaterThan(0);
          s = applySleepMove(s, ms[Math.floor(rng.next() * ms.length)]);
        }
        expect(progressOfState(s)).toEqual(Array.from({ length: n }, () => 12));
      }
    }
  });
});

describe('Speed con effetti: valori esatti (confronto con il motore indipendente dell’analisi)', () => {
  const expected: Record<number, { win: boolean; plies: number; winning: number }> = {
    4: { win: false, plies: 42, winning: 0 },
    5: { win: true, plies: 47, winning: 3 },
  };
  for (const [nStr, exp] of Object.entries(expected)) {
    const n = Number(nStr);
    it(`${n} teste: ${exp.win ? 'vince chi inizia' : 'vince il secondo'} in ${exp.plies} mezzi turni`, () => {
      const start: SfxSt = { c: Array.from({ length: n }, () => 0), sl: -1, own: 1, opp: 1, closed: false };
      expect(sfxSolve(start)).toEqual({ win: exp.win, plies: exp.plies });
      expect(sfxNexts(start).filter((nx) => sfxValueAfter(nx).win)).toHaveLength(exp.winning);
    }, 120_000);
  }
});

describe('Speed con effetti: bot', () => {
  it('i bot giocano partite complete senza mosse illegali (scelta del premio compresa)', () => {
    const rng = createRng(8);
    for (let k = 0; k < 8; k++) {
      let s = game(4, (k % 2) as 0 | 1);
      let picks = 0;
      while (!s.over) {
        const m = botSleepMove(s, k % 4, () => rng.next());
        expect(sleepMoves(s).some((x) => x.pos === m.pos && x.steps === m.steps && (x.to ?? -9) === (m.to ?? -9) && (x.r?.[0] ?? 0) === (m.r?.[0] ?? 0) && (x.r?.[1] ?? 0) === (m.r?.[1] ?? 0))).toBe(true);
        if (m.steps === -6) picks++;
        s = applySleepMove(s, m);
      }
      expect(picks).toBe(1);
      expect(progressOfState(s).every((x) => x === 12)).toBe(true);
    }
  }, 60_000);
});
