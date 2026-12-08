/**
 * Quando spendono le Magie i bot del Volo (08/12/2026)? Incontri a Tre Lune con le regole dell'app; per ogni Magia: livello, Luna, mezza
 * mossa nella Luna, gettoni rimasti e perché il bot l'ha scelta (d'istinto, a parità di esito col giudizio, oppure ricerca decisa: vittoria
 * trovata o unica mossa che regge). Uso: npx tsx scripts/lab/magicSpend.ts <teste> <incontri> <livello A> <livello B>
 */
import { createGame, type IState } from '../../src/domain/interlock/model';
import { applySleepMove, inOpening, withRounds } from '../../src/domain/interlock/sleep';
import { fromLab, judge, toLab, VOLO_LEVELS, VOLO_RULES } from '../../src/domain/interlock/voloBot';
import { botSleepMove } from '../../src/domain/interlock/sleep';
import { labBotMove, labSearchMove } from '../../src/lab/engine';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 20);
const LV: [number, number] = [Number(process.argv[4] ?? 2), Number(process.argv[5] ?? 2)];
const NAMES = ['Lepre', 'Fiume', 'Falco', 'Luna Grigia'];

type Why = 'istinto' | 'giudizio' | 'ricerca decisa';
function move(state: IState, level: number, rand: () => number): { m: ReturnType<typeof fromLab>; why: Why | 'apertura' } {
  if (inOpening(state)) return { m: botSleepMove(state, level, rand), why: 'apertura' };
  const s = toLab(state);
  const lv = VOLO_LEVELS[level];
  if (!(rand() < lv.smart)) return { m: fromLab(labBotMove(VOLO_RULES, s, 1, rand)), why: 'istinto' };
  let judged = false;
  const j = judge(s);
  const mv = labSearchMove(VOLO_RULES, s, lv.ms, rand, (x) => ((judged = true), j(x)));
  return { m: fromLab(mv), why: judged ? 'giudizio' : 'ricerca decisa' };
}

const acc = LV.map(() => ({ spent: 0, byLuna: [0, 0, 0, 0, 0], byWhy: {} as Record<string, number>, earlyPly: 0, wonLunaAfter: 0, lostLunaAfter: 0, leftAtLuna2: [] as number[], leftAtLuna3: [] as number[], wins: 0, lune: 0 }));
for (let g = 0; g < games; g++) {
  const rand = mulberry(31_000 + g * 7919);
  // A e B si alternano il posto di chi inizia
  const seat: [number, number] = g % 2 === 0 ? [0, 1] : [1, 0]; // seat[p] = indice in LV del giocatore p
  let s = withRounds(createGame(1000 + g, g % 2 === 0 ? 0 : 1, N, false), 2);
  let luna = 1, lunaPly = 0;
  let pending: { who: number; luna: number }[] = [];
  for (let ply = 0; !s.over && ply < 2000; ply++) {
    const p = s.current as 0 | 1;
    const a = acc[seat[p]];
    const { m, why } = move(s, LV[seat[p]], rand);
    if (m.steps === 0 || m.steps === -1) {
      a.spent++;
      a.byLuna[luna]++;
      a.byWhy[why] = (a.byWhy[why] ?? 0) + 1;
      if (lunaPly < 12) a.earlyPly++;
      pending.push({ who: p, luna });
    }
    const lapBefore = s.sleep!.rounds!.pts[0] + s.sleep!.rounds!.pts[1];
    s = applySleepMove(s, m);
    lunaPly++;
    const lapAfter = s.sleep!.rounds!.pts[0] + s.sleep!.rounds!.pts[1];
    if (lapAfter !== lapBefore) {
      const w = (s.log[s.log.length - 1] as { lapWin?: number }).lapWin;
      for (const x of pending) {
        if (x.who === w) acc[seat[x.who]].wonLunaAfter++;
        else acc[seat[x.who]].lostLunaAfter++;
      }
      pending = [];
      for (const q of [0, 1] as const) acc[seat[q]].lune++;
      luna++;
      lunaPly = 0;
      if (!s.over) for (const q of [0, 1] as const) (luna === 2 ? acc[seat[q]].leftAtLuna2 : acc[seat[q]].leftAtLuna3).push(s.sleep!.tok![q]);
    }
  }
  if (s.over) acc[seat[s.winner as 0 | 1]].wins++;
}
const avg = (xs: number[]) => (xs.length ? +(xs.reduce((a, x) => a + x, 0) / xs.length).toFixed(2) : null);
LV.forEach((l, i) => {
  const a = acc[i];
  console.log(JSON.stringify({ bot: NAMES[l], vs: NAMES[LV[1 - i]], n: N, games, incontriVinti: a.wins, magie: a.spent, aIncontro: +(a.spent / games).toFixed(2), perLuna: a.byLuna.slice(1, 4), entro12mezzeMosse: a.earlyPly, perche: a.byWhy, lunaVintaDopo: a.wonLunaAfter, lunaPersaDopo: a.lostLunaAfter, gettoniInizioLuna2: avg(a.leftAtLuna2), gettoniInizioLuna3: avg(a.leftAtLuna3) }));
});
