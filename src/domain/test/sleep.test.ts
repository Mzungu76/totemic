import { describe, expect, it } from 'vitest';
import { applyMove, balancedStart, createGame, createGameFrom, isFinished, isValidStart, startFavorsFirst, startingPlayerWins, type IState } from '../interlock/model';
import { quickPliesSleep } from '../interlock/startClassesSleep';
import { sleepStartResult, sleepStartingPlayerWins, applySleepMove, awakeGroups, botSleepMove, canSleep, canSleepAnimal, sleepLocked, sleepMaxSteps, sleepMoves, sleepMustWin, whyCannotFly, whyCannotRotate, whyNoMagicOn, withSleep, withVolo } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current)), turn });

describe('Sonno: regole', () => {
  it('al primo turno non si può addormentare e la rotazione è di un solo scatto', () => {
    const g = game([3, 1, 4, 4, 2, 5], 0, 0);
    expect(canSleep(g)).toBe(false);
    expect(sleepMoves(g).every((m) => m.steps === 1)).toBe(true);
    expect(() => applySleepMove(g, { pos: 2, steps: 0 })).toThrow();
  });

  it('addormentare sostituisce la rotazione, dura la sola mossa dell’avversario; uno a testa e mai lo stesso animale due volte', () => {
    let g = game([3, 1, 4, 4, 2, 5]);
    expect(canSleep(g)).toBe(true);
    g = applySleepMove(g, { pos: 3, steps: 0 });
    expect(g.sleep).toEqual({ sleeper: 3, left: 1, used: [true, false], slept: [3] });
    expect(g.o).toEqual([3, 1, 4, 4, 2, 5]); // nessuna rotazione
    expect(g.current).toBe(1);
    // finché dorme nessuno può addormentare un altro animale
    expect(canSleep(g)).toBe(false);
    expect(sleepMoves(g).some((m) => m.steps === 0)).toBe(false);
    // l'avversario muove: l'animale si risveglia; chi l'ha usato non ha più il suo sonno
    g = applySleepMove(g, sleepMoves(g)[0]);
    expect(g.sleep!.sleeper).toBe(-1);
    expect(g.current).toBe(0);
    expect(canSleep(g)).toBe(false);
    // ora il giocatore 0 muove e tocca al giocatore 1, che ha ancora il suo sonno: ma non può scegliere lo stesso animale
    g = applySleepMove(g, sleepMoves(g).find((m) => m.steps > 0)!);
    expect(g.current).toBe(1);
    expect(canSleep(g)).toBe(true);
    expect(canSleepAnimal(g, 3)).toBe(false);
    expect(canSleepAnimal(g, 2)).toBe(true);
    expect(sleepMoves(g).some((m) => m.steps === 0 && m.pos === 3)).toBe(false);
    expect(sleepMoves(g).filter((m) => m.steps === 0)).toHaveLength(5);
    expect(() => applySleepMove(g, { pos: 3, steps: 0 })).toThrow();
    g = applySleepMove(g, { pos: 2, steps: 0 });
    expect(g.sleep!.slept).toEqual([3, 2]);
    expect(g.sleep!.used).toEqual([true, true]);
  });

  it('chi dorme è un muro: divide il totem, non si scavalca e sopra di lui non ci sono limiti dal basso', () => {
    // blocchi 1 e 2 incollati (orientamento 1): se il blocco 2 dorme, il blocco 1 è un gruppo da solo (sotto il muro) e il 3 un altro (sopra)
    const sleeping = awakeGroups([0, 1, 1, 3], 2);
    expect(sleeping.map((g) => g.members)).toEqual([[0], [1], [3]]);
    const g1 = sleeping[1];
    expect(g1.below).toBe(5);
    expect(g1.above).toBe(Infinity); // niente blocco sopra con cui allinearsi: sopra c'è il muro
    expect(g1.max).toBe(5);
    const g3 = sleeping[2];
    expect(g3.belowIdx).toBe(-2); // sotto: il muro, non il Fuoco e nemmeno il blocco 1
    expect(g3.below).toBe(Infinity);
    expect(g3.anchored).toBe(false);
    expect(g3.max).toBe(5);
  });

  it('il caso segnalato: il gruppo sopra l’animale che dorme alla base non si ferma a 2 e non può allinearsi al Fuoco', () => {
    // il blocco 0 è a 1 scatto dal Fuoco (5) e dorme; sopra, tre blocchi incollati a lui (5)
    const gs = awakeGroups([5, 5, 5, 5], 0);
    expect(gs).toHaveLength(1);
    expect(gs[0].members).toEqual([1, 2, 3]);
    expect(gs[0].below).toBe(Infinity); // nessun allineamento «in basso»
    expect(gs[0].max).toBe(5); // tutti gli scatti, non solo quelli che arriverebbero al Fuoco
    let g = game([5, 5, 5, 5], 0, 1);
    g = applySleepMove(g, { pos: 0, steps: 0 });
    expect(sleepMaxSteps(g, 1)).toBe(5);
    const after = applySleepMove(g, { pos: 1, steps: 1 }); // il gruppo arriverebbe a 0 (il Fuoco), ma il blocco che dorme è in mezzo
    expect(after.o).toEqual([5, 0, 0, 0]);
    expect(after.log.at(-1)!.gluedBelow).toBe(false);
    expect(after.log.at(-1)!.broke).toBe(0); // il legame col blocco che dorme si spezza
  });

  it('un legame incollato si può rompere: il vicino ruota mentre dorme', () => {
    let g = game([0, 1, 1, 3], 0, 1);
    g = applySleepMove(g, { pos: 2, steps: 0 }); // il giocatore 0 addormenta il blocco 2
    g = applySleepMove(g, { pos: 1, steps: 2 }); // il giocatore 1 ruota il blocco 1 da solo
    expect(g.o).toEqual([0, 3, 1, 3]);
    expect(g.sleep!.sleeper).toBe(-1); // risvegliato: il legame 1–2 è rotto (3 ≠ 1)
    expect(sleepLocked(g.o, -1)).toEqual([true, false, false, false]);
  });

  it('se alla mossa dell\'avversario tutto si allinea mentre un animale dorme, il totem si completa al risveglio: vince chi l\'ha addormentato', () => {
    // l'animale che dorme è già allineato: l'avversario allinea gli altri, ma il totem è completo solo quando l'animale si sveglia, all'inizio del turno di chi l'ha addormentato
    let h = game([0, 0, 2, 0], 0, 1);
    h = applySleepMove(h, { pos: 3, steps: 0 }); // il giocatore 0 addormenta il blocco 3 (già a 0)
    h = applySleepMove(h, { pos: 2, steps: 4 }); // il giocatore 1 allinea l'altro blocco: tutti a 0
    expect(h.o).toEqual([0, 0, 0, 0]);
    expect(h.over).toBe(true);
    expect(h.winner).toBe(0);
    expect(h.log.at(-1)!.wakeWin).toBe(true);
    // senza animale che dorme chi allinea tutto vince, come sempre
    const k = applySleepMove(game([0, 0, 0, 2], 0, 1), { pos: 3, steps: 4 });
    expect(k.winner).toBe(0);
    expect(k.log.at(-1)!.wakeWin).toBeUndefined();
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
  it('niente allineamento attraverso l’animale che dorme: effetti e legami solo con il vicino adiacente', () => {
    // il bisonte (blocco 0) dorme; il blocco 1 (incollato a lui, a 5) ruota di 1 e arriva a 0 senza toccare il Fuoco
    let g = game([5, 5, 2, 3], 0, 1);
    g = applySleepMove(g, { pos: 0, steps: 0 });
    expect(sleepMaxSteps(g, 1)).toBe(3); // si ferma solo all'allineamento col blocco 2 (sopra)
    g = applySleepMove(g, { pos: 1, steps: 1 });
    expect(g.o).toEqual([5, 0, 2, 3]);
    const ev = g.log.at(-1)!;
    expect(ev.gluedBelow).toBe(false); // niente effetto «si allinea al Fuoco»
    expect(ev.broke).toBe(0); // il legame col blocco che dorme si spezza
    expect(g.sleep!.sleeper).toBe(-1);
    expect(sleepLocked(g.o, -1)).toEqual([false, false, false, false]);
  });

  it('un allineamento con il vicino adiacente resta vero (effetti e legame)', () => {
    let g = game([3, 1, 4, 4], 0, 1);
    g = applySleepMove(g, { pos: 3, steps: 0 }); // dorme il blocco 3
    const m = sleepMoves(g).find((x) => x.pos === 1 && x.steps === 2)!;
    expect(m).toBeTruthy();
    g = applySleepMove(g, m); // il blocco 1 (1+2=3) si allinea col blocco 0 (3), adiacente
    expect(g.log.at(-1)!.gluedBelow).toBe(true);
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
      expect(new Set(g.sleep!.slept).size).toBe(g.sleep!.slept.length); // nessun animale due volte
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

describe('Sonno: regola della torta', () => {
  it('chi inizia vince con il Sonno è un\'altra domanda rispetto al Classico (esiti diversi su parte dei totem)', () => {
    let different = 0;
    let total = 0;
    const rec = (a: number[]) => {
      if (a.length === 4) {
        if (!isValidStart(a)) return;
        total++;
        if (sleepStartingPlayerWins(a) !== startingPlayerWins(a)) different++;
        return;
      }
      for (let x = 0; x < 6; x++) rec([...a, x]);
    };
    rec([]);
    expect(total).toBe(1000);
    expect(different).toBeGreaterThan(100); // circa la metà degli esiti cambia
    expect(different).toBeLessThan(900);
  });
});

describe('Sonno: partenze equilibrate (tabelle generate)', () => {
  const decode = (code: number, n: number) => Array.from({ length: n }, (_, i) => Math.floor(code / 6 ** i) % 6);

  it('le tabelle coincidono con il solutore (se fallisce: npx tsx scripts/genStartsSleep.ts)', () => {
    for (const n of [4, 5]) { // a 3 teste si gioca senza effetti; a 6 il solutore esatto non regge: nessuna tabella
      const stride = n === 5 ? 97 : 1;
      let checked = 0;
      for (let code = 0; code < 6 ** n; code += stride) {
        const o = decode(code, n);
        if (!isValidStart(o)) continue;
        const r = sleepStartResult(o);
        expect(startFavorsFirst(o, true), `${n} blocchi, ${o.join(',')}`).toBe(r.win);
        checked++;
      }
      expect(checked).toBeGreaterThan(20);
    }
    expect(quickPliesSleep(6)).toBe(9);
  }, 600_000);

  it('con il Sonno le partenze equilibrate danno ragione a chi inizia circa una volta su due, a ogni altezza', () => {
    for (const n of [4, 5]) {
      let wins = 0;
      const total = 300;
      for (let seed = 1; seed <= total; seed++) {
        const o = balancedStart(seed * 7919, n, true);
        expect(isValidStart(o)).toBe(true);
        if (startFavorsFirst(o, true)) wins++;
      }
      expect(wins / total).toBeGreaterThan(0.42);
      expect(wins / total).toBeLessThan(0.58);
    }
  });
});


describe('perché una mossa non si può fare (messaggi)', () => {
  const angryGame = (o: number[], angry: number): IState => {
    const g = game(o, 0, 2);
    return { ...g, sleep: { ...g.sleep!, rage: true, rageUsed: [false, false], angry, slept: [angry] } };
  };

  it('una testa che non può ruotare perché si allineerebbe con quella arrabbiata lo dice (non «allineato al Fuoco»)', () => {
    const g = angryGame([2, 1, 0, 4], 1);
    expect(sleepMaxSteps(g, 2)).toBe(0);
    expect(whyCannotRotate(g, 2)).toEqual({ kind: 'rage', angry: 1, inGroup: false });
    // la testa arrabbiata stessa: nessuno scatto che non chiuda un suo collegamento
    expect(sleepMaxSteps(g, 1)).toBe(0);
    expect(whyCannotRotate(g, 1)).toEqual({ kind: 'rage', angry: 1, inGroup: true });
  });

  it('una testa che può ruotare non ha un motivo di blocco; il gruppo fermo sul Fuoco è «anchored»', () => {
    const g = angryGame([2, 1, 0, 4], 1);
    expect(sleepMaxSteps(g, 3)).toBeGreaterThan(0);
    expect(whyCannotRotate(g, 3).kind).toBe('other');
    expect(whyCannotRotate(game([0, 3, 1, 4, 2, 5]), 0).kind).toBe('anchored');
  });

  it('Fuoco per ultimo: l’unico scatto porterebbe il gruppo sul Fuoco', () => {
    const g = { ...withSleep(createGameFrom([5, 1, 2, 3], 0), true), turn: 2 };
    expect(sleepMaxSteps(g, 0)).toBe(0);
    expect(whyCannotRotate(g, 0)).toEqual({ kind: 'fire' });
  });

  it('chi dorme non ruota', () => {
    const g = applySleepMove(game([3, 1, 4, 4, 2, 5]), { pos: 3, steps: 0 });
    expect(whyCannotRotate(g, 3)).toEqual({ kind: 'sleeper' });
  });

  it('Volo: perché una testa non vola', () => {
    const g = withVolo({ ...game([2, 1, 0, 4, 3, 3]), turn: 3 });
    expect(whyCannotFly(g, 0)).toEqual({ kind: 'notBird' });
    expect(whyCannotFly(g, 5)).toEqual({ kind: 'aligned' });
  });

  it('Magie: una testa che ha già ricevuto una Magia lo dice; la Rabbia che riallineerebbe, anche', () => {
    const g = applySleepMove(game([3, 1, 4, 4, 2, 5]), { pos: 3, steps: 0 });
    expect(whyNoMagicOn(g, 'sleep', 3)).toBe('received');
    const r: IState = { ...game([2, 3, 4, 1, 5, 3]), sleep: { ...game([0, 0]).sleep!, rage: true, rageUsed: [false, false] } };
    expect(whyNoMagicOn(r, 'rage', 0)).toBe('aligns');
  });
});
