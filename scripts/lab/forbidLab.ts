/**
 * «Niente collegamenti mancanti = K»: una mossa che lascerebbe esattamente K collegamenti aperti (K = 2, per esempio) è vietata, a meno che
 * non ci siano altre mosse (allora tutte tornano permesse, così la partita finisce sempre). Il resto è il Classico.
 * Uso: npx tsx scripts/lab/forbidLab.ts <altezza> <K,K,...>
 */
import { isValidStart } from '../../src/domain/interlock/model';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 6);
const KS = (process.argv[3] ?? '0,2').split(',').map(Number); // 0 = nessun divieto (Classico)
const locks = (o: number[]) => o.reduce((a, v, i) => a + ((i === 0 ? v === 0 : v === o[i - 1]) ? 1 : 0), 0);
const open = (o: number[]) => N - locks(o);
function rawMoves(o: number[]): { o2: number[]; s: number }[] {
  const out: { o2: number[]; s: number }[] = [];
  let lo = 0;
  while (lo < N) {
    let hi = lo;
    while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
    if (!(lo === 0 && o[0] === 0)) {
      const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
      const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      for (let s = 1; s <= Math.min(below, above); s++) { const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s); out.push({ o2: r, s }); }
    }
    lo = hi + 1;
  }
  return out;
}
const enc = (o: number[]) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
class S {
  memo = new Map<number, number>(); edges = 0;
  K: number;
  constructor(K: number) { this.K = K; }
  legal(o: number[]) {
    const all = rawMoves(o);
    if (!this.K) return all;
    const ok = all.filter((m) => open(m.o2) !== this.K);
    return ok.length ? ok : all;
  }
  solve(o: number[]): number {
    if (o.every((x) => x === 0)) return 0;
    const k = enc(o); const h = this.memo.get(k); if (h !== undefined) return h;
    let bw = Infinity, wl = 0;
    for (const m of this.legal(o)) { this.edges++; const v = this.solve(m.o2); if (v & 1) wl = Math.max(wl, (v >> 1) + 1); else bw = Math.min(bw, (v >> 1) + 1); }
    const r = bw < Infinity ? bw * 2 + 1 : wl * 2; this.memo.set(k, r); return r;
  }
}
const starts: number[][] = [];
{ const rec = (a: number[]) => { if (a.length === N) { if (isValidStart(a)) starts.push(a); return; } for (let x = 0; x < 6; x++) rec([...a, x]); }; rec([]); }
let base: boolean[] = [];
console.log(`Altezza ${N}, ${starts.length} partenze`);
console.log('| divieto | chi inizia vince | esiti cambiati | mezzi turni | mosse per stato | mosse vincenti (quota) con 2–3 aperti / 4+ aperti |\n|---|---|---|---|---|---|');
for (const K of KS) {
  const s = new S(K);
  let w = 0, pl = 0;
  const res: boolean[] = [];
  const agg: Record<string, { good: number; moves: number }> = { lo: { good: 0, moves: 0 }, hi: { good: 0, moves: 0 } };
  for (const o of starts) {
    let win = Infinity, lose = 0;
    for (const m of s.legal(o)) if (m.s === 1) { const v = s.solve(m.o2); if (v & 1) lose = Math.max(lose, (v >> 1) + 1); else win = Math.min(win, (v >> 1) + 1); }
    const wn = win < Infinity; if (wn) w++; res.push(wn); pl += wn ? win : lose;
  }
  if (!base.length) base = res;
  const fl = res.filter((x, i) => x !== base[i]).length;
  for (const [k] of s.memo) {
    const o: number[] = []; let c = k; for (let i = 0; i < N; i++) { o.push(c % 6); c = Math.floor(c / 6); }
    if (!(s.solve(o) & 1)) continue; // solo posizioni vinte per chi muove
    const mv = s.legal(o); const good = mv.filter((m) => !(s.solve(m.o2) & 1) || m.o2.every((x) => x === 0)).length;
    const b = open(o) <= 3 ? agg.lo : agg.hi; b.good += good; b.moves += mv.length;
  }
  const T = starts.length;
  console.log(`| ${K ? `vieta ${K} aperti` : 'Classico'} | ${((100 * w) / T).toFixed(1)}% | ${((100 * fl) / T).toFixed(1)}% | ${(pl / T).toFixed(1)} | ${(s.edges / s.memo.size).toFixed(1)} | ${((100 * agg.lo.good) / Math.max(agg.lo.moves, 1)).toFixed(0)}% / ${((100 * agg.hi.good) / Math.max(agg.hi.moves, 1)).toFixed(0)}% |`);
}

// Profondità: quanto vince il giocatore perfetto contro uno che vede solo k mezzi turni avanti (il resto a caso), su un campione di partenze
if (process.env.SKILL) {
  console.log('\n| divieto | perfetto contro orizzonte k = 2 / 4 / 6 / 8 / 12 / 20 |\n|---|---|');
  let sd = 4242; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 2 ** 32; };
  const sample = starts.filter((_, i) => i % Math.max(1, Math.floor(starts.length / 300)) === 0);
  for (const K of KS) {
    const s = new S(K);
    const play = (o0: number[], kFirst: number, kSecond: number): boolean => {
      let o = o0, ply = 0;
      for (;;) {
        if (o.every((x) => x === 0)) return ply % 2 === 1; // ha finito l'ultimo che ha mosso: ply dispari = il primo
        const k = ply % 2 === 0 ? kFirst : kSecond;
        let cands = s.legal(o).filter((m) => ply > 0 || m.s === 1);
        const withV = cands.map((m) => ({ m, v: s.solve(m.o2) }));
        let pool: typeof withV;
        if (k >= 1000) {
          const wins = withV.filter((x) => !(x.v & 1));
          pool = wins.length ? wins : withV;
        } else {
          const w = withV.filter((x) => !(x.v & 1) && (x.v >> 1) + 1 <= k);
          if (w.length) pool = w;
          else { const safe = withV.filter((x) => !((x.v & 1) && (x.v >> 1) + 1 <= k)); pool = safe.length ? safe : withV; }
        }
        cands = pool.map((x) => x.m);
        o = cands[Math.floor(rnd() * cands.length)].o2;
        ply++;
      }
    };
    const out: string[] = [];
    for (const k of [2, 4, 6, 8, 12, 20]) {
      let won = 0, games = 0;
      for (const o of sample) { if (play(o, 1000, k)) won++; if (!play(o, k, 1000)) won++; games += 2; }
      out.push(`${((100 * won) / games).toFixed(0)}%`);
    }
    console.log(`| ${K ? `vieta ${K} aperti` : 'Classico'} | ${out.join(' / ')} |`);
  }
}

// Dinamica: in che fase si passa la partita (collegamenti aperti) giocando orizzonte 8 contro orizzonte 8
if (process.env.DYN) {
  console.log('\n| divieto | mezzi turni con 1 / 2 / 3 / 4+ collegamenti aperti | arrivo a ≤3 aperti (quota di partita) |\n|---|---|---|');
  let sd = 99; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 2 ** 32; };
  const sample = starts.filter((_, i) => i % Math.max(1, Math.floor(starts.length / 400)) === 0);
  for (const K of KS) {
    const s = new S(K);
    const cnt = [0, 0, 0, 0, 0];
    let total = 0, first3 = 0, games = 0;
    for (const o0 of sample) {
      let o = o0, ply = 0, reached = -1;
      while (!o.every((x) => x === 0) && ply < 400) {
        const op = open(o);
        cnt[Math.min(op, 4)]++; total++;
        if (reached < 0 && op <= 3) reached = ply;
        const withV = s.legal(o).filter((m) => ply > 0 || m.s === 1).map((m) => ({ m, v: s.solve(m.o2) }));
        const w = withV.filter((x) => !(x.v & 1) && (x.v >> 1) + 1 <= 8);
        const safe = withV.filter((x) => !((x.v & 1) && (x.v >> 1) + 1 <= 8));
        const pool = w.length ? w : safe.length ? safe : withV;
        o = pool[Math.floor(rnd() * pool.length)].m.o2;
        ply++;
      }
      if (reached >= 0) { first3 += reached / Math.max(ply, 1); games++; }
    }
    const pct = (x: number) => `${((100 * x) / total).toFixed(0)}%`;
    console.log(`| ${K ? `vieta ${K} aperti` : 'Classico'} | ${pct(cnt[1])} / ${pct(cnt[2])} / ${pct(cnt[3])} / ${pct(cnt[4])} | ${((100 * first3) / games).toFixed(0)}% |`);
  }
}

// Finale: quante posizioni con TRE collegamenti aperti sono perdenti per chi muove, e se si spiegano con una formula semplice (somma degli scatti)
if (process.env.TABLE) {
  console.log('\n| divieto | stati con 3 aperti | persi per chi muove | formule semplici che li spiegano (accordo) |\n|---|---|---|---|');
  for (const K of KS) {
    const s = new S(K);
    for (const o of starts) s.solve(o);
    const rows: { h: number[]; lose: boolean }[] = [];
    for (const [k] of s.memo) {
      const o: number[] = []; let c = k; for (let i = 0; i < N; i++) { o.push(c % 6); c = Math.floor(c / 6); }
      if (open(o) !== 3) continue;
      // scatti che mancano a ogni collegamento aperto (blocco rispetto a quello sotto)
      const h: number[] = [];
      for (let i = 0; i < N; i++) { const below = i === 0 ? 0 : o[i - 1]; const d = mod6(below - o[i]); if (d !== 0) h.push(d); }
      rows.push({ h, lose: !(s.solve(o) & 1) });
    }
    const lose = rows.filter((r) => r.lose).length;
    const formulas: Record<string, (h: number[]) => boolean> = {
      'somma pari': (h) => h.reduce((a, b) => a + b, 0) % 2 === 0,
      'xor = 0': (h) => h.reduce((a, b) => a ^ b, 0) === 0,
      'somma meno 3 pari': (h) => (h.reduce((a, b) => a + b, 0) - 3) % 2 === 0,
      'somma mod 3 = 0': (h) => h.reduce((a, b) => a + b, 0) % 3 === 0,
    };
    const fit = Object.entries(formulas).map(([nm, f]) => { const ok = rows.filter((r) => f(r.h) === r.lose).length; return `${nm}: ${((100 * ok) / rows.length).toFixed(0)}%`; });
    console.log(`| ${K ? `vieta ${K} aperti` : 'Classico'} | ${rows.length} | ${lose} (${((100 * lose) / rows.length).toFixed(0)}%) | ${fit.join(' · ')} |`);
  }
}

