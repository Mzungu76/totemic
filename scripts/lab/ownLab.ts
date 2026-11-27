/**
 * «Blocchi propri» (gioco asimmetrico): ogni blocco appartiene a un giocatore; si può ruotare solo un gruppo che contiene
 * (regola 'contiene') o la cui base è (regola 'base') un blocco proprio. Resto: regole classiche. Chi non ha mosse perde.
 * Uso: npx tsx scripts/lab/ownLab.ts <altezza> <partenze> [schema|...]   schema: alterni=010101, meta=000111, esterni=011110, ...
 */
import { isValidStart } from '../../src/domain/interlock/model';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 6);
const K = Number(process.argv[3] ?? 200);
const PATTERNS: Record<string, string> = { alterni: '010101', meta: '000111', esterni: '011110', cima: '001011', coppie: '001100' };
type Rule = 'contiene' | 'base';

function gen(o: number[], owner: number[], pl: number, rule: Rule | null, cb: (o2: number[]) => void) {
  let lo = 0;
  while (lo < N) {
    let hi = lo;
    while (hi + 1 < N && o[hi + 1] === o[hi]) hi++;
    const anchored = lo === 0 && o[0] === 0;
    let ok = true;
    if (rule === 'contiene') { ok = false; for (let j = lo; j <= hi; j++) if (owner[j] === pl) ok = true; }
    if (rule === 'base') ok = owner[lo] === pl;
    if (!anchored && ok) {
      const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
      const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      for (let s = 1; s <= Math.min(below, above); s++) { const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s); cb(r); }
    }
    lo = hi + 1;
  }
}
const key = (o: number[], pl: number) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c * 2 + pl; };
class S {
  memo = new Map<number, number>(); edges = 0;
    owner: number[];
  rule: Rule | null;
  constructor(owner: number[], rule: Rule | null) { this.owner = owner; this.rule = rule; }
  solve(o: number[], pl: number): number {
    if (o.every((x) => x === 0)) return 0;
    const k = key(o, pl);
    const h = this.memo.get(k);
    if (h !== undefined) return h;
    let bw = Infinity, wl = 0;
    gen(o, this.owner, pl, this.rule, (o2) => { this.edges++; const x = this.solve(o2, 1 - pl); if (x & 1) wl = Math.max(wl, (x >> 1) + 1); else bw = Math.min(bw, (x >> 1) + 1); });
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
const cfgs: [string, Rule | null, string][] = [['classico', null, '000000']];
for (const rule of ['contiene', 'base'] as Rule[]) for (const [nm, p] of Object.entries(PATTERNS)) cfgs.push([`${rule} / ${nm}`, rule, p]);
const only = process.argv[4]?.split('|');
console.log(`Altezza ${N}, ${starts.length} partenze di ${all.length} (il giocatore 0 muove per primo, 1ª mossa a 1 scatto)`);
console.log('| regola / schema | chi inizia vince | esiti cambiati | mezzi turni | ramificazione media | stati | mosse vincenti per turno vinto |\n|---|---|---|---|---|---|---|');
let base: boolean[] = [];
for (const [nm, rule, pat] of cfgs) {
  if (only && !only.includes(nm)) continue;
  const owner = pat.slice(0, N).split('').map(Number);
  const s = new S(owner, rule);
  let w = 0, pl = 0, good = 0, tot = 0, dec = 0;
  const res: boolean[] = [];
  for (const o of starts) {
    let win = Infinity, lose = 0;
    // prima mossa: 1 scatto
    gen(o, owner, 0, rule, (o2) => { if (o2.reduce((a, x, i) => a + mod6(x - o[i]), 0) === 0) return; });
    const firsts: number[][] = [];
    gen(o, owner, 0, rule, (o2) => { const g = o2.filter((x, i) => x !== o[i]); if (g.length && o2.some((x, i) => mod6(x - o[i]) === 1 && x !== o[i])) { const steps = new Set(o2.map((x, i) => mod6(x - o[i])).filter((d) => d)); if (steps.size === 1 && steps.has(1)) firsts.push(o2); } });
    for (const o2 of firsts) { const x = s.solve(o2, 1); if (x & 1) lose = Math.max(lose, (x >> 1) + 1); else win = Math.min(win, (x >> 1) + 1); }
    const wn = win < Infinity; if (wn) w++;
    if (!firsts.length) { /* nessuna mossa: perde */ }
    res.push(wn); pl += wn ? win : lose;
    // mosse buone lungo il percorso perfetto
    let cur = o, p = 0;
    for (let g = 0; g < 300 && !cur.every((x) => x === 0); g++) {
      const c: { o: number[]; x: number }[] = [];
      gen(cur, owner, p, rule, (o2) => c.push({ o: o2, x: s.solve(o2, 1 - p) }));
      if (!c.length) break;
      const wins = c.filter((q) => !(q.x & 1));
      if (s.solve(cur, p) & 1) { good += wins.length; tot += c.length; dec++; }
      const pick = wins.length ? wins.reduce((a, b) => ((a.x >> 1) <= (b.x >> 1) ? a : b)) : c.reduce((a, b) => ((a.x >> 1) >= (b.x >> 1) ? a : b));
      cur = pick.o; p = 1 - p;
    }
  }
  if (!base.length) base = res;
  const fl = res.filter((x, i) => x !== base[i]).length;
  const T = starts.length;
  console.log(`| ${nm} | ${((100 * w) / T).toFixed(1)}% | ${((100 * fl) / T).toFixed(1)}% | ${(pl / T).toFixed(1)} | ${(s.edges / s.memo.size).toFixed(1)} | ${s.memo.size} | ${(good / Math.max(dec, 1)).toFixed(2)} su ${(tot / Math.max(dec, 1)).toFixed(1)} |`);
}
