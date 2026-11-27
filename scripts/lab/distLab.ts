/**
 * «Allineamento solo a distanza 1»: una mossa può ancora ruotare un gruppo di 1..max scatti (max = minimo tra gli scatti per
 * allinearsi sotto e quelli per allinearsi sopra, come nel Classico), MA se max > 1 non si può scegliere s = max: quello
 * scatto chiuderebbe l'aggancio partendo da una distanza maggiore di 1, e non è permesso. Si può solo avvicinarsi (s < max)
 * e chiudere l'aggancio in una mossa successiva, quando la distanza sarà scesa a 1 (a quel punto s = max = 1 è permesso).
 * Nessuno stato nuovo: stesso spazio 6^N del Classico, è un sottoinsieme delle mosse (quindi resta un grafo aciclico).
 * Se un giocatore non ha mosse legali e il totem non è allineato, perde comunque (convenzione «normal play»): viene contato
 * come partita «incagliata».
 * Uso: npx tsx scripts/lab/distLab.ts <altezza>
 */
import { isValidStart } from '../../src/domain/interlock/model';
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const N = Number(process.argv[2] ?? 6);

function moves(o: number[], restrict: boolean, cb: (o2: number[], s: number) => void) {
  let lo = 0;
  while (lo < N) {
    let hi = lo;
    while (hi + 1 < N && o[hi + 1] === o[hi]) hi++;
    if (!(lo === 0 && o[0] === 0)) {
      const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
      const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      const max = Math.min(below, above);
      const top = restrict && max > 1 ? max - 1 : max;
      for (let s = 1; s <= top; s++) { const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s); cb(r, s); }
    }
    lo = hi + 1;
  }
}
const enc = (o: number[]) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
class S {
  memo = new Map<number, number>(); edges = 0; stuck = 0;
    restrict: boolean;
  constructor(restrict: boolean) { this.restrict = restrict; }
  solve(o: number[]): number {
    if (o.every((x) => x === 0)) return 0;
    const k = enc(o);
    const h = this.memo.get(k);
    if (h !== undefined) return h;
    let bw = Infinity, wl = 0, any = false;
    moves(o, this.restrict, (o2) => { any = true; this.edges++; const v = this.solve(o2); if (v & 1) wl = Math.max(wl, (v >> 1) + 1); else bw = Math.min(bw, (v >> 1) + 1); });
    if (!any) this.stuck++;
    const r = bw < Infinity ? bw * 2 + 1 : wl * 2; // nessuna mossa -> wl resta 0 -> perde subito (0 mezzi turni restanti)
    this.memo.set(k, r);
    return r;
  }
}
const starts: number[][] = [];
{ const rec = (a: number[]) => { if (a.length === N) { if (isValidStart(a)) starts.push(a); return; } for (let x = 0; x < 6; x++) rec([...a, x]); }; rec([]); }

let base: boolean[] = [];
for (const restrict of [false, true]) {
  const s = new S(restrict);
  let w = 0, pl = 0, mv = 0, good = 0, tot = 0, dec = 0, stuckReached = 0;
  const res: boolean[] = [];
  for (const o of starts) {
    let win = Infinity, lose = 0, m = 0;
    moves(o, restrict, (o2, st) => { m++; if (st === 1) { const v = s.solve(o2); if (v & 1) lose = Math.max(lose, (v >> 1) + 1); else win = Math.min(win, (v >> 1) + 1); } });
    const wn = win < Infinity; if (wn) w++; res.push(wn); pl += wn ? win : lose; mv += m;
    let cur = o;
    for (let g = 0; g < 400 && !cur.every((x) => x === 0); g++) {
      const c: { o2: number[]; v: number }[] = [];
      moves(cur, restrict, (o2) => c.push({ o2, v: s.solve(o2) }));
      if (!c.length) { stuckReached++; break; }
      const wins = c.filter((q) => !(q.v & 1));
      if (s.solve(cur) & 1) { good += wins.length; tot += c.length; dec++; }
      const pick = wins.length ? wins.reduce((a, b) => ((a.v >> 1) <= (b.v >> 1) ? a : b)) : c.reduce((a, b) => ((a.v >> 1) >= (b.v >> 1) ? a : b));
      cur = pick.o2;
    }
  }
  if (!base.length) base = res;
  const flips = res.filter((x, i) => x !== base[i]).length;
  const T = starts.length;
  console.log(`--- altezza ${N}, ${restrict ? 'NUOVA REGOLA (allineo solo a distanza 1)' : 'Classico'} ---`);
  console.log(`chi inizia vince (1ª mossa 1 scatto): ${((100 * w) / T).toFixed(1)}%  |  esiti cambiati rispetto al Classico: ${((100 * flips) / T).toFixed(1)}%`);
  console.log(`mezzi turni medi (gioco perfetto): ${(pl / T).toFixed(1)}`);
  console.log(`mosse alla partenza: ${(mv / T).toFixed(1)}`);
  console.log(`ramificazione media per stato: ${(s.edges / s.memo.size).toFixed(2)}`);
  console.log(`stati raggiunti: ${s.memo.size} (stati senza mosse legali: ${s.stuck})`);
  console.log(`mosse vincenti per turno vinto (percorso perfetto): ${(good / Math.max(dec, 1)).toFixed(2)} su ${(tot / Math.max(dec, 1)).toFixed(1)}`);
  console.log(`partite «incagliate» lungo il percorso perfetto dalle partenze: ${stuckReached} / ${T}`);
}
