/**
 * «Sonno»: una volta per partita e per giocatore si addormenta un animale (a scelta, anche allineato): resta congelato (non ruota) e
 * non partecipa agli allineamenti (i vicini lo scavalcano). Si risveglia all'INIZIO del turno successivo di chi l'ha addormentato
 * (dorme solo durante la mossa dell'avversario: 'inizio') oppure alla FINE (dorme anche durante la mossa di chi l'ha addormentato: 'fine').
 * 'alt': addormentare sostituisce la rotazione; 'comb': si addormenta e poi si ruota nello stesso turno.
 * Uso: npx tsx scripts/lab/sleepLab.ts <altezza> <partenze> [varianti|...]
 */
import { isValidStart } from '../../src/domain/interlock/model';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 5);
const K = Number(process.argv[3] ?? 200);
interface V { name: string; r0: number; comb: boolean; sleep: boolean }
const VARS: V[] = [
  { name: 'classico', r0: 0, comb: false, sleep: false },
  { name: 'alt / risveglio a inizio turno', r0: 1, comb: false, sleep: true },
  { name: 'alt / risveglio a fine turno', r0: 2, comb: false, sleep: true },
  { name: 'comb / risveglio a inizio turno', r0: 1, comb: true, sleep: true },
  { name: 'comb / risveglio a fine turno', r0: 2, comb: true, sleep: true },
];
interface St { o: number[]; sl: number; r: number; uM: number; uO: number; sm: number }
const NOREPEAT = !!process.env.NOREPEAT; // NOREPEAT=1: ogni animale si addormenta una sola volta per partita (da chiunque)

const MURO = process.env.WALL === 'muro'; // WALL=muro: chi dorme è come se non esistesse e sopra di lui non c'è nulla a cui allinearsi (nemmeno il Fuoco); tetto di 5 scatti
const SHARED = !!process.env.SHARED; // SHARED=1: un solo sonno per partita (condiviso), invece di uno a testa
const WALL = !!process.env.WALL && !MURO; // WALL=1: regola dell'app (chi dorme resta fermo con il suo gruppo incollato e non si allinea: i vicini si fermano un passo prima)
function rotations(o: number[], sl: number, cb: (o2: number[], s: number) => void) {
  if (MURO) {
    const lower: number[] = [];
    const upper: number[] = [];
    for (let i = 0; i < N; i++) if (i !== sl) (sl >= 0 && i > sl ? upper : lower).push(i);
    for (const up of [lower, upper]) {
      if (!up.length) continue;
      const fromBase = up[0] === 0;
      let a = 0;
      while (a < up.length) {
        let b = a;
        while (b + 1 < up.length && o[up[b + 1]] === o[up[b]]) b++;
        const first = up[a], last = up[b];
        if (!(fromBase && a === 0 && o[first] === 0)) {
          const below = a === 0 && !fromBase ? 99 : mod6((a === 0 ? 0 : o[up[a - 1]]) - o[first]);
          const above = b < up.length - 1 ? mod6(o[up[b + 1]] - o[last]) : 99;
          for (let s = 1; s <= Math.min(below, above, 5); s++) { const r = o.slice(); for (let j = a; j <= b; j++) r[up[j]] = mod6(r[up[j]] + s); cb(r, s); }
        }
        a = b + 1;
      }
    }
    return;
  }
  if (!WALL) {
    const up: number[] = [];
    for (let i = 0; i < N; i++) if (i !== sl) up.push(i);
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
    return;
  }
  const runs: { lo: number; hi: number; frozen: boolean }[] = [];
  for (let lo = 0; lo < N; ) {
    let hi = lo;
    while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
    runs.push({ lo, hi, frozen: sl >= lo && sl <= hi });
    lo = hi + 1;
  }
  runs.forEach((r, k) => {
    if (r.frozen || (r.lo === 0 && o[0] === 0)) return;
    const below = mod6((r.lo === 0 ? 0 : o[r.lo - 1]) - o[r.lo]) - (k > 0 && runs[k - 1].frozen ? 1 : 0);
    const above = (r.hi < N - 1 ? mod6(o[r.hi + 1] - o[r.hi]) : 99) - (k < runs.length - 1 && runs[k + 1].frozen ? 1 : 0);
    for (let s = 1; s <= Math.min(below, above, 5); s++) { const x = o.slice(); for (let j = r.lo; j <= r.hi; j++) x[j] = mod6(x[j] + s); cb(x, s); }
  });
}
/** Successori dopo UNA mossa del giocatore di turno; ruolo di chi muove e chi no scambiati. */
function succ(v: V, st: St, cb: (n: St, kind: number, steps: number) => void) {
  const advance = (o2: number[], sl: number, r: number, uM: number): St => {
    // dopo la mossa: scende il timer del sonno (se già dormiva prima di questa mossa)
    return { o: o2, sl, r, uM: SHARED && uM ? 1 : st.uO, uO: uM, sm: st.sm };
  };
  const wasSleeping = st.sl >= 0;
  const tick = (sl: number, r: number): [number, number] => (r - 1 <= 0 ? [-1, 0] : [sl, r - 1]);
  if (!v.comb || !v.sleep) {
    rotations(st.o, st.sl, (o2, s) => { const [sl, r] = wasSleeping ? tick(st.sl, st.r) : [-1, 0]; cb(advance(o2, sl, r, st.uM), 0, s); });
  }
  if (v.sleep && !st.uM && !wasSleeping) {
    for (let i = 0; i < N; i++) {
      if (NOREPEAT && st.sm & (1 << i)) continue; // già addormentato in questa partita
      const mk = (n: St): St => (NOREPEAT ? { ...n, sm: st.sm | (1 << i) } : n);
      if (!v.comb) cb(mk(advance(st.o, i, v.r0, 1)), 1, 0);
      else rotations(st.o, i, (o2, s) => cb(mk(advance(o2, i, v.r0 - 0, 1)), 1, s));
    }
  }
  if (v.comb && v.sleep) {
    // rotazione semplice senza addormentare
    rotations(st.o, st.sl, (o2, s) => { const [sl, r] = wasSleeping ? tick(st.sl, st.r) : [-1, 0]; cb(advance(o2, sl, r, st.uM), 0, s); });
  }
}
const key = (st: St) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + st.o[i]; return (((c * 7 + st.sl + 1) * 3 + st.r) * 4 + st.uM * 2 + st.uO) * 64 + st.sm; };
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
const only = process.argv[4]?.split('|');
console.log(`Altezza ${N}, ${starts.length} partenze di ${all.length}`);
console.log('| variante | chi inizia vince (1ª mossa 1 scatto) | esiti cambiati | mezzi turni | mosse alla partenza | ramificazione media | stati | mosse vincenti per turno vinto |\n|---|---|---|---|---|---|---|---|');
let base: boolean[] = [];
for (const v of VARS) {
  if (only && !only.includes(v.name)) continue;
  const s = new S(v);
  let w = 0, pl = 0, mv = 0, good = 0, tot = 0, dec = 0;
  const res: boolean[] = [];
  for (const o of starts) {
    const st0: St = { o, sl: -1, r: 0, uM: 0, uO: 0, sm: 0 };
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
