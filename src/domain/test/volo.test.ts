import { describe, expect, it } from 'vitest';
import { labApply, labMoves, labStart, type LabMove } from '../../lab/engine';
import { mulberry } from '../../lab/stats';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, canVolo, inOpening, isBirdAt, sleepMoves, sleepSolve, voloMoves, withRounds, withSleep, withVolo } from '../interlock/sleep';
import { baseJudge, baseValue, fromLab, toLab, VOLO_RULES, voloBotMove } from '../interlock/voloBot';
import { closingWins, exactOpeningMove, openingCtx, openingWins } from '../interlock/voloOpening';
import { exactMove } from '../interlock/voloExact';
import { quietBirdBlocks, quietFxBlocks, quietLunaBlocks, quietMove, quietWins, specialMove } from '../interlock/voloQuiet';
import { apply, gen, keyOf, kindOf, ROT, type St } from '../interlock/voloFast';
import { payoff } from '../interlock/voloPayoff';

const key = (ms: IMove[]) => ms.map((m) => `${m.pos}:${m.steps}:${m.to ?? ''}`).sort().join(' ');
const volo = (n: number, starter: 0 | 1 = 0, target = 1): IState => withVolo(withRounds(createGameFrom(new Array(n).fill(0), starter), target, undefined, false));
/** Totem già oltre l'apertura (per i test sulle regole del volo). */
const after = (o: number[], perm?: number[]): IState => {
  const g = volo(o.length);
  return { ...g, o, turn: 10, sleep: { ...g.sleep!, open: o.map(() => 1), ...(perm ? { perm } : {}) } };
};

describe('modalità Volo', () => {
  it('in apertura non si vola; dopo, solo aquila e gufo non allineati, solo verso il basso e mai al posto dell’altro uccello', () => {
    expect(canVolo(volo(5))).toBe(false);
    // 5 teste: 0 orso… 3 gufo, 4 aquila. Gufo (3) allineato con la testa sotto: non vola; l'aquila sì, ma non al posto del gufo
    const s = after([1, 2, 4, 4, 5]);
    expect(isBirdAt(s, 3) && isBirdAt(s, 4) && !isBirdAt(s, 2)).toBe(true);
    expect(key(voloMoves(s))).toBe(key([0, 1, 2].map((to) => ({ pos: 4, steps: -4, to }))));
    // l'aquila scende alla base: le altre salgono di un posto, gli animali la seguono
    const t = applySleepMove(s, { pos: 4, steps: -4, to: 0 });
    expect(t.o).toEqual([5, 1, 2, 4, 4]);
    expect(t.sleep!.perm).toEqual([4, 0, 1, 2, 3]);
    expect(t.current).toBe(1);
    expect(t.log.at(-1)!.volo).toEqual({ animal: 4, from: 4, to: 0 });
    // adesso l'aquila (in basso) non può più volare: scende soltanto
    expect(voloMoves(t, 0)).toEqual([]);
  });

  it('si vola anche nel Sonno: l’uccello che dorme no, la testa che dorme scavalcata scivola e poi si sveglia', () => {
    const s = after([1, 2, 3, 4, 5]);
    // addormentato il Lupo (1): l'aquila scende alla base e lo scavalca
    const z = applySleepMove(s, { pos: 1, steps: 0 });
    expect(z.sleep!.sleeper).toBe(1);
    expect(key(voloMoves(z, 4))).toBe(key([0, 1, 2].map((to) => ({ pos: 4, steps: -4, to }))));
    const t = applySleepMove(z, { pos: 4, steps: -4, to: 0 });
    expect(t.o).toEqual([5, 1, 2, 3, 4]);
    expect(t.sleep!.perm).toEqual([4, 0, 1, 2, 3]);
    expect(t.sleep!.sleeper).toBe(-1);
    expect(t.sleep!.slept).toEqual([2]);
    // addormentata l'aquila: non vola (il gufo sì)
    const e = applySleepMove(s, { pos: 4, steps: 0 });
    expect(voloMoves(e, 4)).toEqual([]);
    expect(voloMoves(e, 3).length).toBeGreaterThan(0);
  });

  it('si vola anche nella Rabbia, ma senza allineare la testa arrabbiata', () => {
    const s = after([1, 2, 3, 4, 1]);
    // l'Orso (0) è arrabbiato nella mossa di chi deve muovere
    const r: IState = { ...s, sleep: { ...s.sleep!, rage: true, angry: 0, slept: [0], fx: ['r'] } };
    const ms = voloMoves(r);
    // l'aquila (1) sopra l'Orso (1) lo allineerebbe: quel volo no, gli altri sì
    expect(key(voloMoves(s)).includes('4:-4:1')).toBe(true);
    expect(key(ms).includes('4:-4:1')).toBe(false);
    expect(ms.length).toBeGreaterThan(0);
    for (const m of ms) {
      const t = applySleepMove(r, m);
      const at = t.sleep!.perm!.indexOf(0);
      expect(at === 0 ? t.o[0] === 0 : t.o[at] === t.o[at - 1]).toBe(false);
      expect(at < t.o.length - 1 && t.o[at] === t.o[at + 1]).toBe(false);
    }
  });

  it('a ogni Luna il totem torna com’era', () => {
    const s = volo(4, 0, 2);
    const t = { ...s, o: [0, 0, 1, 0], turn: 10, sleep: { ...s.sleep!, open: [1, 1, 1, 1], perm: [0, 1, 3, 2] } };
    const won = applySleepMove(t, { pos: 2, steps: 5 });
    expect(won.sleep!.rounds!.lap).toBe(2);
    expect(won.sleep!.perm).toEqual([0, 1, 2, 3]);
  });

  it('stesse mosse e stesse posizioni del laboratorio («Ufficiale + uccelli in giù · si vola nel Sonno»), partite a caso a 4 e 5 teste', () => {
    let flights = 0;
    for (const n of [4, 5]) {
      for (let g = 0; g < 80; g++) {
        const rand = mulberry(g + n * 1000);
        let a = labStart(VOLO_RULES, n, 0);
        let b = volo(n);
        while (!b.over) {
          const ms = sleepMoves(b);
          expect(key(labMoves(VOLO_RULES, a).map(fromLab))).toBe(key(ms));
          if (!inOpening(b)) expect(key(labMoves(VOLO_RULES, toLab(b)).map(fromLab))).toBe(key(ms));
          // gli uccelli volano più spesso del caso, per provare tante posizioni
          const fl = ms.filter((m) => m.steps === -4);
          const m = fl.length && rand() < 0.3 ? fl[Math.floor(rand() * fl.length)] : ms[Math.floor(rand() * ms.length)];
          if (m.steps === -4) flights++;
          const lm = labMoves(VOLO_RULES, a).find((x) => key([fromLab(x)]) === key([m])) as LabMove;
          a = labApply(VOLO_RULES, a, lm);
          b = applySleepMove(b, m);
          expect(b.o).toEqual(a.o.map((v) => v % 6));
          if (!b.over) expect(b.sleep!.perm).toEqual(a.perm);
          expect(b.over).toBe(a.winner !== -1);
          if (b.over) expect(b.winner).toBe(a.winner);
        }
      }
    }
    expect(flights).toBeGreaterThan(100);
  });

  it('il bot gioca mosse legali e sa volare (incontro intero a Tre Lune)', () => {
    let flights = 0;
    for (const level of [0, 1, 2, 3]) {
      const rand = mulberry(7 + level);
      let s = volo(4, 0, 2);
      for (let ply = 0; !s.over && ply < 600; ply++) {
        // con l'orologio quasi finito: 100 ms a mossa (anche per il gioco esatto)
        const m = voloBotMove(s, level, rand, 1500);
        expect(sleepMoves(s).some((x) => key([x]) === key([m]))).toBe(true);
        if (m.steps === -4) flights++;
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
    }
    expect(flights).toBeGreaterThan(0);
  });

  it('il bot giudica le posizioni con il gioco base risolto: chi può chiudere vince, e la mossa che chiude è la preferita', () => {
    const s = { ...labStart(VOLO_RULES, 4, 0), opening: false, o: [0, 0, 0, 1] };
    expect(baseValue(s)).toBe(1);
    const j = baseJudge(s);
    const ms = labMoves(VOLO_RULES, s);
    const best = ms.reduce((a, m) => (j(m) > j(a) ? m : a));
    expect(labApply(VOLO_RULES, s, best).winner).toBe(0);
  });
});

/** Esito esatto con le sole regole dell'app (lento, per confronto): chi muove vince? in quanti mezzi turni? */
function brute(s: IState, memo = new Map<string, { win: boolean; plies: number }>()): { win: boolean; plies: number } {
  const k = JSON.stringify([s.o, s.current, { ...s.sleep, fx: undefined, hot: undefined }]);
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

describe('solutore esatto con il Volo (enigmi e Maestro)', () => {
  /** Partita senza giri con il Volo: chi muove ha le Magie indicate, l'altro nessuna (come negli enigmi). */
  const game = (o: number[], fx: { sleep?: boolean; rage?: boolean }): IState => {
    const s = withVolo(withSleep({ ...createGameFrom(o, 0), turn: 1 }, false, !!fx.rage, false, false));
    return { ...s, sleep: { ...s.sleep!, used: [!fx.sleep, true], ...(fx.rage ? { rageUsed: [false, true] as [boolean, boolean] } : {}) } };
  };
  it('dà lo stesso esito delle regole dell’app (rotazioni, Sonno, Rabbia)', () => {
    const rnd = mulberry(7);
    const memo = new Map<string, { win: boolean; plies: number }>();
    for (const [n, fx, count] of [[3, {}, 40], [4, {}, 12], [3, { sleep: true }, 20], [3, { rage: true }, 20], [3, { sleep: true, rage: true }, 10]] as const) {
      for (let t = 0; t < count; t++) {
        const o = Array.from({ length: n }, () => Math.floor(rnd() * 6));
        if (o.every((v) => v === 0)) continue;
        const s = game(o, fx);
        expect(sleepSolve(s), `${JSON.stringify(o)} ${JSON.stringify(fx)}`).toEqual(brute(s, memo));
      }
    }
  }, 120_000);

  it('apertura esatta: chi inizia la Luna vince se ha almeno le Magie dell’altro (tabella della valutazione), il Maestro non la sbaglia', () => {
    for (const n of [4, 5])
      for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) expect(openingWins(new Array(n).fill(0), a, b)).toBe(a >= b);
    // a Magie pari chi chiude l'apertura di solito perde: a 4 teste 544 totem su 625 sono vinti da chi muove dopo
    let w = 0;
    for (let c = 0; c < 625; c++) if (closingWins(4, 3, 3, [0, 1, 2, 3].map((i) => 1 + (Math.floor(c / 5 ** i) % 5)))) w++;
    expect(w).toBe(544);
    const rand = mulberry(3);
    for (let k = 0; k < 10; k++) {
      const m = exactOpeningMove([0, 0, 0, 0], 3, 3, rand)!;
      const o2 = [0, 0, 0, 0].map((u, i) => (i === m.pos ? u + m.steps : u));
      expect(openingWins(o2, 3, 3)).toBe(false);
      const g = volo(4);
      const b = voloBotMove(g, 3, rand);
      expect(openingWins(g.sleep!.open!.map((u, i) => (i === b.pos ? u + b.steps : u)), 3, 3)).toBe(false);
    }
  });

  it('posizioni quiete dopo una o due Magie o con gli uccelli volati (prima Luna della Tre Lune): la tabella dà il valore del gioco esatto (4 teste)', () => {
    const memo = new Map<number, boolean>();
    const wins = (s: St, lead: boolean): boolean => {
      const k = keyOf(s);
      if (memo.has(k)) return memo.get(k)!;
      let w = false;
      for (const m of gen(s)) {
        const nx = apply(s, m);
        if (nx.res ? payoff('first', nx.res > 0, nx.kM, nx.kO, lead) : nx.again ? wins(nx.s, lead) : !wins(nx.s, !lead)) {
          w = true;
          break;
        }
      }
      memo.set(k, w);
      return w;
    };
    const rand = mulberry(5);
    const blocks = quietFxBlocks(4);
    expect(blocks.length).toBe(26);
    for (let k = 0; k < 150; k++) {
      const b = blocks[Math.floor(rand() * blocks.length)];
      const o = [0, 1, 2, 3].map(() => Math.floor(rand() * 6));
      if (o.every((v) => v === 0)) continue;
      const s: St = { n: 4, o, birds: 0b1100, fx: b.fx, sl: -1, an: -1, tM: b.tM, tO: b.tO };
      expect(quietWins(s, 'first', false)).toBe(wins(s, false));
    }
    // e con gli uccelli già volati
    const birds = quietBirdBlocks(4);
    expect(birds.length).toBe(45);
    for (let k = 0; k < 150; k++) {
      const b = birds[Math.floor(rand() * birds.length)];
      const o = [0, 1, 2, 3].map(() => Math.floor(rand() * 6));
      if (o.every((v) => v === 0)) continue;
      const s: St = { n: 4, o, birds: b.birds, fx: b.fx, sl: -1, an: -1, tM: b.tM, tO: b.tO };
      expect(quietWins(s, 'first', false)).toBe(wins(s, false));
    }
  });

  it('Luna sola con uccelli volati o una figura fissata, e mosse vincenti fuori dalle posizioni quiete: uguali al gioco esatto (4 teste)', () => {
    const memo = new Map<string, boolean>();
    const res = (ctx: 'luna' | 'first', s: St, m: number): boolean => {
      const nx = apply(s, m);
      return nx.res ? payoff(ctx, nx.res > 0, nx.kM, nx.kO, false) : nx.again ? wins(ctx, nx.s) : !wins(ctx, nx.s);
    };
    // lead resta false: nella Luna sola non conta, e nella prima Luna della Tre Lune nessuno è ancora in vantaggio
    const wins = (ctx: 'luna' | 'first', s: St): boolean => {
      const k = `${ctx}${keyOf(s)}`;
      if (memo.has(k)) return memo.get(k)!;
      const w = gen(s).some((m) => res(ctx, s, m));
      memo.set(k, w);
      return w;
    };
    const rand = mulberry(9);
    const fams: ['luna' | 'first', { birds?: number; fx: number; tM: number; tO: number }[]][] = [
      ['luna', quietLunaBlocks(4)],
      ['first', quietFxBlocks(4)],
      ['first', quietBirdBlocks(4)],
    ];
    expect(fams[0][1].length).toBe(464);
    for (const [ctx, blocks] of fams) {
      let special = 0;
      for (let k = 0; k < 3000 && special < 15; k++) {
        const b = blocks[Math.floor(rand() * blocks.length)];
        const o = [0, 1, 2, 3].map(() => Math.floor(rand() * 6));
        if (o.every((v) => v === 0)) continue;
        const s: St = { n: 4, o, birds: b.birds ?? 0b1100, fx: b.fx, sl: -1, an: -1, tM: b.tM, tO: b.tO };
        const w = wins(ctx, s);
        if (k < 150) expect(quietWins(s, ctx, false)).toBe(w);
        if (!w || ctx === 'luna' || gen(s).some((m) => kindOf(m) === ROT && res(ctx, s, m))) continue;
        // vinta senza rotazione vincente: la tabella dà una Magia o un volo che vince
        const sp = specialMove(s, ctx, false);
        expect(sp !== null && gen(s).includes(sp) && res(ctx, s, sp)).toBe(true);
        special++;
      }
      if (ctx === 'first') expect(special).toBeGreaterThan(0);
    }
  });

  it('nella prima Luna della Tre Lune si gioca per l’incontro anche dopo aver usato una Magia', () => {
    const g = volo(4, 0, 2);
    expect(openingCtx(g).ctx.kind).toBe('first');
    const spent: IState = { ...g, sleep: { ...g.sleep!, tok: [2, 3] } };
    expect(openingCtx(spent).ctx.kind).toBe('first');
    // regole diverse (4 Magie all'inizio): niente tabelle dell'incontro
    expect(openingCtx({ ...g, sleep: { ...g.sleep!, tok: [4, 4], tokG: [4, 4] } }).ctx.kind).toBe('luna');
  });

  it('posizioni quiete: la rotazione della tabella tiene la vittoria (verifica col gioco esatto, 4 teste, Luna)', () => {
    const rand = mulberry(21);
    let found = 0;
    for (let k = 0; k < 40 && found < 6; k++) {
      const o = [0, 1, 2, 3].map(() => Math.floor(rand() * 6));
      if (o.every((v) => v === 0)) continue;
      const s = { ...labStart(VOLO_RULES, 4, 0), o, opening: false };
      const m = quietMove(s, 'luna', false, rand);
      if (!m) continue;
      found++;
      const t = labApply(VOLO_RULES, s, m);
      if (t.winner !== -1) expect(t.winner).toBe(0);
      else expect(exactMove(t, 'luna', false, 60_000, rand)).toEqual(t.cur === 0 ? expect.objectContaining({ win: true }) : { win: false });
    }
    expect(found).toBeGreaterThan(0);
  }, 120_000);
});

