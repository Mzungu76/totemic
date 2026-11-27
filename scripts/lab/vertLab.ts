/**
 * Laboratorio «Advanced: spostamenti verticali». Il gioco Classico (gruppi che ruotano) resta com'è; qui si prova ad aggiungere lo scambio
 * di due blocchi adiacenti e si misura con l'analisi a ritroso (vince / perde / patta) su tutti gli stati. Le regole che lasciano mosse
 * reversibili senza limite producono partite infinite (patta): si cercano le versioni che restano finite.
 *
 * Uso: npx tsx scripts/lab/vertLab.ts <altezza> [variante|variante|...]
 */
import { totemFor } from '../../src/domain/model/constants';
import { groupInfo, isFinished, isValidStart } from '../../src/domain/interlock/model';

const mod6 = (x: number) => ((x % 6) + 6) % 6;
interface Next {
  o: number[];
  aux: number;
}
interface Variant {
  aux: number; // numero di valori di aux
  init: (n: number) => number;
  moves: (o: number[], aux: number, n: number) => Next[];
}

const glued = (o: readonly number[], i: number): boolean => (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i] === o[i + 1]);

function rotations(o: number[], mapAux: (a: number) => number, aux: number): Next[] {
  const out: Next[] = [];
  const seen = new Set<number>();
  for (let p = 0; p < o.length; p++) {
    const g = groupInfo(o, p);
    if (seen.has(g.lo)) continue;
    seen.add(g.lo);
    if (g.anchored) continue;
    for (let s = 1; s <= g.max; s++) {
      const o2 = [...o];
      for (let j = g.lo; j <= g.hi; j++) o2[j] = mod6(o2[j] + s);
      out.push({ o: o2, aux: mapAux(aux) });
    }
  }
  return out;
}
const swap = (o: number[], p: number): number[] => {
  const r = [...o];
  [r[p], r[p + 1]] = [r[p + 1], r[p]];
  return r;
};

/** Gettoni: ognuno ha K scambi in tutto (aux = [miei][suoi] dal punto di vista di chi muove). */
const tokens = (K: number, noBreak: boolean): Variant => ({
  aux: (K + 1) * (K + 1),
  init: () => K * (K + 1) + K,
  moves: (o, aux, n) => {
    const mine = Math.floor(aux / (K + 1));
    const theirs = aux % (K + 1);
    const flip = (m: number, t: number) => t * (K + 1) + m;
    const out = rotations(o, (a) => flip(Math.floor(a / (K + 1)), a % (K + 1)), aux);
    if (mine > 0) for (let p = 0; p < n - 1; p++) if (!noBreak || (!glued(o, p) && !glued(o, p + 1))) out.push({ o: swap(o, p), aux: flip(mine - 1, theirs) });
    return out;
  },
});

/** Scambio libero senza limite (reversibile: può non finire mai). */
const free = (noBreak: boolean): Variant => ({
  aux: 1,
  init: () => 0,
  moves: (o, _a, n) => {
    const out = rotations(o, (a) => a, 0);
    for (let p = 0; p < n - 1; p++) if (!noBreak || (!glued(o, p) && !glued(o, p + 1))) out.push({ o: swap(o, p), aux: 0 });
    return out;
  },
});

/** Solo l'Aquila (il blocco in cima all'inizio) scende di un posto per volta: aux = posizione dell'Aquila. */
const eagleDown = (noBreak: boolean, maxSteps = 99): Variant => ({
  aux: 8,
  init: (n) => n - 1,
  moves: (o, e, n) => {
    const out = rotations(o, (a) => a, e);
    if (e > 0 && n - 1 - e < maxSteps && (!noBreak || (!glued(o, e) && !glued(o, e - 1)))) out.push({ o: swap(o, e - 1), aux: e - 1 });
    return out;
  },
});

/** Ogni blocco può essere spostato una volta sola (aux = maschera dei blocchi già spostati, per posizione). */
const onceEach = (noBreak: boolean): Variant => ({
  aux: 64,
  init: () => 0,
  moves: (o, mask, n) => {
    const out = rotations(o, (a) => a, mask);
    for (let p = 0; p < n - 1; p++) {
      if ((mask >> p) & 1 || (mask >> (p + 1)) & 1) continue;
      if (noBreak && (glued(o, p) || glued(o, p + 1))) continue;
      out.push({ o: swap(o, p), aux: mask | (1 << p) | (1 << (p + 1)) });
    }
    return out;
  },
});

/**
 * Scambio che allinea: si può scambiare due blocchi adiacenti solo se i legami chiusi aumentano. Con `keep` non se ne può spezzare nessuno.
 * I legami chiusi non diminuiscono mai (le rotazioni non ne rompono) e ogni scambio ne aggiunge: la partita resta finita.
 */
const links = (o: readonly number[]): boolean[] => o.map((v, i) => (i === 0 ? v === 0 : v === o[i - 1]));
const aligningSwap = (keep: boolean): Variant => ({
  aux: 1,
  init: () => 0,
  moves: (o, _a, n) => {
    const out = rotations(o, (a) => a, 0);
    const before = links(o);
    const nb = before.filter(Boolean).length;
    for (let p = 0; p < n - 1; p++) {
      const o2 = swap(o, p);
      const after = links(o2);
      const na = after.filter(Boolean).length;
      if (na <= nb) continue;
      if (keep && before.some((b, i) => b && !after[i])) continue;
      out.push({ o: o2, aux: 0 });
    }
    return out;
  },
});

/** Uno scambio in tutta la partita, condiviso tra i due giocatori, tra due blocchi adiacenti qualsiasi (aux: 1 = ancora disponibile). */
const oneShared = (noBreak: boolean): Variant => ({
  aux: 2,
  init: () => 1,
  moves: (o, a, n) => {
    const out = rotations(o, (x) => x, a);
    if (a === 1) for (let p = 0; p < n - 1; p++) if (!noBreak || (!glued(o, p) && !glued(o, p + 1))) out.push({ o: swap(o, p), aux: 0 });
    return out;
  },
});

/**
 * L'Aquila (all'inizio il blocco in cima) si sposta dove vuole nel totem tenendo il proprio orientamento: gli altri blocchi scorrono e i legami
 * che c'erano possono spezzarsi. Solo se l'Aquila non è allineata (né col blocco sotto o sopra, né col Fuoco se è alla base).
 * `once`: una volta sola in tutta la partita, condivisa (chi la usa la toglie all'avversario). aux = posizione dell'Aquila (+ 8 se già usata).
 */
const eagleFly = (once: boolean, requireFree = true): Variant => ({
  aux: 16,
  init: (n) => n - 1,
  moves: (o, aux, n) => {
    const e = aux % 8;
    const used = aux >= 8;
    const out = rotations(o, (a) => a, aux);
    if ((!requireFree || !glued(o, e)) && !(once && used)) {
      for (let t = 0; t < n; t++) {
        if (t === e) continue;
        const o2 = o.filter((_, i) => i !== e);
        o2.splice(t, 0, o[e]);
        out.push({ o: o2, aux: t + (once ? 8 : 0) });
      }
    }
    return out;
  },
});

/**
 * L'Aquila si sposta (finché non è allineata) ma deve «incastrarsi»: atterra solo dove resta allineata con un vicino (`dock`), oppure solo se i legami
 * chiusi del totem aumentano (`gain`). Così ogni spostamento fa crescere gli allineamenti e la partita resta finita.
 */
const eagleDock = (mode: 'dock' | 'gain'): Variant => ({
  aux: 8,
  init: (n) => n - 1,
  moves: (o, e, n) => {
    const out = rotations(o, (a) => a, e);
    if (!glued(o, e)) {
      const before = links(o).filter(Boolean).length;
      for (let t = 0; t < n; t++) {
        if (t === e) continue;
        const o2 = o.filter((_, i) => i !== e);
        o2.splice(t, 0, o[e]);
        const ok = mode === 'dock' ? glued(o2, t) : links(o2).filter(Boolean).length > before;
        if (ok) out.push({ o: o2, aux: t });
      }
    }
    return out;
  },
});

/** Aquila ovunque (non allineata): al più K spostamenti in tutta la partita, condivisi (`shared`), oppure 1 a testa (`each`). */
const eagleBudget = (mode: 'shared' | 'each', K: number): Variant => ({
  aux: 8 * (mode === 'shared' ? K + 1 : 4),
  init: (n) => n - 1 + 8 * (mode === 'shared' ? 0 : 3),
  moves: (o, aux, n) => {
    const e = aux % 8;
    const b = Math.floor(aux / 8);
    const flipTok = (t: number) => ((t & 1) << 1) | (t >> 1); // scambia «miei» e «suoi»
    const out: Next[] = rotations(o, (a) => (mode === 'shared' ? a : (a % 8) + 8 * flipTok(Math.floor(a / 8))), aux);
    const canUse = mode === 'shared' ? b < K : (b & 2) !== 0;
    if (canUse && !glued(o, e)) {
      for (let t = 0; t < n; t++) {
        if (t === e) continue;
        const o2 = o.filter((_, i) => i !== e);
        o2.splice(t, 0, o[e]);
        const nb = mode === 'shared' ? b + 1 : flipTok(b & 1);
        out.push({ o: o2, aux: t + 8 * nb });
      }
    }
    return out;
  },
});

/**
 * Gerarchia di influenza: orso → bisonte → puma → lupo → gufo (l'Aquila ne è fuori). Quando ruoti un gruppo che contiene un animale influente,
 * puoi (o devi, in modalità `auto`) ruotare anche il gruppo dell'animale influenzato: di 1 scatto (`one`) o dello stesso numero di scatti (`same`).
 * Il secondo movimento si applica dopo il primo e deve essere legale (nei limiti dell'allineamento); i movimenti restano tutti in avanti.
 */
const INFL: Record<string, string> = { bear: 'bison', bison: 'puma', puma: 'wolf', wolf: 'owl' };
/** Gerarchia che segue l'ordine nel totem (dal basso: orso, bisonte, lupo, puma, gufo): le influenze sono tra vicini. */
const INFL_STACK: Record<string, string> = { bear: 'bison', bison: 'wolf', wolf: 'puma', puma: 'owl' };
/** Catena a scelta: ogni anello della gerarchia si può far scattare (o fermare) in cascata, di 1 scatto per animale influenzato. */
function chain(map: Record<string, string>): Variant {
  return {
    aux: 1,
    init: () => 0,
    moves: (o, _a, n) => {
      const order = totemFor(n) as readonly string[];
      const out: Next[] = [];
      const seen = new Set<number>();
      const key = (x: number[]) => x.reduce((c, v, i) => c + v * 6 ** i, 0);
      const expand = (cur: number[], moved: Set<number>, depth: number) => {
        const k = key(cur);
        if (seen.has(k)) return;
        seen.add(k);
        out.push({ o: cur, aux: 0 });
        if (depth >= 4) return;
        for (const j of [...moved]) {
          const to = map[order[j]];
          const q = to ? order.indexOf(to) : -1;
          if (q < 0 || moved.has(q)) continue;
          const gy = groupInfo(cur, q);
          if (gy.anchored || gy.max < 1) continue;
          const nxt = [...cur];
          const nm = new Set(moved);
          for (let t = gy.lo; t <= gy.hi; t++) {
            nxt[t] = mod6(nxt[t] + 1);
            nm.add(t);
          }
          expand(nxt, nm, depth + 1);
        }
      };
      const seenG = new Set<number>();
      for (let p = 0; p < n; p++) {
        const g = groupInfo(o, p);
        if (seenG.has(g.lo) || g.anchored) continue;
        seenG.add(g.lo);
        for (let st = 1; st <= g.max; st++) {
          const o1 = [...o];
          const moved = new Set<number>();
          for (let j = g.lo; j <= g.hi; j++) {
            o1[j] = mod6(o1[j] + st);
            moved.add(j);
          }
          expand(o1, moved, 0);
        }
      }
      return out;
    },
  };
}


/** Stati raggiungibili con una rotazione più l'eventuale trascinamento del gruppo influenzato, dato l'ordine corrente degli animali. */
function rotationsWithInfluence(o: number[], n: number, order: readonly string[], kind: 'one' | 'same', map: Record<string, string>): number[][] {
  const out: number[][] = [];
  const seen = new Set<number>();
  const key = (x: number[]) => x.reduce((c, v, i) => c + v * 6 ** i, 0);
  const add = (x: number[]) => {
    const k = key(x);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(x);
    }
  };
  const seenG = new Set<number>();
  for (let p = 0; p < n; p++) {
    const g = groupInfo(o, p);
    if (seenG.has(g.lo) || g.anchored) continue;
    seenG.add(g.lo);
    for (let st = 1; st <= g.max; st++) {
      const o1 = [...o];
      for (let j = g.lo; j <= g.hi; j++) o1[j] = mod6(o1[j] + st);
      add(o1);
      const targets: number[] = [];
      for (let j = g.lo; j <= g.hi; j++) {
        const to = map[order[j]];
        const q = to ? order.indexOf(to) : -1;
        if (q >= 0 && (q < g.lo || q > g.hi) && !targets.includes(q)) targets.push(q);
      }
      for (const q of targets) {
        const gy = groupInfo(o1, q);
        const cs = kind === 'one' ? 1 : st;
        if (gy.anchored || cs > gy.max) continue;
        const o2 = [...o1];
        for (let j = gy.lo; j <= gy.hi; j++) o2[j] = mod6(o2[j] + cs);
        add(o2);
      }
    }
  }
  return out;
}

/**
 * Influenza (orso → bisonte → puma → lupo → gufo) più l'Aquila che si sposta una volta, come definito: ovunque, tenendo l'orientamento, spezzando legami,
 * solo se non è allineata, una volta in tutta la partita (condivisa). aux = posizione dell'Aquila (+ 8 se già usata). Gli altri animali restano nel loro ordine
 * e l'Aquila si inserisce dove va: la gerarchia segue gli animali, non le posizioni.
 */
function combo(kind: 'one' | 'same'): Variant {
  return {
    aux: 16,
    init: (n) => n - 1,
    moves: (o, aux, n) => {
      const e = aux % 8;
      const used = aux >= 8;
      const others = (totemFor(n) as readonly string[]).filter((a) => a !== 'eagle');
      const order = [...others.slice(0, e), 'eagle', ...others.slice(e)];
      const out: Next[] = rotationsWithInfluence(o, n, order, kind, INFL).map((x) => ({ o: x, aux }));
      if (!used && !glued(o, e)) {
        for (let t = 0; t < n; t++) {
          if (t === e) continue;
          const o2 = o.filter((_, i) => i !== e);
          o2.splice(t, 0, o[e]);
          out.push({ o: o2, aux: t + 8 });
        }
      }
      return out;
    },
  };
}

function influence(kind: 'one' | 'same', auto: boolean, rev = false, map: Record<string, string> = INFL): Variant {
  return {
    aux: 1,
    init: () => 0,
    moves: (o, _a, n) => {
      const order = totemFor(n) as readonly string[];
      const pos = (name: string) => order.indexOf(name);
      const out: Next[] = [];
      const seen = new Set<number>();
      const seenG = new Set<number>();
      for (let p = 0; p < n; p++) {
        const g = groupInfo(o, p);
        if (seenG.has(g.lo)) continue;
        seenG.add(g.lo);
        if (g.anchored) continue;
        for (let st = 1; st <= g.max; st++) {
          const o1 = [...o];
          for (let j = g.lo; j <= g.hi; j++) o1[j] = mod6(o1[j] + st);
          // animali influenti nel gruppo mosso → gruppi influenzati
          const targets: number[] = [];
          for (let j = g.lo; j <= g.hi; j++) {
            const from = rev ? Object.keys(map).find((k) => map[k] === order[j]) : order[j];
            const to = rev ? from : map[order[j]];
            const q = to ? pos(rev ? to : to) : -1;
            if (q >= 0 && (q < g.lo || q > g.hi) && !targets.includes(q)) targets.push(q);
          }
          let applied = false;
          for (const q of targets) {
            const gy = groupInfo(o1, q);
            if (gy.anchored) continue;
            const cs = kind === 'one' ? 1 : st;
            if (cs > gy.max) continue;
            const o2 = [...o1];
            for (let j = gy.lo; j <= gy.hi; j++) o2[j] = mod6(o2[j] + cs);
            const key = o2.reduce((c, x, i) => c + x * 6 ** i, 0);
            if (!seen.has(key)) {
              seen.add(key);
              out.push({ o: o2, aux: 0 });
            }
            applied = true;
          }
          if (!(auto && applied)) {
            const key = o1.reduce((c, x, i) => c + x * 6 ** i, 0);
            if (!seen.has(key)) {
              seen.add(key);
              out.push({ o: o1, aux: 0 });
            }
          }
        }
      }
      return out;
    },
  };
}

const VARIANTS: Record<string, Variant> = {
  'influenza di 1 + Aquila una volta': combo('one'),
  'influenza stesso numero + Aquila una volta': combo('same'),
  'influenza a catena (a scelta, ogni anello)': chain(INFL),
  'influenza tra vicini nel totem: trascina di 1 (a scelta)': influence('one', false, false, INFL_STACK),
  'influenza a catena tra vicini (a scelta)': chain(INFL_STACK),
  'influenza: trascina di 1 (a scelta)': influence('one', false),
  'influenza: trascina dello stesso numero (a scelta)': influence('same', false),
  'influenza: trascina di 1 (automatico)': influence('one', true),
  'influenza: trascina dello stesso numero (automatico)': influence('same', true),
  'Aquila ovunque, una volta (anche se allineata)': eagleFly(true, false),
  'Aquila ovunque, al più 2 volte (condivise)': eagleBudget('shared', 2),
  'Aquila ovunque, al più 3 volte (condivise)': eagleBudget('shared', 3),
  'Aquila ovunque, una volta a testa': eagleBudget('each', 1),
  'Aquila sempre, ma deve incastrarsi (atterra allineata)': eagleDock('dock'),
  'Aquila sempre, ma gli allineamenti devono aumentare': eagleDock('gain'),
  'Aquila ovunque, una volta (solo se non allineata)': eagleFly(true),
  'Aquila ovunque, sempre (finché non allineata)': eagleFly(false),
  'uno scambio in tutta la partita': oneShared(false),
  'uno scambio in tutta la partita, senza spezzare': oneShared(true),
  'Aquila giù al più 1 posto': eagleDown(false, 1),
  'Aquila giù al più 2 posti': eagleDown(false, 2),
  'Aquila giù al più 3 posti': eagleDown(false, 3),
  'Aquila giù al più 2 posti, senza spezzare': eagleDown(true, 2),
  'Aquila giù al più 3 posti, senza spezzare': eagleDown(true, 3),
  'scambio che allinea (non spezza)': aligningSwap(true),
  'scambio che allinea (può spezzare)': aligningSwap(false),
  classico: { aux: 1, init: () => 0, moves: (o) => rotations(o, (a) => a, 0) },
  'scambio libero': free(false),
  'scambio libero, senza spezzare': free(true),
  '1 scambio a testa': tokens(1, false),
  '1 scambio a testa, senza spezzare': tokens(1, true),
  '2 scambi a testa': tokens(2, false),
  '2 scambi a testa, senza spezzare': tokens(2, true),
  'Aquila solo in giù': eagleDown(false),
  'Aquila solo in giù, senza spezzare': eagleDown(true),
  'ogni blocco una volta': onceEach(false),
};

function run(n: number, name: string, v: Variant, baseline: Uint8Array | null) {
  const six = 6 ** n;
  const S = v.aux * six;
  const decode = (c: number) => Array.from({ length: n }, (_, i) => Math.floor(c / 6 ** i) % 6);
  const code = (o: readonly number[]) => o.reduce((c, x, i) => c + x * 6 ** i, 0);
  const start = new Int32Array(S + 1);
  let edges = new Int32Array(1 << 22);
  let ne = 0;
  for (let s = 0; s < S; s++) {
    start[s] = ne;
    const aux = Math.floor(s / six);
    const o = decode(s % six);
    if (isFinished(o)) continue;
    const seen = new Set<number>();
    for (const m of v.moves(o, aux, n)) {
      const t = m.aux * six + code(m.o);
      if (t !== s && !seen.has(t)) {
        seen.add(t);
        if (ne === edges.length) {
          const e2 = new Int32Array(edges.length * 2);
          e2.set(edges);
          edges = e2;
        }
        edges[ne++] = t;
      }
    }
  }
  start[S] = ne;
  const indeg = new Int32Array(S + 1);
  for (let i = 0; i < ne; i++) indeg[edges[i] + 1]++;
  for (let i = 0; i < S; i++) indeg[i + 1] += indeg[i];
  const pred = new Int32Array(ne);
  const fill = indeg.slice(0, S);
  for (let s = 0; s < S; s++) for (let k = start[s]; k < start[s + 1]; k++) pred[fill[edges[k]]++] = s;
  const res = new Uint8Array(S);
  const plies = new Uint16Array(S);
  const cnt = new Int32Array(S);
  const q = new Int32Array(S);
  let qh = 0, qt = 0;
  for (let s = 0; s < S; s++) {
    cnt[s] = start[s + 1] - start[s];
    if (cnt[s] === 0) {
      res[s] = 2;
      q[qt++] = s;
    }
  }
  while (qh < qt) {
    const s = q[qh++];
    for (let k = indeg[s]; k < indeg[s + 1]; k++) {
      const p = pred[k];
      if (res[p]) continue;
      if (res[s] === 2) {
        res[p] = 1;
        plies[p] = plies[s] + 1;
        q[qt++] = p;
      } else if (--cnt[p] === 0) {
        res[p] = 2;
        plies[p] = plies[s] + 1;
        q[qt++] = p;
      }
    }
  }
  // partite perfette contro perfette dalle partenze valide (un campione a 6 blocchi): scelte lungo il percorso
  const a1 = v.init(n) * six;
  let pTurns = 0, pLegal = 0, wTurns = 0, wLegal = 0, wWin = 0, wUniq = 0, pGames = 0, pPlies = 0;
  const stride = n === 6 ? 9 : 1;
  for (let c = 0; c < six; c += stride) {
    if (!isValidStart(decode(c))) continue;
    let st = a1 + c;
    if (!res[st]) continue;
    pGames++;
    for (let g = 0; g < 600; g++) {
      const k0 = start[st], k1 = start[st + 1];
      if (k0 === k1 || !res[st]) break;
      const succ = Array.from(edges.subarray(k0, k1));
      pTurns++;
      pLegal += succ.length;
      let pick: number;
      if (res[st] === 1) {
        const wins = succ.filter((t) => res[t] === 2);
        wTurns++;
        wLegal += succ.length;
        wWin += wins.length;
        if (wins.length === 1) wUniq++;
        pick = wins.sort((a, b) => plies[a] - plies[b])[0];
      } else {
        pick = succ.sort((a, b) => plies[b] - plies[a])[0];
      }
      pPlies++;
      st = pick;
    }
  }
  console.log(`   percorso perfetto: durata ${(pPlies / pGames).toFixed(1)} mezzi turni · scelte per turno ${(pLegal / pTurns).toFixed(1)} · per chi vince: ${(wLegal / wTurns).toFixed(1)} mosse, ${(wWin / wTurns).toFixed(2)} vincenti, mossa unica nel ${((100 * wUniq) / wTurns).toFixed(0)}% dei turni`);
  const a0 = v.init(n) * six;
  let tot = 0, win = 0, lose = 0, draw = 0, flips = 0, plySum = 0, dec = 0, br = 0;
  const outRes = new Uint8Array(six);
  for (let c = 0; c < six; c++) {
    const o = decode(c);
    if (!isValidStart(o)) continue;
    tot++;
    const r = res[a0 + c];
    outRes[c] = r;
    if (r === 1) win++;
    else if (r === 2) lose++;
    else draw++;
    if (r) {
      plySum += plies[a0 + c];
      dec++;
    }
    br += start[a0 + c + 1] - start[a0 + c];
    if (baseline && baseline[c] !== r) flips++;
  }
  const pct = (x: number) => ((100 * x) / tot).toFixed(1);
  console.log(`| ${name} | ${pct(win)}% | ${pct(lose)}% | ${pct(draw)}% | ${baseline ? pct(flips) + '%' : '–'} | ${(plySum / Math.max(1, dec)).toFixed(1)} | ${(br / tot).toFixed(1)} | ${(S / 1e6).toFixed(2)} M |`);
  return outRes;
}

const n = Number(process.argv[2] ?? 5);
const names = (process.argv[3] ?? Object.keys(VARIANTS).join('|')).split('|');
console.log(`| variante (altezza ${n}) | vince chi muove | perde | patta | esiti cambiati | mezzi turni | mosse per turno | stati |`);
console.log('|---|---|---|---|---|---|---|---|');
let base: Uint8Array | null = null;
const results: Record<string, Uint8Array> = {};
for (const nm of names) {
  const t0 = Date.now();
  const r = run(n, nm, VARIANTS[nm], base);
  results[nm] = r;
  if (nm === 'classico') base = r;
  console.error(`  (${nm}: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
// quanto una regola aggiunge all'altra: partenze in cui l'esito del gioco completo differisce da quello con una sola delle due
const diff = (a: string, b: string) => {
  const x = results[a], y = results[b];
  if (!x || !y) return;
  let tot = 0, d = 0;
  for (let c = 0; c < x.length; c++) {
    if (!isValidStart(Array.from({ length: n }, (_, i) => Math.floor(c / 6 ** i) % 6))) continue;
    tot++;
    if (x[c] !== y[c]) d++;
  }
  console.log(`  ${a}  ≠  ${b}: ${((100 * d) / tot).toFixed(1)}% delle partenze`);
};
for (const nm of names.filter((x) => x.includes('+ Aquila'))) {
  diff(nm, 'influenza: trascina di 1 (a scelta)');
  diff(nm, 'Aquila ovunque, una volta (solo se non allineata)');
}
