/**
 * Azioni monouso per animale (una volta per partita, condivise tra i giocatori), facoltative e alternative alla mossa normale.
 * Un animale può agire solo se la sua testa non è allineata (nessun vicino uguale, base: non rivolta al Fuoco).
 *  - Aquila: scende di quanti posti vuole.            - Gufo: si sposta di un posto (su o giù).
 *  - Puma «Balzo»: da solo, ruota oltre il primo allineamento (fino al secondo, o fino a 5 scatti).
 *  - Orso: ELIMINA un animale a sua scelta, anche allineato (il totem si accorcia).
 *  - Bisonte: muove da solo un altro blocco a sua scelta (anche incollato: lo stacca), orario fino al primo allineamento.
 *  - Lupo: muove di 1 (orario o antiorario) il blocco sopra o sotto di sé, da solo.
 * Il grafo è aciclico → ricorsione con memoria. Uso: npx tsx scripts/lab/onceLab.ts <altezza> <numero di partenze campione> [varianti|...]
 */
import { isValidStart } from '../../src/domain/interlock/model';

const mod6 = (x: number) => ((x % 6) + 6) % 6;
const BEAR = 0, BISON = 1, WOLF = 2, PUMA = 3, OWL = 4, EAGLE = 5;
type F = { eagle: boolean; owl: boolean; puma: boolean; bear: boolean; bison: boolean; wolf: boolean };
const OFF: F = { eagle: false, owl: false, puma: false, bear: false, bison: false, wolf: false };
const VARIANTS: Record<string, F> = {
  classico: OFF,
  '+aquila': { ...OFF, eagle: true },
  '+gufo': { ...OFF, owl: true },
  '+puma': { ...OFF, puma: true },
  '+orso': { ...OFF, bear: true },
  '+bisonte': { ...OFF, bison: true },
  '+lupo': { ...OFF, wolf: true },
  tutti: { eagle: true, owl: true, puma: true, bear: true, bison: true, wolf: true },
  'tutti senza orso': { eagle: true, owl: true, puma: true, bear: false, bison: true, wolf: true },
  'tutti senza aquila': { eagle: false, owl: true, puma: true, bear: true, bison: true, wolf: true },
  'solo uccelli': { ...OFF, eagle: true, owl: true },
  'solo terra': { ...OFF, puma: true, bear: true, bison: true, wolf: true },
};

const N = Number(process.argv[2] ?? 5);
const K = Number(process.argv[3] ?? 200);
let ORDER = [BEAR, BISON, WOLF, PUMA, OWL, EAGLE].slice(6 - N);
type Cb = (an: number[], o: number[], u: number, kind: number, steps: number) => void;

function gen(f: F, an: number[], o: number[], u: number, cb: Cb) {
  const m = an.length;
  const gLo: number[] = [], gHi: number[] = [], gMax: number[] = [], gAn: boolean[] = [], gOf: number[] = [];
  let lo = 0;
  while (lo < m) {
    let hi = lo;
    while (hi + 1 < m && o[hi + 1] === o[hi]) hi++;
    const anchored = lo === 0 && o[0] === 0;
    const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
    const above = hi < m - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
    gLo.push(lo); gHi.push(hi); gAn.push(anchored); gMax.push(anchored ? 0 : Math.min(below, above));
    for (let j = lo; j <= hi; j++) gOf[j] = gLo.length - 1;
    lo = hi + 1;
  }
  const G = gLo.length;
  for (let g = 0; g < G; g++) for (let s = 1; s <= gMax[g]; s++) {
    const r = o.slice();
    for (let j = gLo[g]; j <= gHi[g]; j++) r[j] = mod6(r[j] + s);
    cb(an, r, u, 0, s);
  }
  const has = (id: number, flag: boolean) => (flag && !(u & (1 << id)) ? an.indexOf(id) : -1);
  const unaligned = (p: number) => !(p === 0 ? o[0] === 0 : o[p] === o[p - 1]) && !(p < m - 1 && o[p] === o[p + 1]);
  // Aquila
  let p = has(EAGLE, f.eagle);
  if (p >= 0 && unaligned(p)) {
    for (let k = 1; k <= p; k++) {
      const a2 = an.slice(), r = o.slice();
      const va = a2[p], vo = r[p];
      for (let j = p; j > p - k; j--) { a2[j] = a2[j - 1]; r[j] = r[j - 1]; }
      a2[p - k] = va; r[p - k] = vo;
      cb(a2, r, u | (1 << EAGLE), 5, k);
    }
  }
  // Gufo
  p = has(OWL, f.owl);
  if (p >= 0 && unaligned(p)) {
    for (const d of [1, -1]) {
      const q = p + d;
      if (q < 0 || q >= m) continue;
      const a2 = an.slice(), r = o.slice();
      [a2[p], a2[q]] = [a2[q], a2[p]]; [r[p], r[q]] = [r[q], r[p]];
      cb(a2, r, u | (1 << OWL), 6, d);
    }
  }
  // Puma
  p = has(PUMA, f.puma);
  if (p >= 0 && !gAn[gOf[p]] && gLo[gOf[p]] === gHi[gOf[p]] && unaligned(p)) {
    const dB = mod6((p === 0 ? 0 : o[p - 1]) - o[p]);
    const dA = p < m - 1 ? mod6(o[p + 1] - o[p]) : 99;
    const D = [...new Set([dB, dA].filter((x) => x < 99 && x > 0))].sort((a, b) => a - b);
    const to = D.length >= 2 ? D[1] : 5;
    for (let s = D[0] + 1; s <= to; s++) { const r = o.slice(); r[p] = mod6(r[p] + s); cb(an, r, u | (1 << PUMA), 2, s); }
  }
  // Orso: elimina un animale
  p = has(BEAR, f.bear);
  if (p >= 0 && unaligned(p)) {
    for (let t = 0; t < m; t++) {
      if (t === p) continue;
      cb(an.filter((_, i) => i !== t), o.filter((_, i) => i !== t), u | (1 << BEAR), 3, t);
    }
  }
  // Bisonte: muove da solo un altro blocco
  p = has(BISON, f.bison);
  if (p >= 0 && unaligned(p)) {
    for (let t = 0; t < m; t++) {
      if (t === p) continue;
      let dB = mod6((t === 0 ? 0 : o[t - 1]) - o[t]); if (dB === 0) dB = 6;
      let dA = t < m - 1 ? mod6(o[t + 1] - o[t]) : 99; if (dA === 0) dA = 6;
      const lim = Math.min(dB, dA, 5);
      for (let s = 1; s <= lim; s++) { const r = o.slice(); r[t] = mod6(r[t] + s); cb(an, r, u | (1 << BISON), 4, s); }
    }
  }
  // Lupo: muove di 1 (±) il blocco sopra o sotto
  p = has(WOLF, f.wolf);
  if (p >= 0 && unaligned(p)) {
    for (const t of [p - 1, p + 1]) {
      if (t < 0 || t >= m) continue;
      for (const d of [1, -1]) { const r = o.slice(); r[t] = mod6(r[t] + d); cb(an, r, u | (1 << WOLF), 1, d); }
    }
  }
}

const key = (an: number[], o: number[], u: number) => {
  let a = 0, c = 0;
  for (let i = an.length - 1; i >= 0; i--) { a = a * 7 + an[i] + 1; c = c * 6 + o[i]; }
  return (a * 46656 + c) * 64 + u;
};

class Solver {
  memo = new Map<number, number>(); // plies*2 + win
  edges = 0;
    f: F;
  constructor(f: F) { this.f = f; }
  solve(an: number[], o: number[], u: number): number {
    if (o.every((x) => x === 0)) return 0; // finito: perde chi deve muovere
    const k = key(an, o, u);
    const hit = this.memo.get(k);
    if (hit !== undefined) return hit;
    let bestWin = Infinity, worstLoss = 0, any = false;
    gen(this.f, an, o, u, (a2, o2, u2) => {
      any = true; this.edges++;
      const v = this.solve(a2, o2, u2);
      if (v & 1) worstLoss = Math.max(worstLoss, (v >> 1) + 1);
      else bestWin = Math.min(bestWin, (v >> 1) + 1);
    });
    void any;
    const res = bestWin < Infinity ? bestWin * 2 + 1 : worstLoss * 2;
    this.memo.set(k, res);
    return res;
  }
}

// campione deterministico di partenze valide
const all: number[][] = [];
{
  const rec = (a: number[]) => {
    if (a.length === N) { if (isValidStart(a)) all.push(a); return; }
    for (let x = 0; x < 6; x++) rec([...a, x]);
  };
  rec([]);
}
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const idx = all.map((_, i) => i);
for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
const starts = idx.slice(0, Math.min(K, all.length)).map((i) => all[i]);

type Out = { w: boolean; plies: number; moves: number };
function outcome(s: Solver, o: number[], firstOnly: boolean): Out {
  let win = Infinity, lose = 0, moves = 0;
  gen(s.f, ORDER.slice(), o, 0, (a2, o2, u2, kind, steps) => {
    if (firstOnly && !(kind === 0 && steps === 1)) return;
    moves++;
    const v = s.solve(a2, o2, u2);
    if (v & 1) lose = Math.max(lose, (v >> 1) + 1); else win = Math.min(win, (v >> 1) + 1);
  });
  return win < Infinity ? { w: true, plies: win, moves } : { w: false, plies: lose, moves };
}

if (process.env.SCANTOP) {
  const ids = ORDER.filter((x) => x !== EAGLE);
  const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
  const NM = ['orso', 'bisonte', 'lupo', 'puma', 'gufo', 'aquila'];
  const rows: { ord: string; w: number; len: number; wb: number }[] = [];
  for (const pm of perms(ids)) {
    ORDER = [...pm, EAGLE];
    const sv = new Solver(VARIANTS[process.env.SCANTOP]);
    let w = 0, wb = 0, pl = 0;
    for (const o of starts) { const a = outcome(sv, o, true); if (a.w) w++; pl += a.plies; if (outcome(sv, o, false).w) wb++; }
    rows.push({ ord: ORDER.map((x) => NM[x]).join(' > '), w: (100 * w) / starts.length, len: pl / starts.length, wb: (100 * wb) / starts.length });
    console.error(rows.length, rows[rows.length - 1].ord);
  }
  rows.sort((a, b) => Math.abs(a.w - 50) - Math.abs(b.w - 50));
  console.log('| ordine dal basso | chi inizia vince (1 scatto) | mezzi turni | 1ª mossa libera |\n|---|---|---|---|');
  for (const r of rows.slice(0, 10)) console.log(`| ${r.ord} | ${r.w.toFixed(1)}% | ${r.len.toFixed(1)} | ${r.wb.toFixed(1)}% |`);
  console.log('...');
  for (const r of rows.slice(-3)) console.log(`| ${r.ord} | ${r.w.toFixed(1)}% | ${r.len.toFixed(1)} | ${r.wb.toFixed(1)}% |`);
  process.exit(0);
}

/** Profondità di gioco: quanto vince il giocatore perfetto contro uno che vede solo k mezzi turni avanti (e per il resto sceglie a caso). */
function skill(s: Solver, nm: string) {
  const KS = [0, 1, 2, 3, 4, 6, 8, 12, 20];
  let sd = 987654;
  const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 2 ** 32; };
  const choose = (an: number[], o: number[], u: number, k: number, first: boolean) => {
    const cands: { a: number[]; o: number[]; u: number; opp: number }[] = [];
    gen(s.f, an, o, u, (a2, o2, u2, kind, steps) => {
      if (first && !(kind === 0 && steps === 1)) return;
      cands.push({ a: a2, o: o2, u: u2, opp: s.solve(a2, o2, u2) });
    });
    if (!cands.length) return null;
    const pick = (xs: typeof cands) => xs[Math.floor(r() * xs.length)];
    if (k === 0) return { m: pick(cands), good: 0, n: cands.length, win: false };
    const wins = cands.filter((c) => !(c.opp & 1) && (c.opp >> 1) + 1 <= k);
    const allWins = cands.filter((c) => !(c.opp & 1));
    if (wins.length) { const best = Math.min(...wins.map((c) => c.opp >> 1)); return { m: pick(wins.filter((c) => c.opp >> 1 === best)), good: allWins.length, n: cands.length, win: true }; }
    const safe = cands.filter((c) => !((c.opp & 1) && (c.opp >> 1) + 1 <= k));
    if (k >= 1000 && !allWins.length) { const worst = Math.max(...cands.map((c) => c.opp >> 1)); return { m: pick(cands.filter((c) => c.opp >> 1 === worst)), good: 0, n: cands.length, win: false }; }
    return { m: pick(safe.length ? safe : cands), good: allWins.length, n: cands.length, win: allWins.length > 0 };
  };
  const play = (o0: number[], kFirst: number, kSecond: number) => {
    let an = ORDER.slice(), o = o0.slice(), u = 0, ply = 0, goodSum = 0, nSum = 0, dec = 0;
    for (;;) {
      if (o.every((x) => x === 0)) return { firstWon: ply % 2 === 1, goodSum, nSum, dec };
      const k = ply % 2 === 0 ? kFirst : kSecond;
      const c = choose(an, o, u, k, ply === 0);
      if (!c) return { firstWon: ply % 2 === 1, goodSum, nSum, dec };
      if (k >= 1000 && c.win) { goodSum += c.good; nSum += c.n; dec++; }
      an = c.m.a; o = c.m.o; u = c.m.u; ply++;
    }
  };
  const rows: string[] = [];
  let g = 0, nn = 0, dd = 0;
  for (const k of KS) {
    let w = 0, games = 0;
    for (const o of starts) {
      const a = play(o, 1000, k); if (a.firstWon) w++; games++; g += a.goodSum; nn += a.nSum; dd += a.dec;
      const b = play(o, k, 1000); if (!b.firstWon) w++; games++;
    }
    rows.push(`k=${k}: ${((100 * w) / games).toFixed(0)}%`);
  }
  console.log(`  [profondità ${nm}] perfetto contro orizzonte k → ${rows.join(' | ')} | mosse vincenti per turno vinto: ${(g / dd).toFixed(2)} su ${(nn / dd).toFixed(1)} mosse`);
}
const names = (process.argv[4] ?? Object.keys(VARIANTS).join('|')).split('|');
console.log(`Altezza ${N}, ${starts.length} partenze (di ${all.length}); animali dal basso: ${ORDER.join(',')}`);
console.log('| variante | chi inizia vince (1ª mossa a 1 scatto) | esiti cambiati | mezzi turni | 1ª mossa libera: chi inizia vince | mosse alla partenza | stati |');
console.log('|---|---|---|---|---|---|---|');
let base: Out[] = [];
for (const nm of names) {
  const t0 = Date.now();
  const s = new Solver(VARIANTS[nm]);
  const A = starts.map((o) => outcome(s, o, true));
  const B = starts.map((o) => outcome(s, o, false));
  if (!base.length) base = A;
  let w = 0, fl = 0, pl = 0, wb = 0, mv = 0;
  A.forEach((x, i) => { if (x.w) w++; if (x.w !== base[i].w) fl++; pl += x.plies; });
  B.forEach((x) => { if (x.w) wb++; mv += x.moves; });
  const T = starts.length;
  if (process.env.SKILL) skill(s, nm);
  console.error(`  ramificazione media per stato: ${(s.edges / s.memo.size).toFixed(2)}`);
  console.log(`| ${nm} | ${((100 * w) / T).toFixed(1)}% | ${((100 * fl) / T).toFixed(1)}% | ${(pl / T).toFixed(1)} | ${((100 * wb) / T).toFixed(1)}% | ${(mv / T).toFixed(1)} | ${s.memo.size} |`);
  console.error(`  (${nm}: ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
