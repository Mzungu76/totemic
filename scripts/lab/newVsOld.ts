/**
 * Bot del Volo di adesso (apertura e gioco esatti) contro quello di prima (stesso codice senza: `setVoloLab`), stesso livello e tempi
 * dell'app, Tre Lune, posti e chi inizia alternati (08/12/2026). Registra anche, per il bot nuovo, com'è andato il calcolo esatto a ogni
 * mossa dopo l'apertura, per decine di mosse dalla chiusura dell'apertura.
 * Uso: npx tsx scripts/lab/newVsOld.ts <teste> <incontri> <livello> [primo incontro]
 */
import { createGameFrom } from '../../src/domain/interlock/model';
import { applySleepMove, inOpening, withRounds } from '../../src/domain/interlock/sleep';
import { lastExact, setVoloLab, voloBotMove } from '../../src/domain/interlock/voloBot';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 10);
const level = Number(process.argv[4] ?? 3);
const first = Number(process.argv[5] ?? 0);
let wins = 0, lune = 0, luneWon = 0, wonThenLost = 0;
/** per fascia di 10 mosse del bot nuovo dalla chiusura dell'apertura: [provato, finito] */
const byPhase: Record<number, [number, number]> = {};
for (let g = first; g < first + games; g++) {
  const rand = mulberry(90_001 + g * 7919);
  const seat = (g % 2) as 0 | 1; // il bot nuovo
  let s = withRounds(createGameFrom(new Array(N).fill(0), (g >> 1) % 2 === 0 ? 0 : 1), 2);
  let sinceOpen = 0;
  let sawWin = false;
  const trace: string[] = [];
  for (let p = 0; !s.over && p < 3000; p++) {
    const mine = s.current === seat;
    setVoloLab({ book: mine, exact: mine });
    const opening = inOpening(s);
    const m = voloBotMove(s, level, rand);
    if (mine && !opening) {
      const b = Math.floor(sinceOpen / 10) * 10;
      byPhase[b] ??= [0, 0];
      const r = lastExact();
      if (r === 'win') sawWin = true;
      trace.push(`${s.sleep!.rounds!.lap}:${r[0]}`);
      if (r !== 'none') {
        byPhase[b][0]++;
        if (r !== 'timeout') byPhase[b][1]++;
      }
      sinceOpen++;
    }
    const lap = s.sleep!.rounds!.lap;
    s = applySleepMove(s, m);
    if (s.sleep!.rounds!.lap !== lap) sinceOpen = 0;
  }
  const pts = s.sleep!.rounds!.pts;
  lune += pts[0] + pts[1];
  luneWon += pts[seat];
  if (s.winner === seat) wins++;
  else if (sawWin) wonThenLost++;
  console.error(`incontro ${g}: vince ${s.winner === seat ? 'il nuovo' : 'quello di prima'} [${trace.join(' ')}]`);
}
const exact = Object.fromEntries(Object.entries(byPhase).map(([b, [t, f]]) => [`mosse ${b}-${+b + 9}`, `${f}/${t}`]));
console.log(JSON.stringify({ n: N, level, first, games, nuovoVince: wins, persiDopoUnaVittoriaEsatta: wonThenLost, luneNuovo: `${luneWon}/${lune}`, calcoloEsattoFinito: exact }));
