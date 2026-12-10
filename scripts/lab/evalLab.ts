/**
 * Un giudizio delle posizioni imparato dal gioco perfetto (08/12/2026). Tavola esatta del Volo a 4 teste con 3 Magie; per ogni posizione
 * dopo l'apertura si calcolano caratteristiche che non dipendono dal numero di teste e si allena una regressione logistica che stima se chi
 * muove vince. Poi si misura quante volte, in una posizione vinta, la mossa scelta col giudizio imparato tiene la vittoria (contro il
 * giudizio di oggi). Uso: npx tsx scripts/lab/evalLab.ts
 */
import { isAligned, isOver, labApply, labMoves, labStart, movableGroups, wallsOf, type LabMove, type LabState } from '../../src/lab/engine';
import { codeOf, indexOf, moveValue, solve } from '../../src/lab/solver';
import { mulberry } from '../../src/lab/stats';
import { judge, VOLO_RULES } from '../../src/domain/interlock/voloBot';

const N = Number(process.argv[2] ?? 4);
const r = VOLO_RULES;
const isMagic = (m: LabMove) => m.k === 'sleep' || m.k === 'rage';

/** Caratteristiche della posizione per chi muove. */
export function features(s: LabState): number[] {
  const n = s.o.length;
  const ms = labMoves(r, s);
  let wins = 0, safe = 0, flights = 0, magic = 0;
  for (const m of ms) {
    const t = labApply(r, s, m);
    if (t.winner === s.cur) { wins++; continue; }
    if (m.k === 'shift') flights++;
    if (isMagic(m)) magic++;
    // risposta dell'avversario che vince subito?
    if (t.winner === -1 && t.cur !== s.cur && labMoves(r, t).some((x) => labApply(r, t, x).winner === t.cur)) continue;
    safe++;
  }
  const nonZero = s.o.filter((v) => v !== 0).length;
  let links = s.o[0] === 0 ? 1 : 0;
  for (let i = 1; i < n; i++) if (s.o[i] === s.o[i - 1]) links++;
  const groups = movableGroups(s.o, wallsOf(s)).length;
  const dist = s.o.reduce((a, v) => a + ((6 - v) % 6), 0);
  const me = s.cur, op = me === 0 ? 1 : 0;
  const tm = s.tok?.[me] ?? 0, to = s.tok?.[op] ?? 0;
  const aligned = s.o.filter((_, i) => isAligned(s.o, i)).length;
  const hit = bits(s.fx ?? 0);
  return [
    1,
    wins > 0 ? 1 : 0,
    safe / Math.max(1, ms.length),
    safe === 0 ? 1 : 0,
    safe === 1 ? 1 : 0,
    Math.min(safe, 12) / 12,
    ms.length / 20,
    nonZero / n,
    links / n,
    groups / n,
    aligned / n,
    dist / (5 * n),
    nonZero % 2,
    dist % 2,
    groups % 2,
    tm / 3,
    to / 3,
    (tm - to) / 3,
    (s.sleeper ?? -1) >= 0 ? 1 : 0,
    (s.aa ?? 0) ? 1 : 0,
    flights / 4,
    magic / 8,
    hit / n,
    s.o[0] === 0 ? 1 : 0,
  ];
}
const bits = (x: number) => { let c = 0; for (; x; x &= x - 1) c++; return c; };
const sigm = (z: number) => 1 / (1 + Math.exp(-z));
const dot = (w: number[], x: number[]) => x.reduce((a, v, i) => a + v * w[i], 0);

const t0 = Date.now();
const start = labStart(r, N, 0);
const sol = solve(r, N, start, undefined, 20_000_000, 400_000_000)!;
const val = (s: LabState) => sol.value[indexOf(sol, codeOf(s, sol.lay))];
console.error('risolto', ((Date.now() - t0) / 1000).toFixed(0), 's');

// posizioni: tutte quelle raggiungibili dopo l'apertura (campione)
const rand = mulberry(99);
const seen = new Set<number>([codeOf(start, sol.lay)]);
const stack: LabState[] = [start];
const data: { x: number[]; y: number }[] = [];
while (stack.length) {
  const s = stack.pop()!;
  if (!s.opening && rand() < 0.08) {
    const v = val(s);
    if (v !== 0) data.push({ x: features(s), y: v === 1 ? 1 : 0 });
  }
  for (const m of labMoves(r, s)) {
    const t = labApply(r, s, m);
    if (isOver(t) || t.blocked) continue;
    const c = codeOf(t, sol.lay);
    if (!seen.has(c)) { seen.add(c); stack.push(t); }
  }
}
console.error('posizioni', data.length, ((Date.now() - t0) / 1000).toFixed(0), 's');
// allenamento: 80% / 20%
for (let i = data.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [data[i], data[j]] = [data[j], data[i]]; }
const cut = Math.floor(data.length * 0.8);
const train = data.slice(0, cut), test = data.slice(cut);
const F = data[0].x.length;
const w = new Array(F).fill(0);
for (let ep = 0; ep < 30; ep++) {
  const lr = 0.5 / (1 + ep);
  for (const d of train) {
    const g = sigm(dot(w, d.x)) - d.y;
    for (let k = 0; k < F; k++) w[k] -= lr * g * d.x[k];
  }
}
const acc = (ds: typeof data) => ds.filter((d) => (sigm(dot(w, d.x)) > 0.5 ? 1 : 0) === d.y).length / ds.length;
const base = test.filter((d) => d.y === 1).length / test.length;
console.log(JSON.stringify({ n: N, posizioni: data.length, vintePerChiMuove: +base.toFixed(3), accuratezzaTrain: +acc(train).toFixed(3), accuratezzaTest: +acc(test).toFixed(3), pesi: w.map((v) => +v.toFixed(2)) }));

// scelta della mossa in posizioni vinte: giudizio di oggi contro giudizio imparato (minimizza la probabilità di vittoria dell'avversario)
const learned = (s: LabState) => (m: LabMove) => {
  const t = labApply(r, s, m);
  if (t.winner !== -1) return t.winner === s.cur ? 1e9 : -1e9;
  const p = sigm(dot(w, features(t)));
  return t.cur === s.cur ? p : 1 - p;
};
let tested = 0, keepJudge = 0, keepLearned = 0;
for (let g = 0; tested < 400 && g < 20_000; g++) {
  let s = labStart(r, N, (g % 2) as 0 | 1, 7000 + g);
  while (!isOver(s) && tested < 400) {
    const ms = labMoves(r, s);
    if (!s.opening && val(s) === 1 && rand() < 0.3) {
      tested++;
      for (const [sc, add] of [[judge(s), () => keepJudge++], [learned(s), () => keepLearned++]] as const) {
        const scores = ms.map(sc);
        const hi = Math.max(...scores);
        const best = ms.filter((_, i) => scores[i] === hi);
        const m = best[Math.floor(rand() * best.length)];
        if (moveValue(sol, s, labApply(r, s, m)).value === 1) add();
      }
    }
    s = labApply(r, s, ms[Math.floor(rand() * ms.length)]);
  }
}
console.log(JSON.stringify({ posizioniVinte: tested, tieneConGiudizioDiOggi: +(keepJudge / tested).toFixed(3), tieneConGiudizioImparato: +(keepLearned / tested).toFixed(3) }));
