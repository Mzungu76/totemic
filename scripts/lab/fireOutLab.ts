/**
 * «Il Fuoco si spegne»: la partita parte come il Classico (àncora = Fuoco). Dopo ogni mossa, con una probabilità che cresce, un soffio di
 * vento spegne il Fuoco: da quel momento l'àncora diventa la Luna (direzione M, sopra il totem) e vince chi porta tutte le teste verso la Luna.
 * Sul tavolo: dopo ogni mossa chi ha mosso tira un d12; il Fuoco si spegne se esce un numero ≤ (mosse giocate − k).
 *
 * Fase 2 (due letture):
 *  - «ancora»: il gruppo che comprende la testa in cima e guarda la Luna è fermo; gli altri lo rincorrono (la base non ha più nulla sotto).
 *  - «aquila»: l'Aquila (la testa in cima) può fermarsi sulla Luna solo con la mossa che completa il totem; la Luna non ferma nessun altro gruppo.
 *    Senza un punto fermo i gruppi si possono rincorrere all'infinito (patte): si misura quante.
 * Il solutore della fase 1 è «expectimax» (probabilità di vittoria di chi muove, con il dado) per ogni posizione e numero di mosse giocate.
 *
 * Uso: npx tsx scripts/lab/fireOutLab.ts [ancora|aquila]      N=4..6 (altezza)   M=3 (direzione della Luna)   SAMPLE=300
 */
import { isValidStart } from '../../src/domain/interlock/model';

const N = Number(process.env.N ?? 6);
const M = Number(process.env.M ?? 3);
const P = 6 ** N;
const SAMPLE = Number(process.env.SAMPLE ?? 300);
const MODEL = (process.argv[2] ?? 'ancora') as 'ancora' | 'aquila';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const enc = (o: number[]) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
const dec = (c: number) => { const o: number[] = []; for (let i = 0; i < N; i++) { o.push(c % 6); c = Math.floor(c / 6); } return o; };
const allM = (o: number[]) => o.every((x) => x === M);

interface Mv { o2: number[]; s: number }
function runs(o: number[]) {
  const out: { lo: number; hi: number }[] = [];
  for (let lo = 0; lo < N; ) { let hi = lo; while (hi + 1 < N && o[hi + 1] === o[lo]) hi++; out.push({ lo, hi }); lo = hi + 1; }
  return out;
}
const rot = (o: number[], lo: number, hi: number, s: number) => { const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s); return r; };

/** Fase 1: il Classico (àncora = Fuoco). */
function moves1(o: number[]): Mv[] {
  const out: Mv[] = [];
  for (const { lo, hi } of runs(o)) {
    if (lo === 0 && o[0] === 0) continue;
    const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
    const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
    for (let s = 1; s <= Math.min(below, above, 5); s++) out.push({ o2: rot(o, lo, hi, s), s });
  }
  return out;
}
/** Fase 2: Fuoco spento, Luna in cima. */
function moves2(o: number[]): Mv[] {
  const out: Mv[] = [];
  if (allM(o)) return out;
  for (const { lo, hi } of runs(o)) {
    const top = hi === N - 1;
    if (MODEL === 'ancora' && top && o[hi] === M) continue; // àncora: fermo
    const below = lo === 0 ? 99 : mod6(o[lo - 1] - o[lo]);
    let above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : mod6(M - o[hi]);
    if (MODEL === 'aquila' && top) {
      // l'Aquila può fermarsi sulla Luna solo se così il totem è completo (tutte le teste verso la Luna)
      const d = mod6(M - o[hi]);
      const completing = lo === 0 || o.slice(0, lo).every((x) => x === M);
      above = d === 0 ? 6 : completing ? d : d - 1;
    }
    for (let s = 1; s <= Math.min(below, above, 5); s++) out.push({ o2: rot(o, lo, hi, s), s });
  }
  return out;
}

// ───────── fase 2: analisi a ritroso (vince / perde / patta) su tutte le posizioni ─────────
const kids2: Int32Array[] = new Array(P);
for (let i = 0; i < P; i++) kids2[i] = Int32Array.from(moves2(dec(i)).map((m) => enc(m.o2)));
const val2 = new Int8Array(P); // +1 vince chi muove, −1 perde, 0 patta
const dist2 = new Int32Array(P).fill(-1);
{
  const rem = new Int32Array(P);
  const parents: number[][] = Array.from({ length: P }, () => []);
  for (let i = 0; i < P; i++) { rem[i] = kids2[i].length; for (const c of kids2[i]) parents[c].push(i); }
  const q: number[] = [];
  for (let i = 0; i < P; i++) if (!rem[i]) { val2[i] = -1; dist2[i] = 0; q.push(i); } // senza mosse (totem verso la Luna completo): perde chi deve muovere
  for (let k = 0; k < q.length; k++) {
    const c = q[k];
    for (const p of parents[c]) {
      if (dist2[p] >= 0) continue;
      if (val2[c] === -1) { val2[p] = 1; dist2[p] = dist2[c] + 1; q.push(p); }
      else if (--rem[p] === 0) { val2[p] = -1; dist2[p] = dist2[c] + 1; q.push(p); }
    }
  }
}
// probabilità che vinca chi ha appena mosso, con il prossimo a muovere in o2 in fase 2
const p2 = (i: number) => (val2[i] === -1 ? 1 : val2[i] === 1 ? 0 : 0.5);
{
  let w = 0, l = 0, d = 0;
  for (let i = 0; i < P; i++) { if (val2[i] === 1) w++; else if (val2[i] === -1) l++; else d++; }
  console.log(`Fase 2 «${MODEL}» (Luna ${M}): chi muove vince ${((100 * w) / P).toFixed(0)}%, perde ${((100 * l) / P).toFixed(0)}%, patta ${((100 * d) / P).toFixed(0)}% delle posizioni\n`);
}

// ───────── fase 1: mosse precalcolate ─────────
const kids1: Int32Array[] = new Array(P);
const step1: Uint8Array[] = new Array(P);
for (let i = 0; i < P; i++) { const mv = moves1(dec(i)); kids1[i] = Int32Array.from(mv.map((m) => enc(m.o2))); step1[i] = Uint8Array.from(mv.map((m) => m.s)); }
const zeroCode = 0;

// ───────── calendari del dado ─────────
interface Sched { name: string; desc: string; H: number[] } // H[t] = probabilità che il Fuoco si spenga dopo la t-esima mossa
/** dN dopo ogni mossa: il Fuoco si spegne se esce un numero ≤ (mosse giocate − k); alla mossa N + k è certo. */
const dice = (k: number, faces = 12): number[] => { const H = [0]; for (let t = 1; t <= 80; t++) { const h = Math.min(1, Math.max(0, t - k) / faces); H.push(h); if (h >= 1) break; } return H; };
const SCHEDS: Sched[] = [
  { name: 'mai', desc: 'il Fuoco non si spegne (Classico)', H: [0] },
  { name: 'd12 dalla 1ª mossa', desc: 'dopo ogni mossa chi ha mosso tira un d12: dalla 1ª mossa si spegne con 1 faccia su 12, poi 2, 3…', H: dice(0) },
  { name: 'd12 dalla 3ª mossa', desc: 'dalla 3ª mossa 1 faccia su 12, poi 2, 3…', H: dice(2) },
  { name: 'd12 dalla 5ª mossa', desc: 'dalla 5ª mossa 1 faccia su 12, poi 2, 3…', H: dice(4) },
  { name: 'd12 dalla 7ª mossa', desc: 'dalla 7ª mossa 1 faccia su 12, poi 2, 3…', H: dice(6) },
  { name: 'd12 dalla 9ª mossa', desc: 'dalla 9ª mossa 1 faccia su 12, poi 2, 3…', H: dice(8) },
  { name: 'd20 dalla 5ª mossa', desc: 'dalla 5ª mossa 1 faccia su 20, poi 2, 3…', H: dice(4, 20) },
];
const hz = (S: Sched, t: number) => (S.name === 'mai' ? 0 : t < S.H.length ? S.H[t] : 1);

// ───────── fase 1: classico (deterministico) e expectimax ─────────
const classicWin = new Int8Array(P).fill(-1); // −1 non calcolato, 1 vince chi muove, 0 perde
function cw(i: number): number {
  if (i === zeroCode) return 0;
  if (classicWin[i] >= 0) return classicWin[i];
  let w = 0;
  const ks = kids1[i];
  for (let k = 0; k < ks.length; k++) if (ks[k] === zeroCode || cw(ks[k]) === 0) { w = 1; break; }
  classicWin[i] = w;
  return w;
}
function expectimax(S: Sched): Float32Array[] {
  let T = 1;
  while (hz(S, T) < 1 && T < 80) T++;
  const V: Float32Array[] = [];
  for (let t = T - 1; t >= 0; t--) {
    const Vt = new Float32Array(P);
    for (let i = 1; i < P; i++) {
      let best = -1;
      const ks = kids1[i], ss = step1[i];
      for (let k = 0; k < ks.length; k++) {
        if (t === 0 && ss[k] !== 1) continue;
        const o2 = ks[k];
        let u: number;
        if (o2 === zeroCode) u = 1;
        else { const h = hz(S, t + 1); u = h * p2(o2) + (1 - h) * (t + 1 < T ? 1 - V[T - 1 - (t + 1)][o2] : 0); }
        if (u > best) best = u;
      }
      Vt[i] = best < 0 ? 0 : best;
    }
    V[T - 1 - t] = Vt;
  }
  return Object.assign(V, { T });
}
const valueAt = (V: Float32Array[] & { T?: number }, t: number) => V[(V.T as number) - 1 - t];

// ───────── partenze, giocatori e simulazioni ─────────
const starts: number[][] = [];
{ const rec = (a: number[]) => { if (a.length === N) { if (isValidStart(a)) starts.push(a); return; } for (let x = 0; x < 6; x++) rec([...a, x]); }; rec([]); }
const sample = starts.filter((_, i) => i % Math.max(1, Math.floor(starts.length / SAMPLE)) === 0);
let seed = 2024;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];

type Pol = (i: number, t: number, phase: 1 | 2) => number;
const pol2 = (i: number): number => {
  const ks = Array.from(kids2[i]);
  const w = ks.filter((c) => val2[c] === -1);
  if (w.length) { const d = Math.min(...w.map((c) => dist2[c])); return pick(w.filter((c) => dist2[c] === d)); }
  const dr = ks.filter((c) => val2[c] === 0);
  if (dr.length) return pick(dr);
  const d = Math.max(...ks.map((c) => dist2[c]));
  return pick(ks.filter((c) => dist2[c] === d));
};
const legal1 = (i: number, t: number) => Array.from(kids1[i]).filter((_, k) => t > 0 || step1[i][k] === 1);
const perfectPol = (S: Sched, V: Float32Array[]): Pol => (i, t, phase) => {
  if (phase === 2) return pol2(i);
  const cands = legal1(i, t);
  const us = cands.map((o2) => (o2 === zeroCode ? 1 : (() => { const h = hz(S, t + 1); return h * p2(o2) + (1 - h) * (t + 1 < (V as unknown as { T: number }).T ? 1 - valueAt(V, t + 1)[o2] : 0); })()));
  const b = Math.max(...us);
  return pick(cands.filter((_, k) => us[k] >= b - 1e-9));
};
/** «Ingenuo»: in fase 1 gioca da Classico (ignora il vento), in fase 2 gioca bene. */
const naivePol: Pol = (i, t, phase) => {
  if (phase === 2) return pol2(i);
  const c = legal1(i, t);
  const w = c.filter((o2) => o2 === zeroCode || cw(o2) === 0);
  return pick(w.length ? w : c);
};
const randomPol: Pol = (i, t, phase) => (phase === 2 ? pick(Array.from(kids2[i])) : pick(legal1(i, t)));

interface Res { winner: 0 | 1 | -1; plies: number; out: number } // out = mossa dopo la quale il Fuoco si è spento (−1 mai)
function play(S: Sched, i0: number, pols: [Pol, Pol]): Res {
  let i = i0, t = 0, phase: 1 | 2 = 1, out = -1;
  for (let guard = 0; guard < 300; guard++) {
    const mover = (t % 2) as 0 | 1;
    const i2 = pols[mover](i, t, phase);
    t++;
    if (phase === 1) {
      if (i2 === zeroCode) return { winner: mover, plies: t, out };
      if (rnd() < hz(S, t)) { phase = 2; out = t; if (!kids2[i2].length) return { winner: mover, plies: t, out }; }
    } else if (!kids2[i2].length) return { winner: mover, plies: t, out };
    i = i2;
  }
  return { winner: -1, plies: 300, out };
}
const pct = (x: number, n: number) => `${((100 * x) / Math.max(n, 1)).toFixed(0)}%`;
const duel = (S: Sched, a: Pol, b: Pol) => {
  let w = 0, g = 0;
  for (const o of sample) { const i = enc(o); const r1 = play(S, i, [a, b]); const r2 = play(S, i, [b, a]); w += r1.winner === 0 ? 1 : r1.winner === -1 ? 0.5 : 0; w += r2.winner === 1 ? 1 : r2.winner === -1 ? 0.5 : 0; g += 2; }
  return pct(w, g);
};

console.log(`| calendario | chi inizia vince (perfetti) | il favorito vince | la prima mossa buona conta (migliore − media) | la mossa ottima di oggi resta ottima | il Fuoco si spegne | mezzi turni (perfetti) | perfetto contro ingenuo | perfetto contro caso |`);
console.log('|---|---|---|---|---|---|---|---|---|');
for (const S of SCHEDS) {
  const t0 = Date.now();
  const Vx = S.name === 'mai' ? null : expectimax(S);
  let meanV = 0, fav = 0, spread = 0, spreadN = 0, same = 0, sameN = 0;
  for (const o of starts) {
    const i = enc(o);
    const ks = Array.from(kids1[i]).filter((_, k) => step1[i][k] === 1);
    const us = ks.map((o2) => {
      if (S.name === 'mai') return o2 === zeroCode || cw(o2) === 0 ? 1 : 0;
      if (o2 === zeroCode) return 1;
      const h = hz(S, 1);
      return h * p2(o2) + (1 - h) * (1 - valueAt(Vx!, 1)[o2]);
    });
    const best = Math.max(...us);
    meanV += best; fav += Math.max(best, 1 - best);
    spread += best - us.reduce((a, b) => a + b, 0) / us.length; spreadN++;
    if (S.name !== 'mai' && cw(i) === 1) {
      const good = ks.filter((o2) => o2 === zeroCode || cw(o2) === 0);
      const opt = ks.filter((_, k) => us[k] >= best - 1e-9);
      sameN++; if (opt.some((c) => good.includes(c))) same++;
    }
  }
  const T = starts.length;
  const perfect = S.name === 'mai' ? naivePol : perfectPol(S, Vx!);
  let fired = 0, plies = 0, g = 0;
  for (const o of sample) for (let r = 0; r < 2; r++) { const x = play(S, enc(o), [perfect, perfect]); g++; plies += x.plies; if (x.out >= 0) fired++; }
  console.log(`| ${S.name} | ${pct(meanV, T)} | ${pct(fav, T)} | ${((100 * spread) / spreadN).toFixed(0)} punti | ${S.name === 'mai' ? '–' : pct(same, sameN)} | ${pct(fired, g)} | ${(plies / g).toFixed(1)} | ${S.name === 'mai' ? '–' : duel(S, perfect, naivePol)} | ${duel(S, perfect, randomPol)} |`);
  if (process.env.VERBOSE) console.error(`  ${S.name}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
console.log('\nCalendari:');
for (const S of SCHEDS) console.log(`- **${S.name}**: ${S.desc}`);
