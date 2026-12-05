/**
 * Registra partite casuali (Tre Lune e Scintilla, 4–6 teste) giocate con il motore TypeScript del gioco, a ogni passo:
 * stato, elenco ordinato delle mosse legali, mossa scelta. Serve a validare il motore indipendente C++ (validate.cpp).
 * Uso (dalla radice del repository): npx tsx game-analysis/technical/validation/dump.ts PARTITE SEME > dump.txt
 * Il codice del gioco è solo importato, non modificato.
 */
import { createGameFrom, type IMove, type IState } from '../../../src/domain/interlock/model';
import { applySleepMove, inOpening, sleepMoves, withRounds } from '../../../src/domain/interlock/sleep';

const games = Number(process.argv[2] ?? 300);
let seed = Number(process.argv[3] ?? 1) >>> 0;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function fmt(s: IState): string {
  const sl = s.sleep!;
  const n = s.o.length;
  const op = inOpening(s);
  const open = sl.open ?? s.o.map(() => 0);
  const mask = sl.slept.reduce((m, p) => m | (1 << p), 0);
  const tok = sl.tok ?? [0, 0];
  const pts = sl.rounds!.pts;
  let r = s.o.join('') + (op ? ' op:' : ' --:') + open.slice(0, n).join('');
  r += ` z${sl.sleeper} a${sl.angry ?? -1} m${mask} t${tok[0]}${tok[1]} p${pts[0]}${pts[1]} c${s.current}`;
  if (s.over) r += ` W${s.winner}`;
  return r;
}
const mv = (m: IMove) => (m.steps === 0 ? `S${m.pos}` : m.steps === -1 ? `R${m.pos}` : `${m.pos}+${m.steps}`);

const out: string[] = [];
for (let g = 0; g < games; g++) {
  const n = 4 + (g % 3);
  const target = g % 5 === 4 ? 1 : 2;
  const starter: 0 | 1 = rnd() < 0.5 ? 0 : 1;
  let s = withRounds(createGameFrom(new Array(n).fill(1), starter), target);
  out.push(`G ${n} ${target} ${starter}`);
  let guard = 0;
  while (!s.over && guard++ < 2000) {
    const ms = sleepMoves(s).map(mv).sort();
    // bias: le Magie un po' più spesso, per esercitare i casi rari
    const all = sleepMoves(s);
    const fx = all.filter((m) => m.steps <= 0);
    const m = fx.length && rnd() < 0.25 ? fx[Math.floor(rnd() * fx.length)] : all[Math.floor(rnd() * all.length)];
    out.push(`S ${fmt(s)} | ${ms.join(',')} | ${mv(m)}`);
    s = applySleepMove(s, m);
  }
  out.push(`E ${fmt(s)}`);
}
process.stdout.write(out.join('\n') + '\n');
