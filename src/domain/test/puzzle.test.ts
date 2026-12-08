import { describe, expect, it } from 'vitest';
import { createGameFrom, isFinished, mustWin, solve, startingPlayerWins, turnGroup, legalMoves, winningMoves } from '../interlock/model';
import { dateKeyOf, fxPuzzleSolution, NO_OBVIOUS_FROM, puzzleFor, VOLO_FROM, puzzleGame, puzzleNumber, puzzleSolution, starsFor, winnerAlignsBoth, winningFirstMoves } from '../interlock/puzzle';
import { applySleepMove, botSleepMove, sleepMoves, sleepSolve } from '../interlock/sleep';

describe('solve', () => {
  it('è coerente con mustWin e conta i mezzi turni', () => {
    for (const o of [[3, 1, 4, 2], [2, 5, 1, 4, 3], [1, 3, 5, 2, 4, 1]]) {
      const r = solve(o);
      expect(r.win).toBe(mustWin(o));
      if (r.win) expect(r.plies % 2).toBe(1);
    }
    expect(solve([0, 0, 0, 0])).toEqual({ win: false, plies: 0 });
  });
  it('chi vince con la mossa giusta chiude esattamente nei mezzi turni previsti', () => {
    const o = [3, 1, 4, 2, 5];
    const r = solve(o);
    if (!r.win) return;
    let cur = o;
    let left = r.plies;
    while (!isFinished(cur)) {
      const mv = legalMoves(cur).find((m) => {
        const n = turnGroup(cur, m);
        const s = solve(n);
        return isFinished(n) || (!s.win && s.plies === left - 1);
      });
      expect(mv).toBeTruthy();
      cur = turnGroup(cur, mv!);
      left--;
      if (isFinished(cur)) break;
      const reply = legalMoves(cur).reduce((a, m) => (solve(turnGroup(cur, m)).plies >= solve(turnGroup(cur, a)).plies ? m : a));
      cur = turnGroup(cur, reply);
      left--;
    }
    expect(left).toBe(0);
  });
});

describe('startingPlayerWins', () => {
  it('con la regola della prima mossa dà un esito per ogni partenza', () => {
    expect(typeof startingPlayerWins([3, 1, 4, 2])).toBe('boolean');
  });
});

describe('Makoka del giorno', () => {
  it('è lo stesso per tutti nello stesso giorno e diverso nei giorni diversi', () => {
    const a = puzzleFor('2026-11-26');
    expect(puzzleFor('2026-11-26')).toEqual(a);
    expect(puzzleFor('2026-11-27').o).not.toEqual(a.o);
  });
  it('ha una vittoria forzata, una sola mossa d\'apertura vincente e il numero di mosse del livello', () => {
    for (const key of ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']) {
      const p = puzzleFor(key);
      const r = solve(p.o);
      expect(r.win).toBe(true);
      expect((r.plies + 1) / 2).toBe(p.moves);
      expect(winningFirstMoves(p.o)).toBe(1);
      expect(isFinished(p.o)).toBe(false);
      expect(createGameFrom(p.o, 0).current).toBe(0);
    }
  });
  it('lunedì è più facile di domenica', () => {
    expect(puzzleFor('2026-11-23').moves).toBeLessThan(puzzleFor('2026-11-29').moves);
    expect(puzzleFor('2026-11-23').blocks).toBeLessThanOrEqual(puzzleFor('2026-11-29').blocks);
  });
  it('numera i puzzle dal 25 novembre 2026 e calcola le stelle', () => {
    expect(puzzleNumber('2026-11-25')).toBe(1);
    expect(puzzleNumber('2026-12-25')).toBe(31);
    expect(dateKeyOf(new Date('2026-11-25T23:59:00Z'))).toBe('2026-11-25');
    expect(starsFor(1, 5, 5)).toBe(3);
    expect(starsFor(1, 9, 5)).toBe(2);
    expect(starsFor(3, 5, 5)).toBe(2);
    expect(starsFor(3, 9, 5)).toBe(1);
  });
});

describe('soluzione del Makoka del giorno', () => {
  it('è la linea perfetta: mosse vincenti di chi risolve contro la difesa più lunga, fino al Makoka', () => {
    for (const key of ['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-29']) {
      const p = puzzleFor(key);
      const line = puzzleSolution(p.o);
      expect(line.length).toBe(2 * p.moves - 1);
      let o = [...p.o];
      line.forEach((m, i) => {
        if (i % 2 === 0) expect(winningMoves(o).some((w) => w.pos === m.pos && w.steps === m.steps)).toBe(true);
        o = turnGroup(o, m);
      });
      expect(isFinished(o)).toBe(true);
    }
  });
});

describe('niente mossa vincente ovvia', () => {
  it('i puzzle già giocati non cambiano (27 novembre) e dal 28 la mossa vincente non allinea sotto e sopra insieme', () => {
    expect(puzzleFor('2026-11-27').o).toEqual([5, 3, 2, 2, 3, 1]);
    expect(winnerAlignsBoth(puzzleFor('2026-11-27').o)).toBe(true); // era il caso facile
    for (let d = 0; d < 10; d++) {
      const key = new Date(Date.UTC(2026, 10, 28 + d)).toISOString().slice(0, 10);
      if (key >= VOLO_FROM) break; // dal 9 dicembre gli enigmi hanno il Volo (sotto)
      const p = puzzleFor(key);
      expect(key >= NO_OBVIOUS_FROM).toBe(true);
      if (p.fx) continue; // gli enigmi con gli effetti hanno le loro regole (sotto)
      expect(winnerAlignsBoth(p.o), key).toBe(false);
      expect(winningFirstMoves(p.o), key).toBe(1);
    }
  });
});

describe('Makoka del giorno con gli effetti (dal 2 dicembre 2026)', () => {
  it('martedì, giovedì, venerdì e sabato: si vince in 2–3 mosse solo usando gli effetti, con una sola prima mossa giusta', () => {
    const days = ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-08'];
    for (const key of days) {
      const p = puzzleFor(key);
      expect(p.fx).toBeTruthy();
      expect(p.moves).toBeGreaterThanOrEqual(2);
      expect(p.moves).toBeLessThanOrEqual(3);
      const s = puzzleGame(p);
      const v = sleepSolve(s);
      expect(v.win).toBe(true);
      expect((v.plies + 1) / 2).toBe(p.moves);
      // con le sole rotazioni non si vince così presto
      const cl = solve(p.o);
      expect(cl.win && (cl.plies + 1) / 2 <= p.moves).toBe(false);
      // la linea perfetta usa un effetto e finisce con il Makoka entro le mosse dell'enigma
      const line = fxPuzzleSolution(p);
      expect(line.some((m, k) => k % 2 === 0 && m.steps <= 0)).toBe(true);
      const end = line.reduce(applySleepMove, s);
      expect(end.over).toBe(true);
      expect(end.winner).toBe(0);
      expect(end.log.filter((e) => e.player === 0).length).toBe(p.moves);
    }
  }, 120_000);

  it('i giorni passati restano com’erano (nessun effetto prima del 2 dicembre) e gli altri giorni sono classici', () => {
    expect(puzzleFor('2026-11-24').fx).toBeUndefined();
    expect(puzzleFor('2026-12-01').fx).toBeUndefined(); // martedì, ma prima del 2 dicembre
    expect(puzzleFor('2026-12-07').fx).toBeUndefined(); // lunedì
    expect(puzzleFor('2026-12-06').fx).toBeUndefined(); // domenica
    expect(puzzleFor('2026-12-05').fx).toEqual({ sleep: true, rage: true });
    expect(puzzleFor('2026-12-03').fx).toEqual({ rage: true }); // giovedì: niente Paura negli enigmi // sabato: due effetti
  });
});

describe('Makoka del giorno con il Volo (dal 9 dicembre 2026)', () => {
  it('i giorni fino all’8 dicembre restano identici (l’8 molti avevano ancora la versione senza Volo)', () => {
    const before: [string, number[]][] = [
      ['2026-12-01', [5, 3, 5, 5]],
      ['2026-12-02', [3, 3, 2, 2, 3]],
      ['2026-12-03', [4, 3, 3, 3]],
      ['2026-12-05', [3, 0, 5, 3]],
      ['2026-12-06', [5, 3, 3, 0, 2, 2]],
      ['2026-12-07', [4, 5, 3, 3]],
      ['2026-12-08', [4, 4, 4, 5]],
    ];
    for (const [key, o] of before) {
      const p = puzzleFor(key);
      expect(p.o, key).toEqual(o);
      expect(p.volo).toBeUndefined();
      expect(p.perm).toBeUndefined();
    }
  });

  it('una settimana di enigmi: vittoria forzata nel numero di mosse, una sola prima mossa giusta, qualcuno vola, al massimo 5 teste', () => {
    for (let d = 0; d < 7; d++) {
      const key = new Date(Date.UTC(2026, 11, 9 + d)).toISOString().slice(0, 10);
      const p = puzzleFor(key);
      expect(p.volo, key).toBe(true);
      expect(p.blocks).toBeLessThanOrEqual(5);
      expect(p.perm!.slice().sort()).toEqual([...Array(p.blocks).keys()]);
      const s = puzzleGame(p);
      expect(s.sleep!.volo).toBe(true);
      const v = sleepSolve(s);
      expect(v.win, key).toBe(true);
      expect((v.plies + 1) / 2).toBe(p.moves);
      if (p.fx) expect(p.moves).toBeLessThanOrEqual(4);
      const line = fxPuzzleSolution(p);
      expect(line.some((m) => m.steps === -4), key).toBe(true);
      if (p.fx) expect(line.some((m, k) => k % 2 === 0 && m.steps <= 0 && m.steps !== -4)).toBe(true);
      const end = line.reduce(applySleepMove, s);
      expect(end.over && end.winner === 0).toBe(true);
      expect(end.log.filter((e) => e.player === 0).length).toBe(p.moves);
      if (!p.fx) {
        // una sola mossa vincente (non solo la più rapida)
        const wins = sleepMoves(s).filter((m) => {
          const nx = applySleepMove(s, m);
          return nx.over ? nx.winner === 0 : nx.current === 0 ? sleepSolve(nx).win : !sleepSolve(nx).win;
        });
        expect(wins.length, key).toBe(1);
      }
    }
  }, 120_000);

  it('il Maestro difende con le regole del Volo (anche lui vola) e non regala l’enigma', () => {
    const p = puzzleFor('2026-12-09');
    let s = puzzleGame(p);
    const line = fxPuzzleSolution(p);
    // le mie mosse della linea perfetta contro le risposte del Maestro: la vittoria resta forzata
    s = applySleepMove(s, line[0]);
    for (let i = 0; i < 40 && !s.over; i++) {
      if (s.current === 1) s = applySleepMove(s, botSleepMove(s, 3, () => 0.5));
      else {
        const best = sleepMoves(s).find((m) => {
          const nx = applySleepMove(s, m);
          return nx.over ? nx.winner === 0 : nx.current === 0 ? sleepSolve(nx).win : !sleepSolve(nx).win;
        })!;
        s = applySleepMove(s, best);
      }
    }
    expect(s.over && s.winner === 0).toBe(true);
  });
});
