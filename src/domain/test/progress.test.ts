import { describe, expect, it } from 'vitest';
import { checkNickname } from '../rating/nickname';
import { BOT_DAILY_CAP, dailyPoints, gradeOf, MILESTONES, seriesPoints } from '../progress/rules';
import { streakState } from '../progress/streak';
import { BOARD_SIZE, boardStanding, checkCampo, CAMPO, SPIRIT_LABEL, SPIRITS, spiritPoints, visibleSpirits } from '../progress/spirits';

const day = (n: number) => new Date(Date.UTC(2026, 10, 1 + n)).toISOString().slice(0, 10);
const solved = (ns: number[]) => Object.fromEntries(ns.map((n) => [day(n), { solved: true }]));

describe('punti', () => {
  it('contro i bot si guadagna di più battendo i livelli alti; la serie al meglio di tre vale una volta e mezza', () => {
    expect(seriesPoints({ kind: 'bot', level: 3 }, true, false)).toBe(40);
    expect(seriesPoints({ kind: 'bot', level: 0 }, true, false)).toBe(5);
    expect(seriesPoints({ kind: 'bot', level: 3 }, true, true)).toBe(60);
    expect(seriesPoints({ kind: 'bot', level: 3 }, false, false)).toBe(2);
    expect(seriesPoints({ kind: 'online' }, true, false)).toBe(40);
    expect(seriesPoints({ kind: 'online' }, false, false)).toBe(8);
    expect(BOT_DAILY_CAP).toBeGreaterThan(40);
  });
  it('Makoka del giorno: 40 + 20 per stella, 5 se non riesce', () => {
    expect(dailyPoints(true, 3)).toBe(100);
    expect(dailyPoints(true, 1)).toBe(60);
    expect(dailyPoints(false, 0)).toBe(5);
  });
  it('gradi', () => {
    expect(gradeOf(0).grade.name).toBe('Apprendista');
    expect(gradeOf(2500).grade.name).toBe('Sciamano');
    expect(gradeOf(25000).next).toBeNull();
    expect(MILESTONES.map((m) => m.days)).toEqual([3, 7, 14, 30, 60, 100]);
  });
});

describe('serie con giorno di grazia', () => {
  it('conta i giorni consecutivi e include oggi solo se risolto', () => {
    expect(streakState(solved([0, 1, 2]), day(2)).streak).toBe(3);
    expect(streakState(solved([0, 1, 2]), day(3)).streak).toBe(3); // oggi non ancora risolto: la serie resta
  });
  it('un giorno saltato azzera la serie se non c\'è una grazia', () => {
    const s = streakState(solved([0, 1, 2, 4]), day(4));
    expect(s.streak).toBe(1);
    expect(s.best).toBe(3);
  });
  it('dopo 7 giorni di fila si guadagna una grazia che copre un giorno saltato', () => {
    const s = streakState(solved([0, 1, 2, 3, 4, 5, 6, 8, 9]), day(9)); // salta il giorno 7
    expect(s.graceDays).toEqual([day(7)]);
    expect(s.streak).toBe(9);
    expect(s.graces).toBe(0);
  });
  it('le grazie in scorta sono al massimo due', () => {
    const s = streakState(solved(Array.from({ length: 21 }, (_, i) => i)), day(20));
    expect(s.streak).toBe(21);
    expect(s.graces).toBe(2);
  });
  it('senza cronologia non c\'è serie', () => {
    expect(streakState({}, day(5))).toEqual({ streak: 0, graces: 0, graceDays: [], best: 0 });
  });
});

describe('spiriti del campo', () => {
  it('sono deterministici e crescono di giorno in giorno', () => {
    const s = SPIRITS[0];
    expect(spiritPoints(s, '2026-11', 10)).toBe(spiritPoints(s, '2026-11', 10));
    expect(spiritPoints(s, '2026-11', 20)).toBeGreaterThan(spiritPoints(s, '2026-11', 10));
    expect(spiritPoints(s, '2026-12', 10)).not.toBe(spiritPoints(s, '2026-11', 10));
  });
  it('sono 500, con nomi unici, quasi tutti principianti e pochi assidui', () => {
    expect(SPIRITS.length).toBe(500);
    expect(new Set(SPIRITS.map((x) => x.name)).size).toBe(500);
    const pts = SPIRITS.map((x) => spiritPoints(x, '2026-11', 26)).sort((a, b) => a - b);
    const median = pts[250];
    expect(median).toBeLessThan(1000); // il gioco è nuovo
    expect(pts[499]).toBeGreaterThan(4000); // in vetta serve giocare quasi al massimo ogni giorno
    expect(pts[499]).toBeLessThan(9000);
    expect(pts[0]).toBeGreaterThanOrEqual(0);
  });
});

describe('campo (src/data/campo.json)', () => {
  it('il file è valido: id e nomi unici, nomi ammessi, volti e ritmi corretti', () => {
    expect(checkCampo(CAMPO)).toEqual([]);
    expect(SPIRIT_LABEL.length).toBeGreaterThan(0);
  });
  it('i nomi passano il filtro dei soprannomi pubblici', () => {
    const bad = SPIRITS.filter((p) => !checkNickname(p.name).ok).map((p) => p.name);
    expect(bad).toEqual([]);
  });
  it('l\'editor rifiuta un file con etichetta vuota, id ripetuti o nomi non validi', () => {
    const base = { label: 'spirito', boardSize: 500, realPlayers: 0, players: [{ id: 'a', name: 'Lupo Grigio', pace: 10, regularity: 0.5, face: 1 }] };
    expect(checkCampo(base)).toEqual([]);
    expect(checkCampo({ ...base, label: '  ' })).not.toEqual([]);
    expect(checkCampo({ ...base, players: [base.players[0], { ...base.players[0] }] }).length).toBeGreaterThan(0);
    expect(checkCampo({ ...base, players: [{ ...base.players[0], name: 'Lu' }] })).not.toEqual([]);
    expect(checkCampo({ ...base, players: [{ ...base.players[0], face: 99 }] })).not.toEqual([]);
  });
});

describe('giocatori veri al posto dei personaggi', () => {
  it('ogni giocatore vero toglie un personaggio, dall\'ultimo della lista', () => {
    expect(visibleSpirits(0).length).toBe(BOARD_SIZE - 1); // chi gioca conta già come uno
    expect(visibleSpirits(1).length).toBe(BOARD_SIZE - 1);
    expect(visibleSpirits(11).length).toBe(BOARD_SIZE - 11);
    expect(visibleSpirits(11)[0].id).toBe(SPIRITS[0].id); // i primi restano
    expect(visibleSpirits(11).at(-1)!.id).toBe(SPIRITS[BOARD_SIZE - 12].id);
    expect(visibleSpirits(9999).length).toBe(0);
  });
  it('chi non entra nei primi 500 non compare, ma sa quanti punti gli mancano', () => {
    const others = Array.from({ length: 600 }, (_, i) => 1000 - i); // 1000 … 401
    expect(boardStanding(others, 1200, 500)).toEqual({ rank: 1, inBoard: true, missing: 0 });
    const out = boardStanding(others, 10, 500);
    expect(out.inBoard).toBe(false);
    expect(out.rank).toBe(601);
    expect(out.missing).toBe(491); // il 500° ha 501 punti e a parità si sta davanti: servono 501 − 10
    expect(boardStanding(others, others[499], 500).inBoard).toBe(true); // a parità sta davanti
  });
});
