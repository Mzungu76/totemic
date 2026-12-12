import { describe, expect, it } from 'vitest';
import { createGameFrom } from '../domain/interlock/model';
import { applySleepMove, sleepMoves, withRounds } from '../domain/interlock/sleep';
import { isOver, labApply, labMoves, labPlay, labSearchMove, labStart, magicNow, shiftAllowed, type LabMove, type LabRules } from './engine';
import { codeOf, indexOf, exactStats, moveValue, solve } from './solver';
import { KNOWN_STATES, labMatch, measure, mulberry, officialMatch, solKey } from './stats';
import { BUILTIN_RULES } from './store';

const BASE: LabRules = { id: 'b', name: 'Base', kind: 'lab', opening: true, shift: 'none', shiftBreaks: true, shiftLimit: 0 };
const UP: LabRules = { ...BASE, id: 'su', shift: 'up' };
const key = (ms: { pos: number; steps: number }[]) => ms.map((m) => `${m.pos}:${m.steps}`).sort().join(' ');

describe('laboratorio: motore', () => {
  it('senza «Sposta» è il gioco base ufficiale (stesse mosse, stessa fine)', () => {
    for (const n of [4, 5, 6]) {
      for (let g = 0; g < 30; g++) {
        const rand = mulberry(g + n * 100);
        let a = labStart(BASE, n, 0);
        let b = withRounds(createGameFrom(new Array(n).fill(0), 0), 1, 0, false);
        while (!isOver(a)) {
          const la = labMoves(BASE, a).map((m) => (m.k === 'turn' ? { pos: m.pos, steps: m.steps } : { pos: -1, steps: -1 }));
          expect(key(la)).toBe(key(sleepMoves(b)));
          const m = la[Math.floor(rand() * la.length)];
          a = labApply(BASE, a, { k: 'turn', ...m });
          b = applySleepMove(b, m);
          expect(a.o).toEqual(b.o);
        }
        expect(b.over).toBe(true);
        expect(a.winner).toBe(b.winner);
      }
    }
  });

  it('«Sposta»: solo teste non allineate, solo nella direzione permessa, mai in apertura', () => {
    const s = { ...labStart(UP, 5, 0), opening: false, o: [0, 0, 3, 1, 1] };
    // base e testa 1 allineate al Fuoco, 3 e 4 allineate fra loro: si sposta solo la testa 2, e solo in su
    const sh = labMoves(UP, s).filter((m) => m.k === 'shift');
    expect(sh.map((m) => (m.k === 'shift' ? `${m.from}>${m.to}` : ''))).toEqual(['2>3', '2>4']);
    // senza rompere allineamenti non si infila tra 3 e 4
    expect(shiftAllowed({ shift: 'up', shiftBreaks: false }, s.o, 2, 3)).toBe(false);
    expect(shiftAllowed({ shift: 'up', shiftBreaks: false }, s.o, 2, 4)).toBe(true);
    expect(shiftAllowed({ shift: 'down', shiftBreaks: true }, s.o, 2, 3)).toBe(false);
    // la testa mantiene l'orientamento, le altre scivolano, e l'animale si sposta con lei
    const n = labPlay(UP, s, { k: 'shift', from: 2, to: 4 });
    expect(n.o).toEqual([0, 0, 1, 1, 3]);
    expect(n.perm).toEqual([0, 1, 3, 4, 2]);
    expect(labMoves(UP, labStart(UP, 5, 0)).some((m) => m.k === 'shift')).toBe(false);
  });

  it('con il limite, dopo N spostamenti non se ne fanno altri', () => {
    const L1 = { ...UP, shiftLimit: 1 };
    const s = { ...labStart(L1, 5, 0), opening: false, o: [0, 0, 3, 1, 1], shifts: [1, 0] as [number, number] };
    expect(labMoves(L1, s).some((m) => m.k === 'shift')).toBe(false);
    expect(labMoves(L1, { ...s, cur: 1 }).some((m) => m.k === 'shift')).toBe(true);
  });
});

describe('laboratorio: «Sposta in giù e dorme»', () => {
  const SLEEP: LabRules = { ...BASE, id: 'gd', shift: 'down', shiftSleep: true };
  it('la testa spostata dorme per la mossa dell’avversario: non gira, fa da muro, poi si sveglia', () => {
    const s = { ...labStart(SLEEP, 5, 0), opening: false, o: [2, 3, 4, 5, 1] };
    // la cima (1) scende alla base: le altre salgono, la nuova base dorme
    const a = labPlay(SLEEP, s, { k: 'shift', from: 4, to: 0 });
    expect(a.o).toEqual([1, 2, 3, 4, 5]);
    expect(a.sleeper).toBe(0);
    const ms = labMoves(SLEEP, a);
    expect(ms.some((m) => m.k === 'shift')).toBe(false); // mentre dorme non si sposta niente
    expect(ms.some((m) => m.k === 'turn' && m.pos === 0)).toBe(false); // chi dorme non gira
    // sopra chi dorme non c'è limite dal basso: la testa 1 (2) gira fino all'allineamento con la 2 (3)
    expect(ms.filter((m) => m.k === 'turn' && m.pos === 1).length).toBe(1);
    const b = labPlay(SLEEP, a, ms.find((m) => m.k === 'turn')!);
    expect(b.sleeper ?? -1).toBe(-1);
    expect(labMoves(SLEEP, b).some((m) => m.k === 'shift')).toBe(true);
  });
  it('se l’avversario completa il totem mentre la testa dorme, vince chi l’ha addormentata', () => {
    // tutte allineate al Fuoco tranne la cima (5) che dorme già a 0? Costruiamo: cima a 0 che dorme, il resto un gruppo a 5 che con 1 scatto va a 0
    const s = { ...labStart(SLEEP, 4, 0), opening: false, o: [5, 5, 5, 0], sleeper: 3, cur: 1 as const };
    const n = labPlay(SLEEP, s, { k: 'turn', pos: 0, steps: 1 });
    expect(n.o).toEqual([0, 0, 0, 0]);
    expect(n.winner).toBe(0);
  });
  it('analisi esatta: senza limite si gira ancora in tondo; con 1 spostamento la Luna finisce sempre', () => {
    expect(exactStats(SLEEP, solve(SLEEP, 4, labStart(SLEEP, 4, 0))!).startValue).toBe('draw');
    const one = { ...SLEEP, shiftLimit: 1 };
    const st = exactStats(one, solve(one, 4, labStart(one, 4, 0))!);
    expect(st.drawShare).toBe(0);
    expect(st.startValue).toBe('first');
  });
});

describe('laboratorio: «Sposta ovunque e dorme» e la tavola esatta', () => {
  const ANY: LabRules = { ...BASE, id: 'od', shift: 'any', shiftSleep: true };
  it('chi resta senza mosse salta il turno: la testa si sveglia e muove ancora chi ha spostato', () => {
    // base e seconda allineate al Fuoco, la terza (2) sale in cima e dorme: sotto è tutto allineato, l'avversario non ha mosse
    const s = { ...labStart(ANY, 4, 0), opening: false, o: [0, 0, 2, 0] };
    const n = labPlay(ANY, s, { k: 'shift', from: 2, to: 3 });
    expect(n.o).toEqual([0, 0, 0, 2]);
    expect(n.cur).toBe(0);
    expect(n.skipped).toBe(true);
    expect(n.sleeper ?? -1).toBe(-1);
  });
  for (const r of [ANY, { ...ANY, shiftLimit: 1 }, { ...BASE, id: 'gd', shift: 'down' as const, shiftSleep: true, shiftLimit: 2 }]) {
    it(`la tavola esatta è coerente con il motore (${r.shift}, limite ${r.shiftLimit})`, () => {
      const sol = solve(r, 4, labStart(r, 4, 0))!;
      expect(sol).not.toBeNull();
      const rand = mulberry(7);
      for (let g = 0; g < 40; g++) {
        let s = labStart(r, 4, 0);
        while (!isOver(s) && s.ply < 60) {
          const ms = labMoves(r, s);
          const vals = ms.map((m) => moveValue(sol, s, labApply(r, s, m)).value);
          const u = indexOf(sol, codeOf(s, sol.lay));
          expect(u).toBeGreaterThanOrEqual(0);
          expect(sol.value[u]).toBe(Math.max(...vals) + 0);
          s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
        }
      }
    });
  }
});

describe('laboratorio: regole dell’aquila', () => {
  const ANY: LabRules = { ...BASE, id: 'a', shift: 'any' };
  it('«in cima per chiudere»: niente Makoka con l’aquila altrove', () => {
    // aquila (animale 3) al posto 2; un solo scatto della cima chiuderebbe il totem
    const s = { ...labStart(ANY, 4, 0), opening: false, o: [0, 0, 0, 5], perm: [0, 1, 3, 2] };
    expect(labMoves(ANY, s).some((m) => m.k === 'turn' && m.pos === 3 && m.steps === 1)).toBe(true);
    const top = { ...ANY, eagle: 'top' as const };
    expect(labMoves(top, s).some((m) => m.k === 'turn' && m.pos === 3 && m.steps === 1)).toBe(false);
    expect(labMoves(top, { ...s, perm: [0, 1, 2, 3] }).some((m) => m.k === 'turn' && m.pos === 3 && m.steps === 1)).toBe(true);
  });
  it('«in cima per chiudere» senza più spostamenti: totem bloccato, patta', () => {
    const top: LabRules = { ...ANY, eagle: 'top', shiftLimit: 1 };
    const s = { ...labStart(top, 4, 0), opening: false, o: [0, 0, 5, 4], perm: [0, 1, 3, 2], shifts: [1, 1] as [number, number] };
    // la cima gira di 1 e si allinea con la testa sotto: al gruppo resta solo lo scatto che chiude il totem, vietato (aquila non in cima)
    const n = labPlay(top, s, { k: 'turn', pos: 3, steps: 1 });
    expect(n.o).toEqual([0, 0, 5, 5]);
    expect(n.draw && n.blocked).toBe(true);
  });
  it('«non si sposta»: l’aquila non ha spostamenti, le altre sì', () => {
    const fixed = { ...ANY, eagle: 'fixed' as const };
    const s = { ...labStart(fixed, 4, 0), opening: false, o: [1, 2, 3, 4] };
    const sh = labMoves(fixed, s).filter((m) => m.k === 'shift');
    expect(sh.some((m) => m.k === 'shift' && m.from === 3)).toBe(false);
    expect(sh.some((m) => m.k === 'shift' && m.from === 1 && m.to === 3)).toBe(true);
  });
  for (const e of ['top', 'fixed'] as const)
    it(`tavola esatta coerente con il motore (aquila ${e})`, () => {
      const r: LabRules = { ...ANY, shiftSleep: true, shiftLimit: 1, eagle: e };
      const sol = solve(r, 4, labStart(r, 4, 0))!;
      const rand = mulberry(3);
      for (let g = 0; g < 30; g++) {
        let s = labStart(r, 4, 0);
        while (!isOver(s) && s.ply < 60) {
          const ms = labMoves(r, s);
          const vals = ms.map((m) => moveValue(sol, s, labApply(r, s, m)).value);
          expect(sol.value[indexOf(sol, codeOf(s, sol.lay))]).toBe(Math.max(...vals) + 0);
          s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
        }
      }
    });
});

describe('laboratorio: analisi e misure', () => {
  it('gioco base a 4 teste: 1.966 posizioni, vince chi inizia, nessuna patta', () => {
    const sol = solve(BASE, 4, labStart(BASE, 4, 0))!;
    const st = exactStats(BASE, sol);
    expect(st.states).toBe(1966);
    expect(st.startValue).toBe('first');
    expect(st.drawShare).toBe(0);
  });
  it('«Sposta in su» senza limite: chi sta perdendo può girare in tondo (patta col gioco perfetto)', () => {
    const st = exactStats(UP, solve(UP, 4, labStart(UP, 4, 0))!);
    expect(st.startValue).toBe('draw');
    expect(st.drawShare).toBeGreaterThan(0.5);
  });
  it('misura completa (4 teste, poche partite)', () => {
    const m = measure({ ...UP, shiftLimit: 2 }, 4, 4, undefined, { matchGames: 1 });
    expect(m.exact?.startValue).toBeDefined();
    expect(m.ladder).toHaveLength(3);
    expect(m.mirror.games).toBe(4);
    expect(m.match?.games).toBe(1);
  });
  it('incontro a Tre Lune: finisce quando uno vince 2 Lune (o dopo 5), contando tutte le mosse', () => {
    for (let g = 0; g < 3; g++) {
      const r = labMatch({ ...UP, shiftLimit: 2 }, 3, g, 5);
      expect(r.lune).toBeGreaterThanOrEqual(r.won ? 2 : 5);
      expect(r.lune).toBeLessThanOrEqual(5);
      expect(r.plies).toBeGreaterThan(r.lune);
      expect(r.branchSum).toBeGreaterThanOrEqual(r.plies);
    }
    const o = officialMatch(4, 1);
    expect(o.won).toBe(true);
    expect(o.lune).toBeGreaterThanOrEqual(2);
  });
});

describe('laboratorio: Magie', () => {
  const MAG: LabRules = { ...BASE, id: 'm', magic: 3, magicStack: 'one' };
  const toLab = (m: { pos: number; steps: number }): LabMove => (m.steps > 0 ? { k: 'turn', pos: m.pos, steps: m.steps } : m.steps === 0 ? { k: 'sleep', pos: m.pos } : { k: 'rage', pos: m.pos });
  const mkey = (ms: LabMove[]) => ms.map((m) => JSON.stringify(m)).sort().join(' ');
  it('una alla volta è il regolamento ufficiale (Scintilla con 3 Magie): stesse mosse, stessa fine', () => {
    for (const n of [4, 5]) {
      for (let g = 0; g < 60; g++) {
        const rand = mulberry(g + n * 1000);
        let a = labStart(MAG, n, 0);
        let b = withRounds(createGameFrom(new Array(n).fill(0), 0), 1, undefined, false);
        while (!b.over) {
          expect(mkey(labMoves(MAG, a))).toBe(mkey(sleepMoves(b).map(toLab)));
          const ms = sleepMoves(b);
          const mg = ms.filter((m) => m.steps <= 0);
          const m = mg.length && rand() < 0.3 ? mg[Math.floor(rand() * mg.length)] : ms[Math.floor(rand() * ms.length)];
          a = labApply(MAG, a, toLab(m));
          b = applySleepMove(b, m);
          expect(a.o).toEqual(b.o);
          expect(isOver(a)).toBe(b.over);
          if (!b.over) expect(a.cur).toBe(b.current);
        }
        expect(a.winner).toBe(b.winner);
      }
    }
  });
  const after = { ...labStart(MAG, 4, 0), opening: false, o: [1, 3, 5, 2] };
  it('una alla volta: mentre agisce la Rabbia dell’avversario niente Magie', () => {
    const s = labPlay(MAG, after, { k: 'rage', pos: 1 });
    expect(s.aa).toBe(1 << 1);
    expect(magicNow(MAG, s)).toBe(0);
    // la testa arrabbiata non chiude collegamenti: la base non può girare fino a 3 (si allineerebbe con lei)
    expect(labMoves(MAG, s).some((m) => m.k === 'turn' && m.pos === 0 && m.steps === 2)).toBe(false);
  });
  it('Magie insieme: si gioca un Sonno mentre agisce la Rabbia; una per testa', () => {
    const r = { ...MAG, magicStack: 'reply' as const };
    const s = labPlay(r, after, { k: 'rage', pos: 1 });
    expect(magicNow(r, s)).toBe(3);
    const t = labPlay(r, s, { k: 'sleep', pos: 3 });
    expect(t.aa).toBe(0);
    expect(t.zz).toBe(1 << 3);
    expect(t.tok).toEqual([2, 2]);
    expect(labMoves(r, t).some((m) => m.k === 'sleep' && (m.pos === 1 || m.pos === 3))).toBe(false);
  });
  for (const st of ['one', 'reply'] as const)
    it(`tavola esatta coerente con il motore (Magie: ${st})`, () => {
      const r: LabRules = { ...MAG, magicStack: st };
      const sol = solve(r, 3, labStart(r, 3, 0))!;
      const rand = mulberry(5);
      for (let g = 0; g < 40; g++) {
        let s = labStart(r, 3, 0);
        while (!isOver(s)) {
          const ms = labMoves(r, s);
          const vals = ms.map((m) => moveValue(sol, s, labApply(r, s, m)).value);
          expect(sol.value[indexOf(sol, codeOf(s, sol.lay))]).toBe(Math.max(...vals) + 0);
          s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
        }
      }
    });
  it('Magie e «Sposta ovunque» insieme: tavola esatta coerente, e la Magia resta alla testa spostata', () => {
    const r: LabRules = { ...MAG, shift: 'any', shiftLimit: 1 };
    const s0 = labPlay(r, after, { k: 'sleep', pos: 0 });
    const s1 = labPlay(r, s0, { k: 'turn', pos: 1, steps: 1 });
    const s2 = labPlay(r, s1, { k: 'shift', from: 0, to: 3 });
    expect(s2.fx).toBe(1 << 3);
    const sol = solve(r, 3, labStart(r, 3, 0))!;
    const rand = mulberry(9);
    for (let g = 0; g < 40; g++) {
      let s = labStart(r, 3, 0);
      while (!isOver(s)) {
        const ms = labMoves(r, s);
        const vals = ms.map((m) => moveValue(sol, s, labApply(r, s, m)).value);
        expect(sol.value[indexOf(sol, codeOf(s, sol.lay))]).toBe(Math.max(...vals) + 0);
        s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
      }
    }
  });
  it('ufficiale a 4 teste: vince chi inizia, con 1 sola prima mossa vincente su 20', () => {
    const st = exactStats(MAG, solve(MAG, 4, labStart(MAG, 4, 0))!);
    expect(st.startValue).toBe('first');
    expect([st.firstWinning, st.firstMoves]).toEqual([1, 20]);
  }, 60_000);
});

describe('laboratorio: opzioni nuove (per il generatore)', () => {
  const at = (r: LabRules, o: number[]) => ({ ...labStart(r, o.length, 0), opening: false, o });
  const turns = (r: LabRules, o: number[]) => labMoves(r, at(r, o)).flatMap((m) => (m.k === 'turn' ? [`${m.pos}:${m.steps}`] : []));
  it('due sensi, giro esatto, scatti massimi', () => {
    expect(turns({ ...BASE, bothWays: true }, [1, 2, 4, 5])).toContain('1:-1');
    expect(turns(BASE, [1, 2, 4, 5])).not.toContain('1:-1');
    // giro esatto: solo fino al primo allineamento (la base 1 → Fuoco a 5 scatti, ma la seconda testa (2) la ferma a 1)
    expect(turns({ ...BASE, turnExact: true }, [1, 2, 4, 5]).filter((m) => m.startsWith('0:'))).toEqual(['0:1']);
    expect(turns({ ...BASE, maxSteps: 2 }, [3, 5, 1, 2]).every((m) => Math.abs(Number(m.split(':')[1])) <= 2)).toBe(true);
  });
  it('apertura corta: al massimo 3 scatti dal Fuoco', () => {
    const r = { ...BASE, openMax: 3 };
    expect(Math.max(...labMoves(r, labStart(r, 4, 0)).map((m) => (m.k === 'turn' ? m.steps : 0)))).toBe(3);
  });
  it('Fuoco per ultimo: la base non torna sul Fuoco se il resto non è allineato', () => {
    const r = { ...BASE, fireLast: true };
    expect(turns(r, [5, 3, 3, 1])).not.toContain('0:1');
    expect(turns(BASE, [5, 3, 3, 1])).toContain('0:1');
    // se completa il totem si può
    expect(turns(r, [5, 0, 0, 0])).toContain('0:1');
  });
  it('chi completa il totem perde', () => {
    const r = { ...BASE, misere: true };
    const s = labPlay(r, at(r, [5, 0, 0, 0]), { k: 'turn', pos: 0, steps: 1 });
    expect(s.winner).toBe(1);
  });
  it('solo Sonno: niente Rabbia', () => {
    const r: LabRules = { ...BASE, magic: 2, magicTypes: 'sleep' };
    const ms = labMoves(r, { ...at(r, [1, 3, 5, 2]) });
    expect(ms.some((m) => m.k === 'sleep')).toBe(true);
    expect(ms.some((m) => m.k === 'rage')).toBe(false);
  });
  it('tavola esatta coerente con il motore (due sensi, Fuoco per ultimo, chi chiude perde, giri fino a 3)', () => {
    const r: LabRules = { ...BASE, bothWays: true, fireLast: true, misere: true, maxSteps: 3, openMax: 3 };
    const sol = solve(r, 4, labStart(r, 4, 0))!;
    const rand = mulberry(11);
    for (let g = 0; g < 30; g++) {
      let s = labStart(r, 4, 0);
      while (!isOver(s) && s.ply < 80) {
        const ms = labMoves(r, s);
        const vals = ms.map((m) => moveValue(sol, s, labApply(r, s, m)).value);
        expect(sol.value[indexOf(sol, codeOf(s, sol.lay))]).toBe(Math.max(...vals) + 0);
        s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
      }
    }
  });
});

describe('laboratorio: bot a tempo (Sciamano)', () => {
  const at = (r: LabRules, o: number[]) => ({ ...labStart(r, o.length, 0), opening: false, o });
  it('prende la vittoria, rispetta il tempo e gioca come la tavola esatta quando vince', () => {
    const r: LabRules = { ...BASE, magic: 3, magicStack: 'one' };
    // la cima manca di 1 scatto: si vince subito
    expect(labSearchMove(r, at(r, [0, 0, 0, 5]), 200, mulberry(1))).toEqual({ k: 'turn', pos: 3, steps: 1 });
    const t = performance.now();
    labSearchMove({ ...r, shift: 'down', shiftWho: 'birds' }, at(r, [1, 3, 5, 2]), 300, mulberry(2));
    expect(performance.now() - t).toBeLessThan(1500);
    // dalla partenza a 3 teste, nelle posizioni vinte trova sempre una mossa vincente
    const sol = solve(BASE, 3, labStart(BASE, 3, 0))!;
    const rand = mulberry(3);
    let s = labStart(BASE, 3, 0);
    while (!isOver(s)) {
      const m = labSearchMove(BASE, s, 300, rand);
      const n = labApply(BASE, s, m);
      if (sol.value[indexOf(sol, codeOf(s, sol.lay))] === 1) expect(moveValue(sol, s, n).value).toBe(1);
      s = n;
    }
  });
});

describe('laboratorio: testa appena spostata (freno sugli spostamenti)', () => {
  const ANY: LabRules = { ...BASE, id: 'a', shift: 'any' };
  const at = (r: LabRules, o: number[]) => ({ ...labStart(r, o.length, 0), opening: false, o });
  /** Spostamenti che fanno cambiare altezza alla testa in posizione p (spostata, o fatta scivolare). */
  const touching = (r: LabRules, s: ReturnType<typeof at>, p: number) =>
    labMoves(r, s).filter((m) => m.k === 'shift' && p >= Math.min(m.from, m.to) && p <= Math.max(m.from, m.to));
  it('lo scambio non si fa: B non sale sopra A appena salita, perché A scenderebbe', () => {
    const r: LabRules = { ...BASE, id: 'su', shift: 'up', shiftRest: 'next' };
    const s = labPlay(r, at(r, [0, 0, 3, 4]), { k: 'shift', from: 2, to: 3 });
    expect(s.o).toEqual([0, 0, 4, 3]);
    expect(labMoves(r, s).some((m) => m.k === 'shift' && m.from === 2 && m.to === 3)).toBe(false);
    expect(labMoves({ ...r, shiftRest: 'none' }, s).some((m) => m.k === 'shift' && m.from === 2 && m.to === 3)).toBe(true);
  });
  it('«nella mossa dopo»: l’avversario non la sposta né la fa scivolare; chi l’ha spostata sì', () => {
    const r: LabRules = { ...ANY, shiftRest: 'next' };
    const s = labPlay(r, at(r, [1, 3, 5, 2]), { k: 'shift', from: 1, to: 3 });
    expect(s.o).toEqual([1, 5, 2, 3]);
    expect(touching(r, s, 3)).toEqual([]);
    expect(touching(ANY, s, 3).length).toBeGreaterThan(0);
    // l'avversario sposta un'altra testa (sotto): ora è ferma la sua, la mia si può di nuovo spostare
    const s2 = labPlay(r, s, { k: 'shift', from: 0, to: 1 });
    expect(s2.moved).toEqual([3, 1]);
    expect(touching(r, s2, 1)).toEqual([]);
    expect(touching(r, s2, 3).some((m) => m.k === 'shift' && m.from === 3)).toBe(true);
  });
  it('«al turno dopo di chi l’ha spostata»: l’avversario può farla scivolare, poi chi l’ha spostata non la tocca dov’è finita', () => {
    const r: LabRules = { ...ANY, shiftRest: 'mine' };
    const s = labPlay(r, at(r, [1, 3, 5, 2]), { k: 'shift', from: 1, to: 3 });
    expect(touching(r, s, 3).length).toBeGreaterThan(0);
    // l'avversario sposta la testa in 2 in cima: la mia (orientamento 3) scivola in 2
    const s2 = labPlay(r, s, { k: 'shift', from: 2, to: 3 });
    expect(s2.o).toEqual([1, 5, 3, 2]);
    expect(s2.moved).toEqual([2, 3]);
    expect(touching(r, s2, 2)).toEqual([]);
    expect(touching(ANY, s2, 2).length).toBeGreaterThan(0);
  });
  it('«per un giro»: ferma per l’avversario e per chi l’ha spostata; dopo una rotazione si libera', () => {
    const r: LabRules = { ...ANY, shiftRest: 'both' };
    const s = labPlay(r, at(r, [1, 3, 5, 2]), { k: 'shift', from: 1, to: 3 });
    expect(touching(r, s, 3)).toEqual([]);
    const s2 = labPlay(r, s, labMoves(r, s).find((m) => m.k === 'turn' && m.pos === 0)!);
    expect(s2.moved).toEqual([3, -1]);
    const s3 = labPlay(r, s2, labMoves(r, s2).find((m) => m.k === 'turn')!);
    expect(s3.moved).toEqual([-1, -1]);
  });
  it('il giro di 4 mosse resta possibile anche con la testa ferma: lo spostamento restituisce gli scatti che le rotazioni consumano', () => {
    // scatti mancanti ai collegamenti in alto (testa 1–2, testa 2–3): 3 e 2; lo spostamento li porta a 5 e 4, tre rotazioni li riportano a 3 e 2
    for (const rest of ['next', 'both'] as const) {
      const r: LabRules = { ...BASE, id: 'su', shift: 'up', shiftRest: rest };
      let s = at(r, [5, 5, 2, 0]);
      for (let k = 0; k < 6; k++) {
        s = labPlay(r, s, { k: 'shift', from: 2, to: 3 });
        expect(s.o).toEqual([5, 5, 0, 2]);
        s = labPlay(r, s, { k: 'turn', pos: 3, steps: 3 });
        s = labPlay(r, s, { k: 'turn', pos: 2, steps: 2 });
        s = labPlay(r, s, { k: 'turn', pos: 3, steps: 1 });
        expect(s.o).toEqual([5, 5, 2, 0]);
        expect(isOver(s)).toBe(false);
      }
    }
  });
  it('«solo aquila e gufo»: si spostano solo gli uccelli, mai uno al posto dell’altro (ma possono scavalcarsi)', () => {
    const r: LabRules = { ...ANY, shiftWho: 'birds' };
    // 4 teste dal basso: lupo, puma, gufo, aquila
    const s = at(r, [1, 3, 5, 2]);
    const sh = labMoves(r, s).flatMap((m) => (m.k === 'shift' ? [`${m.from}>${m.to}`] : []));
    expect(sh.every((x) => x.startsWith('2>') || x.startsWith('3>'))).toBe(true);
    expect(sh).not.toContain('2>3');
    expect(sh).not.toContain('3>2');
    // l'aquila scende al posto del puma scavalcando il gufo, che sale in cima
    const s2 = labPlay(r, s, { k: 'shift', from: 3, to: 1 });
    expect(s2.perm).toEqual([0, 3, 1, 2]);
    const sh2 = labMoves(r, s2).flatMap((m) => (m.k === 'shift' ? [`${m.from}>${m.to}`] : []));
    expect(sh2.every((x) => x.startsWith('1>') || x.startsWith('3>'))).toBe(true);
    expect(sh2).not.toContain('1>3');
    expect(sh2).not.toContain('3>1');
  });
  it('«solo per incastrarsi»: la testa va solo dove si allinea con qualcosa', () => {
    const r = { shift: 'any' as const, shiftBreaks: true, shiftAlign: true };
    expect(shiftAllowed(r, [1, 3, 5, 3], 3, 1)).toBe(true);
    expect(shiftAllowed(r, [1, 3, 5, 3], 3, 0)).toBe(false);
    expect(shiftAllowed({ ...r, shiftAlign: false }, [1, 3, 5, 3], 3, 0)).toBe(true);
    expect(shiftAllowed(r, [1, 3, 5, 0], 3, 0)).toBe(true);
  });
  for (const rest of ['next', 'mine', 'both'] as const)
    it(`tavola esatta coerente con il motore (freno «${rest}», anche con le Magie)`, () => {
      for (const r of [{ ...ANY, shiftRest: rest }, { ...ANY, shiftRest: rest, shift: 'up' as const, magic: 1 }, { ...ANY, shiftRest: rest, shiftAlign: true }, { ...ANY, shiftRest: rest, shiftWho: 'birds' as const }]) {
        const sol = solve(r, 4, labStart(r, 4, 0))!;
        expect(sol).not.toBeNull();
        const rand = mulberry(13);
        for (let g = 0; g < 25; g++) {
          let s = labStart(r, 4, 0);
          while (!isOver(s) && s.ply < 60) {
            const ms = labMoves(r, s);
            const vals = ms.map((m) => moveValue(sol, s, labApply(r, s, m)).value);
            expect(sol.value[indexOf(sol, codeOf(s, sol.lay))]).toBe(Math.max(...vals) + 0);
            s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
          }
        }
      }
    }, 180_000); // oltre 60 s sul runner della CI: stesso controllo, più margine di tempo
});

describe('posizioni contate a parte', () => {
  it('le chiavi corrispondono alle versioni già pronte (4 teste: uguali all’analisi esatta)', () => {
    const keys = new Set(BUILTIN_RULES.flatMap((r) => [4, 5].map((n) => solKey(r, n))));
    for (const k of Object.keys(KNOWN_STATES)) expect(keys.has(k)).toBe(true);
    const r = BUILTIN_RULES.find((x) => x.id === 'magie-insieme-ap3-sonno')!;
    expect(solve(r, 4, labStart(r, 4, 0), undefined, 1_000_000)!.value.length).toBe(KNOWN_STATES[solKey(r, 4)]);
  });
});

describe('laboratorio: «Ufficiale senza Magie (Volo e Balzo)»', () => {
  const R = BUILTIN_RULES.find((r) => r.id === 'volo-balzo-senza-magie')!;
  it('esiste, non ha Magie e ha Volo e Balzo', () => {
    expect(R).toBeDefined();
    expect(R.kind).toBe('lab');
    expect(R.magic ?? 0).toBe(0);
    expect(R.shift).toBe('down');
    expect(R.shiftWho).toBe('birds');
    expect(R.balzo).toBe(true);
  });
  it('partite a caso a 4, 5 e 6 teste: finiscono, mai Sonno o Rabbia, si usano Volo e Balzo', () => {
    for (const n of [4, 5, 6]) {
      let shifts = 0;
      let balzi = 0;
      for (let g = 0; g < 40; g++) {
        const rand = mulberry(g + n * 7);
        let s = labStart(R, n, (g % 2) as 0 | 1);
        let guard = 0;
        while (!isOver(s) && guard++ < 400) {
          const ms = labMoves(R, s);
          expect(ms.length).toBeGreaterThan(0);
          expect(ms.some((m) => m.k === 'sleep' || m.k === 'rage')).toBe(false);
          const m = ms[Math.floor(rand() * ms.length)];
          if (m.k === 'shift') shifts++;
          if (m.k === 'balzo') balzi++;
          s = labApply(R, s, m);
        }
        expect(isOver(s)).toBe(true);
      }
      expect(shifts).toBeGreaterThan(0);
      expect(balzi).toBeGreaterThan(0);
    }
  });
  it('niente analisi esatta (il Balzo non è nel codice della posizione)', () => {
    expect(solve(R, 4, labStart(R, 4, 0))).toBeNull();
  });
});
