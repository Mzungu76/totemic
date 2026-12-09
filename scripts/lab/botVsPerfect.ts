/**
 * Quanto sono lontani dal gioco perfetto i bot del Volo? (08/12/2026) Tavola esatta a 4 teste con 3 Magie (una Luna). Due misure:
 * 1) Lune intere bot contro il gioco perfetto, con il bot che inizia (chi inizia vince col gioco perfetto): quante ne vince il bot;
 * 2) posizioni vinte prese da partite tra bot: quante volte la mossa del bot tiene la vittoria.
 * Uso: npx tsx scripts/lab/botVsPerfect.ts <livello> <lune> <posizioni>
 */
import { isOver, labApply, labMoves, labStart, type LabState } from '../../src/lab/engine';
import { codeOf, indexOf, moveValue, perfectMove, solve } from '../../src/lab/solver';
import { mulberry } from '../../src/lab/stats';
import { VOLO_RULES, voloLabMove } from '../../src/domain/interlock/voloBot';

const level = Number(process.argv[2] ?? 3);
const lune = Number(process.argv[3] ?? 20);
const positions = Number(process.argv[4] ?? 100);
const N = 4;
const r = VOLO_RULES;
const t0 = Date.now();
const sol = solve(r, N, labStart(r, N, 0), undefined, 20_000_000, 400_000_000)!;
const val = (s: LabState) => sol.value[indexOf(sol, codeOf(s, sol.lay))];
const solved = ((Date.now() - t0) / 1000).toFixed(0);

// 1) Lune contro il gioco perfetto, il bot inizia
let botWins = 0, botMoves = 0, botLost = 0;
for (let k = 0; k < lune; k++) {
  const rand = mulberry(700 + k * 7919);
  let s = labStart(r, N, 0, 900 + k);
  let lostAt = -1;
  while (!isOver(s)) {
    if (s.cur === 0) {
      const m = voloLabMove(s, level, rand);
      botMoves++;
      if (lostAt < 0 && val(s) === 1 && moveValue(sol, s, labApply(r, s, m)).value !== 1) lostAt = s.ply;
      s = labApply(r, s, m);
    } else s = labApply(r, s, perfectMove(r, sol, s, rand, (a, b) => labApply(r, a, b)));
  }
  if (s.winner === 0) botWins++;
  if (lostAt >= 0) botLost++;
}

// 2) posizioni vinte da partite tra bot (Medio contro Medio), dopo l'apertura
const rand = mulberry(4242);
let tested = 0, kept = 0, onlyOne = 0, keptHard = 0;
for (let g = 0; tested < positions && g < 10_000; g++) {
  let s = labStart(r, N, (g % 2) as 0 | 1, 5000 + g);
  while (!isOver(s) && tested < positions) {
    if (!s.opening && val(s) === 1 && rand() < 0.3) {
      const ms = labMoves(r, s);
      const good = ms.filter((m) => moveValue(sol, s, labApply(r, s, m)).value === 1).length;
      const m = voloLabMove(s, level, rand);
      const ok = moveValue(sol, s, labApply(r, s, m)).value === 1;
      tested++;
      if (ok) kept++;
      if (good * 4 <= ms.length) { onlyOne++; if (ok) keptHard++; }
    }
    s = labApply(r, s, voloLabMove(s, 1, rand));
  }
}
console.log(JSON.stringify({ level, solveS: solved, states: sol.value.length, luneBotInizia: lune, botVince: botWins, botSbaglia: botLost, mosseBot: botMoves, posizioniVinte: tested, tieneVittoria: +(kept / tested).toFixed(3), difficili: onlyOne, tieneDifficili: onlyOne ? +(keptHard / onlyOne).toFixed(3) : null }));
