import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canFear, canRage, canSleep, sleepMoves, turnCanWin, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 0): IState => ({ ...withSleep(createGameFrom(o, current), false, true, true, true), turn });
const rot = (g: IState) => sleepMoves(g).find((m) => m.steps > 0)!;

describe('Due azioni per turno', () => {
  it('ogni turno ha due azioni dello stesso giocatore; il primo turno: due rotazioni di un solo scatto, niente effetti', () => {
    let g = game([3, 1, 4, 4, 2, 5]);
    expect(g.sleep!.two).toBe(true);
    expect(sleepMoves(g).every((m) => m.steps === 1)).toBe(true); // solo rotazioni di uno scatto
    g = applySleepMove(g, rot(g));
    expect(g.current).toBe(0); // continua lo stesso giocatore
    expect(g.sleep!.act).toBe(1);
    expect(sleepMoves(g).every((m) => m.steps === 1)).toBe(true); // ancora il primo turno
    g = applySleepMove(g, rot(g));
    expect(g.current).toBe(1); // ora tocca all'altro
    expect(g.sleep!.act).toBe(0);
    // il secondo giocatore al suo primo turno può usare gli effetti e girare di più
    expect(sleepMoves(g).some((m) => m.steps === 0)).toBe(true);
    expect(sleepMoves(g).some((m) => m.steps > 1)).toBe(true);
  });

  it('al massimo un effetto per turno', () => {
    let g = game([3, 1, 4, 4, 2, 5], 0, 2);
    expect(canSleep(g) && canRage(g) && canFear(g)).toBe(true);
    g = applySleepMove(g, { pos: 1, steps: 0 }); // sonno come prima azione
    expect(g.current).toBe(0);
    expect(sleepMoves(g).every((m) => m.steps > 0)).toBe(true); // la seconda azione è una rotazione
    expect(canRage(g)).toBe(false);
    expect(canFear(g)).toBe(false);
  });

  it('l’effetto dura per tutto il turno dell’avversario, che nel suo turno non può usare effetti; poi finisce', () => {
    let g = game([3, 1, 4, 4, 2, 5], 0, 2);
    g = applySleepMove(g, { pos: 1, steps: 0 }); // il giocatore 0 addormenta la testa 1
    g = applySleepMove(g, rot(g)); // e gira (la sua seconda azione, con la testa che dorme)
    expect(g.current).toBe(1);
    expect(g.sleep!.sleeper).toBe(1); // dorme ancora durante il turno del giocatore 1
    expect(canSleep(g) || canRage(g) || canFear(g)).toBe(false);
    g = applySleepMove(g, rot(g)); // prima azione del giocatore 1: il dormiente è ancora lì
    expect(g.current).toBe(1);
    expect(g.sleep!.sleeper).toBe(1);
    g = applySleepMove(g, rot(g)); // seconda azione: il turno finisce
    expect(g.current).toBe(0);
    expect(g.sleep!.sleeper).toBe(-1); // si è svegliato
    expect(g.sleep!.sleepOwner).toBe(0);
  });

  it('la Rabbia usata per prima vale anche per la propria seconda azione', () => {
    let g = game([2, 4, 4, 1], 0, 2);
    g = applySleepMove(g, { pos: 3, steps: -1 }); // fa arrabbiare la testa 3
    expect(g.current).toBe(0);
    expect(g.sleep!.angry).toBe(3);
    // nessuna rotazione di questa seconda azione può allineare l'arrabbiato
    for (const m of sleepMoves(g)) {
      const n = applySleepMove(g, m);
      const closed = (o: readonly number[], l: number) => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
      for (const l of [3, 4]) if (l < 4 && !closed(g.o, l)) expect(closed(n.o, l)).toBe(false);
    }
  });

  it('il totem completato mentre un animale dorme: vince chi lo ha addormentato, anche se è lo stesso che muove', () => {
    // il giocatore 0 addormenta la testa 3 (già a 0) come prima azione e allinea il resto con la seconda: il totem è completo al suo risveglio, quindi vince lui
    let g = game([0, 0, 2, 0], 0, 2);
    g = applySleepMove(g, { pos: 3, steps: 0 });
    g = applySleepMove(g, { pos: 2, steps: 4 });
    expect(g.over).toBe(true);
    expect(g.winner).toBe(0);
    // chi allinea tutto mentre dorme un animale dell'avversario fa vincere l'avversario
    let h = game([0, 0, 2, 0], 0, 2);
    h = applySleepMove(h, { pos: 3, steps: 0 }); // 0 addormenta
    h = applySleepMove(h, { pos: 2, steps: 1 }); // 0 gira (seconda azione)
    expect(h.current).toBe(1);
    h = applySleepMove(h, { pos: 2, steps: 3 }); // 1 allinea tutto mentre il blocco 3 dorme
    expect(h.over).toBe(true);
    expect(h.winner).toBe(0);
  });

  it('chiudere il totem con la prima azione vince subito', () => {
    const g = game([0, 0, 0, 2], 0, 2);
    const n = applySleepMove(g, { pos: 3, steps: 4 });
    expect(n.over).toBe(true);
    expect(n.winner).toBe(0);
  });

  it('in 2500 partite casuali: sempre una mossa legale, i turni si alternano a coppie, le partite finiscono', () => {
    const rng = createRng(4242);
    let games = 0, ended = 0;
    for (let i = 0; i < 2500; i++) {
      const n = 4 + (i % 3);
      const o = Array.from({ length: n }, () => Math.floor(rng.next() * 6));
      if (o.every((v) => v === 0)) continue;
      let g = game(o, (i % 2) as 0 | 1, 0);
      games++;
      let k = 0;
      while (!g.over && k++ < 400) {
        const ms = sleepMoves(g);
        expect(ms.length).toBeGreaterThan(0);
        const me = g.current;
        const actBefore = g.sleep!.act;
        const next = applySleepMove(g, ms[Math.floor(rng.next() * ms.length)]);
        // se chi muove ha fatto la prima azione e il turno non è finito, continua lo stesso giocatore alla seconda
        const skipped = next.log.at(-1)?.skipped !== undefined; // l'avversario non aveva mosse: ha saltato e rigioca chi ha mosso (un turno nuovo)
        if (!next.over && actBefore === 0 && next.current === me && !skipped) expect(next.sleep!.act).toBe(1);
        if (!next.over && next.current !== me) expect(next.sleep!.act).toBe(0);
        g = next;
      }
      if (g.over) ended++;
    }
    expect(ended).toBe(games);
  });

  describe('bot Facile e Medio', () => {
    it('chiudono il totem se possono; il Medio lo chiude anche in due azioni', () => {
      const rng = createRng(1);
      const g = game([0, 0, 0, 2], 0, 2);
      for (const level of [0, 1]) expect(botSleepMove(g, level, () => rng.next())).toEqual({ pos: 3, steps: 4 });
      // [0,0,2,4]: servono due azioni (4 → 0 con 2 scatti, 2 → 0 con 4 scatti): il Medio comincia una delle due
      let ok = 0;
      for (let i = 0; i < 20; i++) {
        const first = botSleepMove(game([0, 0, 2, 4], 0, 2), 1, () => rng.next());
        const after = applySleepMove(game([0, 0, 2, 4], 0, 2), first);
        if (after.over || sleepMoves(after).some((m) => { const r = applySleepMove(after, m); return r.over && r.winner === 0; })) ok++;
      }
      expect(ok).toBe(20);
    });

    it('il Medio, alla seconda azione, non regala all’avversario una chiusura immediata se esiste una mossa sicura', () => {
      const rng = createRng(77);
      const oppFinishes = (n: IState) => !n.over && sleepMoves(n).some((m) => { if (m.steps <= 0) return false; const r = applySleepMove(n, m); return r.over && r.winner === n.current; });
      let checked = 0;
      for (let i = 0; i < 600; i++) {
        const n = 4 + (i % 3);
        const o = Array.from({ length: n }, () => Math.floor(rng.next() * 6));
        if (o.every((v) => v === 0)) continue;
        let g = game(o, (i % 2) as 0 | 1, 2);
        g = applySleepMove(g, rot(g)); // prima azione del turno
        if (g.over || g.sleep!.act !== 1) continue;
        const safe = sleepMoves(g).filter((m) => { const r = applySleepMove(g, m); return r.over ? r.winner === g.current : r.current === g.current || !oppFinishes(r); });
        if (!safe.length) continue;
        const m = botSleepMove(g, 1, () => rng.next());
        const r = applySleepMove(g, m);
        expect(r.over ? r.winner === g.current : r.current === g.current || !oppFinishes(r)).toBe(true);
        checked++;
      }
      expect(checked).toBeGreaterThan(100);
    });

    it('giocano partite intere sempre con mosse legali, entro il tempo', () => {
      for (const n of [4, 6]) {
        const rng = createRng(500 + n);
        let worst = 0;
        for (let i = 0; i < (n === 6 ? 8 : 20); i++) {
          const o = Array.from({ length: n }, () => Math.floor(rng.next() * 6));
          if (o.every((v) => v === 0)) continue;
          let g = game(o, (i % 2) as 0 | 1, 0);
          for (let k = 0; k < 300 && !g.over; k++) {
            const level = g.current === 0 ? 1 : 0;
            const t0 = Date.now();
            const m = botSleepMove(g, level, () => rng.next());
            worst = Math.max(worst, Date.now() - t0);
            expect(sleepMoves(g)).toContainEqual(m);
            g = applySleepMove(g, m);
          }
          expect(g.over).toBe(true);
        }
        expect(worst).toBeLessThan(1500);
      }
    }, 120_000);
  });

  it('turnCanWin (versione veloce) coincide con la ricerca esaustiva del turno', () => {
    const rng = createRng(2718);
    const brute = (g: IState, one: boolean): boolean => {
      const me = g.current;
      for (const m1 of sleepMoves(g)) {
        const r1 = applySleepMove(g, m1);
        if (r1.over && r1.winner === me) return true;
        if (one || r1.over || r1.current !== me || r1.sleep!.act !== 1 || g.sleep!.act === 1) continue;
        for (const m2 of sleepMoves(r1)) {
          const r2 = applySleepMove(r1, m2);
          if (r2.over && r2.winner === me) return true;
        }
      }
      return false;
    };
    let checked = 0, wins = 0;
    for (let i = 0; i < 1500; i++) {
      const n = 4 + (i % 3);
      const o = Array.from({ length: n }, () => Math.floor(rng.next() * 6));
      if (o.every((v) => v === 0)) continue;
      let g = game(o, (i % 2) as 0 | 1, 0);
      const steps = Math.floor(rng.next() * 14);
      for (let k = 0; k < steps && !g.over; k++) {
        const ms = sleepMoves(g);
        g = applySleepMove(g, ms[Math.floor(rng.next() * ms.length)]);
      }
      if (g.over) continue;
      for (const one of [false, true]) {
        const b = brute(g, one);
        expect(turnCanWin(g, one)).toBe(b);
        if (b) wins++;
      }
      checked++;
    }
    expect(checked).toBeGreaterThan(1000);
    expect(wins).toBeGreaterThan(30);
  }, 120_000);
});
