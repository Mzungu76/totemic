import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, canChase, canChaseAnimal, chaseApply, chaseTargets, effectOfAnimal, sleepMoves, sleepMustWin, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current), false, true, false, false, true), turn });
const chaseMoves = (g: IState) => sleepMoves(g).filter((m) => m.steps === -4);

describe('Inseguimento (due rotazioni a piacere)', () => {
  it('non alla prima mossa e solo se è attivo', () => {
    expect(canChase(game([1, 2, 3, 4], 0, 0))).toBe(false);
    expect(chaseMoves(game([1, 2, 3, 4], 0, 0))).toHaveLength(0);
    expect(canChase(game([1, 2, 3, 4]))).toBe(true);
    const plain: IState = { ...withSleep(createGameFrom([1, 2, 3, 4], 0), false, true), turn: 1 };
    expect(chaseMoves(plain)).toHaveLength(0);
    expect(() => applySleepMove(plain, { pos: 0, steps: -4, to: 1, r: [1, 1] })).toThrow();
  });

  it('l\'inseguitore sceglie un inseguito tra le teste che gli stanno sopra; la cima ruota da sola', () => {
    const g = game([1, 2, 3, 4]);
    expect(chaseTargets(g, 0)).toEqual([1, 2, 3]);
    expect(chaseTargets(g, 2)).toEqual([3]);
    expect(chaseTargets(g, 3)).toEqual([]);
    for (const m of chaseMoves(g)) {
      if (m.pos === 3) expect(m.to).toBe(-1);
      else expect(m.to).toBeGreaterThan(m.pos);
      expect(m.r![0]).toBeGreaterThanOrEqual(1);
      expect(m.r![0]).toBeLessThanOrEqual(5);
    }
    // 3 + 2 + 1 inseguiti possibili per 25 combinazioni di scatti, più la cima con 5 scatti
    expect(chaseMoves(g)).toHaveLength((3 + 2 + 1) * 25 + 5);
  });

  it('le due teste ruotano da sole degli scatti scelti: staccano allineamenti e ne creano di nuovi', () => {
    // [0, 2, 2, 5]: la testa 1 è allineata con la 2; la 3 (5) ruota di 3 e si allinea con loro
    const g = game([0, 2, 2, 5]);
    const m = { pos: 1, steps: -4, to: 3, r: [1, 3] as [number, number] };
    const n = applySleepMove(g, m);
    expect(n.o).toEqual([0, 3, 2, 2]); // la 1 si è staccata dalla 2 (ora 3), la 3 si è allineata con la 2 (5+3=8→2)
    expect(n.o).toEqual(chaseApply(g.o, 1, 3, [1, 3]));
    // solo l'inseguitore riceve l'effetto
    expect(effectOfAnimal(n, 1)).toBe('chase');
    expect(effectOfAnimal(n, 3)).toBeNull();
    expect(n.sleep!.slept).toEqual([1]);
    expect(n.sleep!.chaseUsed).toEqual([true, false]);
    expect(n.current).toBe(1);
  });

  it('se le due rotazioni completano il totem si vince subito', () => {
    // [0, 3, 0, 0]: la testa 1 ruota di 3 e il totem è tutto a zero (la 2 e la 3 non servono: l'inseguito ruota di 0 non esiste, quindi si cerca un caso a due teste)
    const g = game([0, 3, 4, 0]);
    // la 1 (3) ruota di 3 → 0, la 2 (4) ruota di 2 → 0
    const m = { pos: 1, steps: -4, to: 2, r: [3, 2] as [number, number] };
    expect(sleepMoves(g).some((x) => x.pos === 1 && x.steps === -4 && x.to === 2 && x.r![0] === 3 && x.r![1] === 2)).toBe(true);
    const n = applySleepMove(g, m);
    expect(n.o).toEqual([0, 0, 0, 0]);
    expect(n.over).toBe(true);
    expect(n.winner).toBe(0);
    // la cima da sola: [0, 0, 0, 3] ruota di 3
    const top = game([0, 0, 0, 3]);
    const w = applySleepMove(top, { pos: 3, steps: -4, to: -1, r: [3, 0] });
    expect(w.over).toBe(true);
    expect(w.winner).toBe(0);
  });

  it('mosse non valide: inseguito sotto l\'inseguitore, scatti fuori da 1–5, inseguito mancante', () => {
    const g = game([1, 2, 3, 4]);
    expect(() => applySleepMove(g, { pos: 2, steps: -4, to: 1, r: [1, 1] })).toThrow(); // l'inseguito sta sotto
    expect(() => applySleepMove(g, { pos: 0, steps: -4, to: 1, r: [0, 1] })).toThrow();
    expect(() => applySleepMove(g, { pos: 0, steps: -4, to: 1, r: [1, 6] })).toThrow();
    expect(() => applySleepMove(g, { pos: 0, steps: -4, to: -1, r: [1, 0] })).toThrow(); // c'è qualcuno sopra: va scelto
    expect(() => applySleepMove(g, { pos: 3, steps: -4, to: 2, r: [1, 1] })).toThrow(); // la cima non insegue nessuno
  });

  it('un animale che ha già ricevuto un effetto non può essere inseguitore; una volta per giocatore', () => {
    let g = game([1, 2, 3, 4]);
    const m = chaseMoves(g)[0];
    g = applySleepMove(g, m);
    if (!g.over) {
      expect(canChase(g)).toBe(true); // tocca all'altro
      expect(canChaseAnimal(g, m.pos)).toBe(false);
      expect(chaseMoves(g).every((x) => x.pos !== m.pos)).toBe(true);
    }
  });

  it('il solutore compatto concorda con il motore (Sonno, Rabbia e Inseguimento)', () => {
    let checked = 0;
    let withChase = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const rng = createRng(seed * 11);
      const o = [1 + (seed % 5), (seed * 3) % 6, (seed * 5) % 6, (seed * 7 + 1) % 6];
      if (o.every((x) => x === 0)) continue;
      let g = game(o, (seed % 2) as 0 | 1, 0);
      for (let ply = 0; ply < 24 && !g.over; ply++) {
        const moves = sleepMoves(g);
        if (g.turn > 0) {
          const win = sleepMustWin(g);
          const some = moves.some((m) => {
            const n = applySleepMove(g, m);
            if (n.over) return n.winner === g.current;
            return n.current === g.current ? sleepMustWin(n) : !sleepMustWin(n);
          });
          expect(some, `seed ${seed}, mezzo turno ${ply}`).toBe(win);
          checked++;
          if (g.sleep!.chaseUsed?.some(Boolean)) withChase++;
        }
        const fx = moves.filter((m) => m.steps <= 0);
        const pool = fx.length && rng.next() < 0.5 ? fx : moves;
        g = applySleepMove(g, pool[Math.floor(rng.next() * pool.length)]);
      }
    }
    expect(checked).toBeGreaterThan(30);
    expect(withChase).toBeGreaterThan(0);
  }, 600_000);
});
