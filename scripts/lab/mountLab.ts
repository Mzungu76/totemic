/**
 * «Totem smontato»: si parte senza blocchi; a ogni turno si può, in alternativa, ruotare un gruppo (regole classiche) oppure MONTARE
 * un pezzo con la rotazione che si vuole, purché non risulti già allineato (col blocco sotto, o col Fuoco se è il primo; nella
 * variante «ovunque» anche col blocco sopra). Vince chi allinea l'ultimo legame con tutti i pezzi montati.
 * Uso: npx tsx scripts/lab/mountLab.ts [altezza] [top|ovunque|ovunqueLibero]
 */
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 6);
type Mode = 'top' | 'ovunque' | 'ovunqueLibero';
const modes = (process.argv[3] ?? 'top|ovunque|ovunqueLibero').split('|') as Mode[];

function moves(o: number[], mode: Mode, cb: (o2: number[], kind: 'rot' | 'mount') => void) {
  const m = o.length;
  let lo = 0;
  while (lo < m) {
    let hi = lo;
    while (hi + 1 < m && o[hi + 1] === o[hi]) hi++;
    if (!(lo === 0 && o[0] === 0)) {
      const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
      const above = hi < m - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      for (let s = 1; s <= Math.min(below, above); s++) {
        const r = o.slice();
        for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s);
        cb(r, 'rot');
      }
    }
    lo = hi + 1;
  }
  if (m < N) {
    const qs = mode === 'top' ? [m] : Array.from({ length: m + 1 }, (_, i) => i);
    for (const q of qs) {
      const bel = q === 0 ? 0 : o[q - 1];
      const abv = q < m ? o[q] : -1;
      if (mode === 'ovunqueLibero' && q > 0 && q < m && o[q - 1] === o[q]) continue; // non separare un legame incollato
      for (let x = 0; x < 6; x++) {
        if (x === bel || x === abv) continue;
        const r = o.slice(0, q).concat([x], o.slice(q));
        cb(r, 'mount');
      }
    }
  }
}
const key = (o: number[]) => { let c = 0; for (let i = o.length - 1; i >= 0; i--) c = c * 6 + o[i]; return o.length * 100000 + c; };

for (const mode of modes) {
  const memo = new Map<number, number>();
  let edges = 0;
  const solve = (o: number[]): number => {
    if (o.length === N && o.every((x) => x === 0)) return 0;
    const k = key(o);
    const h = memo.get(k);
    if (h !== undefined) return h;
    let bw = Infinity, wl = 0;
    moves(o, mode, (o2) => {
      edges++;
      const v = solve(o2);
      if (v & 1) wl = Math.max(wl, (v >> 1) + 1); else bw = Math.min(bw, (v >> 1) + 1);
    });
    const r = bw < Infinity ? bw * 2 + 1 : wl * 2;
    memo.set(k, r);
    return r;
  };
  const v0 = solve([]);
  let start = 0;
  const winners: number[] = [];
  moves([], mode, (o2) => { start++; winners.push(solve(o2) & 1 ? 0 : 1); });
  // percorso perfetto: mosse vincenti per turno vinto
  let good = 0, tot = 0, dec = 0;
  const walk = (o: number[]) => {
    let cur = o;
    for (let guard = 0; guard < 200; guard++) {
      const v = solve(cur);
      if (cur.length === N && cur.every((x) => x === 0)) break;
      const cands: { o2: number[]; v2: number }[] = [];
      moves(cur, mode, (o2) => cands.push({ o2, v2: solve(o2) }));
      const wins = cands.filter((c) => !(c.v2 & 1));
      if (v & 1) { good += wins.length; tot += cands.length; dec++; }
      const pick = wins.length ? wins.reduce((a, b) => ((a.v2 >> 1) <= (b.v2 >> 1) ? a : b)) : cands.reduce((a, b) => ((a.v2 >> 1) >= (b.v2 >> 1) ? a : b));
      cur = pick.o2;
    }
  };
  walk([]);
  const nStates = memo.size;
  console.log(`| ${mode} (altezza ${N}) | chi inizia ${v0 & 1 ? 'VINCE' : 'PERDE'} | mezzi turni ${(v0 >> 1)} | mosse alla partenza ${start} (vincenti ${winners.reduce((a, b) => a + b, 0)}) | ramificazione media ${(edges / nStates).toFixed(1)} | stati ${nStates} | mosse vincenti per turno vinto (lungo il percorso perfetto) ${(good / Math.max(dec, 1)).toFixed(2)} su ${(tot / Math.max(dec, 1)).toFixed(1)} |`);
}

// Partenze con j pezzi già montati (nessun allineamento): chi inizia vince quante volte?
{
  const mode: Mode = 'top';
  const memo = new Map<number, number>();
  const solve = (o: number[]): number => {
    if (o.length === N && o.every((x) => x === 0)) return 0;
    const k = key(o);
    const h = memo.get(k);
    if (h !== undefined) return h;
    let bw = Infinity, wl = 0;
    moves(o, mode, (o2) => { const v = solve(o2); if (v & 1) wl = Math.max(wl, (v >> 1) + 1); else bw = Math.min(bw, (v >> 1) + 1); });
    const r = bw < Infinity ? bw * 2 + 1 : wl * 2;
    memo.set(k, r);
    return r;
  };
  console.log('\n| pezzi già montati | partenze | chi inizia vince | mezzi turni medi |\n|---|---|---|---|');
  for (let j = 0; j < N; j++) {
    const tuples: number[][] = [];
    const rec = (a: number[]) => {
      if (a.length === j) { tuples.push(a); return; }
      for (let x = 0; x < 6; x++) if (x !== (a.length ? a[a.length - 1] : 0)) rec([...a, x]);
    };
    rec([]);
    let w = 0, pl = 0;
    for (const t of tuples) { const v = solve(t); if (v & 1) w++; pl += v >> 1; }
    console.log(`| ${j} | ${tuples.length} | ${((100 * w) / tuples.length).toFixed(1)}% | ${(pl / tuples.length).toFixed(1)} |`);
  }
}
