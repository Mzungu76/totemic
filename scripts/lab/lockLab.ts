/**
 * «Blocco a scelta»: dopo una rotazione, se una testa si allinea con una vicina, chi ha mosso decide a fine turno se bloccare il legame.
 * Un allineamento non bloccato resta «libero» (il gruppo può ruotare via). Il blocco si decide solo subito dopo la propria mossa.
 * Vince chi blocca l'ultimo legame (tutto bloccato). Le mosse non sono tutte irreversibili: solutore retrogrado con pareggi.
 *
 * Uso: npx tsx scripts/lab/lockLab.ts <altezza> [classico|scelta|...]
 */
import { isValidStart } from '../../src/domain/interlock/model';

const mod6 = (x: number) => ((x % 6) + 6) % 6;
type Variant = 'classico' | 'scelta' | 'fermo' | 'rinvio'; // sceltaSolo1: il blocco facoltativo vale solo per il legame sopra (testa che sale)

function decode(code: number, n: number): { o: number[]; mask: number } {
  const mask = code % 64;
  let c = Math.floor(code / 64);
  const o: number[] = [];
  for (let i = 0; i < n; i++) { o.push(c % 6); c = Math.floor(c / 6); }
  return { o, mask };
}
function encode(o: number[], mask: number): number {
  let c = 0;
  for (let i = o.length - 1; i >= 0; i--) c = c * 6 + o[i];
  return c * 64 + mask;
}
function maskOf(o: number[]): number {
  let m = o[0] === 0 ? 1 : 0;
  for (let i = 1; i < o.length; i++) if (o[i] === o[i - 1]) m |= 1 << i;
  return m;
}

/** Successori (codici) di uno stato; `onlyOne`: prima mossa a un solo scatto. */
function successors(code: number, n: number, v: Variant, onlyOne: boolean): number[] {
  const { o, mask } = decode(code, n);
  const out: number[] = [];
  let lo = 0;
  while (lo < n) {
    let hi = lo;
    while (hi + 1 < n && mask & (1 << (hi + 1))) hi++;
    const anchored = lo === 0 && (mask & 1) !== 0;
    if (!anchored) {
      let dB = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
      if (dB === 0 && (v !== 'fermo' && v !== 'rinvio')) dB = 6;
      let dA = hi < n - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      if (dA === 0 && (v !== 'fermo' && v !== 'rinvio')) dA = 6;
      const lim = Math.min(dB, dA, 5);
      for (let s = 1; s <= (onlyOne ? 1 : lim); s++) {
        if (s > lim) break;
        const o2 = [...o];
        for (let j = lo; j <= hi; j++) o2[j] = mod6(o2[j] + s);
        const hits: number[] = [];
        if (s === dB && dB < 6) hits.push(1 << lo);
        if (s === dA && dA < 6) hits.push(1 << (hi + 1));
        if (v === 'classico') {
          let m2 = mask;
          for (const h of hits) m2 |= h;
          out.push(encode(o2, m2));
        } else {
          for (let sub = 0; sub < 1 << hits.length; sub++) {
            let m2 = mask;
            hits.forEach((h, k) => { if (sub & (1 << k)) m2 |= h; });
            out.push(encode(o2, m2));
          }
        }
      }
    }
    lo = hi + 1;
  }
  // «rinvio»: un legame allineato e non bloccato può essere bloccato in seguito da chiunque, come mossa (costa il turno)
  if (v === 'rinvio' && !onlyOne) {
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) continue;
      const eq = i === 0 ? o[0] === 0 : o[i] === o[i - 1];
      if (eq) out.push(encode(o, mask | (1 << i)));
    }
  }
  return out;
}

function run(n: number, v: Variant) {
  const full = (1 << n) - 1;
  const starts: number[][] = [];
  const rec = (a: number[]) => {
    if (a.length === n) { if (isValidStart(a)) starts.push(a); return; }
    for (let x = 0; x < 6; x++) rec([...a, x]);
  };
  rec([]);
  const ids = new Map<number, number>();
  const codes: number[] = [];
  const succ: number[][] = [];
  const add = (c: number) => {
    let id = ids.get(c);
    if (id === undefined) { id = codes.length; ids.set(c, id); codes.push(c); succ.push([]); }
    return id;
  };
  const roots: number[][] = [];
  for (const o of starts) {
    const sc = successors(encode(o, maskOf(o)), n, v, true);
    roots.push(sc.map(add));
  }
  for (let i = 0; i < codes.length; i++) {
    const { mask } = decode(codes[i], n);
    if (mask === full) { succ[i] = []; continue; }
    succ[i] = successors(codes[i], n, v, false).map(add);
  }
  const N = codes.length;
  // 0 = ignoto/pareggio, 1 = vince chi muove, 2 = perde chi muove
  const val = new Uint8Array(N);
  const depth = new Int32Array(N);
  const cnt = new Int32Array(N);
  const rev: number[][] = Array.from({ length: N }, () => []);
  const queue: number[] = [];
  for (let i = 0; i < N; i++) {
    if (succ[i].length === 0) { val[i] = 2; queue.push(i); continue; }
    cnt[i] = succ[i].length;
    for (const j of succ[i]) rev[j].push(i);
  }
  for (let q = 0; q < queue.length; q++) {
    const j = queue[q];
    for (const i of rev[j]) {
      if (val[i]) continue;
      if (val[j] === 2) { val[i] = 1; depth[i] = depth[j] + 1; queue.push(i); }
      else if (--cnt[i] === 0) { val[i] = 2; depth[i] = depth[j] + 1; queue.push(i); }
    }
  }
  return { starts, roots, val, depth, succ, N };
}

const n = Number(process.argv[2] ?? 5);
const names = (process.argv[3] ?? 'classico|scelta').split('|') as Variant[];
const res = names.map((nm) => ({ nm, r: run(n, nm) }));
const out = (r: ReturnType<typeof run>) =>
  r.starts.map((_, k) => {
    // chi inizia: vince se almeno una prima mossa porta in uno stato perso per l'avversario
    let best: 0 | 1 | 2;
    let plies: number;
    let win = Infinity, lose = 0, draw = false;
    for (const j of r.roots[k]) {
      if (r.val[j] === 2) win = Math.min(win, r.depth[j] + 1);
      else if (r.val[j] === 1) lose = Math.max(lose, r.depth[j] + 1);
      else draw = true;
    }
    if (win < Infinity) { best = 1; plies = win; } else if (draw) { best = 0; plies = 0; } else { best = 2; plies = lose; }
    return { best, plies };
  });
const base = out(res[0].r);
console.log(`| variante (altezza ${n}) | chi inizia vince | patta | esiti cambiati | mezzi turni | scelte alla partenza | stati |`);
console.log('|---|---|---|---|---|---|---|');
for (const { nm, r } of res) {
  const o = out(r);
  let w = 0, d = 0, f = 0, pl = 0, pn = 0, ch = 0;
  o.forEach((x, k) => {
    if (x.best === 1) w++;
    if (x.best === 0) d++;
    if (x.best !== base[k].best) f++;
    if (x.best !== 0) { pl += x.plies; pn++; }
    ch += r.roots[k].length;
  });
  const S = r.starts.length;
  console.log(`| ${nm} | ${((100 * w) / S).toFixed(1)}% | ${((100 * d) / S).toFixed(1)}% | ${((100 * f) / S).toFixed(1)}% | ${(pl / pn).toFixed(1)} | ${(ch / S).toFixed(1)} | ${r.N} |`);
}

// Densità di decisione: su tutti gli stati raggiunti dove chi muove vince, quante mosse vincenti e quante mosse in tutto.
console.log('\n| variante | mosse per turno (media) | mosse vincenti (media) | vincente unica |');
console.log('|---|---|---|---|');
for (const { nm, r } of res) {
  let tot = 0, wins = 0, uni = 0, cnt = 0, all = 0;
  for (let i = 0; i < r.N; i++) {
    if (r.val[i] === 0 || r.succ[i].length === 0) continue;
    all += r.succ[i].length; tot++;
    if (r.val[i] !== 1) continue;
    const w = r.succ[i].filter((j) => r.val[j] === 2).length;
    wins += w; if (w === 1) uni++; cnt++;
  }
  console.log(`| ${nm} | ${(all / tot).toFixed(2)} | ${(wins / cnt).toFixed(2)} | ${((100 * uni) / cnt).toFixed(0)}% |`);
}
