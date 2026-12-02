import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, sleepSolve, canFear, canRage, canSleep, groupAt, inOpening, isRounds, sleepMoves, stateLocks, withRounds } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (n: number, starter: 0 | 1 = 0): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter));
/** Giro in corso, apertura finita, con questi orientamenti. */
const playing = (o: number[], current: 0 | 1 = 0, pts: [number, number] = [0, 0], lap = 1): IState => {
  const g = game(o.length, current);
  return { ...g, o, turn: 9, sleep: { ...g.sleep!, open: o.map(() => 1), rounds: { pts, lap } } };
};

describe('Tre giri', () => {
  it('parte dal totem allineato con l’apertura; ognuno ha Sonno, Rabbia e Paura', () => {
    const g = game(4);
    expect(isRounds(g)).toBe(true);
    expect(g.o).toEqual([0, 0, 0, 0]);
    expect(inOpening(g)).toBe(true);
    expect(g.sleep!.rounds).toEqual({ pts: [0, 0], lap: 1 });
    const t1 = { ...g, turn: 1 };
    expect(canSleep(t1)).toBe(true);
    expect(canRage(t1)).toBe(true);
    expect(canFear(t1)).toBe(true);
    // in apertura una testa sola, senza tornare al Fuoco
    expect(sleepMoves(g).filter((m) => m.steps > 0)).toHaveLength(4 * 5);
  });

  it('chi completa il totem vince il giro: un punto, il totem torna allineato e il giro successivo lo inizia chi ha perso', () => {
    const s = playing([0, 0, 0, 5], 0);
    const n = applySleepMove(s, { pos: 3, steps: 1 });
    expect(n.over).toBe(false);
    expect(n.sleep!.rounds).toEqual({ pts: [1, 0], lap: 2 });
    expect(n.log.at(-1)!.lapWin).toBe(0);
    expect(n.log.at(-1)!.lapPts).toEqual([1, 0]);
    expect(n.o).toEqual([0, 0, 0, 0]);
    expect(inOpening(n)).toBe(true);
    expect(n.current).toBe(1);
  });

  it('chi arriva a 2 punti vince la partita; gli effetti usati non tornano', () => {
    const s0 = playing([0, 0, 0, 5], 0, [1, 0], 2);
    const s: IState = { ...s0, sleep: { ...s0.sleep!, used: [true, false], rageUsed: [true, false] } };
    const n = applySleepMove(s, { pos: 3, steps: 1 });
    expect(n.over).toBe(true);
    expect(n.winner).toBe(0);
    expect(n.sleep!.rounds!.pts).toEqual([2, 0]);
    // giro vinto dall'altro: si va al terzo, e gli effetti già usati restano usati
    const m = applySleepMove({ ...s, current: 1, sleep: { ...s.sleep!, rounds: { pts: [1, 0], lap: 2 } } }, { pos: 3, steps: 1 });
    expect(m.over).toBe(false);
    expect(m.sleep!.rounds).toEqual({ pts: [1, 1], lap: 3 });
    expect(m.sleep!.used).toEqual([true, false]);
    expect(m.sleep!.rageUsed).toEqual([true, false]);
    expect(m.current).toBe(0);
  });

  it('i bot giocano partite complete: finiscono sempre con un giocatore a 2 punti', () => {
    const rng = createRng(17);
    for (let k = 0; k < 6; k++) {
      let s = game(4, (k % 2) as 0 | 1);
      let guard = 0;
      while (!s.over && guard++ < 800) {
        const m = botSleepMove(s, k % 4, () => rng.next());
        expect(sleepMoves(s).some((x) => x.pos === m.pos && x.steps === m.steps && (x.to ?? -9) === (m.to ?? -9))).toBe(true);
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
      expect(Math.max(...s.sleep!.rounds!.pts)).toBe(2);
      expect(s.sleep!.rounds!.pts[s.winner as 0 | 1]).toBe(2);
    }
  }, 120_000);

  it('effetti degli allineamenti: partono per ogni collegamento che compare ai bordi del gruppo (anche alla fine dell’apertura)', () => {
    const rng = createRng(3);
    let checked = 0;
    for (let k = 0; k < 120; k++) {
      let s = withRounds(createGameFrom([1, 1, 1, 1, 1], (k % 2) as 0 | 1));
      let guard = 0;
      while (!s.over && guard++ < 600) {
        const all = sleepMoves(s);
        const rots = all.filter((m) => m.steps > 0);
        const m = rots.length && rng.next() < 0.9 ? rots[Math.floor(rng.next() * rots.length)] : all[Math.floor(rng.next() * all.length)];
        const g = m.steps > 0 ? (inOpening(s) ? { lo: m.pos, hi: m.pos } : groupAt(s, m.pos)) : null;
        const lb = stateLocks(s);
        const n = applySleepMove(s, m);
        const ev = n.log.at(-1)!;
        if (g && ev.lapWin === undefined && !n.over && ev.skipped === undefined) {
          const la = stateLocks(n);
          expect(ev.gluedBelow).toBe(la[g.lo] && !lb[g.lo]);
          expect(ev.gluedAbove).toBe(g.hi + 1 < la.length && la[g.hi + 1] && !lb[g.hi + 1]);
          checked++;
        }
        s = n;
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 120_000);

  it('la mossa che chiude l’apertura e allinea due teste fa partire l’effetto', () => {
    const g = game(5);
    const s: IState = { ...g, o: [5, 0, 2, 5, 4], turn: 6, sleep: { ...g.sleep!, open: [5, 0, 2, 5, 4] } };
    const n = applySleepMove(s, { pos: 1, steps: 2 }); // l'ultima testa lascia il Fuoco e si allinea a quella sopra (2)
    expect(inOpening(n)).toBe(false);
    expect(n.log.at(-1)!.gluedAbove).toBe(true);
  });

  it('il bot conosce l\'apertura: a 4 teste non la chiude in un totem perso se può evitarlo', () => {
    // apertura con tre teste già mosse: si cerca una posizione in cui chiuderla perde (calcolo esatto) e c'è un'alternativa
    const base = withRounds(createGameFrom([1, 1, 1, 1], 0), 2);
    let found = 0;
    for (let code = 0; code < 6 ** 4 && found < 3; code++) {
      const open = [0, 1, 2, 3].map((i) => Math.floor(code / 6 ** i) % 6);
      if (open.filter((u) => u === 0).length !== 1) continue;
      const s: IState = { ...base, turn: 4, o: [...open], sleep: { ...base.sleep!, open: [...open] } };
      const rots = sleepMoves(s).filter((m) => m.steps > 0);
      const closes = (m: { pos: number; steps: number }) => !inOpening(applySleepMove(s, m));
      const closing = rots.filter(closes);
      const other = rots.filter((m) => !closes(m));
      if (!other.length || !closing.length) continue;
      if (!closing.every((m) => sleepSolve(applySleepMove(s, m)).win)) continue; // ogni chiusura lascia all'avversario un totem vinto
      found++;
      const m = botSleepMove(s, 3, () => 0.5);
      expect(m.steps > 0 && closes(m), `${open.join(',')}: ${JSON.stringify(m)}`).toBe(false);
    }
    expect(found).toBe(3);
  }, 120_000);
});
