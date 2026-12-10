import { describe, expect, it } from 'vitest';
import { applyScore, BOT_RATING, costanza, COSTANZA_MAX, isProvisional, kFactor, puzzleRating, puzzleScore, totalScore } from '../progress/score';
import { SPIRITS, spiritScore, visibleSpirits } from '../progress/spirits';
import { cleanProfile, publicNick } from '../../online/match';

const start = { rating: 1000, games: 0 };
const settled = { rating: 1000, games: 30 };

describe('bravura (stile Elo)', () => {
  it('battere uno più forte vale molto, battere uno più debole quasi nulla', () => {
    const vsMedio = applyScore(settled, BOT_RATING[1], 1).delta;
    const vsFacile = applyScore(settled, BOT_RATING[0], 1).delta;
    const vsMaestro = applyScore(settled, BOT_RATING[3], 1).delta;
    expect(vsMaestro).toBeGreaterThan(vsMedio);
    expect(vsMedio).toBeGreaterThan(vsFacile);
    expect(vsFacile).toBeLessThan(8);
    expect(vsMaestro).toBeGreaterThan(20);
  });
  it('perdere con uno molto più forte costa quasi nulla; perdere con uno più debole costa molto', () => {
    expect(applyScore(settled, BOT_RATING[3], 0).delta).toBeGreaterThanOrEqual(-1);
    expect(applyScore(settled, BOT_RATING[0], 0).delta).toBeLessThan(-15);
  });
  it('ripetere vittorie contro il Facile non fa salire senza limite: i guadagni si riducono', () => {
    let b = settled;
    const gains: number[] = [];
    for (let i = 0; i < 40; i++) {
      const r = applyScore(b, BOT_RATING[0], 1);
      gains.push(r.delta);
      b = r.next;
    }
    expect(gains[39]).toBeLessThan(gains[0]);
    expect(b.rating).toBeLessThan(1250);
  });
  it('nelle prime 20 serie si muove di più, e il livello è provvisorio', () => {
    expect(kFactor(0)).toBeGreaterThan(kFactor(20));
    expect(Math.abs(applyScore(start, 1200, 1).delta)).toBeGreaterThan(Math.abs(applyScore(settled, 1200, 1).delta));
    expect(isProvisional(start)).toBe(true);
    expect(isProvisional(settled)).toBe(false);
    expect(applyScore(start, 1200, 1).next.games).toBe(1);
  });
  it('il Makoka del giorno vale come un avversario che cresce con la difficoltà; tre stelle sono una vittoria piena', () => {
    expect(puzzleRating(1)).toBe(900);
    expect(puzzleRating(7)).toBe(1500);
    expect(puzzleScore(true, 3)).toBe(1);
    expect(puzzleScore(true, 1)).toBeLessThan(puzzleScore(true, 3));
    expect(puzzleScore(false, 0)).toBe(0);
  });
});

describe('costanza e punteggio di classifica', () => {
  it('+5 al giorno, al massimo 150', () => {
    expect(costanza(0)).toBe(0);
    expect(costanza(10)).toBe(50);
    expect(costanza(99)).toBe(COSTANZA_MAX);
  });
  it('il punteggio di classifica è la sola bravura: la costanza non si somma', () => {
    expect(totalScore({ rating: 1250, games: 30 })).toBe(1250);
  });
  it('chi è più bravo sta davanti anche se gioca meno: la costanza non cambia la posizione', () => {
    expect(totalScore({ rating: 1700, games: 50 })).toBeGreaterThan(totalScore({ rating: 1100, games: 50 }));
    expect(costanza(30)).toBeGreaterThan(costanza(2));
  });
});

describe('punteggio dei personaggi del campo', () => {
  it('sono una scala credibile: pochi molto forti, la massa intorno a 1000', () => {
    const sc = SPIRITS.map((s) => spiritScore(s, '2026-11', 26)).sort((a, b) => b - a);
    expect(sc[0]).toBeGreaterThan(1700);
    expect(sc[0]).toBeLessThan(2100);
    const median = sc[250];
    expect(median).toBeGreaterThan(950);
    expect(median).toBeLessThan(1150);
    expect(sc[499]).toBeGreaterThan(850);
  });
});

describe('livello online dichiarato', () => {
  it('il server accetta solo un livello sensato', () => {
    expect(cleanProfile({ nick: 'Ada', face: 1, rating: 1337.4 }).rating).toBe(1337);
    expect(cleanProfile({ nick: 'Ada', face: 1, rating: 99999 }).rating).toBe(3000);
    expect(cleanProfile({ nick: 'Ada', face: 1, rating: -5 }).rating).toBe(400);
    expect(cleanProfile({ nick: 'Ada', face: 1, rating: Number.NaN }).rating).toBeUndefined();
    expect(cleanProfile({ nick: 'Ada', face: 1 })).toEqual({ nick: 'Ada', face: 1 });
  });
  it('il server non mostra soprannomi offensivi', () => {
    expect(cleanProfile({ nick: 'Str0nzo', face: 1 }).nick).toBe('Giocatore');
    expect(cleanProfile({ nick: 'x', face: 1 }).nick).toBe('x');
    expect(publicNick('Cuor di Lupo')).toBe('Cuor di Lupo');
    expect(publicNick('fuuuck')).toBe('Giocatore');
  });
  it('i personaggi in campo diminuiscono con i giocatori veri', () => {
    expect(visibleSpirits(5).length).toBe(495);
  });
});
