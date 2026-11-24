import { describe, expect, it } from 'vitest';
import { applyAction, betWinner, BET_RULES, createSecretGame, DEFAULT_SECRET_RULES, headOf, legalActions, rotationGains, roundsFor, viewOf, VALUES_LINEAR, type SAction, type SState } from '../secret/model';
import { locksFromOrientations } from '../rules/kernel';
import { playSecret } from '../secret/sim';

const base = (players = 3, seed = 1): SState => createSecretGame(players, seed);
const set = (s: SState, patch: Partial<SState>): SState => ({ ...s, ...patch });

describe('identità segrete — motore', () => {
  it('ogni giocatore ha una testa diversa e la vista non rivela quelle degli altri', () => {
    const s = base(4, 7);
    const heads = [0, 1, 2, 3].map((p) => headOf(s, p));
    expect(new Set(heads).size).toBe(4);
    const v = viewOf(s, 1);
    expect(v.myHead).toBe(heads[1]);
    expect(JSON.stringify(v)).not.toContain('owner');
    expect(v.revealed.every((h) => h === -1)).toBe(true);
  });

  it('segna solo chi si ferma davanti al fuoco, col valore della posizione', () => {
    let s = set(base(2), { order: [0, 1, 2, 3, 4, 5], o: [3, 3, 3, 3, 3, 3] });
    s = applyAction(s, { kind: 'rotate', pos: 2, steps: 3 });
    // le posizioni 2..5 ora sono a 0 e segnano 4+3+2+1; 0 e 1 non si sono mosse
    expect(s.points).toEqual([0, 0, 4, 3, 2, 1]);
    expect(s.o).toEqual([3, 3, 0, 0, 0, 0]);
    // una testa già al fuoco che non si muove non segna di nuovo
    s = applyAction(s, { kind: 'rotate', pos: 0, steps: 3 });
    expect(s.points[0]).toBe(6);
  });

  it('i punti sono delle teste e seguono lo scambio verticale', () => {
    let s = set(base(2), { order: [0, 1, 2, 3, 4, 5], o: [2, 2, 0, 4, 1, 5], points: [4, 0, 0, 0, 0, 0] });
    s = applyAction(s, { kind: 'swap', pos: 0 });
    expect(s.order.slice(0, 2)).toEqual([1, 0]);
    expect(s.points[0]).toBe(4);
    expect(s.o.slice(0, 2)).toEqual([2, 2]);
  });

  it('lo scambio è legale solo tra blocchi adiacenti allineati', () => {
    const s = set(base(2), { o: [1, 1, 2, 3, 3, 4] });
    const swaps = legalActions(s).filter((a) => a.kind === 'swap');
    expect(swaps).toEqual([{ kind: 'swap', pos: 0 }, { kind: 'swap', pos: 3 }]);
  });

  it('accusa giusta: elimina l’accusato e i suoi punti spariscono', () => {
    let s = base(3, 3);
    const h = headOf(s, 1);
    s = set(s, { points: s.points.map((_, i) => (i === h ? 5 : 0)) });
    s = applyAction(s, { kind: 'accuse', target: 1, head: h });
    expect(s.alive).toEqual([true, false, true]);
    expect(s.points[h]).toBe(0);
    expect(s.current).toBe(2);
  });

  it('accusa sbagliata: viene eliminato l’accusatore; con due giocatori vince l’altro', () => {
    let s = base(2, 5);
    const wrong = [0, 1, 2, 3, 4, 5].find((h) => h !== headOf(s, 0) && h !== headOf(s, 1))!;
    s = applyAction(s, { kind: 'accuse', target: 1, head: wrong });
    expect(s.alive).toEqual([false, true]);
    expect(s.over).toBe(true);
    expect(s.winner).toBe(1);
  });

  it('non si può accusare se stessi né la propria testa', () => {
    const s = base(3, 2);
    const acc = legalActions(s).filter((a) => a.kind === 'accuse');
    expect(acc.every((a) => a.kind === 'accuse' && a.target !== 0 && a.head !== headOf(s, 0))).toBe(true);
  });

  it('finiti i round della fase libera il segnalino scatta da solo e nessuno perde un turno', () => {
    for (const players of [2, 3, 4, 5, 6]) {
      let s = base(players, 11);
      const rounds = roundsFor(players);
      let actions = 0;
      while (s.phase === 'free') {
        s = applyAction(s, { kind: 'rotate', pos: 5, steps: 1 });
        actions++;
      }
      expect(actions).toBe(rounds * players);
      expect(s.round).toBe(rounds);
      expect(s.timeUp).toBe(true);
      expect(s.starter).toBe(-1);
      expect(s.locked).toEqual(locksFromOrientations(s.o));
      expect(s.over).toBe(false);
    }
  });

  it('i round contano solo i giocatori ancora in gioco', () => {
    let s = base(3, 4);
    const wrong = [0, 1, 2, 3, 4, 5].find((h) => h !== headOf(s, 0) && h !== headOf(s, 1) && h !== headOf(s, 2))!;
    s = applyAction(s, { kind: 'accuse', target: 1, head: wrong }); // sbagliata: il giocatore 0 è eliminato
    expect(s.alive).toEqual([false, true, true]);
    expect(s.round).toBe(0);
    s = applyAction(s, { kind: 'rotate', pos: 5, steps: 1 }); // giocatore 1
    s = applyAction(s, { kind: 'rotate', pos: 5, steps: 1 }); // giocatore 2 → giro completo
    expect(s.round).toBe(1);
  });

  it('nessuno può chiudere la fase libera in anticipo', () => {
    const s = base(3, 2);
    expect(legalActions(s).some((a) => a.kind === 'close')).toBe(false);
    expect(() => applyAction(s, { kind: 'close' })).toThrow();
  });

  it('al termine dei round le coppie allineate si bloccano subito e inizia il finale: niente punti, accuse o scambi', () => {
    let s = set(base(2, 4), { o: [0, 0, 3, 3, 3, 5] });
    // ruota solo la cima finché scatta il finale, poi controlla i blocchi
    while (s.phase === 'free') s = applyAction(s, { kind: 'rotate', pos: 5, steps: 6 - s.o[5] > 5 ? 1 : 6 - s.o[5] || 1 });
    expect(s.timeUp).toBe(true);
    expect(s.locked).toEqual(locksFromOrientations(s.o));
    const kinds = new Set(legalActions(s).map((a) => a.kind));
    expect([...kinds]).toEqual(['rotate']);
  });

  it('nel finale chi completa il totem prende il bonus e la partita finisce', () => {
    let s = set(base(2), { o: [0, 0, 0, 0, 0, 5], points: [0, 0, 0, 0, 0, 0] });
    // porta la partita al finale lasciando il totem a un solo scatto dalla fine
    while (s.phase === 'free') s = applyAction(s, { kind: 'rotate', pos: 5, steps: 1 });
    // la cima ha girato: rimettila a un passo dall'allineamento
    s = set(s, { o: [0, 0, 0, 0, 0, 5], locked: locksFromOrientations([0, 0, 0, 0, 0, 5]) });
    const mover = s.current;
    s = applyAction(s, { kind: 'rotate', pos: 5, steps: 1 });
    expect(s.over).toBe(true);
    expect(s.points[headOf(s, mover)]).toBeGreaterThanOrEqual(DEFAULT_SECRET_RULES.closeBonus);
  });

  it('i valori di default sono 6-5-4-3-2-1', () => {
    expect([...VALUES_LINEAR]).toEqual([6, 5, 4, 3, 2, 1]);
  });

  it('partite fra bot: finiscono sempre e hanno un solo vincitore vivo', () => {
    for (const lv of [[1, 1], [2, 2, 2], [3, 3, 3], [4, 4, 4, 4], [1, 3, 4], [5, 5], [5, 5, 5, 5], [5, 3, 1], [5, 5, 5, 5, 5], [3, 3, 3, 3, 3, 3], [5, 4, 3, 2, 1, 5]]) {
      for (let g = 0; g < 25; g++) {
        const r = playSecret(lv, 300 + g);
        expect(r.state.over).toBe(true);
        expect(r.state.alive[r.winner]).toBe(true);
      }
    }
  });
});

describe('variante scommessa', () => {
  // l'apertura è a sorte: nei test si parte sempre dal posto 0
  const mk = (players = 3, seed = 5): SState => ({ ...createSecretGame(players, seed, BET_RULES), current: 0, start: 0 });
  const act = (s: SState, a: SAction) => applyAction(s, a);

  it('la puntata è gratis (non passa il turno), la testa non compare nel registro né nella vista degli altri', () => {
    let s = mk();
    const head = s.order[2];
    const cur = s.current;
    s = act(s, { kind: 'bet', head });
    expect(s.current).toBe(cur);
    expect(s.turn).toBe(0);
    expect(s.log.at(-1)!.action).toEqual({ kind: 'bet', head: -1 });
    const v = viewOf(s, (cur + 1) % 3);
    expect(v.hasBet[cur]).toBe(true);
    expect(JSON.stringify(v)).not.toContain('"bets"');
    expect(viewOf(s, cur).myHead).toBe(head);
    // una volta sola
    expect(legalActions(s).some((a) => a.kind === 'bet')).toBe(false);
  });

  it('niente accuse nel primo round; poi si accusa una testa, mai la propria', () => {
    let s = mk(3);
    expect(legalActions(s).some((a) => a.kind === 'accuseHead')).toBe(false);
    for (let i = 0; i < 3; i++) s = act(s, { kind: 'rotate', pos: 0, steps: 1 });
    expect(s.round).toBe(1);
    s = act(s, { kind: 'bet', head: s.order[0] });
    const acc = legalActions(s).filter((a) => a.kind === 'accuseHead') as { head: number }[];
    expect(acc.length).toBe(5);
    expect(acc.some((a) => a.head === s.bets[s.current])).toBe(false);
  });

  const tillRound1 = (s: SState): SState => {
    for (let i = 0; i < 3; i++) s = act(s, { kind: 'rotate', pos: 0, steps: 1 });
    return s;
  };

  it('accusa giusta: la testa esce dal totem (restano 5, i valori scalano) e i votanti sono eliminati', () => {
    let s = tillRound1(mk(3));
    const target = s.order[3];
    // il giocatore 1 e il giocatore 2 puntano sulla stessa testa
    s = act(s, { kind: 'bet', head: s.order[0] });
    s = act(s, { kind: 'rotate', pos: 0, steps: 1 });
    s = act(s, { kind: 'bet', head: target });
    s = act(s, { kind: 'rotate', pos: 0, steps: 1 });
    s = act(s, { kind: 'bet', head: target });
    s = act(s, { kind: 'rotate', pos: 0, steps: 1 });
    expect(s.current).toBe(0);
    s = act(s, { kind: 'accuseHead', head: target });
    expect(s.order).toHaveLength(5);
    expect(s.order).not.toContain(target);
    expect(s.o).toHaveLength(5);
    expect(s.alive).toEqual([true, false, false]);
    expect(s.over).toBe(true);
    expect(s.winner).toBe(0);
    expect(s.log.at(-1)!.accusation).toMatchObject({ correct: true, eliminatedAll: [1, 2], removedHead: target });
  });

  it('accusa sbagliata: esce chi accusa', () => {
    let s = tillRound1(mk(3));
    const nobody = s.order[4];
    s = act(s, { kind: 'accuseHead', head: nobody });
    expect(s.alive).toEqual([false, true, true]);
    expect(s.order).toHaveLength(6);
    expect(s.log.at(-1)!.accusation).toMatchObject({ correct: false, eliminated: 0 });
  });

  it('con cinque teste i punti per posizione sono 5-4-3-2-1', () => {
    const v = { order: [0, 1, 2, 3, 4], o: [0, 0, 0, 0, 0], rules: BET_RULES };
    const g = rotationGains({ ...v, o: [5, 5, 5, 5, 5] }, 0, 1);
    expect(g.slice(0, 5)).toEqual([5, 4, 3, 2, 1]);
  });

  it('vince chi ha puntato sulla testa vincente; se sono in più, la puntata più alta (più precoce)', () => {
    let s = mk(3);
    const head = s.order[1];
    s = act(s, { kind: 'bet', head: s.order[4] }); // giocatore 0, round 0
    for (let i = 0; i < 3; i++) s = act(s, { kind: 'rotate', pos: 0, steps: 1 });
    s = { ...s, bets: [...s.bets], betRound: [...s.betRound], betSeq: [...s.betSeq], points: [...s.points], alive: [...s.alive] };
    s.bets[1] = head; s.betRound[1] = 1; s.betSeq[1] = 1;
    s.bets[2] = head; s.betRound[2] = 0; s.betSeq[2] = 2; // stessa testa, ma puntata prima (round 0)
    s.points = s.points.map(() => 0);
    s.points[head] = 9;
    expect(betWinner(s, [0, 1, 2])).toBe(2);
    s.bets[2] = -1; s.betRound[2] = -1;
    expect(betWinner(s, [0, 1, 2])).toBe(1);
    // nessuno ha puntato sulla prima: si scende alla successiva
    s.bets[1] = -1; s.betRound[1] = -1;
    s.points[s.order[4]] = 3;
    expect(betWinner(s, [0, 1, 2])).toBe(0);
  });

  it('partite di bot da 2 a 6 giocatori arrivano sempre alla fine, anche con teste tolte', () => {
    for (let players = 2; players <= 6; players++) {
      for (let seed = 1; seed <= 12; seed++) {
        const r = playSecret(new Array(players).fill(1 + (seed % 5 === 4 ? 4 : seed % 5)), 400 + seed, BET_RULES);
        expect(r.state.over).toBe(true);
        expect(r.state.alive[r.winner]).toBe(true);
        expect(r.state.order.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
