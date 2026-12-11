import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PASS_STEPS } from '../domain/interlock/model';
import { sleepMoves } from '../domain/interlock/sleep';
import { derive } from './derive';
import { cleanConfig, MatchCore, officialConfig, replay, type MatchData } from './match';
import { ABANDON_MS, CLOCK_INC_MS, clockBaseMs, FORFEIT_MS, isRanked, WAITING_MS } from './protocol';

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

// le mosse senza orario usano Date.now(): lo si ferma all'inizio, così l'orologio della partita (che parte a 0) non scade
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
});
afterEach(() => vi.useRealTimers());

/** Fa `n` mosse (la prima testa che si può girare), alternando i giocatori. */
function playMoves(m: MatchCore, n: number, now = 1000) {
  for (let i = 0; i < n; i++) {
    const s = replay(m.data.game!);
    const mv = sleepMoves(s).find((x) => x.steps > 0)!;
    expect(m.move(s.current, m.data.game!.moves.length, mv.pos, mv.steps, undefined, now).ok).toBe(true);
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

  it('vale per Elo e classifica solo la Tre Lune a 6 teste trovata dalla coda', () => {
    expect(isRanked({ height: 6, mode: 'lune', queued: true })).toBe(true);
    expect(isRanked({ height: 6, mode: 'lune' })).toBe(false); // stanza con un amico: solo esperienza
    expect(isRanked({ height: 5, mode: 'lune', queued: true })).toBe(false);
    expect(isRanked({ height: 4, mode: 'lune', queued: true })).toBe(false);
    expect(isRanked({ height: 6, mode: 'scintilla', queued: true })).toBe(false);
  });
  it('configurazione: altezza 4–6 (altrimenti 6), Tre Lune salvo Scintilla esplicita', () => {
    expect(cleanConfig({ height: 3, mode: 'scintilla' })).toEqual({ height: 6, mode: 'scintilla' });
    expect(cleanConfig({ height: 5 })).toEqual({ height: 5, mode: 'lune' });
    expect(cleanConfig(null)).toEqual({ height: 6, mode: 'lune' });
  });

  it('regole di sessione (playtest): Magie, Volo e orologio dalla configurazione, valori fuori misura scartati', () => {
    expect(cleanConfig({ height: 5, mode: 'lune', magie: 1, volo: false, clockS: 120, incS: 2 })).toEqual({ height: 5, mode: 'lune', magie: 1, volo: false, clockS: 120, incS: 2 });
    expect(cleanConfig({ height: 5, magie: 3, volo: true, clockS: 10, incS: 99 })).toEqual({ height: 5, mode: 'lune' });
    expect(cleanConfig({ height: 5, magie: 7, clockS: 0 })).toEqual({ height: 5, mode: 'lune', clockS: 0 });
    expect(officialConfig({ height: 5, mode: 'lune', magie: 1, volo: false, clockS: 0 })).toEqual({ height: 5, mode: 'lune' });
    expect(officialConfig({ height: 6, mode: 'lune', queued: true })).toEqual({ height: 6, mode: 'lune' }); // «queued» lo mette solo il server
    expect(cleanConfig({ height: 6, mode: 'lune', queued: true }).queued).toBe(true); // la stanza della coda lo conserva
  });

  it('una stanza con regole di sessione le applica alla partita e senza orologio non ha tempo', () => {
    const m = new MatchCore('ABCDE', { height: 4, mode: 'lune', magie: 1, volo: false, clockS: 0 }, 0);
    m.join(null, { nick: 'Anna' }, 0, tok, seeded(0.1));
    m.join(null, { nick: 'Bruno' }, 0, tok, seeded(0.1));
    expect(m.data.game).toMatchObject({ magie: 1, volo: false, at: [], startedAt: 0 });
    expect(m.data.game!.clock).toBeUndefined();
    expect(m.view().game).toMatchObject({ magie: 1, volo: false });
    expect(m.view().clock).toBeNull();
    const s = replay(m.data.game!);
    expect(s.sleep!.tok).toEqual([1, 1]);
    expect(s.sleep!.volo).toBeUndefined();
    playMoves(m, 3, 5000);
    expect(m.data.game!.at).toEqual([5000, 5000, 5000]);
  });

  it('orologio di sessione: base e incremento dalla configurazione', () => {
    const m = new MatchCore('ABCDE', { height: 4, mode: 'lune', clockS: 60, incS: 0 }, 0);
    m.join(null, { nick: 'Anna' }, 0, tok, seeded(0.1));
    m.join(null, { nick: 'Bruno' }, 0, tok, seeded(0.1));
    expect(m.data.game!.clock!.bank).toEqual([60000, 60000]);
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
    playMoves(m, 4);
    m.disconnect(1, 1000);
    expect(m.tick(1000 + FORFEIT_MS + 1)).toBe(true);
    expect(m.view()).toMatchObject({ phase: 'over', seriesWinner: 0, forfeit: true, end: { reason: 'forfeit', quitter: 1 } });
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

  describe('orologio e abbandono', () => {
    it('l\'orologio parte con il tempo della partita (240 s a 5 teste), scala per chi muove e aggiunge 3 secondi a mossa', () => {
      const { m } = twoPlayers('lune', 5);
      const v0 = m.view(1000);
      const base = clockBaseMs(5, 'lune');
      expect(base).toBe(240_000);
      expect(v0.clock).toMatchObject({ bank: [base, base], now: 1000 });
      const p = v0.clock!.turn as 0 | 1;
      const t = v0.clock!.since + 10_000; // dieci secondi per pensare (dopo la tolleranza d'inizio)
      const s = replay(m.data.game!);
      const mv = sleepMoves(s).find((x) => x.steps > 0)!;
      expect(m.move(s.current, 0, mv.pos, mv.steps, undefined, t).ok).toBe(true);
      const c = m.view(t).clock!;
      expect(c.bank[p]).toBe(base - 10_000 + CLOCK_INC_MS);
      expect(c.bank[1 - p]).toBe(base);
      expect(c.turn).toBe(1 - p);
      expect(clockBaseMs(4, 'lune')).toBe(180_000);
      expect(clockBaseMs(6, 'lune')).toBe(300_000);
      expect(clockBaseMs(6, 'scintilla')).toBe(150_000);
    });

    it('chi finisce il tempo perde la partita (dopo le prime mosse)', () => {
      const { m } = twoPlayers('lune', 4);
      playMoves(m, 4);
      const c = m.view(1000).clock!;
      const p = c.turn as 0 | 1;
      const late = c.since + c.bank[p] + 1;
      expect(m.nextCheck(1000)).toBeLessThanOrEqual(late);
      expect(m.tick(late)).toBe(true);
      expect(m.view(late)).toMatchObject({ phase: 'over', seriesWinner: 1 - p, forfeit: false, end: { reason: 'timeout', quitter: p } });
      expect(m.view(late).end!.void).toBeUndefined();
    });

    it('«Abbandona»: sconfitta; prima delle prime due mosse di chi abbandona la partita è annullata', () => {
      const a = twoPlayers('lune', 4);
      playMoves(a.m, 4);
      expect(a.m.resign(0).ok).toBe(true);
      expect(a.m.view()).toMatchObject({ phase: 'over', seriesWinner: 1, forfeit: true, end: { reason: 'resign', quitter: 0 } });
      expect(a.m.resign(0).ok).toBe(false);

      const b = twoPlayers('lune', 4);
      playMoves(b.m, 1);
      expect(b.m.resign(1).ok).toBe(true);
      expect(b.m.view()).toMatchObject({ phase: 'over', seriesWinner: -1, end: { reason: 'resign', quitter: 1, void: true } });
      expect(b.m.view().series.wins).toEqual([0, 0]);
    });

    it('chi sparisce subito, senza aver giocato, non fa perdere punti a nessuno', () => {
      const { m } = twoPlayers();
      m.disconnect(1, 1000);
      expect(m.tick(1000 + FORFEIT_MS + 1)).toBe(true);
      expect(m.view()).toMatchObject({ phase: 'over', seriesWinner: -1, end: { reason: 'forfeit', quitter: 1, void: true } });
    });
  });
});
