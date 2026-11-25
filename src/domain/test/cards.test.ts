import { describe, expect, it } from 'vitest';
import { CARD_BOTS, determinize, heuristicBot, monteCarloBot, randomBot, type Bot } from '../cards/bots';
import { DEFAULT_CARD_RULES, NUM_HEADS, cloneState, createCardGame, handTotal, type CardRules, type CState } from '../cards/model';
import { applyAction, isSingle, legalActions } from '../cards/rules';
import { playCardGame } from '../cards/sim';
import { locksFromOrientations } from '../rules/kernel';

const RULE_SETS: Record<string, CardRules> = {
  completo: DEFAULT_CARD_RULES,
  'dado a ogni turno': { ...DEFAULT_CARD_RULES, dieScope: 'turn' },
  'tassa stessa testa': { ...DEFAULT_CARD_RULES, taxKind: 'same' },
  'senza dado né scambi': { ...DEFAULT_CARD_RULES, die: 'off', swapSetSize: 0 },
};

function totalCards(s: CState): number {
  return s.deck.length + s.discard.reduce((a, b) => a + b, 0) + s.hands.reduce((a, h) => a + handTotal(h), 0);
}

function withHand(s: CState, p: number, counts: number[]): CState {
  const t = cloneState(s);
  // Le carte tolte dalla mano tornano nel mazzo e quelle richieste ne escono: la conservazione resta valida.
  for (let h = 0; h < NUM_HEADS; h++) for (let i = 0; i < t.hands[p][h]; i++) t.deck.push(h);
  t.hands[p].fill(0);
  for (let h = 0; h < NUM_HEADS; h++) {
    for (let i = 0; i < counts[h]; i++) {
      t.hands[p][h]++;
      t.deck.splice(t.deck.indexOf(h), 1);
    }
  }
  return t;
}

describe('carte: invarianti in partite casuali', () => {
  it.each(Object.entries(RULE_SETS))('conservazione delle carte, collegamenti monotoni e fine partita (%s)', (_n, rules) => {
    for (const players of [2, 3, 6]) {
      for (let seed = 1; seed <= 40; seed++) {
        let s = createCardGame(players, seed, rules);
        expect(totalCards(s)).toBe(rules.copies * NUM_HEADS);
        let prev = locksFromOrientations(s.o);
        let guard = 0;
        const rand = { rng: seed };
        while (!s.over) {
          expect(guard++).toBeLessThan(20_000);
          const acts = legalActions(s);
          expect(acts.length).toBeGreaterThan(0);
          s = applyAction(s, randomBot(s, rand));
          expect(totalCards(s)).toBe(rules.copies * NUM_HEADS);
          s.hands.forEach((h) => h.forEach((c) => expect(c).toBeGreaterThanOrEqual(0)));
          const now = locksFromOrientations(s.o);
          prev.forEach((l, i) => l && expect(now[i]).toBe(true)); // i collegamenti non si rompono mai
          prev = now;
        }
        expect(['won', 'draw']).toContain(s.over);
      }
    }
  });
});

describe('carte: muovere', () => {
  it('la prima carta è la testa del blocco; ogni altra carta è uno scatto; non oltre l\'allineamento', () => {
    const s0 = createCardGame(2, 11, { ...DEFAULT_CARD_RULES, die: 'off' });
    const s = cloneState(s0);
    s.o = [2, 2, 5, 5, 5, 1];
    const head = s.order[2]; // blocco in posizione 3: si allinea dopo 3 scatti
    const t = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 1 : h === (head + 1) % 6 ? 4 : 0)));
    const moves = legalActions(t).filter((a) => a.kind === 'move' && a.head === head);
    expect(moves.map((m) => (m.kind === 'move' ? m.steps : 0))).toEqual([1, 2, 3]); // 1 + 4 carte → al massimo 3 scatti per l'allineamento
    const after = applyAction(t, { kind: 'move', head, steps: 3 });
    expect(handTotal(after.hands[0])).toBe(1); // spese 4 carte su 5 (testa + 3 scatti)
    expect(locksFromOrientations(after.o)[2]).toBe(true);
    expect(() => applyAction(t, { kind: 'move', head, steps: 4 })).toThrow();
    // senza la testa del blocco non si può muoverlo
    const noHead = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 0 : h === (head + 1) % 6 ? 5 : 0)));
    expect(legalActions(noHead).some((a) => a.kind === 'move' && a.head === head)).toBe(false);
  });

  it('i blocchi sopra ruotano insieme e le teste del gruppo ancorato non possono muovere', () => {
    const s = cloneState(createCardGame(2, 3, { ...DEFAULT_CARD_RULES, die: 'off' }));
    s.o = [0, 0, 3, 3, 1, 2]; // blocchi 1-2 ancorati
    const anchoredHeads = [s.order[0], s.order[1]];
    const t = withHand(s, 0, [1, 1, 1, 1, 1, 0]);
    for (const a of legalActions(t)) if (a.kind === 'move') expect(anchoredHeads).not.toContain(a.head);
    const head = s.order[2];
    const u = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 1 : 2)));
    const after = applyAction(u, { kind: 'move', head, steps: 1 });
    expect(after.o).toEqual([0, 0, 4, 4, 2, 3]);
  });
});

describe('carte: pescare', () => {
  it('si pesca solo a mano non piena, fino a 5, e il turno passa; senza giocare', () => {
    const s = cloneState(createCardGame(2, 5, { ...DEFAULT_CARD_RULES, die: 'off' }));
    expect(legalActions(s).some((a) => a.kind === 'draw')).toBe(false); // mano piena
    const t = withHand(s, 0, [1, 1, 0, 0, 0, 0]);
    expect(legalActions(t).some((a) => a.kind === 'draw')).toBe(true);
    const after = applyAction(t, { kind: 'draw' });
    expect(handTotal(after.hands[0])).toBe(5);
    expect(after.current).toBe(1);
    expect(after.stats.draws).toBe(1);
    expect(totalCards(after)).toBe(36);
  });
  it('dopo aver giocato non si può pescare ma si può finire il turno; non si finisce senza aver giocato', () => {
    const s0 = cloneState(createCardGame(2, 9, { ...DEFAULT_CARD_RULES, die: 'off' }));
    s0.o = [2, 2, 5, 5, 5, 1];
    const head = s0.order[2];
    const t = withHand(s0, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 1 : h === (head + 1) % 6 ? 2 : 0)));
    expect(legalActions(t).some((a) => a.kind === 'end')).toBe(false);
    const played = applyAction(t, { kind: 'move', head, steps: 1 });
    const acts = legalActions(played);
    expect(acts.some((a) => a.kind === 'draw')).toBe(false);
    expect(acts.some((a) => a.kind === 'end')).toBe(true);
    expect(applyAction(played, { kind: 'end' }).current).toBe(1);
  });
  it('a mano piena senza mosse possibili si ripesca la mano (mulligan)', () => {
    const s = cloneState(createCardGame(2, 13, { ...DEFAULT_CARD_RULES, die: 'off', swapSetSize: 0 }));
    s.o = [0, 0, 0, 0, 0, 3]; // solo il blocco in cima è mobile
    const top = s.order[5];
    const t = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === top ? 0 : h === s.order[0] ? 5 : 0)));
    expect(legalActions(t)).toEqual([{ kind: 'mulligan' }]);
    const after = applyAction(t, { kind: 'mulligan' });
    expect(handTotal(after.hands[0])).toBe(5);
    expect(after.stats.mulligans).toBe(1);
    expect(totalCards(after)).toBe(36);
  });
  it('quando il mazzo finisce si rimescolano gli scarti', () => {
    const s = cloneState(createCardGame(2, 17, { ...DEFAULT_CARD_RULES, die: 'off' }));
    s.discard = s.deck.reduce((acc, h) => ((acc[h]++, acc)), new Array<number>(6).fill(0));
    s.deck = [];
    s.hands[0].fill(0);
    s.hands[0][0] = 1;
    const after = applyAction(s, { kind: 'draw' });
    expect(handTotal(after.hands[0])).toBe(5);
    expect(after.stats.reshuffles).toBe(1);
    // Mazzo+scarti prima: 36 − 10 (mani) = 26; la mano a 1 carta ne pesca 4.
    expect(after.deck.length + after.discard.reduce((a, b) => a + b, 0)).toBe(26 - 4);
  });
});

describe('carte: dado', () => {
  it('muovere la testa uscita costa una carta in più, per tutti', () => {
    const s = cloneState(createCardGame(2, 21, DEFAULT_CARD_RULES));
    s.o = [2, 2, 5, 5, 5, 1];
    const head = s.order[2];
    s.die = head;
    const other = s.order[3];
    const t = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 1 : h === other ? 2 : 0)));
    // 3 carte: 1 + k + 1 ≤ 3 → k = 1; senza dado sarebbero possibili 2 scatti
    expect(legalActions(t).filter((a) => a.kind === 'move' && a.head === head)).toHaveLength(1);
    const noDie = { ...t, die: (head + 1) % 6 === other ? (head + 2) % 6 : (head + 1) % 6 };
    expect(legalActions(noDie).filter((a) => a.kind === 'move' && a.head === head)).toHaveLength(2);
    const after = applyAction(t, { kind: 'move', head, steps: 1 });
    expect(handTotal(after.hands[0])).toBe(0);
    expect(after.stats.taxPaid).toBe(1);
  });
  it('tassa «stessa testa»: la carta in più deve avere la testa del dado', () => {
    const rules = { ...DEFAULT_CARD_RULES, taxKind: 'same' as const };
    const s = cloneState(createCardGame(2, 23, rules));
    s.o = [2, 2, 5, 5, 5, 1];
    const head = s.order[2];
    s.die = head;
    const other = s.order[3];
    const one = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 1 : h === other ? 3 : 0)));
    expect(legalActions(one).some((a) => a.kind === 'move' && a.head === head)).toBe(false);
    const two = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 2 : h === other ? 2 : 0)));
    expect(legalActions(two).some((a) => a.kind === 'move' && a.head === head)).toBe(true);
  });
  it('si tira a ogni turno oppure una volta per giro completo', () => {
    const track = (scope: 'turn' | 'round') => {
      let s = createCardGame(3, 31, { ...DEFAULT_CARD_RULES, dieScope: scope });
      const dice = [s.die];
      for (let i = 0; i < 12; i++) {
        s = applyAction(s, { kind: 'mulligan' });
        dice.push(s.die);
      }
      return dice;
    };
    const round = track('round');
    for (let t = 0; t < round.length; t++) if (t % 3 !== 0) expect(round[t]).toBe(round[t - (t % 3)]);
    const turn = track('turn');
    expect(new Set(turn).size).toBeGreaterThan(round.length / 3 === 0 ? 0 : new Set(round).size - 1);
  });
});

describe('carte: spostamento verticale', () => {
  const base = () => {
    const s = cloneState(createCardGame(2, 41, { ...DEFAULT_CARD_RULES, die: 'off' }));
    s.o = [1, 4, 2, 2, 5, 3];
    return s;
  };
  it('serve un tris; scambia due blocchi non collegati; i blocchi tengono il proprio orientamento', () => {
    const s = base();
    const locked = locksFromOrientations(s.o);
    expect(isSingle(locked, 1)).toBe(true);
    const head = s.order[1];
    const two = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 2 : h === s.order[4] ? 2 : h === s.order[5] ? 1 : 0)));
    expect(legalActions(two).some((a) => a.kind === 'swap')).toBe(false);
    const three = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 3 : h === s.order[4] ? 2 : 0)));
    const swaps = legalActions(three).filter((a) => a.kind === 'swap');
    expect(swaps.length).toBeGreaterThan(0);
    // Verso l'alto il vicino (blocco 3) è già collegato al 4: vietato. Verso il basso si può.
    expect(swaps.every((a) => a.kind === 'swap' && a.dir === -1)).toBe(true);
    const down = applyAction(three, { kind: 'swap', head, dir: -1 });
    expect(down.order[0]).toBe(head);
    expect(down.o).toEqual([4, 1, 2, 2, 5, 3]);
    expect(handTotal(down.hands[0])).toBe(2);
  });
  it('non si scambiano blocchi già collegati e si può creare un nuovo collegamento', () => {
    const s = base();
    const locked = locksFromOrientations(s.o);
    expect(isSingle(locked, 2)).toBe(false); // i blocchi 3 e 4 sono collegati
    const head = s.order[2];
    const t = withHand(s, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === head ? 3 : 0)));
    expect(legalActions(t).some((a) => a.kind === 'swap')).toBe(false);
    // scambiando i blocchi 1 e 2 (orientamenti 1 e 4) in [4,1,...] non nasce un allineamento: verifichiamo il conteggio dei collegamenti
    const s2 = cloneState(s);
    s2.o = [3, 0, 3, 5, 5, 1]; // 1: d=3; 2: d=3 → nessun legame; scambio dei blocchi 1-2: [0,3,...]
    const h1 = s2.order[0];
    const u = withHand(s2, 0, [0, 0, 0, 0, 0, 0].map((_, h) => (h === h1 ? 3 : 0)));
    const after = applyAction(u, { kind: 'swap', head: h1, dir: 1 });
    expect(locksFromOrientations(after.o)[0]).toBe(true); // il blocco con orientamento 0 ora poggia sulla base
    expect(after.stats.locksCreated).toBeGreaterThanOrEqual(1);
  });
});

describe('carte: informazione nascosta', () => {
  it('la determinizzazione conserva la mia mano, le dimensioni delle mani e il totale delle carte', () => {
    const s = createCardGame(3, 51, DEFAULT_CARD_RULES);
    const d = determinize(s, 1, { rng: 7 });
    expect(d.hands[1]).toEqual(s.hands[1]);
    expect(d.hands.map(handTotal)).toEqual(s.hands.map(handTotal));
    expect(d.deck.length).toBe(s.deck.length);
    expect(totalCards(d)).toBe(totalCards(s));
  });
  it('il bot Monte Carlo decide allo stesso modo qualunque sia la distribuzione delle carte nascoste', () => {
    const bot: Bot = monteCarloBot({ worlds: 8, topK: 4 });
    for (let seed = 1; seed <= 12; seed++) {
      const s = createCardGame(2, seed, DEFAULT_CARD_RULES);
      // Stessa informazione pubblica, ma una carta dell'avversario scambiata con una del mazzo.
      const t = cloneState(s);
      const h = t.hands[1].findIndex((c) => c > 0);
      const di = t.deck.findIndex((c) => c !== h);
      const swapped = t.deck[di];
      t.hands[1][h]--;
      t.hands[1][swapped]++;
      t.deck[di] = h;
      t.deck.reverse();
      expect(bot(s, { rng: 99 })).toEqual(bot(t, { rng: 99 }));
    }
  });
});

describe('carte: bot', () => {
  it('ogni bot gioca partite complete e sceglie sempre azioni legali', () => {
    for (const level of [1, 2, 3, 4]) {
      for (let seed = 1; seed <= 6; seed++) {
        const r = playCardGame([CARD_BOTS[level].make(), heuristicBot()], seed, DEFAULT_CARD_RULES);
        expect(['won', 'draw']).toContain(r.over);
      }
    }
  });
  it('un Monte Carlo batte la casualità', () => {
    let wins = 0;
    const N = 60;
    for (let g = 0; g < N; g++) {
      const mc = CARD_BOTS[3].make();
      const bots = g % 2 ? [randomBot, mc] : [mc, randomBot];
      const r = playCardGame(bots, 700 + g, DEFAULT_CARD_RULES);
      if (r.winner === (g % 2 ? 1 : 0)) wins++;
    }
    expect(wins / N).toBeGreaterThan(0.7);
  });
});
