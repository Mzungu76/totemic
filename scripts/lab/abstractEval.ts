/**
 * Giudizio dal gioco risolto senza Magie (08/12/2026): una posizione del Volo con le Magie si giudica col valore esatto della stessa
 * posizione nel gioco senza Magie («senza Magie», con il Volo) o nel gioco base (senza Volo e senza Magie). Misure sulla tavola esatta a 4
 * teste con 3 Magie: quante volte il valore astratto coincide con quello vero, e quante volte, in posizioni vinte, la mossa scelta tiene la
 * vittoria (a una mossa e come spareggio della ricerca di oggi). Uso: npx tsx scripts/lab/abstractEval.ts <ms> <posizioni>
 */
import { isOver, labApply, labMoves, labSearchMove, labStart, type LabMove, type LabRules, type LabState } from '../../src/lab/engine';
import { codeOf, indexOf, moveValue, solve, type Solution } from '../../src/lab/solver';
import { mulberry } from '../../src/lab/stats';
import { judge, VOLO_RULES, voloLabMove } from '../../src/domain/interlock/voloBot';

const ms = Number(process.argv[2] ?? 1000);
const positions = Number(process.argv[3] ?? 150);
const N = Number(process.argv[4] ?? 4);
const r = VOLO_RULES;
const noMagic: LabRules = { ...VOLO_RULES, magic: 0 };
const base: LabRules = { ...VOLO_RULES, magic: 0, shift: 'none' };
const oneMagic: LabRules = { ...VOLO_RULES, magic: 1 };
const t0 = Date.now();
const sol = solve(r, N, labStart(r, N, 0), undefined, 20_000_000, 400_000_000)!;
const solNM = solve(noMagic, N, labStart(noMagic, N, 0), undefined, 20_000_000, 400_000_000)!;
const solB = solve(base, N, labStart(base, N, 0), undefined, 20_000_000, 400_000_000)!;
const sol1 = solve(oneMagic, N, labStart(oneMagic, N, 0), undefined, 20_000_000, 400_000_000)!;
console.error('risolti', ((Date.now() - t0) / 1000).toFixed(0), 's', solNM.value.length, solB.value.length);
const val = (s: LabState) => sol.value[indexOf(sol, codeOf(s, sol.lay))];
/** Valore astratto per chi muove (1, −1, 0 = non si sa / patta). */
const abstract = (so: Solution, s: LabState): number => {
  // con una Magia a testa: le Magie in mano contano al più 1; senza Magie: si toglie tutto
  const plain: LabState =
    so === sol1 ? { ...s, tok: s.tok ? [Math.min(1, s.tok[0]), Math.min(1, s.tok[1])] : s.tok } : { ...s, tok: undefined, fx: undefined, zz: undefined, aa: undefined, sleeper: -1 };
  const u = indexOf(so, codeOf(plain, so.lay));
  return u < 0 ? 0 : so.value[u];
};
const tie = (so: Solution, s: LabState) => {
  const j = judge(s);
  return (m: LabMove) => {
    const t = labApply(r, s, m);
    if (t.winner !== -1) return t.winner === s.cur ? 1e9 : -1e9;
    const v = abstract(so, t);
    return (t.cur === s.cur ? v : -v) * 100 + j(m);
  };
};
const pick = (s: LabState, score: (m: LabMove) => number, rand: () => number) => {
  const mv = labMoves(r, s);
  const sc = mv.map(score);
  const hi = Math.max(...sc);
  const best = mv.filter((_, i) => sc[i] === hi);
  return best[Math.floor(rand() * best.length)];
};

const rand = mulberry(4242);
let tested = 0;
const agree = { nm: 0, b: 0, nmKnown: 0, bKnown: 0, one: 0, oneKnown: 0 };
const keep: Record<string, number> = {};
const add = (k: string, ok: boolean) => void (keep[k] = (keep[k] ?? 0) + (ok ? 1 : 0));
for (let g = 0; tested < positions && g < 10_000; g++) {
  let s = labStart(r, N, (g % 2) as 0 | 1, 5000 + g);
  while (!isOver(s) && tested < positions) {
    if (!s.opening && val(s) !== 0 && rand() < 0.3) {
      const v = val(s);
      const a = abstract(solNM, s), b = abstract(solB, s);
      if (a !== 0) { agree.nmKnown++; if (a === v) agree.nm++; }
      if (b !== 0) { agree.bKnown++; if (b === v) agree.b++; }
      const c1 = abstract(sol1, s);
      if (c1 !== 0) { agree.oneKnown++; if (c1 === v) agree.one++; }
      if (v === 1) {
        tested++;
        const ok = (m: LabMove) => moveValue(sol, s, labApply(r, s, m)).value === 1;
        add('unaMossa_giudizioDiOggi', ok(pick(s, judge(s), rand)));
        add('unaMossa_base', ok(pick(s, tie(solB, s), rand)));
        add('unaMossa_senzaMagie', ok(pick(s, tie(solNM, s), rand)));
        add('unaMossa_unaMagia', ok(pick(s, tie(sol1, s), rand)));
        add('ricerca_giudizioDiOggi', ok(labSearchMove(r, s, ms, rand, judge(s))));
        add('ricerca_base', ok(labSearchMove(r, s, ms, rand, tie(solB, s))));
        add('ricerca_senzaMagie', ok(labSearchMove(r, s, ms, rand, tie(solNM, s))));
        add('ricerca_unaMagia', ok(labSearchMove(r, s, ms, rand, tie(sol1, s))));
      }
    }
    s = labApply(r, s, voloLabMove(s, 1, rand));
  }
}
console.log(JSON.stringify({ n: N, ms, posizioniVinte: tested, coincideSenzaMagie: +(agree.nm / agree.nmKnown).toFixed(3), noteSenzaMagie: agree.nmKnown, coincideBase: +(agree.b / agree.bKnown).toFixed(3), noteBase: agree.bKnown, coincideUnaMagia: +(agree.one / agree.oneKnown).toFixed(3), noteUnaMagia: agree.oneKnown, tiene: Object.fromEntries(Object.entries(keep).map(([k, x]) => [k, +(x / tested).toFixed(3)])) }));
