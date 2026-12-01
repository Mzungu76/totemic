import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../../domain/interlock/model';
import { withLaps } from '../../domain/interlock/sleep';
import { totemFor } from '../../domain/model/constants';
import { totemBlocks } from './totemBlocks';

/** Partita «Due giri» con un avanzamento dato (0..12 per testa). */
const at = (c: number[]): IState => {
  const g = withLaps(createGameFrom(c.map(() => 1), 0));
  return { ...g, o: c.map((x) => x % 6), turn: 5, sleep: { ...g.sleep!, laps: c.map((x) => Math.floor(x / 6)) } };
};

describe('Due giri: colori delle teste', () => {
  it('desaturate fino al Fuoco compreso (avanzamento 6), colori normali dal primo scatto oltre il Fuoco', () => {
    const blocks = totemBlocks(at([6, 5, 7, 12]), totemFor(4), [0, 0, 0, 0], [0, 1, 2, 3]);
    expect(blocks.map((b) => !!b.lapPending)).toEqual([true, true, false, false]);
  });

  it('all\u2019inizio sono tutte desaturate; nelle altre partite nessuna', () => {
    expect(totemBlocks(at([0, 0, 0, 0]), totemFor(4), [0, 0, 0, 0], [0, 1, 2, 3]).every((b) => b.lapPending)).toBe(true);
    const plain: IState = createGameFrom([1, 2, 3, 4], 0);
    expect(totemBlocks(plain, totemFor(4), [0, 0, 0, 0], [0, 1, 2, 3]).some((b) => b.lapPending)).toBe(false);
  });
});
