/**
 * Generalizza il modello lineare a un ALBERO: ogni blocco ha un solo genitore (par[i], o il Fuoco per la radice).
 * Stessa regola del Classico: un blocco è incollato al genitore se stesso orientamento; una mossa ruota un intero
 * gruppo (sottoalbero connesso di blocchi già incollati tra loro) di 1..max scatti, dove max è il minimo tra gli
 * scatti per allinearsi al genitore del gruppo (se non è ancorato al Fuoco) e gli scatti per allinearsi a OGNUNO
 * dei rami ancora aperti che partono dal gruppo (generalizzazione di "sopra": qui possono essere più di uno).
 * Finisce quando tutti i blocchi sono a 0 (= tutto incollato). Vince chi fa l'ultimo allineamento.
 *
 * Uso: npx tsx scripts/lab/treeLab.ts "par" (es. "-1,0,1,2,3,4" = catena di 6; "-1,0,0,1,1,2,2" = albero a rami)
 */
const mod6 = (x: number) => ((x % 6) + 6) % 6;

function parse(spec: string): number[] {
  return spec.split(',').map(Number);
}
const PAR = parse(process.argv[2] ?? '-1,0,1,2,3,4');
const N = PAR.length;
const CHILDREN: number[][] = Array.from({ length: N }, () => []);
PAR.forEach((p, i) => { if (p >= 0) CHILDREN[p].push(i); });

function locked(o: number[]): boolean[] {
  return o.map((v, i) => v === (PAR[i] < 0 ? 0 : o[PAR[i]]));
}

/** Componenti connesse di blocchi incollati tra loro (stesso valore propagato dalla radice del gruppo). */
function groups(o: number[], lk: boolean[]): { nodes: number[]; root: number }[] {
  const seen = new Array(N).fill(false);
  const out: { nodes: number[]; root: number }[] = [];
  for (let i = 0; i < N; i++) {
    if (seen[i]) continue;
    // risali fino alla radice del gruppo (il primo antenato non incollato, o la radice vera)
    let r = i;
    while (PAR[r] >= 0 && lk[r]) r = PAR[r];
    if (seen[r]) continue;
    const nodes: number[] = [];
    const stack = [r];
    while (stack.length) {
      const x = stack.pop()!;
      if (seen[x]) continue;
      seen[x] = true;
      nodes.push(x);
      for (const c of CHILDREN[x]) if (lk[c]) stack.push(c);
    }
    out.push({ nodes, root: r });
  }
  return out;
}

function moves(o: number[], cb: (o2: number[]) => void) {
  const lk = locked(o);
  for (const g of groups(o, lk)) {
    const anchored = PAR[g.root] < 0 && lk[g.root];
    if (anchored) continue;
    const og = o[g.root];
    const below = mod6((PAR[g.root] < 0 ? 0 : o[PAR[g.root]]) - og);
    const aboves: number[] = [];
    for (const n of g.nodes) for (const c of CHILDREN[n]) if (!lk[c]) aboves.push(mod6(o[c] - og));
    const max = Math.min(below || 6, ...aboves.length ? aboves : [99]);
    for (let s = 1; s <= max; s++) {
      const o2 = o.slice();
      for (const n of g.nodes) o2[n] = mod6(o2[n] + s);
      cb(o2);
    }
  }
}
const isValidStart = (o: number[]) => o[0] !== 0 && locked(o).filter((x) => !x).length >= Math.max(3, N - 2);
const enc = (o: number[]) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };

const memo = new Map<number, number>();
let edges = 0;
function solve(o: number[]): number {
  if (o.every((x) => x === 0)) return 0;
  const k = enc(o);
  const h = memo.get(k);
  if (h !== undefined) return h;
  let bw = Infinity, wl = 0;
  moves(o, (o2) => { edges++; const v = solve(o2); if (v & 1) wl = Math.max(wl, (v >> 1) + 1); else bw = Math.min(bw, (v >> 1) + 1); });
  const r = bw < Infinity ? bw * 2 + 1 : wl * 2;
  memo.set(k, r);
  return r;
}

const starts: number[][] = [];
{ const rec = (a: number[]) => { if (a.length === N) { if (isValidStart(a)) starts.push(a); return; } for (let x = 0; x < 6; x++) rec([...a, x]); }; rec([]); }

let w = 0, pl = 0, firstMoves = 0, good = 0, tot = 0, dec = 0;
for (const o of starts) {
  let win = Infinity, lose = 0;
  moves(o, (o2) => {
    const steps = o2.reduce((a, x, i) => a + Math.abs(mod6(x - o[i]) === 0 ? 0 : 1), 0); // nodi cambiati, non serve qui
    void steps;
  });
  const firsts: number[][] = [];
  moves(o, (o2) => { const changed = o2.map((x, i) => mod6(x - o[i])).filter((d) => d !== 0); if (new Set(changed).size === 1 && changed[0] === 1) firsts.push(o2); });
  firstMoves += firsts.length;
  for (const o2 of firsts) { const v = solve(o2); if (v & 1) lose = Math.max(lose, (v >> 1) + 1); else win = Math.min(win, (v >> 1) + 1); }
  if (win < Infinity) w++;
  pl += win < Infinity ? win : lose;
  let cur = o;
  for (let g = 0; g < 400 && !cur.every((x) => x === 0); g++) {
    const c: { o2: number[]; v: number }[] = [];
    moves(cur, (o2) => c.push({ o2, v: solve(o2) }));
    if (!c.length) break;
    const wins = c.filter((q) => !(q.v & 1));
    if (solve(cur) & 1) { good += wins.length; tot += c.length; dec++; }
    const pick = wins.length ? wins.reduce((a, b) => ((a.v >> 1) <= (b.v >> 1) ? a : b)) : c.reduce((a, b) => ((a.v >> 1) >= (b.v >> 1) ? a : b));
    cur = pick.o2;
  }
}
const T = starts.length;
console.log(`albero par=[${PAR.join(',')}] (N=${N}), partenze valide ${T}`);
console.log(`chi inizia vince (1ª mossa a 1 scatto): ${((100 * w) / T).toFixed(1)}%`);
console.log(`mezzi turni medi (gioco perfetto): ${(pl / T).toFixed(1)}`);
console.log(`mosse alla partenza (1 scatto): ${(firstMoves / T).toFixed(1)}`);
console.log(`ramificazione media per stato: ${(edges / memo.size).toFixed(2)}`);
console.log(`stati raggiunti: ${memo.size}`);
console.log(`mosse vincenti per turno vinto (percorso perfetto): ${(good / Math.max(dec, 1)).toFixed(2)} su ${(tot / Math.max(dec, 1)).toFixed(1)}`);
