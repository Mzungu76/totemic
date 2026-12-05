import { describe, expect, it } from 'vitest';
import { PASS_STEPS } from '../domain/interlock/model';
import { sleepMoves } from '../domain/interlock/sleep';
import { derive } from './derive';
import { cleanConfig, MatchCore, replay, type MatchData } from './match';
import { FORFEIT_MS, ABANDON_MS, WAITING_MS } from './protocol';

let n = 0;
const tok = () => `t${++n}`;
const seeded = (...vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

function twoPlayers(mode: 'lune' | 'scintilla' = 'lune', height = 4, rand = seeded(0.1, 0.5)) {
  const m = new MatchCore('ABCDE', { height, mode }, 0);
  const a = m.join(null, { nick: 'Anna', face: 3 }, 0, tok, rand);
  const b = m.join(null, { nick: 'Bruno', face: 7 }, 0, tok, rand);
  if (!a.ok || !b.ok) throw new Error('join');
  return { m, a, b, rand };
}

/** Gioca fino alla fine la partita, girando sempre la prima testa che si può girare. */
function playOut(m: MatchCore) {
  for (let i = 0; i < 600 && m.data.phase === 'playing'; i++) {
    const s = replay(m.data.game!);
    const mv = sleepMoves(s).find((x) => x.steps > 0)!;
    expect(m.move(s.current, m.data.game!.moves.length, mv.pos, mv.steps).ok).toBe(true);
  }
}

describe('MatchCore (Tre giri)', () => {
  it('il primo che entra ha il posto 0, il secondo il posto 1 e la partita parte dal totem allineato', () => {
    const m = new MatchCore('ABCDE', { height: 5, mode: 'lune' }, 0);
    expect(m.view().phase).toBe('waiting');
    const a = m.join(null, { nick: '  Anna  ', face: 3 }, 0, tok, seeded(0.2));
    expect(a).toMatchObject({ ok: true, seat: 0 });
    const b = m.join(null, { nick: 'Bruno', face: 99 }, 0, tok, seeded(0.2, 0.3));
    expect(b).toMatchObject({ ok: true, seat: 1 });
    const v = m.view();
    expect(v.phase).toBe('playing');
    expect(v.seats[0]?.profile).toEqual({ nick: 'Anna', face: 3 });
    expect(v.seats[1]?.profile.face).toBe(0); // volto fuori elenco: ripiega sul primo
    expect(v.game).toMatchObject({ id: 1, blocks: 5, target: 2, moves: [] });
    const s = replay(m.data.game!);
    expect(s.o).toEqual([0, 0, 0, 0, 0]);
    expect(s.sleep!.rounds).toEqual({ pts: [0, 0], lap: 1 });
    expect(m.join(null, { nick: 'Carlo' }, 0, tok, seeded(0.2)).ok).toBe(false);
  });

  it('configurazione: altezza 4–6 (altrimenti 6), Tre Lune salvo Scintilla esplicita', () => {
    expect(cleanConfig({ height: 3, mode: 'scintilla' })).toEqual({ height: 6, mode: 'scintilla' });
    expect(cleanConfig({ height: 5 })).toEqual({ height: 5, mode: 'lune' });
    expect(cleanConfig(null)).toEqual({ height: 6, mode: 'lune' });
  });

  it('un gettone riporta lo stesso giocatore al suo posto', () => {
    const { m, a } = twoPlayers();
    m.disconnect(0, 10);
    expect(m.view().seats[0]?.connected).toBe(false);
    expect(m.join(a.token, { nick: 'Anna', face: 3 }, 20, tok, seeded(0.1))).toMatchObject({ ok: true, seat: 0, token: a.token });
    expect(m.view().seats[0]?.connected).toBe(true);
  });

  it('accetta solo mosse legali, nel proprio turno e in ordine', () => {
    const { m } = twoPlayers();
    const s = replay(m.data.game!);
    const other = (1 - s.current) as 0 | 1;
    expect(m.move(other, 0, 0, 1)).toMatchObject({ ok: false, code: 'not-your-turn' });
    expect(m.move(s.current, 1, 0, 1)).toMatchObject({ ok: false, code: 'stale' });
    expect(m.move(s.current, 0, 0, 6)).toMatchObject({ ok: false, code: 'illegal' }); // in apertura al massimo 5 scatti
    expect(m.move(s.current, 0, 0, 0)).toMatchObject({ ok: false, code: 'illegal' }); // niente effetti alla prima mossa
    expect(m.move(s.current, 0, 0, 3).ok).toBe(true);
    expect(m.view().game!.moves).toEqual([{ pos: 0, steps: 3 }]);
  });

  it('rifiuta il «passo» (steps −9) inviato dal client, in apertura e a partita avviata', () => {
    const { m } = twoPlayers();
    let s = replay(m.data.game!);
    expect(m.move(s.current, 0, -1, PASS_STEPS)).toMatchObject({ ok: false, code: 'illegal' });
    expect(m.move(s.current, 0, 0, PASS_STEPS)).toMatchObject({ ok: false, code: 'illegal' });
    expect(m.data.game!.moves).toEqual([]);
    for (let i = 0; i < 12 && m.data.phase === 'playing'; i++) {
      s = replay(m.data.game!);
      const mv = sleepMoves(s).find((x) => x.steps > 0)!;
      expect(m.move(s.current, i, mv.pos, mv.steps).ok).toBe(true);
    }
    s = replay(m.data.game!);
    const seq = m.data.game!.moves.length;
    expect(m.move(s.current, seq, -1, PASS_STEPS)).toMatchObject({ ok: false, code: 'illegal' });
    expect(m.data.game!.moves.length).toBe(seq);
    expect(replay(m.data.game!).current).toBe(s.current);
  });

  it('Tre Lune: si gioca fino a due giri vinti; la rivincita la inizia chi ha perso', () => {
    const { m, rand } = twoPlayers('lune', 4);
    playOut(m);
    const v = m.view();
    expect(v.phase).toBe('over');
    expect(v.seriesWinner).not.toBe(-1);
    const final = replay(m.data.game!);
    expect(final.over).toBe(true);
    expect(final.sleep!.rounds!.pts[final.winner as 0 | 1]).toBe(2);
    expect(v.series.wins[v.seriesWinner as 0 | 1]).toBe(1);
    const loser = (1 - v.seriesWinner) as 0 | 1;
    expect(m.ready(0, rand).ok).toBe(true);
    expect(m.view().phase).toBe('over'); // serve il «pronto» di entrambi
    expect(m.ready(1, rand).ok).toBe(true);
    expect(m.view()).toMatchObject({ phase: 'playing', seriesWinner: -1, game: { id: 2, starter: loser, moves: [] } });
    expect(m.view().series.game).toBe(2);
  });

  it('Scintilla: un giro solo, chi completa il totem vince', () => {
    const { m } = twoPlayers('scintilla', 4);
    expect(m.view().game!.target).toBe(1);
    playOut(m);
    const final = replay(m.data.game!);
    expect(final.over).toBe(true);
    expect(final.sleep!.rounds!.pts[final.winner as 0 | 1]).toBe(1);
    expect(m.view().phase).toBe('over');
  });

  it('chi resta assente troppo a lungo perde a tavolino; se spariscono entrambi la stanza si chiude', () => {
    const { m } = twoPlayers();
    m.disconnect(1, 1000);
    expect(m.tick(1000 + FORFEIT_MS + 1)).toBe(true);
    expect(m.view()).toMatchObject({ phase: 'over', seriesWinner: 0, forfeit: true });
    m.disconnect(0, 2000);
    expect(m.tick(2000 + ABANDON_MS + 1)).toBe(true);
    expect(m.view().phase).toBe('closed');
  });

  it('le stanze in cui nessuno entra si chiudono', () => {
    const m = new MatchCore('ABCDE', { height: 4, mode: 'lune' }, 0);
    expect(m.tick(WAITING_MS + 1)).toBe(true);
    expect(m.view().phase).toBe('closed');
  });

  it('lo stato si salva e si ricarica identico; le stanze salvate con il gioco classico si chiudono', () => {
    const { m } = twoPlayers();
    const s = replay(m.data.game!);
    m.move(s.current, 0, 1, 2);
    const copy = MatchCore.restore(JSON.parse(JSON.stringify(m.snapshot())) as MatchData);
    expect(copy.view()).toEqual(m.view());
    const legacy = JSON.parse(JSON.stringify(m.snapshot())) as MatchData;
    legacy.config = { height: 4, fmt: 'bo3', pie: false } as unknown as MatchData['config']; // stanza salvata con la versione 5
    expect(MatchCore.restore(legacy).view().phase).toBe('closed');
  });

  it('«io» è sempre il giocatore 0, per entrambi i posti: punti dei giri ed effetti seguono', () => {
    const { m } = twoPlayers('lune', 4);
    playOut(m);
    const v = m.view();
    const a = derive(v, 0)!;
    const b = derive(v, 1)!;
    const real = replay(m.data.game!);
    expect(a.state.o).toEqual(real.o);
    expect(a.state.sleep!.rounds!.pts).toEqual(real.sleep!.rounds!.pts);
    expect(b.state.sleep!.rounds!.pts).toEqual([real.sleep!.rounds!.pts[1], real.sleep!.rounds!.pts[0]]);
    expect(a.seriesWinner).toBe(real.winner);
    expect(b.seriesWinner).toBe(1 - (real.winner as number));
  });

  it('gettoni: dopo l’apertura Sonno (0) e Rabbia (−1) viaggiano con la mossa e costano un gettone; Spezza (−3) non è legale', () => {
    const { m } = twoPlayers('lune', 4);
    let s = replay(m.data.game!);
    let seq = 0;
    // in apertura niente effetti
    expect(m.move(s.current, seq, 0, 0).ok).toBe(false);
    for (const pos of [0, 1, 2, 3]) {
      expect(m.move(s.current, seq++, pos, pos === 3 ? 1 : 2).ok).toBe(true);
      s = replay(m.data.game!);
    }
    expect(m.move(s.current, seq, 1, -3, 1).ok).toBe(false);
    const who = s.current;
    expect(m.move(who, seq, 1, 0).ok).toBe(true);
    expect(m.view().game!.moves.at(-1)).toEqual({ pos: 1, steps: 0 });
    s = replay(m.data.game!);
    expect(s.sleep!.sleeper).toBe(1);
    expect(s.sleep!.tok![who]).toBe(2);
    expect(s.sleep!.tok![1 - who]).toBe(3);
  });

  it('le stanze salvate con le regole di prima (protocolli 6, 7 e 8) si chiudono', () => {
    const { m } = twoPlayers('lune', 4);
    const old = JSON.parse(JSON.stringify(m.snapshot())) as MatchData;
    delete old.game!.rules;
    expect(MatchCore.restore(old).view().phase).toBe('closed');
    old.game!.rules = 'spezza';
    expect(MatchCore.restore(old).view().phase).toBe('closed');
    old.game!.rules = 'classico';
    expect(MatchCore.restore(old).view().phase).toBe('closed');
  });
});
