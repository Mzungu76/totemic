/**
 * Sonno con PIÙ animali addormentati contemporaneamente: ogni giocatore può addormentare un animale (una volta per partita);
 * si può attivare anche mentre l'animale dell'altro dorme (massimo 2 addormentati insieme). Addormentare sostituisce la rotazione.
 * 'inizio': dorme solo durante la mossa dell'avversario; 'fine': dorme anche durante la propria mossa successiva.
 * Uso: npx tsx scripts/lab/sleep2Lab.ts <altezza> <partenze> [varianti|...]
 */
import { isValidStart } from '../../src/domain/interlock/model';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 5);
const K = Number(process.argv[3] ?? 150);
interface V { name: string; r0: number; multi: boolean }
const VARS: V[] = [
  { name: 'classico', r0: 0, multi: false },
  { name: 'un solo sonno alla volta / inizio', r0: 1, multi: false },
  { name: 'due sonni insieme / inizio', r0: 1, multi: true },
  { name: 'un solo sonno alla volta / fine', r0: 2, multi: false },
  { name: 'due sonni insieme / fine', r0: 2, multi: true },
];
type Sl = [number, number]; // [indice, turni residui]
interface St { o: number[]; sl: Sl[]; uM: number; uO: number }

function rotations(o: number[], asleep: Set<number>, cb: (o2: number[], s: number) => void) {
  const up: number[] = [];
  for (let i = 0; i < N; i++) if (!asleep.has(i)) up.push(i);
  let a = 0;
  while (a < up.length) {
    let b = a;
    while (b + 1 < up.length && o[up[b + 1]] === o[up[b]]) b++;
    const first = up[a], last = up[b];
    if (!(a === 0 && o[first] === 0)) {
      const prev = a === 0 ? 0 : o[up[a - 1]];
      const below = mod6(prev - o[first]);
      const above = b < up.length - 1 ? mod6(o[up[b + 1]] - o[last]) : 99;
      for (let s = 1; s <= Math.min(below, above); s++) { const r = o.slice(); for (let j = a; j <= b; j++) r[up[j]] = mod6(r[up[j]] + s); cb(r, s); }
    }
    a = b + 1;
  }
}
const tick = (sl: Sl[]): Sl[] => sl.map(([i, r]) => [i, r - 1] as Sl).filter(([, r]) => r > 0);
const canon = (sl: Sl[]): Sl[] => sl.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
function succ(v: V, st: St, cb: (n: St, kind: number, steps: number) => void) {
  const asleep = new Set(st.sl.map((x) => x[0]));
  const after = tick(st.sl);
  rotations(st.o, asleep, (o2, s) => cb({ o: o2, sl: canon(after), uM: st.uO, uO: st.uM }, 0, s));
  if (v.r0 > 0 && !st.uM && (v.multi ? st.sl.length < 2 : st.sl.length === 0)) {
    for (let i = 0; i < N; i++) { if (asleep.has(i)) continue; cb({ o: st.o, sl: canon([...after, [i, v.r0] as Sl]), uM: st.uO, uO: 1 }, 1, 0); }
  }
}
const key = (st: St) => {
  let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + st.o[i];
  let k = c;
  for (let j = 0; j < 2; j++) { const [i, r] = st.sl[j] ?? [-1, 0]; k = (k * 7 + i + 1) * 3 + r; }
  return k * 4 + st.uM * 2 + st.uO;
};
class S {
  memo = new Map<number, number>(); edges = 0;
    v: V;
  constructor(v: V) { this.v = v; }
  solve(st: St): number {
    if (st.o.every((x) => x === 0)) return 0;
    const k = key(st);
    const h = this.memo.get(k);
    if (h !== undefined) return h;
    let bw = Infinity, wl = 0;
    succ(this.v, st, (n) => { this.edges++; const x = this.solve(n); if (x & 1) wl = Math.max(wl, (x >> 1) + 1); else bw = Math.min(bw, (x >> 1) + 1); });
    const r = bw < Infinity ? bw * 2 + 1 : wl * 2;
    this.memo.set(k, r);
    return r;
  }
}
const all: number[][] = [];
{ const rec = (a: number[]) => { if (a.length === N) { if (isValidStart(a)) all.push(a); return; } for (let x = 0; x < 6; x++) rec([...a, x]); }; rec([]); }
let sd = 12345; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 2 ** 32; };
const idx = all.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
const starts = idx.slice(0, Math.min(K, all.length)).map((i) => all[i]);
console.log(`Altezza ${N}, ${starts.length} partenze di ${all.length}`);
console.log('| variante | chi inizia vince | esiti cambiati | mezzi turni | mosse alla partenza | ramificazione | stati | mosse vincenti per turno vinto |\n|---|---|---|---|---|---|---|---|');
let base: boolean[] = [];
for (const v of VARS) {
  const s = new S(v);
  let w = 0, pl = 0, mv = 0, good = 0, tot = 0, dec = 0;
  const res: boolean[] = [];
  for (const o of starts) {
    const st0: St = { o, sl: [], uM: 0, uO: 0 };
    let win = Infinity, lose = 0, m = 0;
    succ(v, st0, (n, kind, steps) => { m++; if (kind === 0 && steps === 1) { const x = s.solve(n); if (x & 1) lose = Math.max(lose, (x >> 1) + 1); else win = Math.min(win, (x >> 1) + 1); } });
    const wn = win < Infinity; if (wn) w++; res.push(wn); pl += wn ? win : lose; mv += m;
    let cur = st0;
    for (let g = 0; g < 400 && !cur.o.every((x) => x === 0); g++) {
      const c: { n: St; x: number }[] = [];
      succ(v, cur, (n) => c.push({ n, x: s.solve(n) }));
      if (!c.length) break;
      const wins = c.filter((q) => !(q.x & 1));
      if (s.solve(cur) & 1) { good += wins.length; tot += c.length; dec++; }
      const pick = wins.length ? wins.reduce((a, b) => ((a.x >> 1) <= (b.x >> 1) ? a : b)) : c.reduce((a, b) => ((a.x >> 1) >= (b.x >> 1) ? a : b));
      cur = pick.n;
    }
  }
  if (!base.length) base = res;
  const fl = res.filter((x, i) => x !== base[i]).length;
  const T = starts.length;
  console.log(`| ${v.name} | ${((100 * w) / T).toFixed(1)}% | ${((100 * fl) / T).toFixed(1)}% | ${(pl / T).toFixed(1)} | ${(mv / T).toFixed(1)} | ${(s.edges / s.memo.size).toFixed(1)} | ${s.memo.size} | ${(good / Math.max(dec, 1)).toFixed(2)} su ${(tot / Math.max(dec, 1)).toFixed(1)} |`);
}
