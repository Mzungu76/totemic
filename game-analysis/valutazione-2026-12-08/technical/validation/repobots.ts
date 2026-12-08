// Partite tra i bot del gioco (voloBotMove, livelli 0–3: Lepre Veloce, Fiume Calmo, Falco Notturno, Luna Grigia), Tre Lune, codice
// dell'app in sola lettura. Scrive una riga per partita con le mosse, da giudicare con engine/judge (oracolo esatto a 4 teste).
// Uso: npx tsx repobots.ts <teste> <livelloA> <livelloB> <partite> <seme> [clockMs]
// clockMs > 0 limita il tempo di ragionamento come fa l'orologio dell'app (thinkMs: al più clockMs/15 a mossa); 0 = tempi pieni del livello.
import { createGameFrom, type IMove, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, inOpening, withRounds } from '../../../../src/domain/interlock/sleep';
import { voloBotMove } from '../../../../src/domain/interlock/voloBot';

const [n, la, lb, games, seed0, clock] = process.argv.slice(2).map(Number);
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const code = (s: IState, m: IMove): string => (m.steps > 0 ? `${inOpening(s) ? 1 : 0},${m.pos},${m.steps}` : m.steps === 0 ? `2,${m.pos},0` : m.steps === -1 ? `3,${m.pos},0` : `4,${m.pos},${m.to}`);
for (let g = 0; g < games; g++) {
  const starter = (g % 2) as 0 | 1; // giocatore 0 = livello A
  const rand = mulberry(seed0 * 1000 + g);
  let s = withRounds(createGameFrom(new Array(n).fill(0), starter), 2);
  const lv = [la, lb];
  const moves: string[] = [];
  const ms = [0, 0];
  for (let ply = 0; ply < 1500 && !s.over; ply++) {
    const t0 = Date.now();
    const m = voloBotMove(s, lv[s.current], rand, clock || 0);
    ms[s.current] += Date.now() - t0;
    moves.push(code(s, m));
    s = applySleepMove(s, m);
  }
  process.stdout.write(`G ${la} ${lb} ${starter} ${s.winner} ${ms[0]} ${ms[1]} ${moves.join(';')}\n`);
}
