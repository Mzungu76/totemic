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
    expect(canRageAnimal(g, 3)).toBe(true);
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

  it('se la Rabbia non lascia nessuna mossa, tutte tornano permesse', () => {
    // due teste: Orso a 3, Bisonte a 3 (allineati, un solo gruppo, 3 scatti dal Fuoco); arrabbiato l'Orso: l'unica mossa chiuderebbe il Fuoco solo a 3 scatti, ma ne restano 1 e 2
    const g: IState = { ...game([3, 3, 3, 3]), sleep: { ...game([3, 3, 3, 3]).sleep!, angry: 0 } };
    expect(sleepMoves(g).filter((m) => m.steps > 0).map((m) => m.steps)).toEqual([1, 2]);
    const h: IState = { ...game([5, 5, 5, 5]), sleep: { ...game([5, 5, 5, 5]).sleep!, angry: 0 } };
    expect(sleepMoves(h).filter((m) => m.steps > 0).map((m) => m.steps)).toEqual([1]); // 5 → 0 chiude il Fuoco: vietato, resta 1
    const k: IState = { ...game([1, 1, 1, 1]), sleep: { ...game([1, 1, 1, 1]).sleep!, angry: 0 } };
    expect(sleepMoves(k).filter((m) => m.steps > 0).length).toBeGreaterThan(0);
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
