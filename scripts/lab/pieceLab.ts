/**
 * Laboratorio «teste con personalità»: ogni animale ha un proprio modo di muoversi (come i pezzi degli scacchi) invece di un potere da
 * usare una volta. Poiché ci sono mosse reversibili (Puma indietro, Aquila e Gufo in verticale), il gioco può non finire:
 * si risolve con l'analisi a ritroso (vince / perde / patta) su tutti gli stati (orientamenti × ordine degli animali).
 *
 * Uso: npx tsx scripts/lab/pieceLab.ts [altezza] [configurazione,...]
 */
import { totemFor } from '../../src/domain/model/constants';
import { groupInfo, isFinished, isValidStart } from '../../src/domain/interlock/model';

type Rot = { fwd: number[] | 'all'; back: number[] };
type Piece = { rot: Rot | null; vert: number[]; bisonAdj?: boolean };
type Cfg = Record<string, Piece>;
const ALL: Rot = { fwd: 'all', back: [] };
const mod6 = (x: number) => ((x % 6) + 6) % 6;

const classic = (): Cfg => ({ bear: { rot: ALL, vert: [] }, bison: { rot: ALL, vert: [] }, wolf: { rot: ALL, vert: [] }, puma: { rot: ALL, vert: [] }, owl: { rot: ALL, vert: [] }, eagle: { rot: ALL, vert: [] } });
const mk = (o: Partial<Record<string, Piece>>): Cfg => ({ ...classic(), ...(o as Cfg) });

const CONFIGS: Record<string, Cfg> = {
  classico: classic(),
  // la proposta dell'utente alla lettera
  utente: mk({
    bear: { rot: { fwd: [1], back: [] }, vert: [] },
    wolf: { rot: { fwd: [3], back: [] }, vert: [] },
    puma: { rot: { fwd: [1], back: [1] }, vert: [] },
    bison: { rot: { fwd: [1], back: [] }, vert: [], bisonAdj: true },
    eagle: { rot: null, vert: [-2, 2] },
    owl: { rot: null, vert: [-1, 1] },
  }),
  // come sopra, ma Aquila e Gufo ruotano anche normalmente (il salto verticale è una scelta in più)
  'utente+rotazione': mk({
    bear: { rot: { fwd: [1], back: [] }, vert: [] },
    wolf: { rot: { fwd: [3], back: [] }, vert: [] },
    puma: { rot: { fwd: [1], back: [1] }, vert: [] },
    bison: { rot: { fwd: [1], back: [] }, vert: [], bisonAdj: true },
    eagle: { rot: ALL, vert: [-2, 2] },
    owl: { rot: ALL, vert: [-1, 1] },
  }),
  // Lupo «fino a 3»
  'utente,lupo1-3': mk({
    bear: { rot: { fwd: [1], back: [] }, vert: [] },
    wolf: { rot: { fwd: [1, 2, 3], back: [] }, vert: [] },
    puma: { rot: { fwd: [1], back: [1] }, vert: [] },
    bison: { rot: { fwd: [1], back: [] }, vert: [], bisonAdj: true },
    eagle: { rot: ALL, vert: [-2, 2] },
    owl: { rot: ALL, vert: [-1, 1] },
  }),
  // senza mosse reversibili: Puma solo avanti, Aquila e Gufo solo verso il basso
  'senza-ritorni': mk({
    bear: { rot: { fwd: [1], back: [] }, vert: [] },
    wolf: { rot: { fwd: [1, 2, 3], back: [] }, vert: [] },
    puma: { rot: { fwd: [1, 2], back: [] }, vert: [] },
    bison: { rot: { fwd: [1], back: [] }, vert: [], bisonAdj: true },
    eagle: { rot: ALL, vert: [-2] },
    owl: { rot: ALL, vert: [-1] },
  }),
  // soltanto le teste che ruotano (Aquila e Gufo come nel classico): isola l'effetto dei passi
  'solo-passi': mk({
    bear: { rot: { fwd: [1], back: [] }, vert: [] },
    wolf: { rot: { fwd: [3], back: [] }, vert: [] },
    puma: { rot: { fwd: [1], back: [1] }, vert: [] },
    bison: { rot: { fwd: [1], back: [] }, vert: [], bisonAdj: true },
  }),
  'solo-passi,lupo1-3': mk({
    bear: { rot: { fwd: [1], back: [] }, vert: [] },
    wolf: { rot: { fwd: [1, 2, 3], back: [] }, vert: [] },
    puma: { rot: { fwd: [1], back: [1] }, vert: [] },
    bison: { rot: { fwd: [1], back: [] }, vert: [], bisonAdj: true },
  }),
  // proposta del sottoscritto: passi diversi, tutti in avanti; Puma può tornare indietro di 1 ma senza saltare allineamenti;
  // Aquila e Gufo: ruotano normalmente e in più spostano in verticale (Aquila ±2 solo giù, Gufo ±1 giù)
  // un singolo cambiamento alla volta, per vedere chi fa cosa
  'solo orso 1': mk({ bear: { rot: { fwd: [1], back: [] }, vert: [] } }),
  'solo lupo 3': mk({ wolf: { rot: { fwd: [3], back: [] }, vert: [] } }),
  'solo lupo 1-3': mk({ wolf: { rot: { fwd: [1, 2, 3], back: [] }, vert: [] } }),
  'solo lupo 2+': mk({ wolf: { rot: { fwd: [2, 3, 4, 5], back: [] }, vert: [] } }),
  'solo puma indietro': mk({ puma: { rot: { fwd: 'all', back: [1] }, vert: [] } }),
  'solo bisonte adiacenti': mk({ bison: { rot: ALL, vert: [], bisonAdj: true } }),
  'solo aquila ±2': mk({ eagle: { rot: ALL, vert: [-2, 2] } }),
  'solo aquila giù 2': mk({ eagle: { rot: ALL, vert: [-2] } }),
  'solo gufo ±1': mk({ owl: { rot: ALL, vert: [-1, 1] } }),
  'solo gufo giù 1': mk({ owl: { rot: ALL, vert: [-1] } }),
  ideale: mk({
    bear: { rot: { fwd: [1, 2], back: [] }, vert: [] },
    wolf: { rot: { fwd: [2, 3, 4, 5], back: [] }, vert: [] },
    puma: { rot: { fwd: 'all', back: [1] }, vert: [] },
    bison: { rot: ALL, vert: [], bisonAdj: true },
    eagle: { rot: ALL, vert: [-2] },
    owl: { rot: ALL, vert: [-1, 1] },
  }),
};

function perms(order: readonly string[], cfg: Cfg): string[][] {
  const seen = new Map<string, string[]>();
  const key = (a: string[]) => a.join(',');
  const start = [...order];
  seen.set(key(start), start);
  const q = [start];
  while (q.length) {
    const a = q.pop()!;
    for (let p = 0; p < a.length; p++) {
      for (const off of cfg[a[p]].vert) {
        const t = p + off;
        if (t < 0 || t >= a.length) continue;
        const b = a.filter((_, i) => i !== p);
        b.splice(t, 0, a[p]);
        if (!seen.has(key(b))) {
          seen.set(key(b), b);
          q.push(b);
        }
      }
    }
  }
  return [...seen.values()];
}

function run(n: number, name: string, cfg: Cfg) {
  const order = totemFor(n) as readonly string[];
  const P = perms(order, cfg);
  const pidx = new Map(P.map((a, i) => [a.join(','), i]));
  const six = 6 ** n;
  const S = P.length * six;
  const decode = (c: number) => {
    const o: number[] = [];
    for (let i = 0; i < n; i++) {
      o.push(c % 6);
      c = Math.floor(c / 6);
    }
    return o;
  };
  const code = (o: readonly number[]) => {
    let c = 0;
    for (let i = n - 1; i >= 0; i--) c = c * 6 + o[i];
    return c;
  };
  const rot = (o: readonly number[], from: number, to: number, s: number) => {
    const o2 = [...o];
    for (let j = from; j <= to; j++) o2[j] = mod6(o2[j] + s);
    return o2;
  };

  const start = new Int32Array(S + 1);
  let edges = new Int32Array(1 << 20);
  let ne = 0;
  const push = (v: number) => {
    if (ne === edges.length) {
      const e2 = new Int32Array(edges.length * 2);
      e2.set(edges);
      edges = e2;
    }
    edges[ne++] = v;
  };

  for (let s = 0; s < S; s++) {
    start[s] = ne;
    const pi = Math.floor(s / six);
    const o = decode(s % six);
    if (isFinished(o)) continue;
    const perm = P[pi];
    const outs = new Set<number>();
    const seenG = new Set<number>();
    const gInfo = new Map<number, ReturnType<typeof groupInfo>>();
    for (let p = 0; p < n; p++) {
      const g = groupInfo(o, p);
      gInfo.set(g.lo, g);
    }
    for (let p = 0; p < n; p++) {
      const a = perm[p];
      const piece = cfg[a];
      const g = groupInfo(o, p);
      if (piece.rot && !g.anchored) {
        const fwd = piece.rot.fwd === 'all' ? Array.from({ length: g.max }, (_, k) => k + 1) : piece.rot.fwd.filter((x) => x <= g.max);
        for (const st of fwd) outs.add(pi * six + code(rot(o, g.lo, g.hi, st)));
        const R = Math.min(6 - g.below, g.above === Infinity ? 9 : 6 - g.above);
        for (const r of piece.rot.back) if (r <= R) outs.add(pi * six + code(rot(o, g.lo, g.hi, 6 - r)));
      }
      if (piece.bisonAdj && !g.anchored) {
        const upG = g.hi < n - 1 ? gInfo.get(g.hi + 1)! : null;
        let dnG: ReturnType<typeof groupInfo> | null = null;
        if (g.lo > 0) for (const x of gInfo.values()) if (x.hi === g.lo - 1) dnG = x;
        const combos: [number, number][] = [];
        if (upG) combos.push([g.lo, upG.hi]);
        if (dnG && !dnG.anchored) combos.push([dnG.lo, g.hi]);
        if (upG && dnG && !dnG.anchored) combos.push([dnG.lo, upG.hi]);
        for (const [lo, hi] of combos) {
          const low = gInfo.get(lo)!;
          const high = [...gInfo.values()].find((x) => x.hi === hi)!;
          if (1 <= Math.min(low.below, high.above === Infinity ? 9 : high.above)) outs.add(pi * six + code(rot(o, lo, hi, 1)));
        }
      }
      for (const off of piece.vert) {
        const t = p + off;
        if (t < 0 || t >= n) continue;
        const o2 = o.filter((_, i) => i !== p);
        o2.splice(t, 0, o[p]);
        const b = perm.filter((_, i) => i !== p);
        b.splice(t, 0, a);
        outs.add(pidx.get(b.join(','))! * six + code(o2));
      }
    }
    void seenG;
    outs.delete(s);
    for (const v of outs) push(v);
  }
  start[S] = ne;

  // analisi a ritroso
  const indeg = new Int32Array(S + 1);
  for (let i = 0; i < ne; i++) indeg[edges[i] + 1]++;
  for (let i = 0; i < S; i++) indeg[i + 1] += indeg[i];
  const pred = new Int32Array(ne);
  const fill = indeg.slice(0, S);
  for (let s = 0; s < S; s++) for (let k = start[s]; k < start[s + 1]; k++) pred[fill[edges[k]]++] = s;
  const res = new Uint8Array(S); // 0 ignoto (patta), 1 vince chi muove, 2 perde chi muove
  const plies = new Uint16Array(S);
  const cnt = new Int32Array(S);
  const queue = new Int32Array(S);
  let qh = 0, qt = 0;
  for (let s = 0; s < S; s++) {
    cnt[s] = start[s + 1] - start[s];
    if (cnt[s] === 0) {
      res[s] = 2; // totem finito (ha vinto chi ha mosso prima) o nessuna mossa: perde chi deve muovere
      queue[qt++] = s;
    }
  }
  while (qh < qt) {
    const s = queue[qh++];
    for (let k = indeg[s]; k < indeg[s + 1]; k++) {
      const p = pred[k];
      if (res[p]) continue;
      if (res[s] === 2) {
        res[p] = 1;
        plies[p] = plies[s] + 1;
        queue[qt++] = p;
      } else if (--cnt[p] === 0) {
        res[p] = 2;
        plies[p] = plies[s] + 1;
        queue[qt++] = p;
      }
    }
  }

  // partenze valide (ordine iniziale degli animali)
  const p0 = pidx.get(order.join(','))!;
  let first = 0, second = 0, draw = 0, plySum = 0, decided = 0, tot = 0;
  for (let c = 0; c < six; c++) {
    const o = decode(c);
    if (!isValidStart(o)) continue;
    tot++;
    const r = res[p0 * six + c];
    if (r === 1) first++;
    else if (r === 2) second++;
    else draw++;
    if (r) {
      plySum += plies[p0 * six + c];
      decided++;
    }
  }
  // ramificazione media sugli stati con ordine iniziale
  let br = 0, brN = 0;
  for (let c = 0; c < six; c++) {
    const s = p0 * six + c;
    if (isFinished(decode(c))) continue;
    br += start[s + 1] - start[s];
    brN++;
  }
  const pct = (x: number) => ((100 * x) / tot).toFixed(1);
  console.log(`| ${name} | ${pct(first)}% | ${pct(second)}% | ${pct(draw)}% | ${(plySum / decided / 2).toFixed(1)} | ${(br / brN).toFixed(2)} | ${P.length} | ${(S / 1e6).toFixed(2)} M |`);
}

const n = Number(process.argv[2] ?? 5);
const names = (process.argv[3] ?? Object.keys(CONFIGS).join('|')).split('|');
console.log(`| configurazione (altezza ${n}) | vince chi muove | vince l'altro | patta | mosse medie | mosse per turno | ordini | stati |`);
console.log('|---|---|---|---|---|---|---|---|');
for (const nm of names) {
  const t0 = Date.now();
  run(n, nm, CONFIGS[nm]);
  console.error(`  (${nm}: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
