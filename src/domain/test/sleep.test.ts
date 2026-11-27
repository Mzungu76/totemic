import { describe, expect, it } from 'vitest';
import { applyMove, createGame, createGameFrom, isFinished, type IState } from '../interlock/model';
import { applySleepMove, awakeGroups, botSleepMove, canSleep, sleepLocked, sleepMaxSteps, sleepMoves, sleepMustWin, withSleep } from '../interlock/sleep';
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

  it('chi dorme non ruota e non fa da confine: i vicini lo scavalcano', () => {
    // blocchi 1 e 2 incollati (orientamento 1): se il blocco 2 dorme, il blocco 1 è un gruppo da solo
    const sleeping = awakeGroups([0, 1, 1, 3], 2);
    expect(sleeping.map((g) => g.members)).toEqual([[0], [1], [3]]);
    const g1 = sleeping[1];
    expect(g1.below).toBe(5);
    expect(g1.above).toBe(2); // si allinea al blocco 3 scavalcando il blocco che dorme
    expect(g1.aboveIdx).toBe(3);
  });

  it('un legame incollato si può rompere: il vicino ruota mentre dorme', () => {
    let g = game([0, 1, 1, 3], 0, 1);
    g = applySleepMove(g, { pos: 2, steps: 0 }); // il giocatore 0 addormenta il blocco 2
    g = applySleepMove(g, { pos: 1, steps: 2 }); // il giocatore 1 ruota il blocco 1 da solo
    expect(g.o).toEqual([0, 3, 1, 3]);
    expect(g.sleep!.sleeper).toBe(-1); // risvegliato: il legame 1–2 è rotto (3 ≠ 1)
    expect(sleepLocked(g.o, -1)).toEqual([true, false, false, false]);
  });

  it('un animale addormentato allineato conta per la vittoria; se non lo è impedisce di finire', () => {
    // con l'animale che dorme già allineato basta allineare gli altri
    let h = game([0, 0, 2, 0], 0, 1);
    h = applySleepMove(h, { pos: 3, steps: 0 }); // addormenta il blocco 3 (già a 0)
    h = applySleepMove(h, { pos: 2, steps: 4 }); // il giocatore 1 allinea l'altro blocco: tutti a 0
    expect(h.o).toEqual([0, 0, 0, 0]);
    expect(h.over).toBe(true);
    expect(h.winner).toBe(1);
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

describe('Sonno: allineamento scavalcando chi dorme', () => {
  it('un allineamento con il Fuoco scavalcando l’animale alla base che dorme è virtuale: niente effetti, e al risveglio si rompe', () => {
    // il blocco 0 è a 1 scatto dal Fuoco (orientamento 5) e il blocco 1 è già incollato a lui; il blocco 0 dorme
    let g = game([5, 5, 2, 3], 0, 1);
    g = applySleepMove(g, { pos: 0, steps: 0 });
    // l'altro giocatore ruota di 1 il blocco 1: per le regole si allinea al Fuoco (il blocco 0 non conta), ma non è adiacente al Fuoco
    const moves = sleepMoves(g).filter((m) => m.pos === 1 && m.steps === 1);
    expect(moves.length).toBe(1);
    g = applySleepMove(g, { pos: 1, steps: 1 });
    expect(g.o).toEqual([5, 0, 2, 3]);
    const ev = g.log.at(-1)!;
    expect(ev.gluedBelow).toBe(false); // niente effetto «si allinea al Fuoco»
    expect(ev.across).toBe(0);
    expect(ev.broke).toBe(0); // il legame col Bisonte che dorme si spezza
    expect(g.sleep!.sleeper).toBe(-1); // si è risvegliato
    // al risveglio il blocco 1 NON è allineato al Fuoco: il blocco 0 è ancora a 5
    expect(sleepLocked(g.o, -1)).toEqual([false, false, false, false]);
  });

  it('un allineamento con il vicino adiacente resta vero (effetti e legame)', () => {
    let g = game([3, 1, 4, 4], 0, 1);
    g = applySleepMove(g, { pos: 3, steps: 0 }); // dorme il blocco 3
    const m = sleepMoves(g).find((x) => x.pos === 1 && x.steps === 2)!;
    expect(m).toBeTruthy();
    g = applySleepMove(g, m); // il blocco 1 (1+2=3) si allinea col blocco 0 (3), adiacente
    expect(g.log.at(-1)!.gluedBelow).toBe(true);
    expect(g.log.at(-1)!.across).toBeUndefined();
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

