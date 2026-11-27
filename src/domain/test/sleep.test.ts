import { describe, expect, it } from 'vitest';
import { applyMove, createGame, createGameFrom, isFinished, type IState } from '../interlock/model';
import { allGroups, applySleepMove, awakeGroups, botSleepMove, canSleep, sleepMaxSteps, sleepMoves, sleepMustWin, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current)), turn });

describe('Sonno: regole', () => {
  it('al primo turno non si può addormentare e la rotazione è di un solo scatto', () => {
    const g = game([3, 1, 4, 4, 2, 5], 0, 0);
    expect(canSleep(g)).toBe(false);
    expect(sleepMoves(g).every((m) => m.steps === 1)).toBe(true);
    expect(() => applySleepMove(g, { pos: 2, steps: 0 })).toThrow();
  });

  it('addormentare sostituisce la rotazione, dura la sola mossa dell’avversario e si usa una volta per giocatore', () => {
    let g = game([3, 1, 4, 4, 2, 5]);
    expect(canSleep(g)).toBe(true);
    g = applySleepMove(g, { pos: 3, steps: 0 });
    expect(g.sleep).toEqual({ sleeper: 3, left: 1, used: [true, false] });
    expect(g.o).toEqual([3, 1, 4, 4, 2, 5]); // nessuna rotazione
    expect(g.current).toBe(1);
    // finché dorme nessuno può addormentare un altro animale
    expect(canSleep(g)).toBe(false);
    expect(sleepMoves(g).some((m) => m.steps === 0)).toBe(false);
    // l'avversario muove: l'animale si risveglia
    const m = sleepMoves(g)[0];
    g = applySleepMove(g, m);
    expect(g.sleep!.sleeper).toBe(-1);
    // ora il giocatore 1 può addormentare (è il suo turno?) -> tocca al giocatore 0, che ha già usato il suo
    expect(g.current).toBe(0);
    expect(canSleep(g)).toBe(false);
  });

  it('chi dorme è congelato con il suo gruppo e non si allinea: i vicini si fermano un passo prima del suo orientamento', () => {
    // blocchi 1 e 2 incollati (orientamento 1): se il blocco 2 dorme, resta fermo tutto il gruppo {1,2}
    const all = allGroups([0, 1, 1, 3], 2);
    expect(all.map((g) => g.members)).toEqual([[0], [1, 2], [3]]);
    expect(all[1].frozen).toBe(true);
    expect(all[1].max).toBe(0);
    expect(awakeGroups([0, 1, 1, 3], 2).map((g) => g.members)).toEqual([[0], [3]]);
    // il blocco 3 (a 3) ha sotto il gruppo che dorme (a 1): il suo orientamento è a 4 scatti, ma non si può raggiungere: massimo 3
    const g3 = all[2];
    expect(g3.below).toBe(4);
    expect(g3.max).toBe(3);
    expect(g3.blocked).toBe(false);
  });

  it('il caso segnalato: il gruppo sopra l’animale che dorme alla base non si allinea al Fuoco e non fa un giro completo', () => {
    // il blocco 0 (5, a 1 scatto dal Fuoco) dorme; sopra, tre blocchi incollati a 1
    const gs = awakeGroups([5, 1, 1, 1], 0);
    expect(gs).toHaveLength(1);
    expect(gs[0].members).toEqual([1, 2, 3]);
    expect(gs[0].belowIdx).toBe(0); // sotto c'è chi dorme, non il Fuoco
    expect(gs[0].below).toBe(4); // il suo orientamento è a 4 scatti: non lo si raggiunge
    expect(gs[0].max).toBe(3);
    let g = game([5, 1, 1, 1], 0, 1);
    g = applySleepMove(g, { pos: 0, steps: 0 });
    expect(sleepMaxSteps(g, 1)).toBe(3);
    expect(() => applySleepMove(g, { pos: 1, steps: 4 })).toThrow(); // 4 scatti = raggiungerebbe l'orientamento di chi dorme
    const after = applySleepMove(g, { pos: 1, steps: 3 });
    expect(after.o).toEqual([5, 4, 4, 4]);
    expect(after.log.at(-1)!.gluedBelow).toBe(false);
  });

  it('un gruppo a un solo scatto da chi dorme resta bloccato; uno incollato a chi dorme resta fermo con lui', () => {
    const blocked = awakeGroups([5, 4, 4, 4], 0);
    expect(blocked[0].blocked).toBe(true);
    expect(blocked[0].max).toBe(0);
    const g = applySleepMove(game([5, 4, 4, 4], 0, 1), { pos: 0, steps: 0 });
    expect(g.log.at(-1)!.skipped).toBe(1); // nessuna rotazione possibile: l'altro giocatore salta il turno
    expect(g.sleep!.sleeper).toBe(-1);
    // incollato: il gruppo {1,2} dorme con il blocco 2 e non si muove
    const glued = applySleepMove(game([0, 1, 1, 3], 0, 1), { pos: 2, steps: 0 });
    expect(() => applySleepMove(glued, { pos: 1, steps: 1 })).toThrow();
    expect(sleepMaxSteps(glued, 1)).toBe(0);
  });

  it('finché un animale dorme nessuno può chiudere il totem: l’ultimo gruppo non può raggiungere l’orientamento di chi dorme', () => {
    // il blocco 3 dorme già a 0 (allineato): il blocco 2 (a 2) sarebbe l'ultimo da allineare, ma è suo vicino e si ferma un passo prima
    const k = applySleepMove(game([0, 0, 2, 0], 0, 1), { pos: 3, steps: 0 });
    expect(k.over).toBe(false);
    expect(k.log.at(-1)!.skipped).toBeUndefined();
    expect(sleepMaxSteps(k, 2)).toBe(3); // servirebbero 4 scatti
    expect(() => applySleepMove(k, { pos: 2, steps: 4 })).toThrow();
    // se il sonno non è più attivo (si è risvegliato) si può chiudere
    const woke = applySleepMove(k, { pos: 2, steps: 3 });
    expect(woke.sleep!.sleeper).toBe(-1);
    expect(woke.o).toEqual([0, 0, 5, 0]);
    const done = applySleepMove(woke, { pos: 2, steps: 1 });
    expect(done.over).toBe(true);
    expect(done.o).toEqual([0, 0, 0, 0]);
  });

  it('chi non ha mosse salta il turno: l\'animale che dorme si sveglia e muove ancora chi ha appena mosso', () => {
    // tutti a 0 tranne il blocco 3 (a 2): chi lo addormenta lascia l'altro senza mosse
    let g = game([0, 0, 0, 2], 0, 1);
    g = applySleepMove(g, { pos: 3, steps: 0 });
    expect(g.over).toBe(false);
    expect(g.current).toBe(0); // l'avversario ha saltato il turno: muove ancora il giocatore 0
    expect(g.log.at(-1)!.skipped).toBe(1);
    expect(g.sleep!.sleeper).toBe(-1); // l'animale si è svegliato
    expect(g.sleep!.used).toEqual([true, false]);
    // ora il giocatore 0 può allineare il blocco 3 e vincere
    g = applySleepMove(g, { pos: 3, steps: 4 });
    expect(g.over).toBe(true);
    expect(g.winner).toBe(0);
  });

  it('senza sonno usato la partita con sleep è identica al Classico', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let a = createGame(seed * 6151, undefined, 5);
      let b = withSleep(a);
      const rng = createRng(seed);
      while (!a.over) {
        const ms = sleepMoves({ ...b, turn: 0 }); // turn 0: nessun sonno nelle mosse
        const m = ms[Math.floor(rng.next() * ms.length)];
        void m;
        const rot = sleepMoves(b).filter((x) => x.steps > 0);
        const mv = rot[Math.floor(rng.next() * rot.length)];
        a = applyMove(a, mv);
        b = applySleepMove(b, mv);
        expect(b.o).toEqual(a.o);
        expect(b.over).toBe(a.over);
        expect(b.winner).toBe(a.winner);
      }
      expect(isFinished(b.o)).toBe(true);
    }
  });
});

describe('Sonno: allineamenti vicino a chi dorme', () => {
  it('l’allineamento con un vicino normale resta vero, con chi dorme non si fa', () => {
    // dorme il blocco 3 (con il 2, incollato): il blocco 1 (a 1) arriva a 3 e si incolla al blocco 0 (a 3), ma non può raggiungere il 4 di chi dorme
    let g = game([3, 1, 4, 4], 0, 1);
    g = applySleepMove(g, { pos: 3, steps: 0 });
    expect(sleepMaxSteps(g, 1)).toBe(2);
    expect(() => applySleepMove(g, { pos: 1, steps: 3 })).toThrow();
    g = applySleepMove(g, { pos: 1, steps: 2 });
    expect(g.log.at(-1)!.gluedBelow).toBe(true);
    expect(g.log.at(-1)!.gluedAbove).toBe(false);
  });
});

describe('Sonno: solutore e bot', () => {
  it('il massimo di scatti segue i gruppi svegli', () => {
    const g = game([3, 1, 4, 4, 2, 5]);
    for (const grp of awakeGroups(g.o, -1)) expect(sleepMaxSteps(g, grp.lo)).toBe(grp.max);
  });

  it('partite complete tra bot: sempre legali e terminano; il vincitore ha un totem tutto a 0 o l’avversario è senza mosse', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let g = withSleep(createGame(seed * 7919, undefined, 5));
      const rng = createRng(seed);
      let plies = 0;
      while (!g.over && plies < 400) {
        const m = botSleepMove(g, [0, 1, 2, 3][seed % 4], () => rng.next());
        g = applySleepMove(g, m);
        plies++;
      }
      expect(g.over).toBe(true);
      expect(g.winner).not.toBe(-1);
      expect(g.sleep!.used.filter(Boolean).length).toBeLessThanOrEqual(2);
    }
  });

  it('il Maestro vince da posizione vinta contro un bot casuale', () => {
    let wins = 0;
    let games = 0;
    for (let seed = 1; seed <= 16; seed++) {
      let g = withSleep(createGame(seed * 104729, undefined, 5));
      const rng = createRng(seed);
      const master = (seed % 2) as 0 | 1;
      while (!g.over) {
        const m = g.current === master ? botSleepMove(g, 3, () => rng.next()) : botSleepMove(g, 0, () => rng.next());
        g = applySleepMove(g, m);
      }
      games++;
      if (g.winner === master) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(games - 2);
  });

  it('sleepMustWin è coerente: se vince, esiste una mossa che porta a una posizione persa per l’avversario', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const g = { ...withSleep(createGame(seed * 31337, undefined, 4)), turn: 1 };
      const win = sleepMustWin(g);
      const some = sleepMoves(g).some((m) => {
        const n = applySleepMove(g, m);
        return n.over || !sleepMustWin(n);
      });
      expect(some).toBe(win);
    }
  });
});

describe('Sonno: i bot capiscono la variante', () => {
  const opponentFinishes = (s: IState) => !s.over && sleepMoves(s).some((m) => {
    const n = applySleepMove(s, m);
    return n.over && n.winner === s.current; // anche per mancanza di mosse dell'altro
  });

  it('Medio e Difficile non regalano mai la vittoria in una mossa se hanno un\'alternativa (anche scavalcando chi dorme, anche col sonno dell\'avversario)', () => {
    let checked = 0;
    for (const level of [1, 2]) {
      for (let seed = 1; seed <= 25; seed++) {
        let g = withSleep(createGame(seed * 7919 + level, undefined, 4 + (seed % 2)));
        const rng = createRng(seed * 31 + level);
        let plies = 0;
        while (!g.over && plies < 200) {
          const m = botSleepMove(g, level, () => rng.next());
          const next = applySleepMove(g, m);
          if (opponentFinishes(next)) {
            const alternative = sleepMoves(g).some((x) => {
              const n = applySleepMove(g, x);
              return n.over || !opponentFinishes(n);
            });
            expect(alternative, `livello ${level}, seed ${seed}, mezzo turno ${plies}: ha regalato la partita con un'alternativa`).toBe(false);
            checked++;
          }
          g = next;
          if (!g.over) g = applySleepMove(g, botSleepMove(g, 3, () => rng.next()));
          plies += 2;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('un bot non spreca il sonno a caso: a livello Difficile è usato di rado quando esiste una rotazione sicura', () => {
    let sleeps = 0;
    let decisions = 0;
    for (let seed = 1; seed <= 30; seed++) {
      let g = withSleep(createGame(seed * 104729, undefined, 5));
      const rng = createRng(seed);
      let plies = 0;
      while (!g.over && plies < 200) {
        const m = botSleepMove(g, 2, () => rng.next());
        if (m.steps === 0) sleeps++;
        decisions++;
        g = applySleepMove(g, m);
        if (!g.over) g = applySleepMove(g, botSleepMove(g, 3, () => rng.next()));
        plies += 2;
      }
    }
    expect(sleeps).toBeLessThan(decisions * 0.2);
  });
});

describe('Sonno: coerenza tra regole e solutore', () => {
  it('il solutore concorda con le regole dell’app (anche con un animale che dorme e con il salto del turno)', () => {
    let checked = 0;
    let withSleeper = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let g = withSleep(createGame(seed * 6151, undefined, 4 + (seed % 2)));
      const rng = createRng(seed);
      for (let ply = 0; ply < 40 && !g.over; ply++) {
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
          if (g.sleep!.sleeper >= 0) withSleeper++;
        }
        g = applySleepMove(g, moves[Math.floor(rng.next() * moves.length)]);
      }
    }
    expect(checked).toBeGreaterThan(200);
    expect(withSleeper).toBeGreaterThan(5);
  });
});

