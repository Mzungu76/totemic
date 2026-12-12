/**
 * Partite tra gli spiriti del campo (bot del gioco, codice dell'app in sola lettura) con le regole ufficiali (Volo + Balzo).
 * Uso: npx tsx repoBots.ts n target livelloA livelloB partite seme > archivio.txt
 * Livelli: 0 Lepre Veloce, 1 Fiume Calmo, 2 Falco Notturno, 3 Luna Grigia. Posti alternati. Senza orologio (tempo di pensiero del livello).
 */
import { createGameFrom, type IMove } from '../../../../src/domain/interlock/model';
import { applySleepMove, withRounds } from '../../../../src/domain/interlock/sleep';
import { voloBotMove } from '../../../../src/domain/interlock/voloBot';

const [n, target, la, lb, games, seed0] = process.argv.slice(2).map(Number);
let seed = seed0 >>> 0;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ms = (m: IMove) => (m.steps > 0 ? `R${m.pos}+${m.steps}` : m.steps === 0 ? `S${m.pos}` : m.steps === -1 ? `A${m.pos}` : m.steps === -4 ? `V${m.pos}>${m.to}` : `B${m.pos}>${m.to}`);
for (let gi = 0; gi < games; gi++) {
  const aStarts = gi % 2 === 0;
  let s = withRounds(createGameFrom(new Array(n).fill(0), 0), target);
  const lv = [aStarts ? la : lb, aStarts ? lb : la];
  const rec: string[] = [];
  const t0 = Date.now();
  while (!s.over) {
    const m = voloBotMove(s, lv[s.current], rnd);
    rec.push(ms(m));
    const lap = s.sleep!.rounds!.lap;
    s = applySleepMove(s, m);
    if (s.sleep!.rounds!.lap !== lap || s.over) rec.push(`|${s.log[s.log.length - 1].lapWin}`);
  }
  const wA = (s.winner === 0) === aStarts;
  console.log(`#${gi} n=${n} target=${target} A=L${la} B=L${lb} starter=${aStarts ? 'A' : 'B'} winner=${wA ? 'A' : 'B'} sec=${((Date.now() - t0) / 1000).toFixed(1)} : ${rec.join(' ')}`);
}
