import { describe, expect, it } from 'vitest';
import { labApply, labMoves, type LabState } from '../../lab/engine';
import { mulberry } from '../../lab/stats';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, canOrme, canRage, canSleep, effectOfAnimal, inOpening, ormeFollowers, ormeMoves, sleepMoves, sleepSolve, withOrme, withRounds } from '../interlock/sleep';
import { fromLab, ORME_RULES, toLab, voloBotMove } from '../interlock/voloBot';

const orme = (n: number, starter: 0 | 1 = 0, target = 1): IState => withOrme(withRounds(createGameFrom(new Array(n).fill(0), starter), target));
/** Totem già oltre l'apertura, con le Magie indicate. */
const after = (o: number[], tok: [number, number] = [3, 3], target = 1): IState => {
  const g = orme(o.length, 0, target);
  return { ...g, o, turn: 10, sleep: { ...g.sleep!, open: o.map(() => 1), tok, tokG: tok } };
};
/** Il risultato di una mossa nell'app, nella forma del laboratorio: posizioni, chi muove, Magie ricevute, Magie in mano, divieto dopo le Orme, chi dorme, chi è arrabbiato. */
const mask = (ps: readonly number[]): number => ps.reduce((m, p) => (p >= 0 ? m | (1 << p) : m), 0);
function appOutcome(prev: IState, s: IState): string {
  const lap = s.log.at(-1)?.lapWin;
  if (s.over || lap !== undefined) return `fine:${s.over ? s.winner : lap}`;
  const sl = s.sleep!;
  void prev;
  return JSON.stringify([s.o, s.current, mask(sl.slept), sl.tok, !!sl.chased, mask([sl.sleeper]), mask([sl.angry ?? -1]), sl.perm]);
}
function labOutcome(a: LabState): string {
  if (a.winner !== -1) return `fine:${a.winner}`;
  return JSON.stringify([a.o, a.cur, a.fx ?? 0, a.tok, !!a.cc, a.zz ?? 0, a.aa ?? 0, a.perm]);
}

describe('modalità Orme (in prova)', () => {
  it('in apertura no; poi un gruppo ruota e una testa lo segue girandosi dalla stessa parte; costa una Magia e la riceve chi segue', () => {
    expect(canOrme(orme(4))).toBe(false);
    // 4 teste: orientamenti 1,2,4,5. Il Lupo (1) ruota di 2: guarda verso 4 come il Gufo (2), che non può seguirlo (guarda già da lì)
    const s = after([1, 2, 4, 5]);
    expect(canOrme(s)).toBe(true);
    expect(ormeFollowers(s, 1, 2)).toEqual([0, 3]);
    const t = applySleepMove(s, { pos: 1, steps: -5, to: 2, by: 3 });
    // la testa in cima salta gli allineamenti in mezzo e si gira come il gruppo
    expect(t.o).toEqual([1, 4, 4, 4]);
    expect(t.sleep!.tok).toEqual([2, 3]);
    expect(effectOfAnimal(t, 3)).toBe('orme');
    expect(effectOfAnimal(t, 1)).toBe(null);
    expect(t.log.at(-1)!.orme).toEqual({ lo: 1, hi: 1, steps: 2, by: 3, animal: 3, face: 4 });
    // per una mossa l'avversario non può usare Magie (né Sonno, né Rabbia, né Orme); poi sì
    expect(t.current).toBe(1);
    expect(canSleep(t) || canRage(t) || canOrme(t)).toBe(false);
    expect(sleepMoves(t).every((m) => m.steps > 0 || m.steps === -4)).toBe(true);
    const u = applySleepMove(t, sleepMoves(t).find((m) => m.steps > 0)!);
    if (!u.over) expect(canSleep(u) && canOrme(u)).toBe(true);
  });

  it('la testa che segue non deve avere già ricevuto una Magia in questa Luna; chi ruota sì', () => {
    const s = after([1, 2, 4, 5]);
    // il Sonno sul Gufo (2) e poi l'avversario ruota: la Luna continua, il Gufo non può più seguire, il Lupo sì può ruotare
    const z = applySleepMove(s, { pos: 2, steps: 0 });
    const w = applySleepMove(z, sleepMoves(z).find((m) => m.steps > 0 && m.pos !== 2)!);
    expect(ormeMoves(w).length).toBeGreaterThan(0);
    for (const m of ormeMoves(w)) expect(m.by).not.toBe(2);
  });

  it('se il totem si completa, la Luna la vince chi ha giocato le Orme; la rotazione che chiude da sola non è un’Orma', () => {
    const s = after([0, 0, 5, 1]);
    // il Gufo (2) ruota di 1 (guarda verso il Fuoco), l'Aquila lo segue: tutto allineato
    const t = applySleepMove(s, { pos: 2, steps: -5, to: 1, by: 3 });
    expect(t.over).toBe(true);
    expect(t.winner).toBe(0);
    const c = after([0, 0, 0, 5]);
    expect(ormeFollowers(c, 3, 1)).toEqual([]);
    expect(() => applySleepMove(c, { pos: 3, steps: -5, to: 1, by: 0 })).toThrow();
  });

  it('senza Magie, mentre ne agisce un’altra o con regole ufficiali: niente Orme', () => {
    expect(canOrme(after([1, 2, 4, 5], [0, 3]))).toBe(false);
    const s = after([1, 2, 4, 5]);
    expect(canOrme(applySleepMove(s, { pos: 0, steps: 0 }))).toBe(false); // l'avversario: il Sonno agisce nella sua mossa
    const off = withRounds(createGameFrom([0, 0, 0, 0], 0), 1);
    const o2 = { ...off, o: [1, 2, 4, 5], turn: 10, sleep: { ...off.sleep!, open: [1, 1, 1, 1] } };
    expect(canOrme(o2)).toBe(false);
    expect(sleepMoves(o2).some((m) => m.steps === -5)).toBe(false);
  });

  it('stesse posizioni del motore del laboratorio (con cui gioca il bot), partite a caso a 4, 5 e 6 teste', () => {
    let used = 0;
    for (const n of [4, 5, 6]) {
      for (let g = 0; g < 30; g++) {
        const rand = mulberry(g + n * 1000);
        let b = orme(n, 0, 2);
        for (let ply = 0; !b.over && ply < 400; ply++) {
          const ms = sleepMoves(b);
          if (!inOpening(b)) {
            // ogni mossa del laboratorio è legale nell'app e porta alla stessa posizione; il laboratorio tiene una sola delle Orme che danno
            // lo stesso totem (con la stessa testa che segue), quindi le posizioni raggiunte sono le stesse ma le mosse possono essere meno
            const lab = toLab(b);
            const labMs = labMoves(ORME_RULES, lab);
            for (const x of labMs) expect(appOutcome(b, applySleepMove(b, fromLab(x))), JSON.stringify(x)).toBe(labOutcome(labApply(ORME_RULES, lab, x)));
            const reached = new Set(labMs.map((x) => labOutcome(labApply(ORME_RULES, lab, x))));
            for (const m of ms) expect(reached.has(appOutcome(b, applySleepMove(b, m))), JSON.stringify(m)).toBe(true);
          }
          // le Orme più spesso del caso, per provare tante posizioni
          const om = ms.filter((m) => m.steps === -5);
          const m: IMove = om.length && rand() < 0.35 ? om[Math.floor(rand() * om.length)] : ms[Math.floor(rand() * ms.length)];
          if (m.steps === -5) used++;
          b = applySleepMove(b, m);
        }
      }
    }
    expect(used).toBeGreaterThan(200);
  }, 300_000);

  it('il bot gioca mosse legali e usa le Orme (incontro intero a Tre Lune)', () => {
    let used = 0;
    for (const level of [0, 1, 2]) {
      const rand = mulberry(11 + level);
      let s = orme(4, 0, 2);
      for (let ply = 0; !s.over && ply < 600; ply++) {
        const m = voloBotMove(s, level, rand, 400);
        expect(sleepMoves(s).some((x) => x.pos === m.pos && x.steps === m.steps && x.to === m.to && x.by === m.by)).toBe(true);
        if (m.steps === -5) used++;
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
    }
    expect(used).toBeGreaterThan(0);
  }, 120_000);
});

/** Esito esatto con le sole regole dell'app (lento, per confronto): chi muove vince? in quanti mezzi turni? */
function brute(s: IState, memo = new Map<string, { win: boolean; plies: number }>()): { win: boolean; plies: number } {
  const k = JSON.stringify([s.o, s.current, { ...s.sleep, fx: undefined, hot: undefined, rounds: undefined, tokG: undefined }]);
  const hit = memo.get(k);
  if (hit) return hit;
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const m of sleepMoves(s)) {
    const nx = applySleepMove(s, m);
    let win: boolean;
    let plies: number;
    if (nx.over) [win, plies] = [nx.winner === s.current, 1];
    else if (nx.current === s.current) {
      const r = brute(nx, memo);
      [win, plies] = [r.win, r.plies + 2];
    } else {
      const r = brute(nx, memo);
      [win, plies] = [!r.win, r.plies + 1];
    }
    if (win) bestWin = Math.min(bestWin, plies);
    else worstLoss = Math.max(worstLoss, plies);
  }
  const r = bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
  memo.set(k, r);
  return r;
}

describe('solutore esatto con le Orme (il bot lo usa per giudicare l’apertura)', () => {
  it('dà lo stesso esito delle regole dell’app (rotazioni, Volo, Sonno, Rabbia, Orme)', () => {
    const rnd = mulberry(5);
    const memo = new Map<string, { win: boolean; plies: number }>();
    // (a 3 teste: a 4 il confronto con le sole regole dell'app richiede minuti)
    for (const [n, tok, count] of [[3, [1, 0], 25], [3, [1, 1], 25], [3, [2, 1], 8]] as const) {
      for (let t = 0; t < count; t++) {
        const o = Array.from({ length: n }, () => Math.floor(rnd() * 6));
        if (o.every((v) => v === 0)) continue;
        const s = after(o, [tok[0], tok[1]]);
        expect(sleepSolve(s), `${JSON.stringify(o)} ${JSON.stringify(tok)}`).toEqual(brute(s, memo));
      }
    }
  }, 300_000);
});
