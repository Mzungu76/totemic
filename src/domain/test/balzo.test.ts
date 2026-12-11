import { describe, expect, it } from 'vitest';
import { labApply, labMoves, labStart, type LabMove } from '../../lab/engine';
import { mulberry } from '../../lab/stats';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, balzoMoves, balzoTarget, canBalzo, hasJumped, inOpening, sleepMoves, voloMoves, withBalzo, withRounds } from '../interlock/sleep';
import { BALZO_RULES, fromLab, rulesOf, toLab, voloBotMove } from '../interlock/voloBot';

const key = (ms: IMove[]) => ms.map((m) => `${m.pos}:${m.steps}:${m.to ?? ''}`).sort().join(' ');
const balzo = (n: number, starter: 0 | 1 = 0, target = 1): IState => withBalzo(withRounds(createGameFrom(new Array(n).fill(0), starter), target, undefined, true, false));
/** Totem già oltre l'apertura. */
const after = (o: number[], extra: Partial<NonNullable<IState['sleep']>> = {}): IState => {
  const g = balzo(o.length);
  return { ...g, o, turn: 10, sleep: { ...g.sleep!, open: o.map(() => 1), ...extra } };
};
const B = (pos: number, to: number): IMove => ({ pos, steps: -6, to });

describe('modalità Balzo (gioco ufficiale)', () => {
  it('in apertura non si balza; dopo, solo gli animali di terra non allineati, con la testa subito sopra o sotto (anche un uccello)', () => {
    expect(canBalzo(balzo(5))).toBe(false);
    // 5 teste: animali 0, 1, 2 di terra, 3 e 4 uccelli; nessuno allineato
    const s = after([1, 2, 3, 4, 5]);
    expect(key(balzoMoves(s))).toBe(key([B(0, 1), B(1, 0), B(1, 2), B(2, 1), B(2, 3)]));
    // allineati: il primo e il secondo (1 e 1) non balzano; il terzo sì
    const a = after([1, 1, 3, 4, 5]);
    expect(key(balzoMoves(a))).toBe(key([B(2, 1), B(2, 3)]));
  });

  it('lo scambio porta con sé orientamenti, animali e Magie ricevute; chi ha balzato resta bloccato e gli altri lo scavalcano', () => {
    const s = after([1, 2, 3, 4, 5], { slept: [1], fx: ['z'] });
    const t = applySleepMove(s, B(1, 2));
    expect(t.o).toEqual([1, 3, 2, 4, 5]);
    expect(t.sleep!.perm).toEqual([0, 2, 1, 3, 4]);
    expect(t.sleep!.slept).toEqual([2]); // la Magia ricevuta segue l'animale
    expect(t.sleep!.jumped).toEqual([1]);
    expect(t.log.at(-1)!.balzo).toEqual({ animal: 1, from: 1, to: 2, with: 2 });
    expect(t.current).toBe(1);
    expect(hasJumped(t, 2)).toBe(true);
    // l'animale 1 (ora in 2) non balza più, e nessuno si scambia con lui: chi sta in 1 lo scavalca e arriva all'uccello in 3
    expect(balzoMoves(t, 2)).toEqual([]);
    expect(key(balzoMoves(t, 1))).toBe(key([B(1, 0), B(1, 3)]));
    expect(key(balzoMoves(t)).includes(':-6:2')).toBe(false);
    const u = applySleepMove(t, B(1, 3));
    expect(u.o).toEqual([1, 4, 2, 3, 5]); // la testa bloccata in mezzo resta ferma
    expect(u.sleep!.perm).toEqual([0, 3, 1, 2, 4]);
    expect(u.sleep!.jumped).toEqual([1, 2]);
  });

  it('scavalca tutti gli animali bloccati di fila; se dopo non c’è nessuno, in quella direzione non si balza', () => {
    // 6 teste: animali 0..3 di terra, 4 e 5 uccelli; 1 e 2 hanno già balzato
    const s = after([1, 2, 3, 4, 5, 4], { jumped: [1, 2] });
    expect(balzoTarget(s, 0, 1)).toBe(3);
    expect(balzoTarget(s, 3, -1)).toBe(0);
    expect(balzoTarget(s, 0, -1)).toBe(-1);
    expect(key(balzoMoves(s))).toBe(key([B(0, 3), B(3, 0), B(3, 4)]));
    // tutti gli altri animali di terra bloccati: l'ultimo libero alla base scavalca fino all'uccello
    const t = after([1, 2, 3, 4, 5, 4], { jumped: [1, 2, 3] });
    expect(key(balzoMoves(t))).toBe(key([B(0, 4)]));
  });

  it('il Volo sposta anche gli animali bloccati (il segno segue l’animale), e a ogni Luna tutti possono balzare di nuovo', () => {
    const s = after([1, 2, 3, 4, 5], { jumped: [1] });
    // l'aquila (4) scende alla base: tutte le teste in mezzo salgono, anche l'animale 1 che ha già balzato
    expect(voloMoves(s, 4).some((m) => m.to === 0)).toBe(true);
    const t = applySleepMove(s, { pos: 4, steps: -4, to: 0 });
    expect(t.sleep!.perm).toEqual([4, 0, 1, 2, 3]);
    expect(hasJumped(t, 2)).toBe(true);
    expect(hasJumped(t, 1)).toBe(false);
    // nuova Luna: niente più blocchi
    const g = balzo(4, 0, 2);
    const w = { ...g, o: [0, 0, 1, 0], turn: 10, sleep: { ...g.sleep!, open: [1, 1, 1, 1], perm: [0, 1, 3, 2], jumped: [0, 1] } };
    const won = applySleepMove(w, { pos: 2, steps: 5 });
    expect(won.sleep!.rounds!.lap).toBe(2);
    expect(won.sleep!.jumped).toEqual([]);
  });

  it('non si balza se così si allinea la testa arrabbiata', () => {
    const s = after([1, 2, 3, 2, 5]);
    // l'animale 3 (orientamento 2) è arrabbiato: lo scambio di 2 con 1 lo allineerebbe con 2 (che va in 2)
    const r: IState = { ...s, sleep: { ...s.sleep!, rage: true, angry: 3, slept: [3], fx: ['r'] } };
    expect(key(balzoMoves(s)).includes('2:-6:1')).toBe(true);
    expect(key(balzoMoves(r)).includes('2:-6:1')).toBe(false);
  });

  it('stesse mosse e stesse posizioni del laboratorio, partite a caso a 4, 5 e 6 teste', () => {
    let jumps = 0;
    let over = 0;
    for (const n of [4, 5, 6]) {
      for (let g = 0; g < 60; g++) {
        const rand = mulberry(g + n * 1000);
        let a = labStart(BALZO_RULES, n, 0);
        let b = balzo(n);
        while (!b.over) {
          const ms = sleepMoves(b);
          expect(key(labMoves(BALZO_RULES, a).map(fromLab))).toBe(key(ms));
          if (!inOpening(b)) expect(key(labMoves(BALZO_RULES, toLab(b)).map(fromLab))).toBe(key(ms));
          // i Balzi più spesso del caso, per provare tante posizioni
          const bz = ms.filter((m) => m.steps === -6);
          const m = bz.length && rand() < 0.4 ? bz[Math.floor(rand() * bz.length)] : ms[Math.floor(rand() * ms.length)];
          if (m.steps === -6) {
            jumps++;
            if (Math.abs(m.to! - m.pos) > 1) over++;
          }
          const lm = labMoves(BALZO_RULES, a).find((x) => key([fromLab(x)]) === key([m])) as LabMove;
          a = labApply(BALZO_RULES, a, lm);
          b = applySleepMove(b, m);
          expect(b.o).toEqual(a.o.map((v) => v % 6));
          if (!b.over) expect(b.sleep!.perm).toEqual(a.perm);
          expect(b.over).toBe(a.winner !== -1);
          if (b.over) expect(b.winner).toBe(a.winner);
        }
      }
    }
    expect(jumps).toBeGreaterThan(200);
    expect(over).toBeGreaterThan(10);
  });

  it('il bot gioca mosse legali e sa balzare (incontro intero a Tre Lune)', () => {
    let jumps = 0;
    for (const level of [0, 1, 2, 3]) {
      const rand = mulberry(11 + level);
      let s = balzo(5, 0, 2);
      for (let ply = 0; !s.over && ply < 600; ply++) {
        const m = voloBotMove(s, level, rand, 1500);
        expect(sleepMoves(s).some((x) => key([x]) === key([m]))).toBe(true);
        if (m.steps === -6) jumps++;
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
    }
    expect(jumps).toBeGreaterThan(0);
  });
});

describe('il Balzo nel gioco ufficiale', () => {
  it('ogni partita ufficiale lo ha; senza Volo non c’è', () => {
    const ufficiale = withRounds(createGameFrom(new Array(4).fill(1), 0));
    expect(ufficiale.sleep?.balzo).toBe(true);
    expect(ufficiale.sleep?.jumped).toEqual([]);
    expect(rulesOf(ufficiale).balzo).toBe(true);
    const senzaVolo = withRounds(createGameFrom(new Array(4).fill(1), 0), 2, undefined, false);
    expect(senzaVolo.sleep?.balzo).toBeUndefined();
  });
});
