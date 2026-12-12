import { describe, expect, it } from 'vitest';
import { labStart } from '../../lab/engine';
import { mulberry } from '../../lab/stats';
import { createGame, type IMove, type IState } from '../interlock/model';
import { applySleepMove, sleepMoves, withRounds } from '../interlock/sleep';
import { senzaMagieExact } from '../interlock/senzaMagie';
import { isSenzaMagie, rulesOf, SENZA_MAGIE_RULES, voloBotMove } from '../interlock/voloBot';

const same = (a: IMove, b: IMove) => a.pos === b.pos && a.steps === b.steps && (a.to ?? -9) === (b.to ?? -9);
const senza = (n: number, seed: number, target = 2): IState => withRounds(createGame(seed, 0, n, false), target, 0, true, true);

describe('variante senza Magie (in prova)', () => {
  it('la partita con 0 Magie ha Volo e Balzo e il bot usa le regole senza Magie', () => {
    const s = senza(5, 1);
    expect(isSenzaMagie(s)).toBe(true);
    expect(s.sleep!.volo && s.sleep!.balzo).toBe(true);
    expect(rulesOf(s)).toBe(SENZA_MAGIE_RULES);
    expect(isSenzaMagie(withRounds(createGame(1, 0, 5, false), 2))).toBe(false);
  });

  it('i bot giocano solo mosse legali, senza Sonno né Rabbia, a 4, 5 e 6 teste', () => {
    for (const n of [4, 5, 6]) {
      const rand = mulberry(40 + n);
      let s = senza(n, 100 + n);
      let ply = 0;
      for (; !s.over && ply < 3000; ply++) {
        const m = voloBotMove(s, ply % 2, rand);
        expect(sleepMoves(s).some((x) => same(x, m))).toBe(true);
        expect(m.steps === 0 || m.steps === -1).toBe(false);
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
    }
  }, 60_000);

  it('a 4 teste il calcolo esatto trova la vittoria di chi inizia la Luna (apertura compresa)', () => {
    const r = senzaMagieExact(SENZA_MAGIE_RULES, labStart(SENZA_MAGIE_RULES, 4, 0), 60_000, mulberry(3));
    expect(r?.win).toBe(true);
  }, 90_000);
});
