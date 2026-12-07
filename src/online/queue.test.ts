import { describe, expect, it } from 'vitest';
import { searchWindow } from './protocol';
import { compatible, pairAll, pickOpponent, type QueueEntry } from './queue';

const e = (rating: number, at = 0, key = '6-lune'): QueueEntry => ({ key, rating, at });

describe('coda per bravura', () => {
  it('la fascia parte stretta e si allarga con l’attesa, fino a un tetto', () => {
    expect(searchWindow(0)).toBe(60);
    expect(searchWindow(10_000)).toBe(180);
    expect(searchWindow(10 * 60_000)).toBe(900);
  });
  it('stesse scelte e bravura vicina: si gioca subito; lontana: solo dopo un po’', () => {
    expect(compatible(e(1300), e(1340), 0)).toBe(true);
    expect(compatible(e(1300), e(1340, 0, '5-lune'), 0)).toBe(false);
    expect(compatible(e(1000, 0), e(1400, 0), 1000)).toBe(false);
    expect(compatible(e(1000, 0), e(1400, 0), 30_000)).toBe(true);
  });
  it('sceglie il più vicino; a parità chi aspetta da più tempo', () => {
    const others = [e(1380, 5), e(1320, 9), e(1280, 1)];
    expect(pickOpponent(e(1300, 10), others, 10)).toBe(2);
    expect(pickOpponent(e(2000, 10), others, 10)).toBe(-1);
  });
  it('accoppia chi aspetta quando la fascia si è allargata', () => {
    const list = [e(1000, 0), e(1500, 0), e(1020, 5_000)];
    expect(pairAll(list, 6_000)).toEqual([[0, 2]]);
    expect(pairAll([e(1000, 0), e(1500, 0)], 1_000)).toEqual([]);
    expect(pairAll([e(1000, 0), e(1500, 0)], 60_000)).toEqual([[0, 1]]);
  });
  it('chi deve aspettare (ha abbandonato spesso) non si accoppia finché l’attesa non è finita', () => {
    expect(compatible(e(1300, 30_000), e(1300, 0), 10_000)).toBe(false);
    expect(compatible(e(1300, 30_000), e(1300, 0), 30_000)).toBe(true);
    expect(pickOpponent(e(1300, 0), [e(1300, 30_000)], 1_000)).toBe(-1);
  });
});
