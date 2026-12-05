/**
 * Partite tra i bot del gioco (livelli 0 Facile «Lepre Veloce», 1 Medio «Fiume Calmo», 2 Difficile «Falco Notturno», 3 Maestro «Luna Grigia»),
 * con le regole attuali (Tre Lune, 3 Magie, +1 allo spareggio). Scrive le mosse nella notazione del motore indipendente,
 * per giudicarle con il solutore esatto (engine/judge.cpp). Il codice del gioco è solo importato.
 * Uso: npx tsx game-analysis/technical/validation/repoBots.ts n target livelloA livelloB partite seme > out.txt
 */
import { createGameFrom, type IMove } from '../../../src/domain/interlock/model';
import { applySleepMove, botSleepMove, withRounds } from '../../../src/domain/interlock/sleep';

const [n, target, la, lb, games, seed0] = process.argv.slice(2).map(Number);
let seed = seed0 >>> 0;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const mv = (m: IMove) => (m.steps === 0 ? `S${m.pos}` : m.steps === -1 ? `R${m.pos}` : `${m.pos}+${m.steps}`);
for (let g = 0; g < games; g++) {
  const aStarts = g % 2 === 0;
  // giocatore 0 inizia; livelli per giocatore
  const lv = aStarts ? [la, lb] : [lb, la];
  let s = withRounds(createGameFrom(new Array(n).fill(1), 0), target);
  const moves: string[] = [];
  const t0 = Date.now();
  while (!s.over && moves.length < 600) {
    const m = botSleepMove(s, lv[s.current], rnd);
    moves.push(mv(m));
    s = applySleepMove(s, m);
  }
  const secs = (Date.now() - t0) / 1000;
  process.stdout.write(`G ${n} ${target} A=${la} B=${lb} starter=${aStarts ? 'A' : 'B'} winner=${(s.winner === 0) === aStarts ? 'A' : 'B'} secs=${secs.toFixed(1)} : ${moves.join(' ')}\n`);
}
