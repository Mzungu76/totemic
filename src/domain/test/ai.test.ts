import { describe, expect, it } from 'vitest';
import { applyMove, chooseBotMove, createInitialGame, makeRulesConfig, validateMove } from '../index';
import type { BotLevel, Player, RulesConfig } from '../index';
import { game } from './helpers';

const LEVELS: BotLevel[] = [1, 2, 3, 4, 5];
const SINGLE = makeRulesConfig({ stopOnFirstLock: true });
const BASE = makeRulesConfig();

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

function playOut(seed: number, players: Player[], rules: RulesConfig) {
  let s = createInitialGame(seed, players, rules);
  let guard = 0;
  while (s.status === 'playing') {
    if (guard++ > 10) throw new Error('partita bloccata');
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
    for (const rules of [BASE, SINGLE]) {
      for (let seed = 1; seed <= 15; seed++) {
        const s = createInitialGame(seed, bots(2, level), rules);
        const d = chooseBotMove(s, level, { maxNodes: 20_000 });
        expect(d.move).not.toBeNull();
        expect(validateMove(s, d.move!).valid).toBe(true);
      }
    }
  });

  it.each([2, 3, 4, 5])('il livello %i sceglie sempre la vittoria immediata', (level) => {
    // Un unico gruppo non ancorato (variante) e una posizione qualsiasi (regolamento base,
    // dove la vittoria immediata esiste sempre: vedi audit.test.ts).
    for (const st of [game([1, 1, 1, 1, 1, 1], SINGLE), game([3, 1, 4, 0, 2, 5], BASE)]) {
      const d = chooseBotMove(st, level as BotLevel);
      expect(applyMove(st, d.move!).status).toBe('won');
    }
  });

  it('il bot restituisce un risultato esplicito a partita finita', () => {
    const s = applyMove(game([1, 1, 1, 1, 1, 1]), { selectedBlockId: 'eagle', steps: 5 });
    const d = chooseBotMove(s, 5);
    expect(d.move).toBeNull();
    expect(d.reason).toMatch(/terminata/);
  });

  it('è deterministico a parità di stato e seed', () => {
    const s = createInitialGame(77, bots(3, 1), SINGLE);
    for (const level of LEVELS) {
      expect(chooseBotMove(s, level, { maxNodes: 20_000 }).move).toEqual(chooseBotMove(s, level, { maxNodes: 20_000 }).move);
    }
  });

  it.each([2, 3, 4, 5, 6])('partite bot-vs-bot con %i giocatori terminano sempre', (n) => {
    for (const rules of [BASE, SINGLE]) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = playOut(seed * 31 + n, bots(n, [1, 2, 3, 4, 5]), rules);
        expect(s.status).toBe('won');
        expect(s.moveHistory.length).toBeLessThanOrEqual(6);
      }
    }
  });

  it('livello 5 (2 giocatori) vince da ogni posizione vincente nella variante aggancio singolo', () => {
    // Contro il livello 1, partendo per primo da posizioni vinte, il Maestro non deve mai perdere.
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const players = bots(2, [5, 1]);
      const s0 = createInitialGame(seed, players, SINGLE);
      const d = chooseBotMove(s0, 5);
      if (s0.players[s0.currentPlayerIndex].botLevel !== 5 || d.assessment === 'lost') continue;
      checked++;
      const end = playOut(seed, players, SINGLE);
      expect(end.winnerId).toBe('b0');
    }
    expect(checked).toBeGreaterThan(5);
  });

  it('i livelli superiori non sono peggiori di quelli inferiori (mini-torneo, variante)', () => {
    const duel = (a: BotLevel, b: BotLevel, games: number) => {
      let winsA = 0;
      for (let g = 0; g < games; g++) {
        const levels: BotLevel[] = g % 2 ? [b, a] : [a, b];
        const s = playOut(5000 + g, bots(2, levels), SINGLE);
        if (s.players.find((p) => p.id === s.winnerId)!.botLevel === a) winsA++;
      }
      return winsA / games;
    };
    expect(duel(5, 1, 200)).toBeGreaterThan(0.65);
    expect(duel(4, 2, 200)).toBeGreaterThan(0.6);
    expect(duel(3, 1, 200)).toBeGreaterThan(0.6);
    expect(duel(5, 4, 200)).toBeGreaterThan(0.4);
  });
});
