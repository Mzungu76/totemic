import { describe, expect, it } from 'vitest';
import { legalMoves, movesFor } from '../domain/interlock/model';
import { sleepMoves } from '../domain/interlock/sleep';
import { derive } from './derive';
import { MatchCore, replay } from './match';
import { FORFEIT_MS } from './protocol';

let n = 0;
const tok = () => `t${++n}`;
const seeded = (...vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

function twoPlayers(fmt: 'bo3' | 'single' = 'bo3', height = 4, rand = seeded(0.1, 0.5)) {
  const m = new MatchCore('ABCDE', { height, fmt }, 0);
  const a = m.join(null, { nick: 'Anna', face: 3 }, 0, tok, rand);
  const b = m.join(null, { nick: 'Bruno', face: 7 }, 0, tok, rand);
  if (!a.ok || !b.ok) throw new Error('join');
  return { m, a, b, rand };
}

/** Gioca fino alla fine una partita, muovendo sempre la prima mossa legale. */
function playOut(m: MatchCore) {
  for (let i = 0; i < 200 && m.data.phase === 'playing'; i++) {
    const s = replay(m.data.game!);
    const mv = movesFor(s)[0];
    expect(m.move(s.current, m.data.game!.moves.length, mv.pos, mv.steps).ok).toBe(true);
  }
}

describe('MatchCore', () => {
  it('il primo che entra ha il posto 0, il secondo il posto 1 e la partita parte', () => {
    const m = new MatchCore('ABCDE', { height: 5, fmt: 'bo3' }, 0);
    expect(m.view().phase).toBe('waiting');
    const a = m.join(null, { nick: '  Anna  ', face: 3 }, 0, tok, seeded(0.2));
    expect(a).toMatchObject({ ok: true, seat: 0 });
    expect(m.view().phase).toBe('waiting');
    const b = m.join(null, { nick: 'Bruno', face: 99 }, 0, tok, seeded(0.2, 0.3));
    expect(b).toMatchObject({ ok: true, seat: 1 });
    const v = m.view();
    expect(v.phase).toBe('playing');
    expect(v.seats[0]?.profile).toEqual({ nick: 'Anna', face: 3 });
    expect(v.seats[1]?.profile.face).toBe(0); // volto fuori elenco: ripiega sul primo
    expect(v.game).toMatchObject({ id: 1, blocks: 5 });
    expect(m.join(null, { nick: 'Carlo' }, 0, tok, seeded(0.2)).ok).toBe(false);
  });

  it('un gettone riporta lo stesso giocatore al suo posto', () => {
    const { m, a } = twoPlayers();
    m.disconnect(0, 10);
    expect(m.view().seats[0]?.connected).toBe(false);
    const again = m.join(a.token, { nick: 'Anna', face: 3 }, 20, tok, seeded(0.1));
    expect(again).toMatchObject({ ok: true, seat: 0, token: a.token });
    expect(m.view().seats[0]?.connected).toBe(true);
  });

  it('accetta solo mosse legali, nel proprio turno e in ordine', () => {
    const { m } = twoPlayers();
    const s = replay(m.data.game!);
    const other = (1 - s.current) as 0 | 1;
    const mv = movesFor(s)[0];
    expect(m.move(other, 0, mv.pos, mv.steps)).toMatchObject({ ok: false, code: 'not-your-turn' });
    expect(m.move(s.current, 3, mv.pos, mv.steps)).toMatchObject({ ok: false, code: 'stale' });
    expect(m.move(s.current, 0, mv.pos, 99)).toMatchObject({ ok: false, code: 'illegal' });
    expect(m.move(s.current, 0, mv.pos, mv.steps).ok).toBe(true);
    expect(m.view().game?.moves).toHaveLength(1);
    expect(replay(m.data.game!).current).toBe(other);
  });

  it('partita singola: chi chiude vince la serie e serve un «pronto» di entrambi per la rivincita', () => {
    const { m } = twoPlayers('single');
    playOut(m);
    const v = m.view();
    expect(v.phase).toBe('over');
    expect(v.series.done).toBe(true);
    expect([0, 1]).toContain(v.seriesWinner);
    expect(v.series.wins[v.seriesWinner as 0 | 1]).toBe(1);
    const id = v.game!.id;
    m.ready(0, seeded(0.9));
    expect(m.view().phase).toBe('over');
    m.ready(1, seeded(0.9, 0.4));
    const v2 = m.view();
    expect(v2.phase).toBe('playing');
    expect(v2.game!.id).toBe(id + 1);
    expect(v2.series).toMatchObject({ wins: [0, 0], game: 1, done: false });
  });

  it('meglio di tre: chi perde inizia la partita successiva e la serie finisce a due vittorie', () => {
    const { m } = twoPlayers('bo3');
    let games = 0;
    for (let g = 0; g < 3 && m.data.phase !== 'over'; g++) {
      playOut(m);
      games++;
      const v = m.view();
      if (v.phase === 'between') {
        const loser = (1 - replay(m.data.game!).winner) as 0 | 1;
        m.ready(0, seeded(0.7));
        m.ready(1, seeded(0.7, 0.2));
        expect(m.view().game!.starter).toBe(loser);
        expect(m.view().series.game).toBe(g + 2);
      }
    }
    expect(m.view().phase).toBe('over');
    expect(Math.max(...m.view().series.wins)).toBe(2);
    expect(games).toBeGreaterThanOrEqual(2);
  });

  it('chi resta assente troppo a lungo perde a tavolino; se spariscono entrambi la stanza si chiude', () => {
    const { m } = twoPlayers();
    m.disconnect(1, 1000);
    expect(m.tick(1000 + FORFEIT_MS - 1)).toBe(false);
    expect(m.nextCheck(5000)).not.toBeNull();
    expect(m.tick(1000 + FORFEIT_MS + 5)).toBe(true);
    const v = m.view();
    expect(v).toMatchObject({ phase: 'over', forfeit: true, seriesWinner: 0 });
    const { m: m2 } = twoPlayers();
    m2.disconnect(0, 0);
    m2.disconnect(1, 0);
    m2.tick(1000 * 60 * 20);
    expect(m2.view().phase).toBe('closed');
  });

  it('le stanze in cui nessuno entra si chiudono', () => {
    const m = new MatchCore('ZZZZZ', { height: 6, fmt: 'single' }, 0);
    expect(m.tick(60 * 60_000)).toBe(true);
    expect(m.view().phase).toBe('closed');
    expect(m.join(null, {}, 0, tok, seeded(0.1)).ok).toBe(false);
  });

  it('lo stato si salva e si ricarica identico', () => {
    const { m } = twoPlayers();
    const s = replay(m.data.game!);
    const mv = legalMoves(s.o).find((x) => movesFor(s).some((y) => y.pos === x.pos && y.steps === x.steps))!;
    m.move(s.current, 0, mv.pos, mv.steps);
    const copy = MatchCore.restore(JSON.parse(JSON.stringify(m.snapshot())));
    expect(copy.view()).toEqual(m.view());
  });
});

describe('derive', () => {
  it('«io» è sempre il giocatore 0, per entrambi i posti', () => {
    const { m } = twoPlayers('bo3', 5);
    playOut(m);
    const v = m.view();
    const mine = derive(v, 0)!;
    const theirs = derive(v, 1)!;
    expect(mine.state.o).toEqual(theirs.state.o);
    expect(mine.state.winner).toBe(v.game && replay(m.data.game!).winner);
    expect(theirs.state.winner).toBe(1 - mine.state.winner);
    expect(theirs.wins).toEqual([mine.wins[1], mine.wins[0]]);
    expect(mine.initial.current).toBe(v.game!.starter);
    expect(theirs.initial.current).toBe(1 - v.game!.starter);
  });
});

describe('regola della torta', () => {
  function pieRoom(rand = seeded(0.1, 0.5, 0.9, 0.3)) {
    const m = new MatchCore('PIE22', { height: 4, fmt: 'single', pie: true }, 0);
    const a = m.join(null, { nick: 'Anna' }, 0, tok, rand);
    const b = m.join(null, { nick: 'Bruno' }, 0, tok, rand);
    if (!a.ok || !b.ok) throw new Error('join');
    return m;
  }
  it('invece di partire, la stanza passa alla preparazione: solo chi prepara può consegnare un totem valido', () => {
    const m = pieRoom();
    const v = m.view();
    expect(v.phase).toBe('preparing');
    expect(v.game).toBeNull();
    const prep = v.pending!.preparer;
    const other = (1 - prep) as 0 | 1;
    expect(m.setup(other, v.pending!.o)).toMatchObject({ ok: false, code: 'not-your-turn' });
    expect(m.setup(prep, [0, 1, 2, 3])).toMatchObject({ ok: false, code: 'illegal' }); // la base guarda il Fuoco
    expect(m.setup(prep, [1, 2, 3])).toMatchObject({ ok: false, code: 'illegal' }); // altezza sbagliata
    expect(m.setup(prep, [3, 1, 4, 2]).ok).toBe(true);
    expect(m.view().phase).toBe('choosing');
    expect(m.view().pending!.o).toEqual([3, 1, 4, 2]);
  });
  it('sceglie l\'altro: chi sceglie può iniziare lui o lasciare iniziare chi ha preparato', () => {
    for (const first of [true, false]) {
      const m = pieRoom();
      const prep = m.view().pending!.preparer;
      const chooser = (1 - prep) as 0 | 1;
      m.setup(prep, [3, 1, 4, 2]);
      expect(m.choose(prep, true)).toMatchObject({ ok: false, code: 'not-your-turn' });
      expect(m.choose(chooser, first).ok).toBe(true);
      const v = m.view();
      expect(v.phase).toBe('playing');
      expect(v.game!.o).toEqual([3, 1, 4, 2]);
      expect(v.game!.starter).toBe(first ? chooser : prep);
      expect(v.pending).toBeNull();
    }
  });
  it('in meglio di tre chi prepara si alterna a ogni partita', () => {
    const m = new MatchCore('PIE23', { height: 4, fmt: 'bo3', pie: true }, 0);
    const rand = seeded(0.1, 0.5, 0.9, 0.3);
    m.join(null, { nick: 'A' }, 0, tok, rand);
    m.join(null, { nick: 'B' }, 0, tok, rand);
    const preps: number[] = [];
    for (let g = 0; g < 2; g++) {
      const p = m.view().pending!.preparer;
      preps.push(p);
      m.setup(p, [3, 1, 4, 2]);
      m.choose((1 - p) as 0 | 1, true);
      playOut(m);
      if (m.view().phase === 'between') {
        m.ready(0, rand);
        m.ready(1, rand);
      }
    }
    expect(preps[1]).toBe(1 - preps[0]);
  });
  it('se chi prepara sparisce, l\'altro vince a tavolino', () => {
    const m = pieRoom();
    const prep = m.view().pending!.preparer;
    m.disconnect(prep, 1000);
    expect(m.tick(1000 + FORFEIT_MS + 5)).toBe(true);
    expect(m.view()).toMatchObject({ phase: 'over', forfeit: true, seriesWinner: 1 - prep, pending: null });
  });
});

describe('Sonno online', () => {
  it('le nuove partite hanno il Sonno; le stanze salvate prima restano classiche', () => {
    const { m } = twoPlayers('single', 5);
    expect(m.view().game!.sleep).toBe(true);
    // una stanza salvata da una versione precedente non aveva il campo: si rigioca con le regole classiche
    const snap = JSON.parse(JSON.stringify(m.snapshot()));
    delete snap.game.sleep;
    const old = MatchCore.restore(snap);
    expect(old.view().game!.sleep).toBe(false);
    expect(replay(old.data.game!).sleep).toBeUndefined();
  });

  it('si addormenta con una mossa a zero scatti: non alla prima mossa, uno a testa, mai lo stesso animale; i due client vedono la stessa partita', () => {
    const { m } = twoPlayers('single', 5);
    let s = replay(m.data.game!);
    const first = s.current;
    const second = (1 - first) as 0 | 1;
    // alla prima mossa il sonno non è permesso
    expect(m.move(first, 0, 2, 0)).toMatchObject({ ok: false, code: 'illegal' });
    const mv = movesFor(s)[0];
    expect(m.move(first, 0, mv.pos, mv.steps).ok).toBe(true);
    // il secondo giocatore addormenta il blocco 2
    expect(m.move(second, 1, 2, 0).ok).toBe(true);
    s = replay(m.data.game!);
    expect(s.sleep).toMatchObject({ sleeper: 2, slept: [2] });
    expect(s.current).toBe(first);
    // chi non ha addormentato non può addormentare mentre qualcuno dorme; nemmeno chi ha già usato il suo
    expect(m.move(first, 2, 3, 0)).toMatchObject({ ok: false, code: 'illegal' });
    // il primo giocatore muove (rotazione) e l'animale si risveglia
    const rot = sleepRotation(s);
    expect(m.move(first, 2, rot.pos, rot.steps).ok).toBe(true);
    s = replay(m.data.game!);
    expect(s.sleep!.sleeper).toBe(-1);
    // il secondo ha già usato il suo; il primo non può riaddormentare il blocco 2
    expect(m.move(second, 3, 3, 0)).toMatchObject({ ok: false, code: 'illegal' });
    // i due punti di vista (io = 0) concordano su chi dorme e su chi ha ancora il sonno
    const va = derive(m.view(), 0)!.state;
    const vb = derive(m.view(), 1)!.state;
    expect(va.sleep!.slept).toEqual(vb.sleep!.slept);
    expect(va.sleep!.used[0]).toBe(vb.sleep!.used[1]);
    expect(va.sleep!.used[1]).toBe(vb.sleep!.used[0]);
  });
});

function sleepRotation(s: ReturnType<typeof replay>) {
  const mv = sleepMoves(s).find((x) => x.steps > 0)!;
  return mv;
}


describe('online: Sonno, Rabbia e Inseguimento (protocollo 5)', () => {
  it('le partite nuove hanno tutti gli effetti; l\'Inseguimento viaggia con la posizione della seconda testa', () => {
    const base = replay({ o: [0, 2, 2, 4], starter: 0, blocks: 4, moves: [], sleep: true, full: true });
    expect(base.sleep).toMatchObject({ rage: true, chase: true });
    const old = replay({ o: [0, 2, 2, 4], starter: 0, blocks: 4, moves: [], sleep: true });
    expect(old.sleep!.chase).toBeUndefined();
    // la mossa passa dal motore con `to`: dopo la prima mossa si può inseguire
    const g = replay({ o: [0, 2, 2, 4], starter: 0, blocks: 4, moves: [{ pos: 3, steps: 1 }], sleep: true, full: true });
    expect(g.current).toBe(1);
  });
});
