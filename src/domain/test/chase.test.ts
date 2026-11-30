import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, canChase, chaseOptions, effectOfAnimal, sleepMoves, sleepMustWin, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current), false, true, false, false, true), turn });
const chaseMoves = (g: IState) => sleepMoves(g).filter((m) => m.steps === -4);

describe('Inseguimento (doppio allineamento)', () => {
  it('non alla prima mossa e solo se è attivo', () => {
    expect(canChase(game([1, 2, 3, 4], 0, 0))).toBe(false);
    expect(chaseMoves(game([1, 2, 3, 4], 0, 0))).toHaveLength(0);
    expect(canChase(game([1, 2, 3, 4]))).toBe(true);
    const plain: IState = { ...withSleep(createGameFrom([1, 2, 3, 4], 0), false, true), turn: 1 };
    expect(chaseMoves(plain)).toHaveLength(0);
    expect(() => applySleepMove(plain, { pos: 0, steps: -4, to: -1 })).toThrow();
  });

  it('due rotazioni, ognuna fino al primo allineamento; solo l\'inseguitore riceve l\'effetto', () => {
    // [0, 2, 2, 5, 1]: la testa in posizione 3 (5) si allinea con la 4 (1) in 2 scatti ... si prova su un totem semplice
    const g = game([3, 1, 4, 2]);
    const moves = chaseMoves(g);
    expect(moves.length).toBeGreaterThan(0);
    for (const m of moves) {
      const n = applySleepMove(g, m);
      expect(effectOfAnimal(n, m.pos)).toBe('chase');
      // nessun'altra testa riceve l'effetto
      const marked = n.sleep!.slept.length - g.sleep!.slept.length;
      expect(marked).toBe(1);
      expect(n.sleep!.chaseUsed).toEqual([true, false]);
      expect(n.current).toBe(n.over ? 0 : 1);
      expect(n.sleep!.sleeper).toBe(-1);
    }
  });

  it('due gruppi diversi, ognuno fino al suo allineamento: può chiudere il totem; il secondo non può essere il gruppo dell\'inseguitore', () => {
    // si cerca, tra tutti i totem da 4 teste, uno chiudibile con l'Inseguimento ma non con una mossa sola
    let found: { o: number[]; m: { pos: number; steps: number; to?: number } } | null = null;
    for (let c = 0; c < 6 ** 4 && !found; c++) {
      const o = [0, 1, 2, 3].map((i) => Math.floor(c / 6 ** i) % 6);
      if (o.every((x) => x === 0)) continue;
      const g = game(o);
      const normal = sleepMoves(g).some((m) => m.steps > 0 && applySleepMove(g, m).over);
      const m = chaseMoves(g).find((x) => x.to !== -1 && applySleepMove(g, x).over);
      if (!normal && m) found = { o, m };
    }
    expect(found).not.toBeNull();
    const g = game(found!.o);
    const n = applySleepMove(g, found!.m);
    expect(n.o).toEqual([0, 0, 0, 0]);
    expect(n.winner).toBe(0);
    // il secondo gruppo non contiene mai l'inseguitore (dopo la sua mossa)
    for (const m of chaseMoves(g)) {
      if (m.to === -1) continue;
      const opt = chaseOptions(g, m.pos)!;
      expect(opt.seconds).toContain(m.to);
    }
    // [0,2,2,4]: l'ultima testa si allinea al gruppo di mezzo, ma l'unico altro gruppo (la base) è già sul Fuoco: la seconda azione è sprecata
    const w = game([0, 2, 2, 4]);
    expect(chaseOptions(w, 3)!.seconds).toEqual([]);
    expect(chaseMoves(w).filter((x) => x.pos === 3)).toEqual([{ pos: 3, steps: -4, to: -1 }]);
  });

  it('con una sola azione possibile la mossa si fa lo stesso, sprecata (to = −1)', () => {
    // un solo gruppo mobile: [0,0,0,3] → il gruppo in cima si allinea in 3 scatti e chiude: la prima azione completa il totem
    const win = game([0, 0, 0, 3]);
    const m = chaseMoves(win);
    expect(m).toEqual([{ pos: 3, steps: -4, to: -1 }]);
    expect(applySleepMove(win, m[0]).over).toBe(true);
    // senza secondo gruppo ma senza finire: [0, 2, 2, 5]? il gruppo (2,2) si allinea con la 5: nessun altro gruppo mobile dopo
    const g = game([0, 1, 1, 4]);
    const waste = chaseMoves(g).filter((x) => x.to === -1);
    for (const mv of waste) expect(applySleepMove(g, mv).over).toBe(false);
  });

  it('gerarchia: l\'inseguitore insegue solo chi gli sta sopra; la testa in cima non può inseguire nessuno', () => {
    const g = game([3, 1, 4, 2]);
    for (const m of chaseMoves(g)) if (m.to !== -1) expect(m.to).toBeGreaterThan(m.pos);
    for (let p = 0; p < 4; p++) {
      const opt = chaseOptions(g, p);
      if (opt) for (const t of opt.seconds) expect(t).toBeGreaterThan(p);
    }
    // la cima (posizione 3) non ha nessuno sopra di sé: se insegue, la seconda azione è sempre sprecata
    for (const m of chaseMoves(g).filter((x) => x.pos === 3)) expect(m.to).toBe(-1);
    // dalla base si può inseguire chiunque stia sopra
    const base = game([0, 2, 4, 1].map((v, i) => (i === 0 ? 5 : v)));
    const fromBase = chaseOptions(base, 0);
    if (fromBase) for (const t of fromBase.seconds) expect(t).toBeGreaterThan(0);
  });

  it('un animale che ha già ricevuto un effetto non può essere inseguitore; una volta per giocatore', () => {
    let g = game([3, 1, 4, 2]);
    const m = chaseMoves(g)[0];
    g = applySleepMove(g, m);
    if (!g.over) {
      expect(canChase(g)).toBe(true); // tocca all'altro
      const m2 = chaseMoves(g).find((x) => x.pos !== m.pos);
      expect(m2).toBeDefined();
      expect(chaseMoves(g).every((x) => x.pos !== m.pos)).toBe(true);
    }
  });

  it('il solutore compatto concorda con il motore (Sonno, Rabbia e Inseguimento)', () => {
    let checked = 0;
    let withChase = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const rng = createRng(seed * 11);
      const o = [1 + (seed % 5), (seed * 3) % 6, (seed * 5) % 6, (seed * 7 + 1) % 6];
      if (o.every((x) => x === 0)) continue;
      let g = game(o, (seed % 2) as 0 | 1, 0);
      for (let ply = 0; ply < 30 && !g.over; ply++) {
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
    expect(checked).toBeGreaterThan(50);
    expect(withChase).toBeGreaterThan(0);
  }, 300_000);
});
