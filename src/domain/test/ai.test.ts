import { describe, expect, it } from 'vitest';
import { applyMove, chooseBotMove, chooseFirstPlayer, chooseStartingPlayer, createInitialGame, validateMove } from '../index';
import type { BotLevel, Player } from '../index';
import { nimSum, stateCode } from '../ai/compact';
import { game } from './helpers';

const LEVELS: BotLevel[] = [1, 2, 3, 4, 5];

function bots(n: number, level: BotLevel | BotLevel[]): Player[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    name: `Bot ${i}`,
    type: 'bot' as const,
    botLevel: Array.isArray(level) ? level[i % level.length] : level,
    avatarKey: 'owl',
    color: '#000',
  }));
}

function playOut(seed: number, players: Player[]) {
  let s = createInitialGame(seed, players);
  let guard = 0;
  while (s.status === 'playing') {
    if (guard++ > 31) throw new Error('partita bloccata');
    const p = s.players[s.currentPlayerIndex];
    const d = chooseBotMove(s, p.botLevel!, { maxNodes: 20_000, timeBudgetMs: 10_000 });
    expect(d.move).not.toBeNull();
    expect(validateMove(s, d.move!).valid).toBe(true);
    s = applyMove(s, d.move!);
  }
  return s;
}

describe('bot', () => {
  it.each(LEVELS)('il livello %i restituisce sempre una mossa legale', (level) => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = createInitialGame(seed, bots(2, level));
      const d = chooseBotMove(s, level, { maxNodes: 20_000 });
      expect(validateMove(s, d.move!).valid).toBe(true);
    }
  });

  it.each([2, 3, 4, 5])('il livello %i sceglie sempre la vittoria immediata', (level) => {
    for (const o of [
      [0, 0, 0, 0, 0, 4],
      [1, 1, 1, 1, 1, 1],
      [3, 3, 3, 3, 3, 3],
    ]) {
      const st = game(o);
      expect(applyMove(st, chooseBotMove(st, level as BotLevel).move!).status).toBe('won');
    }
  });

  it('il bot restituisce un risultato esplicito a partita finita', () => {
    const s = applyMove(game([0, 0, 0, 0, 0, 4]), { selectedBlockId: 'puma', steps: 2 });
    const d = chooseBotMove(s, 5);
    expect(d.move).toBeNull();
    expect(d.reason).toMatch(/terminata/);
  });

  it('è deterministico a parità di stato e seed', () => {
    const s = createInitialGame(77, bots(3, 1));
    for (const level of LEVELS) {
      expect(chooseBotMove(s, level, { maxNodes: 20_000 }).move).toEqual(chooseBotMove(s, level, { maxNodes: 20_000 }).move);
    }
  });

  it.each([2, 3, 4, 5, 6])('partite bot-vs-bot con %i giocatori terminano sempre', (n) => {
    for (let seed = 1; seed <= 8; seed++) expect(playOut(seed * 31 + n, bots(n, [1, 2, 3, 4, 5])).status).toBe('won');
  });

  it('livello 5 (2 giocatori) lascia sempre all’avversario Nim-somma 0 quando può', () => {
    let checked = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = createInitialGame(seed, bots(2, 5));
      if (nimSum(stateCode(s)) === 0) continue;
      checked++;
      const next = applyMove(s, chooseBotMove(s, 5).move!);
      expect(next.status === 'won' || nimSum(stateCode(next)) === 0).toBe(true);
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('i livelli superiori non sono peggiori di quelli inferiori (mini-torneo)', () => {
    const duel = (a: BotLevel, b: BotLevel, games: number) => {
      let winsA = 0;
      for (let g = 0; g < games; g++) {
        const s = playOut(5000 + g, bots(2, g % 2 ? [b, a] : [a, b]));
        if (s.players.find((p) => p.id === s.winnerId)!.botLevel === a) winsA++;
      }
      return winsA / games;
    };
    expect(duel(5, 1, 100)).toBeGreaterThan(0.8);
    expect(duel(4, 2, 100)).toBeGreaterThan(0.55);
    expect(duel(5, 3, 100)).toBeGreaterThan(0.55);
  });

  it('i bot non muovono prima che sia scelto chi inizia', () => {
    const s = createInitialGame(3, bots(2, 5), undefined, { chooseStart: true });
    expect(chooseBotMove(s, 5).move).toBeNull();
  });

  it.each(LEVELS)('il livello %i sceglie sempre un giocatore valido', (level) => {
    for (const n of [2, 3, 6]) {
      for (let seed = 1; seed <= 10; seed++) {
        const s = createInitialGame(seed, bots(n, level), undefined, { chooseStart: true });
        const c = chooseStartingPlayer(s, level, { maxNodes: 20_000 });
        expect(c.index).toBeGreaterThanOrEqual(0);
        expect(c.index).toBeLessThan(n);
      }
    }
  });

  it('livello 5 a 2 giocatori sceglie il lato vincente: chi sceglie vince contro un avversario perfetto', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s0 = createInitialGame(seed, bots(2, 5), undefined, { chooseStart: true });
      let s = chooseFirstPlayer(s0, chooseStartingPlayer(s0, 5).index);
      while (s.status === 'playing') s = applyMove(s, chooseBotMove(s, 5).move!);
      expect(s.winnerId).toBe(s0.players[s0.chooserIndex].id);
    }
  });
});
