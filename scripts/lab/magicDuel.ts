/**
 * Falco Notturno che tiene le Magie (08/12/2026): duelli a Tre Lune, regole dell'app, tra il bot di oggi e varianti che spendono le Magie
 * con più giudizio. Uso: npx tsx scripts/lab/magicDuel.ts <teste> <incontri> <variante> [livello]
 * Varianti: cN = costo di una Magia N (oggi 3); zN = a parità di esito una Magia solo se lascia all'avversario al più N risposte sicure;
 * in tutte: tra le mosse vincenti si preferiscono quelle senza Magia, e d'istinto si gioca una Magia solo se vince subito.
 */
import { createGame, type IMove, type IState } from '../../src/domain/interlock/model';
import { applySleepMove, botSleepMove, inOpening, withRounds } from '../../src/domain/interlock/sleep';
import { fromLab, toLab, VOLO_LEVELS, VOLO_RULES, voloBotMove } from '../../src/domain/interlock/voloBot';
import { labApply, labBotMove, labMoves, labSearchMove, type LabMove, type LabState } from '../../src/lab/engine';
import { mulberry } from '../../src/lab/stats';

const N = Number(process.argv[2] ?? 5);
const games = Number(process.argv[3] ?? 20);
const variant = process.argv[4] ?? 'c6';
const level = Number(process.argv[5] ?? 2);
const isMagic = (m: LabMove) => m.k === 'sleep' || m.k === 'rage';

function safeReplies(s: LabState, m: LabMove): number | null {
  const me = s.cur;
  const n = labApply(VOLO_RULES, s, m);
  if (n.winner !== -1) return null;
  const winsNow = (t: LabState) => labMoves(VOLO_RULES, t).some((x) => labApply(VOLO_RULES, t, x).winner === me);
  let safe = 0;
  if (n.cur !== me)
    for (const r of labMoves(VOLO_RULES, n)) {
      const a = labApply(VOLO_RULES, n, r);
      if (a.winner !== -1) continue;
      if (a.cur !== me || !winsNow(a)) safe++;
    }
  return safe;
}
function judgeV(s: LabState): (m: LabMove) => number {
  const cost = variant.startsWith('c') ? Number(variant.slice(1)) : 3;
  const zug = variant.startsWith('z') ? Number(variant.slice(1)) : -1;
  return (m) => {
    const safe = safeReplies(s, m);
    if (safe === null) return labApply(VOLO_RULES, s, m).winner === s.cur ? 1000 : -1000;
    if (isMagic(m) && zug >= 0 && safe > zug) return -1e6;
    return -safe - (isMagic(m) ? cost : 0) - (m.k === 'shift' ? 1 : 0);
  };
}
function newBot(state: IState, lvl: number, rand: () => number): IMove {
  if (inOpening(state)) return botSleepMove(state, lvl, rand);
  const s = toLab(state);
  const lv = VOLO_LEVELS[lvl];
  const ms = labMoves(VOLO_RULES, s);
  if (!(rand() < lv.smart)) {
    const win = ms.find((m) => labApply(VOLO_RULES, s, m).winner === s.cur);
    if (win) return fromLab(win);
    const plain = ms.filter((m) => !isMagic(m));
    if (!plain.length) return fromLab(labBotMove(VOLO_RULES, s, 1, rand));
    // d'istinto: come il bot di oggi, ma senza Magie
    return fromLab(labBotMove({ ...VOLO_RULES }, { ...s, tok: s.tok ? [0, 0] : s.tok }, 1, rand));
  }
  const j = judgeV(s);
  // la ricerca con il giudizio: se trova una vittoria tra più mosse, preferisce quelle senza Magia
  const m = labSearchMove(VOLO_RULES, s, lv.ms, rand, j);
  if (isMagic(m)) {
    const after = labApply(VOLO_RULES, s, m);
    if (after.winner === s.cur) return fromLab(m);
    const alt = ms.filter((x) => !isMagic(x) && labApply(VOLO_RULES, s, x).winner === s.cur);
    if (alt.length) return fromLab(alt[0]);
  }
  return fromLab(m);
}

let newWins = 0, newMagic = 0, oldMagic = 0, newLuna1 = 0, oldLuna1 = 0;
for (let g = 0; g < games; g++) {
  const rand = mulberry(77_000 + g * 7919);
  const newSeat = (g % 2) as 0 | 1;
  let s = withRounds(createGame(3000 + (g >> 1), (g >> 1) % 2 === 0 ? 0 : 1, N, false), 2);
  let luna = 1;
  for (let ply = 0; !s.over && ply < 2000; ply++) {
    const mine = s.current === newSeat;
    const m = mine ? newBot(s, level, rand) : voloBotMove(s, level, rand);
    if (m.steps === 0 || m.steps === -1) {
      if (mine) { newMagic++; if (luna === 1) newLuna1++; } else { oldMagic++; if (luna === 1) oldLuna1++; }
    }
    const before = s.sleep!.rounds!.pts.join();
    s = applySleepMove(s, m);
    if (s.sleep!.rounds!.pts.join() !== before) luna++;
  }
  if (s.winner === newSeat) newWins++;
}
console.log(JSON.stringify({ variant, level, n: N, games, nuovoVince: newWins, quota: +(newWins / games).toFixed(2), magieNuovo: +(newMagic / games).toFixed(2), magieOggi: +(oldMagic / games).toFixed(2), primaLunaNuovo: +(newLuna1 / games).toFixed(2), primaLunaOggi: +(oldLuna1 / games).toFixed(2) }));
