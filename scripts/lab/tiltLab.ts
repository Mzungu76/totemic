/**
 * «Blocco sdraiato»: in alternativa alla rotazione si può SDRAIARE un blocco (testa in orizzontale): non partecipa agli allineamenti
 * (i vicini lo scavalcano), non ruota. Si può rialzare più tardi con la sua orientazione. Ogni blocco si sdraia una sola volta.
 * Varianti: 'classico', 'sdraia+rialza' (sdraiare e rialzare, una volta ciascuno), 'sdraia permanente' (resta sdraiato, esce dal conto).
 * Uso: npx tsx scripts/lab/tiltLab.ts <altezza> <partenze campione> [varianti|...]
 */
import { isValidStart } from '../../src/domain/interlock/model';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 5);
const K = Number(process.argv[3] ?? 200);
type V = 'max1' | 'max2' | 'max3' | 'max4' | 'trascinamento' | 'trascinamento2' | 'classico' | 'sdraia+rialza' | 'sdraia permanente' | 'sdraia solo non allineato+rialza';

type Cb = (o: number[], ph: number[], kind: number, steps: number) => void;
function gen(v: V, o: number[], ph: number[], cb: Cb) {
  const up: number[] = [];
  for (let i = 0; i < N; i++) if (ph[i] !== 1) up.push(i);
  let a = 0;
  while (a < up.length) {
    let b = a;
    while (b + 1 < up.length && o[up[b + 1]] === o[up[b]]) b++;
    const first = up[a], last = up[b];
    const anchored = a === 0 && o[first] === 0;
    if (!anchored) {
      const prev = a === 0 ? 0 : o[up[a - 1]];
      const below = mod6(prev - o[first]);
      const above = b < up.length - 1 ? mod6(o[up[b + 1]] - o[last]) : 99;
      const cap = v === 'max1' ? 1 : v === 'max2' ? 2 : v === 'max3' ? 3 : v === 'max4' ? 4 : 9;
      for (let s = 1; s <= Math.min(below, above, cap); s++) {
        const r = o.slice();
        for (let j = a; j <= b; j++) r[up[j]] = mod6(r[up[j]] + s);
        if ((v === 'trascinamento' || v === 'trascinamento2') && b < up.length - 1) {
          // il gruppo sopra viene trascinato di 1 (o di s/2 arrotondato per eccesso, variante 2) se può farlo senza superare un allineamento
          const h0 = b + 1;
          let h1 = h0;
          while (h1 + 1 < up.length && r[up[h1 + 1]] === r[up[h0]]) h1++;
          const belowH = mod6(r[last] - r[up[h0]]);
          const aboveH = h1 < up.length - 1 ? mod6(r[up[h1 + 1]] - r[up[h1]]) : 99;
          const maxH = Math.min(belowH, aboveH);
          const d = v === 'trascinamento' ? 1 : Math.ceil(s / 2);
          if (belowH > 0 && maxH >= d) for (let j = h0; j <= h1; j++) r[up[j]] = mod6(r[up[j]] + d);
        }
        cb(r, ph, 0, s);
      }
    }
    a = b + 1;
  }
  if (v === 'classico' || v.startsWith('max') || v === 'trascinamento' || v === 'trascinamento2') return;
  const unaligned = (idx: number) => {
    const k = up.indexOf(idx);
    const prev = k === 0 ? 0 : o[up[k - 1]];
    const next = k < up.length - 1 ? o[up[k + 1]] : -1;
    return o[idx] !== prev && o[idx] !== next;
  };
  for (let i = 0; i < N; i++) {
    if (ph[i] === 0 && up.includes(i) && (v !== 'sdraia solo non allineato+rialza' || unaligned(i))) { const p = ph.slice(); p[i] = 1; cb(o, p, 1, 0); }
    if (ph[i] === 1 && (v === 'sdraia+rialza' || v === 'sdraia solo non allineato+rialza')) { const p = ph.slice(); p[i] = 2; cb(o, p, 2, 0); }
  }
}
const finished = (v: V, o: number[], ph: number[]) => {
  for (let i = 0; i < N; i++) {
    if (ph[i] === 1) { if (v !== 'sdraia permanente') return false; continue; }
    if (o[i] !== 0) return false;
  }
  return true;
};
const key = (o: number[], ph: number[]) => { let c = 0, p = 0; for (let i = N - 1; i >= 0; i--) { c = c * 6 + o[i]; p = p * 3 + ph[i]; } return c * 729 + p; };

class S {
  memo = new Map<number, number>(); edges = 0;
  constructor(public v: V) {}
  solve(o: number[], ph: number[]): number {
    if (finished(this.v, o, ph)) return 0;
    const k = key(o, ph);
    const h = this.memo.get(k);
    if (h !== undefined) return h;
    let bw = Infinity, wl = 0;
    gen(this.v, o, ph, (o2, p2) => {
      this.edges++;
      const x = this.solve(o2, p2);
      if (x & 1) wl = Math.max(wl, (x >> 1) + 1); else bw = Math.min(bw, (x >> 1) + 1);
    });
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
const names = (process.argv[4] ?? 'classico|sdraia+rialza|sdraia permanente|sdraia solo non allineato+rialza').split('|') as V[];
let base: boolean[] = [];
console.log(`Altezza ${N}, ${starts.length} partenze di ${all.length}`);
console.log('| variante | chi inizia vince (1ª mossa 1 scatto) | esiti cambiati | mezzi turni | mosse alla partenza | ramificazione media | stati | mosse vincenti per turno vinto |\n|---|---|---|---|---|---|---|---|');
for (const v of names) {
  const s = new S(v);
  let w = 0, fl = 0, pl = 0, mv = 0, good = 0, tot = 0, dec = 0;
  const ph0 = new Array(N).fill(0);
  starts.forEach((o, i) => {
    let win = Infinity, lose = 0, m = 0;
    gen(v, o, ph0, (o2, p2, kind, steps) => { m++; if (kind === 0 && steps === 1) { const x = s.solve(o2, p2); if (x & 1) lose = Math.max(lose, (x >> 1) + 1); else win = Math.min(win, (x >> 1) + 1); } });
    const wn = win < Infinity;
    if (wn) w++;
    if (!base[i] && !base.length) { /* fill later */ }
    pl += wn ? win : lose; mv += m;
    (starts as any)._r ??= []; (starts as any)._r[v + i] = wn;
    // mosse buone lungo il percorso perfetto
    let cur = o, ph = ph0;
    for (let g = 0; g < 400; g++) {
      if (finished(v, cur, ph)) break;
      const c: { o: number[]; p: number[]; x: number }[] = [];
      gen(v, cur, ph, (o2, p2) => c.push({ o: o2, p: p2, x: s.solve(o2, p2) }));
      if (!c.length) break;
      const wins = c.filter((q) => !(q.x & 1));
      if (s.solve(cur, ph) & 1) { good += wins.length; tot += c.length; dec++; }
      const pick = wins.length ? wins.reduce((a, b) => ((a.x >> 1) <= (b.x >> 1) ? a : b)) : c.reduce((a, b) => ((a.x >> 1) >= (b.x >> 1) ? a : b));
      cur = pick.o; ph = pick.p;
    }
  });
  const r = (starts as any)._r;
  if (!base.length) base = starts.map((_, i) => r[v + i]);
  starts.forEach((_, i) => { if (r[v + i] !== base[i]) fl++; });
  const T = starts.length;
  console.log(`| ${v} | ${((100 * w) / T).toFixed(1)}% | ${((100 * fl) / T).toFixed(1)}% | ${(pl / T).toFixed(1)} | ${(mv / T).toFixed(1)} | ${(s.edges / s.memo.size).toFixed(1)} | ${s.memo.size} | ${(good / Math.max(dec, 1)).toFixed(2)} su ${(tot / Math.max(dec, 1)).toFixed(1)} |`);
}
