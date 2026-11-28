import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canRage, canRageAnimal, canSleepAnimal, horizonVerdict, sleepMaxSteps, sleepMoves, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current), false, true), turn });
const FIX = [3, 1, 4, 4, 2, 5];

describe('Rabbia (variante di prova)', () => {
  it('non si usa alla prima mossa, e le mosse speciali compaiono solo con la variante', () => {
    expect(canRage(game(FIX, 0, 0))).toBe(false);
    expect(sleepMoves(game(FIX, 0, 0)).every((m) => m.steps > 0)).toBe(true);
    expect(canRage(game(FIX))).toBe(true);
    expect(sleepMoves(game(FIX)).filter((m) => m.steps === -1)).toHaveLength(6);
    const plain: IState = { ...withSleep(createGameFrom(FIX, 0)), turn: 1 };
    expect(sleepMoves(plain).some((m) => m.steps === -1)).toBe(false);
    expect(() => applySleepMove(plain, { pos: 2, steps: -1 })).toThrow();
  });

  it('una volta per giocatore; un solo effetto per animale; una sola condizione attiva', () => {
    let g = game(FIX);
    g = applySleepMove(g, { pos: 2, steps: -1 });
    expect(g.sleep!.angry).toBe(2);
    expect(g.sleep!.rageUsed).toEqual([true, false]);
    // finché c'è un animale arrabbiato nessuno può fare azioni speciali
    expect(canRage(g)).toBe(false);
    expect(sleepMoves(g).every((m) => m.steps > 0)).toBe(true);
    // l'avversario muove: la rabbia passa
    g = applySleepMove(g, sleepMoves(g)[0]);
    expect(g.sleep!.angry).toBe(-1);
    // chi aveva fatto arrabbiare non può farlo di nuovo; chi no può, ma non sull'animale già colpito
    g = applySleepMove(g, sleepMoves(g).find((m) => m.steps > 0)!);
    expect(g.current).toBe(1);
    expect(canRage(g)).toBe(true);
    expect(canRageAnimal(g, 2)).toBe(false);
    expect(canSleepAnimal(g, 2)).toBe(false); // un animale riceve un solo effetto (anche il sonno)
    expect([0, 1, 3, 4, 5].some((i) => canRageAnimal(g, i))).toBe(true);
  });

  it('se l’animale è allineato con un vicino si stacca di uno scatto', () => {
    const g = game(FIX); // Lupo (2) e Puma (3) sono allineati a 4
    const n = applySleepMove(g, { pos: 2, steps: -1 });
    expect(n.o).toEqual([3, 1, 5, 4, 2, 5]);
    expect(n.log.at(-1)).toMatchObject({ rage: 2, detached: true });
    const m = applySleepMove(g, { pos: 1, steps: -1 }); // il Bisonte non è allineato
    expect(m.o).toEqual(FIX);
    expect(m.log.at(-1)).toMatchObject({ rage: 1, detached: false });
  });

  it('l’animale arrabbiato non può chiudere nessun collegamento (con un vicino o con il Fuoco)', () => {
    let g = game(FIX);
    const free = sleepMaxSteps(g, 0); // base a 3 scatti dal Fuoco, il Bisonte a 4
    expect(free).toBe(3);
    g = { ...g, sleep: { ...g.sleep!, angry: 0 } };
    expect(sleepMaxSteps(g, 0)).toBe(2); // il terzo scatto chiuderebbe il collegamento con il Fuoco
    expect(sleepMaxSteps(g, 1)).toBe(1); // il Bisonte (1) arriverebbe all’Orso (3) in due scatti: si ferma prima
    expect(() => applySleepMove(g, { pos: 0, steps: 3 })).toThrow();
    // gli altri gruppi non cambiano
    expect(sleepMaxSteps(g, 4)).toBe(sleepMaxSteps(game(FIX), 4));
  });

  it('l’arrabbiato non si allinea mai: nessuna eccezione, e chi non ha mosse perde', () => {
    const g: IState = { ...game([3, 3, 3, 3]), sleep: { ...game([3, 3, 3, 3]).sleep!, angry: 0 } };
    expect(sleepMoves(g).filter((m) => m.steps > 0).map((m) => m.steps)).toEqual([1, 2]); // 3 scatti chiuderebbero il Fuoco
    const h: IState = { ...game([5, 5, 5, 5]), sleep: { ...game([5, 5, 5, 5]).sleep!, angry: 0 } };
    expect(sleepMoves(h)).toEqual([]); // l'unica rotazione (1 scatto) chiuderebbe il Fuoco: nessuna mossa legale
    // [0,4,4,4]: si fa arrabbiare la testa 1 (allineata alla 2): si stacca a 5; ora la sua rotazione la allineerebbe alla base e il gruppo 4-4 si allineerebbe a lei
    const end = applySleepMove(game([0, 4, 4, 4], 0, 1), { pos: 1, steps: -1 });
    expect(end.o).toEqual([0, 5, 4, 4]);
    expect(end.over).toBe(true);
    expect(end.winner).toBe(0);
    expect(end.log.at(-1)!.stuck).toBe(1);
    // [0,0,0,5]: far arrabbiare la testa 3 non è permesso (5 → 0 si allineerebbe con la 2)
    expect(canRageAnimal(game([0, 0, 0, 5], 0, 1), 3)).toBe(false);
  });

  it('il Fuoco è un allineamento come gli altri: la base allineata al Fuoco, fatta arrabbiare, si stacca di uno scatto', () => {
    const g = game([0, 3, 4, 5]);
    expect(canRageAnimal(g, 0)).toBe(true);
    const n = applySleepMove(g, { pos: 0, steps: -1 });
    expect(n.o).toEqual([1, 3, 4, 5]); // il legame con il Fuoco si è rotto
    expect(n.log.at(-1)!.detached).toBe(true);
    expect(n.sleep!.angry).toBe(0);
    // se lo scatto la allineerebbe con la testa sopra (0 → 1 con il vicino a 1), non si può
    expect(canRageAnimal(game([0, 1, 4, 5]), 0)).toBe(false);
    // la base non allineata e a 5 si allineerebbe al Fuoco: non si può
    expect(canRageAnimal(game([5, 3, 4, 2]), 0)).toBe(false);
  });

  it('la Rabbia non si usa su nessun animale che, ruotando di uno scatto, si allineerebbe (anche se non è allineato)', () => {
    const g = game([2, 1, 3, 5]);
    expect(canRageAnimal(g, 1)).toBe(false); // 1 → 2: si allineerebbe con la testa sotto (non era allineata)
    expect(canRageAnimal(g, 2)).toBe(true); // 3 → 4: libero
    expect(canRageAnimal(g, 3)).toBe(true); // 5 → 0: la testa in cima non tocca il Fuoco
    const h = game([4, 1, 3, 2]);
    expect(canRageAnimal(h, 0)).toBe(true); // 4 → 5: libero
    expect(canRageAnimal(h, 2)).toBe(true); // 3 → 4: i vicini valgono 1 e 2, libero
  });

  it('la Rabbia non si usa su un animale allineato se lo stacco lo allineerebbe all’altro vicino o al Fuoco', () => {
    const g = game([5, 5, 0, 3]);
    expect(canRageAnimal(g, 0)).toBe(false); // 5 → 0: si allineerebbe al Fuoco
    expect(canRageAnimal(g, 1)).toBe(false); // 5 → 0: si allineerebbe con la testa 2
    expect(canRageAnimal(g, 3)).toBe(true);
    expect(sleepMoves(g).some((m) => m.steps === -1 && (m.pos === 0 || m.pos === 1))).toBe(false);
    // senza rischio di allineamento lo stacco avviene come prima
    const h = game([2, 2, 4, 1]);
    expect(canRageAnimal(h, 0)).toBe(true);
    expect(applySleepMove(h, { pos: 0, steps: -1 }).o).toEqual([3, 2, 4, 1]);
  });

  it('in 3000 partite casuali l’arrabbiato non chiude mai un collegamento e la Rabbia non crea allineamenti', () => {
    const rng = createRng(99);
    const closed = (o: readonly number[], l: number) => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
    let stuck = 0;
    for (let i = 0; i < 3000; i++) {
      const n = 4 + (i % 3);
      const o = Array.from({ length: n }, () => Math.floor(rng.next() * 6));
      if (o.every((v) => v === 0)) continue;
      let g: IState = { ...game(o, (i % 2) as 0 | 1, 0) };
      for (let k = 0; k < 80 && !g.over; k++) {
        const ms = sleepMoves(g);
        expect(ms.length).toBeGreaterThan(0);
        const m = ms[Math.floor(rng.next() * ms.length)];
        const an = g.sleep!.angry ?? -1;
        const next = applySleepMove(g, m);
        if (an >= 0 && m.steps > 0) for (const l of [an, an + 1]) if (l < n && !closed(g.o, l)) expect(closed(next.o, l)).toBe(false);
        if (m.steps === -1) for (const l of [m.pos, m.pos + 1]) if (l < n && !closed(g.o, l)) expect(closed(next.o, l)).toBe(false);
        if (next.log.at(-1)?.stuck !== undefined) stuck++;
        g = next;
      }
    }
    expect(stuck).toBeGreaterThan(0);
  });

  it('i bot di ogni livello giocano mosse legali e le partite finiscono', () => {
    for (let level = 0; level < 4; level++) {
      for (let seed = 1; seed <= (level === 3 ? 1 : 4); seed++) {
        const rng = createRng(seed * 7 + level);
        let g: IState = withSleep(createGameFrom([2, 5, 3, 3, 1, 4], (seed % 2) as 0 | 1), false, true);
        let k = 0;
        while (!g.over && k++ < 200) {
          const m = botSleepMove(g, level, () => rng.next());
          expect(sleepMoves(g)).toContainEqual(m);
          g = applySleepMove(g, m);
        }
        expect(g.over).toBe(true);
      }
    }
  }, 60_000);

  it('il Maestro prende la vittoria immediata e non supera il tetto di tempo', () => {
    const g = game([0, 0, 0, 0, 0, 5], 0, 3); // al Gufo e agli altri manca solo l'Aquila: un solo scatto
    const t = Date.now();
    const m = botSleepMove(g, 3, () => 0.5);
    expect(applySleepMove(g, m).over).toBe(true);
    const mid = game(FIX, 0, 3);
    const t2 = Date.now();
    const m2 = botSleepMove(mid, 3, () => 0.5);
    expect(sleepMoves(mid)).toContainEqual(m2);
    expect(Date.now() - t2).toBeLessThan(4000);
    expect(Date.now() - t).toBeLessThan(6000);
  });

  it('il giudizio della replay: vittoria immediata «win», una mossa che la lascia sfuggire «err»', () => {
    const g = game([0, 0, 0, 0, 0, 5], 0, 3);
    const win = sleepMoves(g).find((m) => applySleepMove(g, m).over)!;
    expect(horizonVerdict(g, win, 7)).toBe('win');
    const other = sleepMoves(g).find((m) => m.steps <= 0)!; // sonno o rabbia al posto di vincere
    expect(horizonVerdict(g, other, 7)).toBe('err');
  });
});

describe('Effetti ricevuti dagli animali', () => {
  it('si ricorda quale effetto ha ricevuto ogni animale, anche dopo che è passato', async () => {
    const { effectOfAnimal } = await import('../interlock/sleep');
    let g = game(FIX);
    expect(effectOfAnimal(g, 2)).toBeNull();
    g = applySleepMove(g, { pos: 2, steps: -1 }); // rabbia sul Lupo
    expect(effectOfAnimal(g, 2)).toBe('rage');
    g = applySleepMove(g, sleepMoves(g).find((m) => m.steps > 0)!); // la rabbia passa
    expect(g.sleep!.angry).toBe(-1);
    expect(effectOfAnimal(g, 2)).toBe('rage'); // ma il segno resta
    g = applySleepMove(g, { pos: 4, steps: 0 }); // sonno sul Gufo
    expect(effectOfAnimal(g, 4)).toBe('sleep');
    expect(effectOfAnimal(g, 2)).toBe('rage');
    expect(effectOfAnimal(g, 0)).toBeNull();
    // senza la Rabbia tutto è sonno
    const plain: IState = { ...withSleep(createGameFrom(FIX, 0)), turn: 1 };
    expect(effectOfAnimal(applySleepMove(plain, { pos: 1, steps: 0 }), 1)).toBe('sleep');
  });
});
