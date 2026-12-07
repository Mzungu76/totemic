import { describe, expect, it } from 'vitest';
import { FRIEND_CODE_RE, SIGNUP_RATING_MAX } from './protocol';
import { acceptDays, newFriendCode, queueDelayMs, rateMatch, seasonRange, seasonScore, signupBravura } from './players';

describe('server dei giocatori', () => {
  it('codici amico validi', () => {
    let x = 0.1;
    for (let i = 0; i < 50; i++) {
      const c = newFriendCode(() => (x = (x * 9301 + 0.4927) % 1));
      expect(c).toMatch(FRIEND_CODE_RE);
    }
  });

  it('la bravura alla registrazione è limitata', () => {
    expect(signupBravura(2400, 50)).toEqual({ rating: SIGNUP_RATING_MAX, games: 50 });
    expect(signupBravura(1342, 30)).toEqual({ rating: 1342, games: 30 });
    expect(signupBravura('x', null)).toEqual({ rating: 1000, games: 0 });
    expect(signupBravura(100, -4)).toEqual({ rating: 400, games: 0 });
  });

  it('si accettano solo i giorni vicini a oggi', () => {
    expect(acceptDays(['2026-12-01', '2026-12-03', '2026-12-04', '2026-12-05', 'x', 3], '2026-12-04').sort()).toEqual(['2026-12-03', '2026-12-04', '2026-12-05']);
    expect(acceptDays(null, '2026-12-04')).toEqual([]);
  });

  it('la stagione è il mese', () => {
    expect(seasonRange('2026-12-04')).toEqual({ season: '2026-12', from: '2026-12-01', to: '2027-01-01' });
    expect(seasonRange('2026-03-31')).toEqual({ season: '2026-03', from: '2026-03-01', to: '2026-04-01' });
    expect(seasonScore(1200, 40)).toBe(1350);
  });

  it('dopo una partita la bravura cambia per entrambi, con la forza del server', () => {
    const [a, b] = rateMatch([{ rating: 1000, games: 0 }, { rating: 1000, games: 0 }], [3000, 3000], 0);
    expect(a!.rating).toBe(1020);
    expect(b!.rating).toBe(980);
    expect(a!.games).toBe(1);
  });

  it('chi non ha account non cambia; per lui conta la bravura dichiarata', () => {
    const [a, b] = rateMatch([{ rating: 1000, games: 30 }, null], [undefined, 1400], 0);
    expect(b).toBeNull();
    expect(a!.rating).toBeGreaterThan(1020);
  });
});

describe('attesa in coda di chi abbandona', () => {
  it('un abbandono capita; due fanno aspettare 30 secondi, tre o più un minuto', () => {
    expect([0, 1, 2, 3, 7].map(queueDelayMs)).toEqual([0, 0, 30_000, 60_000, 60_000]);
  });
});
