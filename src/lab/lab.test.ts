import { describe, expect, it } from 'vitest';
import { createGameFrom } from '../domain/interlock/model';
import { applySleepMove, sleepMoves, withRounds } from '../domain/interlock/sleep';
import { isOver, labApply, labMoves, labPlay, labStart, shiftAllowed, type LabRules } from './engine';
import { exactStats, solve } from './solver';
import { measure, mulberry } from './stats';

const BASE: LabRules = { id: 'b', name: 'Base', kind: 'lab', opening: true, shift: 'none', shiftBreaks: true, shiftLimit: 0 };
const UP: LabRules = { ...BASE, id: 'su', shift: 'up' };
const key = (ms: { pos: number; steps: number }[]) => ms.map((m) => `${m.pos}:${m.steps}`).sort().join(' ');

describe('laboratorio: motore', () => {
  it('senza «Sposta» è il gioco base ufficiale (stesse mosse, stessa fine)', () => {
    for (const n of [4, 5, 6]) {
      for (let g = 0; g < 30; g++) {
        const rand = mulberry(g + n * 100);
        let a = labStart(BASE, n, 0);
        let b = withRounds(createGameFrom(new Array(n).fill(0), 0), 1, 0);
        while (!isOver(a)) {
          const la = labMoves(BASE, a).map((m) => (m.k === 'turn' ? { pos: m.pos, steps: m.steps } : { pos: -1, steps: -1 }));
          expect(key(la)).toBe(key(sleepMoves(b)));
          const m = la[Math.floor(rand() * la.length)];
          a = labApply(BASE, a, { k: 'turn', ...m });
          b = applySleepMove(b, m);
          expect(a.o).toEqual(b.o);
        }
        expect(b.over).toBe(true);
        expect(a.winner).toBe(b.winner);
      }
    }
  });

  it('«Sposta»: solo teste non allineate, solo nella direzione permessa, mai in apertura', () => {
    const s = { ...labStart(UP, 5, 0), opening: false, o: [0, 0, 3, 1, 1] };
    // base e testa 1 allineate al Fuoco, 3 e 4 allineate fra loro: si sposta solo la testa 2, e solo in su
    const sh = labMoves(UP, s).filter((m) => m.k === 'shift');
    expect(sh.map((m) => (m.k === 'shift' ? `${m.from}>${m.to}` : ''))).toEqual(['2>3', '2>4']);
    // senza rompere allineamenti non si infila tra 3 e 4
    expect(shiftAllowed({ shift: 'up', shiftBreaks: false }, s.o, 2, 3)).toBe(false);
    expect(shiftAllowed({ shift: 'up', shiftBreaks: false }, s.o, 2, 4)).toBe(true);
    expect(shiftAllowed({ shift: 'down', shiftBreaks: true }, s.o, 2, 3)).toBe(false);
    // la testa mantiene l'orientamento, le altre scivolano, e l'animale si sposta con lei
    const n = labPlay(UP, s, { k: 'shift', from: 2, to: 4 });
    expect(n.o).toEqual([0, 0, 1, 1, 3]);
    expect(n.perm).toEqual([0, 1, 3, 4, 2]);
    expect(labMoves(UP, labStart(UP, 5, 0)).some((m) => m.k === 'shift')).toBe(false);
  });

  it('con il limite, dopo N spostamenti non se ne fanno altri', () => {
    const L1 = { ...UP, shiftLimit: 1 };
    const s = { ...labStart(L1, 5, 0), opening: false, o: [0, 0, 3, 1, 1], shifts: [1, 0] as [number, number] };
    expect(labMoves(L1, s).some((m) => m.k === 'shift')).toBe(false);
    expect(labMoves(L1, { ...s, cur: 1 }).some((m) => m.k === 'shift')).toBe(true);
  });
});

describe('laboratorio: analisi e misure', () => {
  it('gioco base a 4 teste: 1.966 posizioni, vince chi inizia, nessuna patta', () => {
    const sol = solve(BASE, 4, labStart(BASE, 4, 0))!;
    const st = exactStats(BASE, sol);
    expect(st.states).toBe(1966);
    expect(st.startValue).toBe('first');
    expect(st.drawShare).toBe(0);
  });
  it('«Sposta in su» senza limite: chi sta perdendo può girare in tondo (patta col gioco perfetto)', () => {
    const st = exactStats(UP, solve(UP, 4, labStart(UP, 4, 0))!);
    expect(st.startValue).toBe('draw');
    expect(st.drawShare).toBeGreaterThan(0.5);
  });
  it('misura completa (4 teste, poche partite)', () => {
    const m = measure({ ...UP, shiftLimit: 2 }, 4, 4);
    expect(m.exact?.startValue).toBeDefined();
    expect(m.ladder).toHaveLength(3);
    expect(m.mirror.games).toBe(4);
  });
});
