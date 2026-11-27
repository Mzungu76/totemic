/**
 * Movimenti permanenti per animale (facoltativi, alternativi alla mossa normale). Solutore retrogrado esatto (pareggi inclusi).
 *  - Aquila: se la sua testa non è allineata scende di quanti posti vuole (spezza legami; i blocchi scavalcati salgono di uno).
 *  - Gufo:   se la sua testa non è allineata si sposta di UN posto (su o giù) scambiandosi col vicino.
 *  - Puma «Balzo»: da solo (testa non allineata) ruota oltre il primo allineamento, fino al secondo (o fino a 5 scatti).
 *  - Lupo:   può ruotare il proprio gruppo di 1 scatto in senso antiorario.
 *  - Orso:   invece di muovere, fa ruotare un altro gruppo fino a far guardare l'animale scelto nella direzione OPPOSTA alla faccia dell'Orso.
 *  - Bisonte: ruota di 1 (orario) il SOLO blocco sopra o sotto di sé (anche se incollato: lo stacca). Non tocca i gruppi ancorati al Fuoco.
 * Lo stato: posizioni di Aquila e Gufo + orientamenti; gli animali di terra restano nell'ordine di partenza.
 *
 * Uso: npx tsx scripts/lab/moveLab.ts <altezza> [ordineTerra es. bear,bison,wolf,puma] [varianti separate da |] [aquila,gufo posizioni iniziali]
 */
import { isValidStart } from '../../src/domain/interlock/model';

const mod6 = (x: number) => ((x % 6) + 6) % 6;
const BEAR = 0, BISON = 1, WOLF = 2, PUMA = 3, OWL = 4, EAGLE = 5;
const ID: Record<string, number> = { bear: BEAR, bison: BISON, wolf: WOLF, puma: PUMA, owl: OWL, eagle: EAGLE };

interface Flags {
  eagle: boolean; owl: boolean; owlBoth: boolean; puma: boolean; wolf: boolean; bear: boolean; bison: boolean;
  /** Versioni «riparate»: Puma solo fino al secondo allineamento; Lupo, Bisonte e Orso (libero di scavalcare gli arresti) una volta per partita, condivisi. */
  pumaExact?: boolean; wolfOnce?: boolean; bisonOnce?: boolean; bearFree?: boolean;
}
const OFF: Flags = { eagle: false, owl: false, owlBoth: true, puma: false, wolf: false, bear: false, bison: false };
const VARIANTS: Record<string, Flags> = {
  classico: OFF,
  '+aquila': { ...OFF, eagle: true },
  '+gufo': { ...OFF, owl: true },
  '+puma': { ...OFF, puma: true },
  '+lupo': { ...OFF, wolf: true },
  '+orso': { ...OFF, bear: true },
  '+bisonte': { ...OFF, bison: true },
  'solo uccelli': { ...OFF, eagle: true, owl: true },
  'solo terra': { ...OFF, puma: true, wolf: true, bear: true, bison: true },
  tutti: { eagle: true, owl: true, owlBoth: true, puma: true, wolf: true, bear: true, bison: true },
  '+gufo su': { ...OFF, owl: true, owlBoth: false },
  '+puma esatto': { ...OFF, puma: true, pumaExact: true },
  '+lupo 1 volta': { ...OFF, wolf: true, wolfOnce: true },
  '+bisonte 1 volta': { ...OFF, bison: true, bisonOnce: true },
  '+orso libero 1 volta': { ...OFF, bear: true, bearFree: true },
  riparata: { eagle: true, owl: true, owlBoth: false, puma: true, pumaExact: true, wolf: true, wolfOnce: true, bear: true, bearFree: true, bison: true, bisonOnce: true },
  'riparata senza aquila': { eagle: false, owl: true, owlBoth: false, puma: true, pumaExact: true, wolf: true, wolfOnce: true, bear: true, bearFree: true, bison: true, bisonOnce: true },
  'tutti (gufo solo su)': { eagle: true, owl: true, owlBoth: false, puma: true, wolf: true, bear: true, bison: true },
};

const N = Number(process.argv[2] ?? 6);
const P = 6 ** N;
const S = 8 * N * N * P;
const LAND_DEFAULT = ['bear', 'bison', 'wolf', 'puma'].slice(6 - N > 0 ? 6 - N : 0);

type Cb = (kind: number, steps: number, e: number, w: number, o: number[], u: number) => void;

class Engine {
  aAt: number[][][]; // [e][w][pos] = animale
  posOf: number[][][]; // [e][w][animale] = pos
  constructor(public land: number[], public f: Flags) {
    this.aAt = []; this.posOf = [];
    for (let e = 0; e < N; e++) {
      this.aAt.push([]); this.posOf.push([]);
      for (let w = 0; w < N; w++) {
        const a: number[] = []; const po: number[] = [];
        let k = 0;
        for (let p = 0; p < N; p++) {
          const an = p === e ? EAGLE : p === w ? OWL : land[k++];
          a.push(an); po[an] = p;
        }
        this.aAt[e].push(a); this.posOf[e].push(po);
      }
    }
  }
  gen(e: number, w: number, o: number[], u: number, cb: Cb) {
    const f = this.f;
    const po = this.posOf[e][w];
    const gLo: number[] = [], gHi: number[] = [], gMax: number[] = [], gAn: boolean[] = [], gOf: number[] = [];
    let lo = 0;
    while (lo < N) {
      let hi = lo;
      while (hi + 1 < N && o[hi + 1] === o[hi]) hi++;
      const anchored = lo === 0 && o[0] === 0;
      const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
      const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      const gi = gLo.length;
      gLo.push(lo); gHi.push(hi); gAn.push(anchored); gMax.push(anchored ? 0 : Math.min(below, above));
      for (let j = lo; j <= hi; j++) gOf[j] = gi;
      lo = hi + 1;
    }
    const rot = (g: number, s: number) => {
      const r = o.slice();
      for (let j = gLo[g]; j <= gHi[g]; j++) r[j] = mod6(r[j] + s);
      return r;
    };
    const G = gLo.length;
    for (let g = 0; g < G; g++) for (let s = 1; s <= gMax[g]; s++) cb(0, s, e, w, rot(g, s), u);
    if (f.wolf) {
      const g = gOf[po[WOLF]];
      if (!gAn[g] && !(f.wolfOnce && u & 1)) cb(1, 1, e, w, rot(g, 5), f.wolfOnce ? u | 1 : u);
    }
    if (f.puma) {
      const g = gOf[po[PUMA]];
      if (!gAn[g] && gLo[g] === gHi[g]) {
        const p = gLo[g];
        const dB = mod6((p === 0 ? 0 : o[p - 1]) - o[p]);
        const dA = p < N - 1 ? mod6(o[p + 1] - o[p]) : 99;
        const D = [...new Set([dB, dA].filter((x) => x < 99 && x > 0))].sort((a, b) => a - b);
        const from = D[0] + 1;
        const to = D.length >= 2 ? D[1] : 5;
        if (f.pumaExact) { if (D.length >= 2) cb(2, D[1], e, w, rot(g, D[1]), u); }
        else for (let s = from; s <= to; s++) cb(2, s, e, w, rot(g, s), u);
      }
    }
    if (f.bear && !(f.bearFree && u & 4)) {
      const b = po[BEAR];
      const gb = gOf[b];
      const seen = new Set<number>();
      for (let g = 0; g < G; g++) {
        if (g === gb || gAn[g]) continue;
        for (let x = gLo[g]; x <= gHi[g]; x++) {
          const s = mod6(o[b] + 3 - o[x]);
          if (s >= 1 && (f.bearFree || s <= gMax[g]) && !seen.has(g * 8 + s)) { seen.add(g * 8 + s); cb(3, s, e, w, rot(g, s), f.bearFree ? u | 4 : u); }
        }
      }
    }
    if (f.bison && !(f.bisonOnce && u & 2)) {
      const p = po[BISON];
      for (const t of [p - 1, p + 1]) {
        if (t < 0 || t >= N || gAn[gOf[t]]) continue;
        const r = o.slice(); r[t] = mod6(r[t] + 1);
        cb(4, 1, e, w, r, f.bisonOnce ? u | 2 : u);
      }
    }
    const unaligned = (p: number) => !(p === 0 ? o[0] === 0 : o[p] === o[p - 1]) && !(p < N - 1 && o[p] === o[p + 1]);
    if (f.eagle && unaligned(e)) {
      for (let k = 1; k <= e; k++) {
        const r = o.slice();
        const v = r[e];
        for (let j = e; j > e - k; j--) r[j] = r[j - 1];
        r[e - k] = v;
        cb(5, k, e - k, w >= e - k && w < e ? w + 1 : w, r, u);
      }
    }
    if (f.owl && unaligned(w)) {
      for (const d of f.owlBoth ? [1, -1] : [1]) {
        const p2 = w + d;
        if (p2 < 0 || p2 >= N) continue;
        const r = o.slice();
        [r[w], r[p2]] = [r[p2], r[w]];
        if (p2 === e) cb(6, d, w, p2, r, u);
        else cb(6, d, e, p2, r, u);
      }
    }
  }
}

const enc = (o: number[]) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
const dec = (c: number) => { const o: number[] = []; for (let i = 0; i < N; i++) { o.push(c % 6); c = Math.floor(c / 6); } return o; };

function solve(land: number[], f: Flags) {
  const eng = new Engine(land, f);
  const off = new Int32Array(S + 1);
  let edges = new Int32Array(1 << 24);
  let m = 0;
  for (let u = 0; u < 8; u++) for (let e = 0; e < N; e++) for (let w = 0; w < N; w++) {
    const base = ((u * N + e) * N + w) * P;
    for (let c = 0; c < P; c++) {
      const id = base + c;
      off[id] = m;
      if (e === w || c === 0) continue; // c = 0: tutto allineato = finito
      eng.gen(e, w, dec(c), u, (_k, _s, e2, w2, o2, u2) => {
        if (m === edges.length) { const x = new Int32Array(edges.length * 2); x.set(edges); edges = x; }
        edges[m++] = ((u2 * N + e2) * N + w2) * P + enc(o2);
      });
    }
  }
  off[S] = m;
  // offset di fine = inizio del successivo; gli stati saltati hanno lista vuota (off[id] = off[id+1]) -> ricalcola
  // (gli id non visitati sono già impostati in sequenza dal ciclo sopra)
  const indeg = new Int32Array(S + 1);
  for (let i = 0; i < m; i++) indeg[edges[i] + 1]++;
  for (let i = 0; i < S; i++) indeg[i + 1] += indeg[i];
  const rev = new Int32Array(m);
  const fill = indeg.slice(0, S);
  for (let id = 0; id < S; id++) for (let k = off[id]; k < off[id + 1]; k++) rev[fill[edges[k]]++] = id;
  const val = new Uint8Array(S); // 0 pareggio/ignoto, 1 vince chi muove, 2 perde
  const depth = new Int32Array(S);
  const cnt = new Int32Array(S);
  const queue = new Int32Array(S);
  let qh = 0, qt = 0;
  for (let u = 0; u < 8; u++) for (let e = 0; e < N; e++) for (let w = 0; w < N; w++) {
    if (e === w) continue;
    const base = ((u * N + e) * N + w) * P;
    for (let c = 0; c < P; c++) {
      const id = base + c;
      const deg = off[id + 1] - off[id];
      if (deg === 0) { val[id] = 2; queue[qt++] = id; } else cnt[id] = deg;
    }
  }
  while (qh < qt) {
    const j = queue[qh++];
    for (let k = indeg[j]; k < indeg[j + 1]; k++) {
      const i = rev[k];
      if (val[i]) continue;
      if (val[j] === 2) { val[i] = 1; depth[i] = depth[j] + 1; queue[qt++] = i; }
      else if (--cnt[i] === 0) { val[i] = 2; depth[i] = depth[j] + 1; queue[qt++] = i; }
    }
  }
  return { eng, val, depth, off, edges };
}

const starts: number[][] = [];
{
  const rec = (a: number[]) => {
    if (a.length === N) { if (isValidStart(a)) starts.push(a); return; }
    for (let x = 0; x < 6; x++) rec([...a, x]);
  };
  rec([]);
}

type Out = { best: 0 | 1 | 2; plies: number; moves: number };
function rootOutcomes(r: ReturnType<typeof solve>, e0: number, w0: number, firstOnly: boolean): Out[] {
  return starts.map((o) => {
    let win = Infinity, lose = 0, draw = false, moves = 0;
    r.eng.gen(e0, w0, o, 0, (k, s, e2, w2, o2, u2) => {
      if (firstOnly && !(k === 0 && s === 1)) return;
      moves++;
      const id = ((u2 * N + e2) * N + w2) * P + enc(o2);
      if (r.val[id] === 2) win = Math.min(win, r.depth[id] + 1);
      else if (r.val[id] === 1) lose = Math.max(lose, r.depth[id] + 1);
      else draw = true;
    });
    if (win < Infinity) return { best: 1, plies: win, moves };
    if (draw) return { best: 0, plies: 0, moves };
    return { best: 2, plies: lose, moves };
  });
}

if (!process.env.SCAN) {
  const landNames = (process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : LAND_DEFAULT) as string[];
  const land = landNames.map((x) => ID[x]);
  const names = (process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : 'classico|+aquila|+gufo|+puma|+lupo|+orso|+bisonte|solo uccelli|solo terra|tutti').split('|');
  const [e0, w0] = process.argv[5] ? process.argv[5].split(',').map(Number) : [N - 1, N - 2];
  console.log(`Altezza ${N}, animali di terra dal basso: ${landNames.join(' > ')}; Aquila in posizione ${e0}, Gufo in ${w0} (0 = base)`);
  let baseA: Out[] | null = null;
  console.log('| variante | 1° mossa a 1 scatto: chi inizia vince | patta | esiti cambiati | mezzi turni | 1° mossa libera: chi inizia vince | patta | mosse alla partenza |');
  console.log('|---|---|---|---|---|---|---|---|');
  for (const nm of names) {
    const t0 = Date.now();
    const r = solve(land, VARIANTS[nm]);
    const A = rootOutcomes(r, e0, w0, true);
    const B = rootOutcomes(r, e0, w0, false);
    if (!baseA) baseA = A;
    const T = A.length;
    const pct = (x: number) => ((100 * x) / T).toFixed(1) + '%';
    let wA = 0, dA = 0, fl = 0, pl = 0, pn = 0, wB = 0, dB = 0, mv = 0;
    A.forEach((x, i) => { if (x.best === 1) wA++; if (x.best === 0) dA++; if (x.best !== baseA![i].best) fl++; if (x.best) { pl += x.plies; pn++; } });
    B.forEach((x) => { if (x.best === 1) wB++; if (x.best === 0) dB++; mv += x.moves; });
    console.log(`| ${nm} | ${pct(wA)} | ${pct(dA)} | ${pct(fl)} | ${(pl / Math.max(pn, 1)).toFixed(1)} | ${pct(wB)} | ${pct(dB)} | ${(mv / T).toFixed(1)} |`);
    console.error(`  (${nm}: ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
}

// Scansione delle disposizioni iniziali: SCAN=<variante> npx tsx scripts/lab/moveLab.ts 6
if (process.env.SCAN) {
  const perms = (a: string[]): string[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
  const rows: { arr: string; a: number; d: number; len: number; b: number }[] = [];
  const ANI = ['orso', 'bisonte', 'lupo', 'puma', 'gufo', 'aquila'];
  for (const lp of perms(LAND_DEFAULT)) {
    const r = solve(lp.map((x) => ID[x]), VARIANTS[process.env.SCAN]);
    for (let e0 = 0; e0 < N; e0++) for (let w0 = 0; w0 < N; w0++) {
      if (e0 === w0) continue;
      const A = rootOutcomes(r, e0, w0, true);
      const B = rootOutcomes(r, e0, w0, false);
      let wa = 0, da = 0, pl = 0, pn = 0, wb = 0;
      A.forEach((x) => { if (x.best === 1) wa++; if (x.best === 0) da++; if (x.best) { pl += x.plies; pn++; } });
      B.forEach((x) => { if (x.best === 1) wb++; });
      const arr: string[] = []; let k = 0;
      for (let p = 0; p < N; p++) arr.push(p === e0 ? 'eagle' : p === w0 ? 'owl' : lp[k++]);
      rows.push({ arr: arr.join(' > '), a: (100 * wa) / A.length, d: (100 * da) / A.length, len: pl / Math.max(pn, 1), b: (100 * wb) / B.length });
    }
    console.error('classe', lp.join(','), 'fatta');
  }
  rows.sort((x, y) => Math.abs(x.a - 50) - Math.abs(y.a - 50));
  console.log('| disposizione (dal basso) | 1° mossa a 1 scatto: chi inizia vince | patta | mezzi turni | 1° mossa libera: chi inizia vince |');
  console.log('|---|---|---|---|---|');
  for (const x of rows.slice(0, 12)) console.log(`| ${x.arr} | ${x.a.toFixed(1)}% | ${x.d.toFixed(1)}% | ${x.len.toFixed(1)} | ${x.b.toFixed(1)}% |`);
  const dflt = rows.find((x) => x.arr === 'bear > bison > wolf > puma > owl > eagle');
  console.log('\nstandard:', JSON.stringify(dflt));
  const lens = rows.map((x) => x.len).sort((a, b) => a - b);
  console.log('mezzi turni min/mediana/max:', lens[0].toFixed(1), lens[lens.length >> 1].toFixed(1), lens[lens.length - 1].toFixed(1));
  console.log('chi inizia vince (1 scatto) min/max:', Math.min(...rows.map((x) => x.a)).toFixed(1), Math.max(...rows.map((x) => x.a)).toFixed(1));
}
