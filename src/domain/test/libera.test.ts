import { describe, expect, it } from 'vitest';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, balzoMoves, inOpening, sleepMoves, voloMoves, whyCannotFly, withRounds } from '../interlock/sleep';
import { labApply, labMoves } from '../../lab/engine';
import { LIBERA_RULES, SENZA_MAGIE_RULES, fromLab, toLab, voloBotMove } from '../interlock/voloBot';
import { ensureSenzaData, loadSenzaTable, permRank, senzaIndex, senzaTable, senzaWins } from '../interlock/senzaTables';
import { senzaBotMove } from '../interlock/senzaBot';
import { cleanConfig, startState } from '../../online/match';
import { fireClosingWins } from '../interlock/fireOpening';
import { createRng } from '../model/rng';

/** Partita senza Magie come in app (apertura «dal Fuoco»), con o senza la variante libera. */
const game = (n: number, libera: boolean, starter: 0 | 1 = 0): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), 1, 0, true, true, true, libera);
const key = (m: IMove) => `${m.pos},${m.steps},${m.to ?? ''}`;
/** Una posizione dopo l'apertura raggiunta con mosse a caso. */
function after(n: number, libera: boolean, seed: number, extra: number): IState {
  const rng = createRng(seed);
  let s = game(n, libera);
  let k = 0;
  while (!s.over && (inOpening(s) || k++ < extra)) {
    const ms = sleepMoves(s);
    const next = applySleepMove(s, ms[Math.floor(rng.next() * ms.length)]);
    if (next.over) break;
    s = next;
  }
  return s;
}

describe('Variante libera (12/12/2026): Volo e Balzo anche da allineati', () => {
  it('un animale allineato vola e balza solo nella variante libera', () => {
    // 4 teste, dopo l'apertura: base (lupo) e seconda testa allineate, uccelli in 2 e 3
    for (const libera of [false, true]) {
      const s0 = game(4, libera);
      const s: IState = { ...s0, o: [2, 2, 4, 1], sleep: { ...s0.sleep!, open: [1, 1, 1, 1] } };
      expect(inOpening(s)).toBe(false);
      // balzo dell'animale in 0 (allineato con quello in 1)
      expect(balzoMoves(s, 0).length > 0).toBe(libera);
      // l'aquila in 3 non è allineata: vola in entrambe
      expect(voloMoves(s, 3).length).toBeGreaterThan(0);
      const t: IState = { ...s, o: [2, 3, 1, 1] };
      // il gufo in 2 e l'aquila in 3 sono allineati fra loro
      expect(voloMoves(t, 3).length > 0).toBe(libera);
      expect(whyCannotFly(t, 3).kind === 'aligned').toBe(!libera);
    }
  });

  it('il motore del laboratorio ha le stesse mosse dell’app (con e senza variante libera)', () => {
    for (const libera of [false, true]) {
      const R = libera ? LIBERA_RULES : SENZA_MAGIE_RULES;
      for (let seed = 1; seed <= 40; seed++) {
        const s = after(5, libera, seed, seed % 9);
        if (s.over || inOpening(s)) continue;
        const app = sleepMoves(s).map(key).sort();
        const lab = labMoves(R, toLab(s)).map((m) => key(fromLab(m))).sort();
        expect(lab).toEqual(app);
      }
    }
  });

  it('configurazione: «libera» solo senza Magie; lo stato iniziale la porta', () => {
    expect(cleanConfig({ height: 5, mode: 'lune', magie: 0, libera: true }).libera).toBe(true);
    expect(cleanConfig({ height: 5, mode: 'lune', magie: 3, libera: true }).libera).toBeUndefined();
    expect(cleanConfig({ height: 5, mode: 'lune', libera: true }).libera).toBeUndefined();
    expect(startState({ starter: 0, blocks: 5, target: 2, magie: 0, libera: true }).sleep?.libera).toBe(true);
    expect(startState({ starter: 0, blocks: 5, target: 2, magie: 0 }).sleep?.libera).toBeUndefined();
  });
});

describe('Bot senza Magie ricalibrato (12/12/2026)', () => {
  it('tabelle: indice e quote come nel calcolo esatto (4 teste)', async () => {
    expect(permRank([0, 1, 2, 3])).toBe(0);
    expect(permRank([3, 2, 1, 0])).toBe(23);
    expect(senzaIndex({ o: [1, 0, 0, 0], perm: [0, 1, 2, 3], bz: 0 })).toBe(1);
    for (const [libera, wins] of [[false, 106384], [true, 106596]] as const) {
      await loadSenzaTable(4, libera);
      const t = senzaTable(4, libera)!;
      let w = 0;
      for (let i = 0; i < 124416; i++) w += (t[i >> 3] >> (i & 7)) & 1;
      expect(w).toBe(wins);
    }
  });

  it('le chiusure dell’apertura coincidono con la tabella completa', async () => {
    for (const libera of [false, true]) {
      await loadSenzaTable(4, libera);
      const t = senzaTable(4, libera)!;
      for (let c = 0; c < 625; c++) {
        const o = Array.from({ length: 4 }, (_, i) => 1 + (Math.floor(c / 5 ** i) % 5));
        expect(fireClosingWins(o, libera)).toBe(senzaWins(t, { o, perm: [0, 1, 2, 3], bz: 0 }));
      }
    }
  });

  it('Luna Grigia tiene sempre le posizioni vinte (4 e 5 teste, tabelle)', async () => {
    const rng = createRng(9);
    for (const n of [4, 5]) {
      for (const libera of [false, true]) {
        await loadSenzaTable(n, libera);
        const R = libera ? LIBERA_RULES : SENZA_MAGIE_RULES;
        const t = senzaTable(n, libera)!;
        let checked = 0;
        for (let seed = 1; seed <= 30; seed++) {
          const s = after(n, libera, 100 + seed, seed % 7);
          if (s.over || inOpening(s)) continue;
          const ls = toLab(s);
          if (!senzaWins(t, ls)) continue;
          const nx = labApply(R, ls, senzaBotMove(R, ls, 3, () => rng.next(), 50, libera));
          expect(nx.winner === ls.cur || (nx.winner === -1 && (nx.cur === ls.cur) === senzaWins(t, nx))).toBe(true);
          checked++;
        }
        expect(checked).toBeGreaterThan(5);
      }
    }
  });

  it('il bot dell’app gioca mosse legali in tutta la Luna, a ogni livello (variante libera, 4 teste)', async () => {
    const rng = createRng(5);
    await ensureSenzaData(game(4, true));
    for (let level = 0; level <= 3; level++) {
      let s = game(4, true, (level % 2) as 0 | 1);
      while (!s.over) {
        const m = voloBotMove(s, level, () => rng.next(), 0);
        expect(sleepMoves(s).map(key)).toContain(key(m));
        s = applySleepMove(s, m);
      }
    }
  });
});
