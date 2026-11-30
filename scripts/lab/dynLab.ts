/**
 * Laboratorio «dinamiche»: confronta, con gli stessi criteri, varianti di regola pensate contro il finale meccanico
 * (vedi docs/resoconto-dinamiche.md). Non tocca il gioco dell'app: usa solo `isValidStart`.
 *
 * Ogni variante è descritta da: stato = orientamenti + un numero «extra» (legami freschi, fase del Fuoco, punteggio…),
 * mosse legali, fine partita. Il solutore è retrogrado (vince / perde / patta con distanza), quindi regge anche le varianti
 * in cui il totem può tornare indietro (cicli = patta).
 *
 * Misure per variante (6 blocchi, tutte le partenze valide, prima mossa di un solo scatto):
 *  - chi inizia vince / patte / esiti cambiati rispetto al Classico / mezzi turni con gioco perfetto
 *  - Esperto del Classico: quanto vince chi gioca alla perfezione con le regole classiche (ignora la regola nuova) contro il perfetto
 *  - perfetto contro orizzonte 4 / 8 (chi vede solo k mezzi turni avanti): profondità
 *  - fase meccanica, in partite orizzonte 10 contro orizzonte 10: quota di mezzi turni con ≤2 collegamenti aperti e
 *    quota degli «errori decisivi» (mosse che ribaltano l'esito teorico) fatti con ≥4 collegamenti aperti
 *
 * Uso: npx tsx scripts/lab/dynLab.ts [variante,variante,...]   (senza argomenti: tutte)   SAMPLE=300 per le partite simulate
 */
import { isValidStart } from '../../src/domain/interlock/model';

const N = Number(process.env.N ?? 6); // N=5 per le varianti con molti stati (budget)
const P = 6 ** N;
const mod6 = (x: number) => ((x % 6) + 6) % 6;
const enc = (o: number[]) => { let c = 0; for (let i = N - 1; i >= 0; i--) c = c * 6 + o[i]; return c; };
const dec = (c: number) => { const o: number[] = []; for (let i = 0; i < N; i++) { o.push(c % 6); c = Math.floor(c / 6); } return o; };
/** Il legame i è tra il blocco i−1 e il blocco i (il legame 0 è tra la base e il Fuoco). */
const linkEq = (o: number[], i: number) => (i === 0 ? o[0] === 0 : o[i] === o[i - 1]);
const openLinks = (o: number[]) => { let c = 0; for (let i = 0; i < N; i++) if (!linkEq(o, i)) c++; return c; };
const allZero = (o: number[]) => o.every((x) => x === 0);

interface Mv { o: number[]; x: number; s: number }
interface Variant {
  name: string;
  /** direzione della Luna (punto fisso sopra il totem), se c'è */
  moon?: number;
  desc: string;
  x0: number;
  /** Mosse da (o, x). `first` = prima mossa della partita (solo un scatto). */
  moves(o: number[], x: number): Mv[];
  /** Fine partita per chi deve muovere: 'L' ha perso, 'W' ha vinto, null si continua. */
  end(o: number[], x: number): 'L' | 'W' | null;
}

/**
 * Rotazioni con regole classiche, generalizzate: `cut(i)` = il legame i non incolla (anche se uguale); `cap(g)` = massimo di scatti
 * per un gruppo di g blocchi. Restituisce anche quali legami la mossa ha chiuso.
 */
function rotations(o: number[], cut: (i: number) => boolean, cap: (size: number) => number, cb: (o2: number[], s: number, closed: number[]) => void, passFire = false) {
  let lo = 0;
  while (lo < N) {
    let hi = lo;
    while (hi + 1 < N && o[hi + 1] === o[lo] && !cut(hi + 1)) hi++;
    const anchored = lo === 0 && o[0] === 0 && !cut(0);
    if (!anchored) {
      const below = passFire && lo === 0 ? 99 : mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]) || 6;
      const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) || 6 : 99;
      const max = Math.min(below, above, 5, cap(hi - lo + 1));
      for (let s = 1; s <= max; s++) {
        const r = o.slice();
        for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s);
        const closed: number[] = [];
        if (s === below) closed.push(lo);
        if (s === above) closed.push(hi + 1);
        cb(r, s, closed);
      }
    }
    lo = hi + 1;
  }
}
const rot = (o: number[], lo: number, hi: number, st: number) => { const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + st); return r; };
const noCut = () => false;
const noCap = () => 99;
const plain = (o: number[], cap: (g: number) => number = noCap, passFire = false): Mv[] => { const out: Mv[] = []; rotations(o, noCut, cap, (o2, s) => out.push({ o: o2, x: 0, s }), passFire); return out; };

// ───────────── Motori: Classico e Sonno (regola dell'app) ─────────────
interface Rules {
  /** massimo di scatti per un gruppo di g blocchi */
  cap?: (g: number, lo?: number, hi?: number) => number;
  /** mossa vietata (se ce ne sono altre): da o a o2 */
  forbid?: (o: number[], o2: number[]) => boolean;
  misere?: boolean;
  /** direzione della Luna (punto fisso sopra il totem): vedi le varianti «luna» */
  moon?: number;
  /** il Fuoco non ferma la base (la si può girare oltre): serve con il divieto di fermarsi sul Fuoco */
  passFire?: boolean;
  /** il Fuoco ferma qualunque gruppo (non solo la base): vedi «fuocoOvunque» */
  fireAll?: boolean;
}
const applyForbid = (o: number[], all: Mv[], r: Rules) => {
  if (!r.forbid) return all;
  const ok = all.filter((m) => m.s === 0 || !r.forbid!(o, m.o));
  return ok.length ? ok : all;
};
const endOf = (r: Rules) => (o: number[]) => (allZero(o) ? (r.misere ? 'W' : 'L') : null);

function classicVariant(name: string, desc: string, r: Rules = {}): Variant {
  return { name, desc, x0: 0, moves: (o) => applyForbid(o, plain(o, r.cap ?? noCap, !!r.passFire), r), end: endOf(r) };
}

/**
 * Sonno come nell'app (src/domain/interlock/sleep.ts): un sonno a testa, al posto di girare, mai alla prima mossa; ogni animale si
 * addormenta una sola volta per partita (da chiunque); il dormiente non esiste durante la mossa dell'avversario (sopra di lui nessun
 * limite dal basso e niente Fuoco; massimo 5 scatti), poi si sveglia. Chi non ha mosse perde (nell'app salta il turno: caso raro).
 * x = (dormiente + 1) + 7·(io ho usato il sonno + 2·l'altro lo ha usato) + 28·(maschera degli animali già addormentati).
 */
function sleepRot(o: number[], sl: number, cap: (g: number, lo?: number, hi?: number) => number, cb: (o2: number[], s: number) => void, passFire = false, moon = -1, fireAll = false) {
  const topAwake = sl === N - 1 ? N - 2 : N - 1; // la Luna guarda la testa più alta sveglia
  const lower: number[] = [], upper: number[] = [];
  for (let i = 0; i < N; i++) if (i !== sl) (sl >= 0 && i > sl ? upper : lower).push(i);
  for (const up of [lower, upper]) {
    if (!up.length) continue;
    const fromBase = up[0] === 0;
    let a = 0;
    while (a < up.length) {
      let b = a;
      while (b + 1 < up.length && o[up[b + 1]] === o[up[a]]) b++;
      const hasMoon = moon >= 0 && b === up.length - 1 && up[b] === topAwake;
      const frozen = fireAll ? o[up[a]] === 0 : fromBase && a === 0 && o[up[0]] === 0;
      if (!frozen && !(hasMoon && o[up[b]] === moon)) {
        const below = a === 0 && (!fromBase || passFire) ? 99 : mod6((a === 0 ? 0 : o[up[a - 1]]) - o[up[a]]);
        const above = b < up.length - 1 ? mod6(o[up[b + 1]] - o[up[b]]) : hasMoon ? mod6(moon - o[up[b]]) : 99;
        const max = Math.min(below, above, 5, cap(b - a + 1, up[a], up[b]), fireAll ? mod6(0 - o[up[a]]) : 99);
        for (let s = 1; s <= max; s++) { const r = o.slice(); for (let j = a; j <= b; j++) r[up[j]] = mod6(r[up[j]] + s); cb(r, s); }
      }
      a = b + 1;
    }
  }
}
function sleepVariant(name: string, desc: string, r: Rules = {}): Variant {
  return {
    name, desc, x0: 0,
    ...(r.moon !== undefined ? { moon: r.moon } : {}),
    end: r.moon === undefined ? endOf(r) : (o: number[]) => { let any = false; sleepRot(o, -1, noCap, () => { any = true; }, false, r.moon); return any ? null : 'L'; },
    moves: (o, x) => {
      const sl = (x % 7) - 1, uM = Math.floor(x / 7) % 2, uO = Math.floor(x / 14) % 2, mask = Math.floor(x / 28);
      const out: Mv[] = [];
      sleepRot(o, sl, r.cap ?? noCap, (o2, s) => out.push({ o: o2, x: 0 + 7 * (uO + 2 * uM) + 28 * mask, s }), !!r.passFire, r.moon ?? -1, !!r.fireAll);
      if (!uM && sl < 0) for (let i = 0; i < N; i++) if (!(mask & (1 << i))) out.push({ o, x: i + 1 + 7 * (uO + 2 * 1) + 28 * (mask | (1 << i)), s: 0 });
      return applyForbid(o, out, r);
    },
  };
}

/**
 * Anello + Sonno: l'animale che dorme non esiste (nessun legame con lui, sopra di lui non c'è nulla sotto né il Fuoco); l'Aquila (la testa più alta sveglia)
 * ha come vicina la testa più bassa sveglia. Un gruppo = teste sveglie adiacenti uguali, più la coppia anello se uguale. Massimo 5 scatti.
 * x = (dormiente + 1) + 7·(io ho usato il sonno + 2·l'altro) + 28·(maschera degli animali già addormentati), come `sleepVariant`.
 */
function ringSleepVariant(name: string, desc: string, fl: boolean, allowSleep: boolean): Variant {
  return {
    name, desc, x0: 0, end: (o) => (allZero(o) ? 'L' : null),
    moves: (o, x) => {
      const sl = (x % 7) - 1, uM = Math.floor(x / 7) % 2, uO = Math.floor(x / 14) % 2, mask = Math.floor(x / 28);
      const awake: number[] = []; for (let i = 0; i < N; i++) if (i !== sl) awake.push(i);
      const lowest = awake[0], highest = awake[awake.length - 1];
      const adj = (i: number): number[] => { const r: number[] = []; if (i - 1 >= 0 && i - 1 !== sl) r.push(i - 1); if (i + 1 < N && i + 1 !== sl) r.push(i + 1); if (i === highest && lowest !== highest) r.push(lowest); if (i === lowest && lowest !== highest) r.push(highest); return r; };
      // gruppi: componenti connesse per uguaglianza
      const compOf = new Array(N).fill(-1); const comps: number[][] = [];
      for (const i of awake) {
        if (compOf[i] >= 0) continue;
        const stack = [i]; compOf[i] = comps.length; const mem: number[] = [];
        while (stack.length) { const u = stack.pop()!; mem.push(u); for (const v of adj(u)) if (compOf[v] < 0 && o[v] === o[u]) { compOf[v] = comps.length; stack.push(v); } }
        comps.push(mem);
      }
      const out: Mv[] = [], held: Mv[] = [];
      for (const mem of comps) {
        if (mem.includes(0) && sl !== 0 && o[0] === 0) continue; // ancorato al Fuoco
        let max = 5;
        for (const i of mem) {
          for (const j of adj(i)) if (!mem.includes(j)) max = Math.min(max, mod6(o[j] - o[i]));
          if (i === 0 && sl !== 0) max = Math.min(max, mod6(0 - o[0]));
        }
        for (let st = 1; st <= max; st++) {
          const o2 = o.slice(); for (const i of mem) o2[i] = mod6(o2[i] + st);
          const lands = fl && sl !== 0 && o[0] !== 0 && o2[0] === 0 && !allZero(o2);
          (lands ? held : out).push({ o: o2, x: 7 * (uO + 2 * uM) * 0 + 7 * (uO + 2 * uM) + 28 * mask, s: st });
        }
      }
      if (allowSleep && !uM && sl < 0) for (let i = 0; i < N; i++) if (!(mask & (1 << i))) out.push({ o, x: i + 1 + 7 * (uO + 2) + 28 * (mask | (1 << i)), s: 0 });
      return out.length ? out : held;
    },
  };
}
/** Fuoco ovunque (vedi la variante omonima): ogni gruppo a 0 resta fermo, un gruppo che gira si ferma anche davanti al Fuoco. */
function ovunqueMoves(o: number[]): Mv[] {
  const out: Mv[] = [];
  let lo = 0;
  while (lo < N) {
    let hi = lo; while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
    if (o[lo] !== 0) {
      const below = lo === 0 ? mod6(0 - o[0]) : mod6(o[lo - 1] - o[lo]);
      const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
      for (let st = 1; st <= Math.min(below, above, mod6(0 - o[lo]), 5); st++) out.push({ o: rot(o, lo, hi, st), x: 0, s: st });
    }
    lo = hi + 1;
  }
  return out;
}
/**
 * Pedana + Sonno (+ Fuoco per ultimo): la faccia della base davanti al Fuoco indica la testa h che si allinea al Fuoco (le altre non vedono il Fuoco; la base non è speciale).
 * Una volta per partita (per tutti), al posto della mossa, si gira la base di K passi (1–5): il totem ruota in modo rigido (tutte le teste +K) e la testa del Fuoco diventa h − K.
 * Sonno come nell'app (il dormiente non esiste, un animale una sola volta, un sonno a testa). Fuoco per ultimo: il gruppo della testa del Fuoco non può fermarsi sul Fuoco, né
 * la nuova testa del Fuoco può trovarcisi, tranne con la mossa che completa il totem (se non c'è altro si può). Chi non ha mosse perde (nell'app salta il turno: caso raro).
 * x = (dormiente+1) + 7·(io ho usato il sonno + 2·l'altro) + 28·(animali già addormentati) + 2048·(testa del Fuoco + 6·(base già girata)).
 */
function pedanaSleepVariant(name: string, desc: string, h0: number, act: boolean, fl: boolean): Variant {
  return {
    name, desc, x0: 2048 * h0, end: (o) => (allZero(o) ? 'L' : null),
    moves: (o, x) => {
      const xs = x % 2048, hh = Math.floor(x / 2048), h = hh % 6, used = Math.floor(hh / 6);
      const sl = (xs % 7) - 1, uM = Math.floor(xs / 7) % 2, uO = Math.floor(xs / 14) % 2, mask = Math.floor(xs / 28);
      const out: Mv[] = [], held: Mv[] = [];
      const lower: number[] = [], upper: number[] = [];
      for (let i = 0; i < N; i++) if (i !== sl) (sl >= 0 && i > sl ? upper : lower).push(i);
      for (const up of [lower, upper]) {
        let a = 0;
        while (a < up.length) {
          let b = a; while (b + 1 < up.length && o[up[b + 1]] === o[up[a]]) b++;
          const hasH = h !== sl && up.slice(a, b + 1).includes(h);
          if (!(hasH && o[h] === 0)) {
            const below = a === 0 ? 99 : mod6(o[up[a - 1]] - o[up[a]]);
            const above = b < up.length - 1 ? mod6(o[up[b + 1]] - o[up[b]]) : 99;
            const z = hasH ? mod6(0 - o[h]) : 99;
            for (let st = 1; st <= Math.min(below, above, z, 5); st++) {
              const o2 = o.slice(); for (let j = a; j <= b; j++) o2[up[j]] = mod6(o2[up[j]] + st);
              (fl && hasH && o2[h] === 0 && !allZero(o2) ? held : out).push({ o: o2, x: 7 * (uO + 2 * uM) + 28 * mask + 2048 * hh, s: st });
            }
          }
          a = b + 1;
        }
      }
      if (!uM && sl < 0) for (let i = 0; i < N; i++) if (!(mask & (1 << i))) out.push({ o, x: i + 1 + 7 * (uO + 2) + 28 * (mask | (1 << i)) + 2048 * hh, s: 0 });
      if (act && !used) for (let k = 1; k <= 5; k++) {
        const o2 = o.map((v) => mod6(v + k)), h2 = mod6(h - k);
        (fl && o2[h2] === 0 && !allZero(o2) ? held : out).push({ o: o2, x: 7 * (uO + 2 * uM) + 28 * mask + 2048 * (h2 + 6), s: k });
      }
      return out.length ? out : held;
    },
  };
}
/**
 * Due azioni per turno (una azione = girare un gruppo oppure, con il Sonno, addormentare un animale). Una mossa è la coppia di azioni dello stesso giocatore; se la prima
 * completa il totem vince subito. Sonno come nell'app (un sonno a testa, ogni animale una volta, il dormiente non esiste), ma il dormiente dorme per tutto il turno
 * dell'avversario (due azioni) e si sveglia quando finisce; se lo si addormenta con la prima azione dorme già durante la propria seconda azione. Mai il sonno al primo turno.
 * `firstSingle`: il primo turno della partita ha una sola azione (di un solo scatto), poi due; altrimenti anche il primo turno ha due azioni di un solo scatto.
 * x = (dormiente+1) + 7·(io ho usato il sonno + 2·l'altro) + 28·(animali già addormentati) + 2048·(primo turno).
 */
function twoActionVariant(name: string, desc: string, withSleep: boolean, firstSingle: boolean, maxSteps = 99): Variant {
  interface St { o: number[]; sl: number; u: number; m: number }
  return {
    name, desc, x0: 2048, end: (o) => (allZero(o) ? 'L' : null),
    moves: (o, x) => {
      const f = Math.floor(x / 2048), xs = x % 2048;
      const sl0 = (xs % 7) - 1, uM = Math.floor(xs / 7) % 2, uO = Math.floor(xs / 14) % 2, mask = Math.floor(xs / 28);
      const seen = new Set<number>();
      const out: Mv[] = [];
      const acts = (st: St): { st: St; s: number }[] => {
        const r: { st: St; s: number }[] = [];
        sleepRot(st.o, st.sl, () => maxSteps, (o2, sc) => r.push({ st: { o: o2, sl: st.sl, u: st.u, m: st.m }, s: sc }));
        if (f === 0 && withSleep && !st.u && st.sl < 0) for (let i = 0; i < N; i++) if (!(st.m & (1 << i))) r.push({ st: { o: st.o, sl: i, u: 1, m: st.m | (1 << i) }, s: 0 });
        return r;
      };
      const push = (st: St, sc: number) => {
        const slEnd = sl0 >= 0 ? -1 : st.sl; // il dormiente dell'avversario si sveglia a fine del mio turno
        const xn = slEnd + 1 + 7 * (uO + 2 * st.u) + 28 * st.m;
        const key = enc(st.o) + P * xn;
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ o: st.o, x: xn, s: sc });
      };
      for (const a1 of acts({ o, sl: sl0, u: uM, m: mask })) {
        if (allZero(a1.st.o) || (f && firstSingle)) { push(a1.st, a1.s); continue; }
        const a2s = acts(a1.st);
        if (!a2s.length) { push(a1.st, a1.s); continue; }
        for (const a2 of a2s) push(a2.st, Math.max(a1.s, a2.s));
      }
      return out;
    },
  };
}
/** Animali con velocità diverse: ogni testa ha un massimo di scatti; un gruppo gira al massimo quanto la sua testa più lenta (min) o più veloce (max). */
function animalCapVariant(name: string, desc: string, caps: number[], mode: 'min' | 'max'): Variant {
  return {
    name, desc, x0: 0, end: (o) => (allZero(o) ? 'L' : null),
    moves: (o) => {
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => {
        let lo = 0; while (o2[lo] === o[lo]) lo++;
        let hi = lo; while (hi + 1 < N && o2[hi + 1] !== o[hi + 1]) hi++;
        const cs = caps.slice(lo, hi + 1);
        if (st <= (mode === 'min' ? Math.min(...cs) : Math.max(...cs))) out.push({ o: o2, x: 0, s: st });
      });
      return out;
    },
  };
}
/**
 * Sonno + «staccare una testa»: al posto della mossa si può staccare una testa da un allineamento (ruota di 1 scatto in senso orario, da sola; se così si allinea con l'altro vicino passa all'altro gruppo).
 * Vale per gli allineamenti tra teste svegli adiacenti, non per quello della base con il Fuoco. `mode`: 'inf' illimitato, 'gioco' una volta per partita (per tutti), 'giocatore' una volta a testa.
 * `lento3`: un gruppo di tre o più teste gira al massimo di 1 scatto. x = flag del sonno (come `sleepVariant`) + 2048·(flag dello stacco: gioco = 0/1; giocatore = io + 2·l'altro).
 */
function detachSleepVariant(name: string, desc: string, mode: 'inf' | 'gioco' | 'giocatore', lento3: boolean): Variant {
  return {
    name, desc, x0: 0, end: (o) => (allZero(o) ? 'L' : null),
    moves: (o, x) => {
      const xs = x % 2048, dd = Math.floor(x / 2048);
      const sl = (xs % 7) - 1, uM = Math.floor(xs / 7) % 2, uO = Math.floor(xs / 14) % 2, mask = Math.floor(xs / 28);
      const swap = mode === 'giocatore' ? (dd % 2) * 2 + Math.floor(dd / 2) : dd; // dopo una mossa tocca all'altro
      const base = 7 * (uO + 2 * uM) + 28 * mask;
      const out: Mv[] = [];
      sleepRot(o, sl, lento3 ? (g) => (g >= 3 ? 1 : 99) : noCap, (o2, st) => out.push({ o: o2, x: base + 2048 * swap, s: st }));
      if (!uM && sl < 0) for (let i = 0; i < N; i++) if (!(mask & (1 << i))) out.push({ o, x: i + 1 + 7 * (uO + 2) + 28 * (mask | (1 << i)) + 2048 * swap, s: 0 });
      const can = mode === 'inf' || (mode === 'gioco' ? dd === 0 : dd % 2 === 0);
      if (can) {
        const nd = mode === 'inf' ? 0 : mode === 'gioco' ? 1 : Math.floor(dd / 2) + 2; // giocatore: l'altro conserva il suo, io segno di averlo usato
        for (let i = 0; i < N; i++) {
          if (i === sl) continue;
          const glued = (i - 1 >= 0 && i - 1 !== sl && o[i - 1] === o[i]) || (i + 1 < N && i + 1 !== sl && o[i + 1] === o[i]);
          if (!glued) continue;
          const o2 = o.slice(); o2[i] = mod6(o2[i] + 1);
          out.push({ o: o2, x: base + 2048 * nd, s: 1 });
        }
      }
      return out;
    },
  };
}
/**
 * Azioni speciali sugli animali, una volta per tipo e per giocatore, al posto della mossa (mai alla prima), una sola condizione attiva alla volta; la condizione dura la sola mossa dell'avversario.
 *  S = Sonno (l'animale non esiste, come nell'app); A = Rabbia (l'animale arrabbiato non può allinearsi con nessuno; se all'attivazione è allineato con un vicino si stacca di 1 scatto);
 *  R = Radice (l'animale è inchiodato: il suo gruppo non può ruotare, ma gli altri possono allinearsi con lui). Modello semplificato: niente vincolo «ogni animale una volta».
 * x = condizione (0, oppure 1 + tipo·N + animale) + (1 + 3N)·flag (per tipo: bit 2t = l'ho usato io, bit 2t+1 = l'ha usato l'altro).
 */
function specialVariant(name: string, desc: string, types: ('S' | 'A' | 'R' | 'P' | 'X' | 'B' | 'C' | 'Z' | 'I')[], mode: 'tipi' | 'una' | 'fisso' | 'animale' | 'tipiAnimale' = 'tipi', preMask = 0): Variant {
  const R3 = 1 + 3 * N;
  const T = { S: 0, A: 1, R: 2, P: 3, X: 4, B: 5, C: 6, Z: 7, I: 8 } as const; // B = secondo Sonno, C = seconda Rabbia (stesso effetto, flag separato)
  const STT = { S: 0, A: 1, R: 2, P: 3, X: 4, B: 0, C: 1, Z: 3, I: 3 } as const;
  const swapF = (f: number) => { let g = 0; for (let t = 0; t < 10; t++) { const me = (f >> (2 * t)) & 1, op = (f >> (2 * t + 1)) & 1; g |= (op << (2 * t)) | (me << (2 * t + 1)); } return g | (f & ~0xfffff); }; // i bit alti (maschera degli animali) sono condivisi
  return {
    name, desc, x0: R3 * preMask, end: (o) => (allZero(o) ? 'L' : null),
    moves: (o, x) => {
      const st = x % R3, f = Math.floor(x / R3);
      const type = st === 0 ? -1 : Math.floor((st - 1) / N), an = st === 0 ? -1 : (st - 1) % N;
      const nf = mode === 'animale' ? f : swapF(f); // «animale»: f è la maschera degli animali già bersaglio di un'azione (condivisa)
      const out: Mv[] = [];
      const rots: { o2: number[]; s: number }[] = [];
      sleepRot(o, type === 0 ? an : -1, noCap, (o2, sc) => rots.push({ o2, s: sc }));
      if (process.env.STANDING) {
        // Inseguimento SEMPRE disponibile (nessun effetto), a condizione: K = più gruppi non allineati con la STESSA direzione ruotano insieme dello stesso numero di scatti;
        // S5 = due rotazioni normali su due gruppi diversi (prima l'inseguitore, poi l'inseguito) purché la somma degli scatti sia almeno 5.
        const sl = type === 0 ? an : -1;
        const runsOf = (o2: number[]) => { const g: [number, number][] = []; let i = 0; while (i < N) { if (i === sl) { i++; continue; } let j = i; while (j + 1 < N && j + 1 !== sl && o2[j + 1] === o2[i]) j++; g.push([i, j]); i = j + 1; } return g; };
        const roomS = (o2: number[], lo: number, hi: number) => {
          if (lo === 0 && o2[0] === 0) return 0;
          const below = lo === 0 ? mod6(0 - o2[0]) : lo - 1 === sl ? 99 : mod6(o2[lo - 1] - o2[lo]);
          const above = hi < N - 1 ? (hi + 1 === sl ? 99 : mod6(o2[hi + 1] - o2[hi])) : 99;
          return Math.min(below, above, 5);
        };
        const rot = (o2: number[], lo: number, hi: number, sc: number) => o2.map((v, i) => (i >= lo && i <= hi ? mod6(v + sc) : v));
        const gs = runsOf(o);
        if (process.env.STANDING === 'K') {
          for (let m = 1; m < 1 << gs.length; m++) {
            const sel = gs.filter((_, i) => (m >> i) & 1);
            if (sel.length < 2) continue;
            if (!sel.every(([lo]) => o[lo] === o[sel[0][0]])) continue;
            const mx = Math.min(...sel.map(([lo, hi]) => roomS(o, lo, hi)));
            for (let sc = 1; sc <= mx; sc++) { let o2 = o; for (const [lo, hi] of sel) o2 = rot(o2, lo, hi, sc); rots.push({ o2, s: 0 }); }
          }
        } else if (process.env.STANDING === 'B') {
          // B = BUDGET di scatti per turno: oltre alla mossa normale (un gruppo), si possono muovere due (o tre con HEADS=3) gruppi diversi nello stesso turno, ognuno con la sua rotazione normale
          // (senza oltrepassare allineamenti), purché la somma degli scatti sia al più BUDGET (con EXACT=1: esattamente BUDGET).
          const BUD = Number(process.env.BUDGET ?? 6), MAXH = Number(process.env.HEADS ?? 2), EXACT = process.env.EXACT === '1';
          const seen = new Set<string>(rots.map((r) => r.o2.join('')));
          const expand = (cur: number[], moved: Set<number>, used: number, depth: number) => {
            for (const [lo, hi] of runsOf(cur)) {
              if ([...moved].some((m) => m >= lo && m <= hi)) continue; // una testa già mossa in questo turno non si muove di nuovo
              const mx = Math.min(roomS(cur, lo, hi), BUD - used);
              for (let sc = 1; sc <= mx; sc++) {
                const nxt = rot(cur, lo, hi, sc);
                const nm = new Set(moved); for (let i = lo; i <= hi; i++) nm.add(i);
                const tot = used + sc;
                if (depth >= 2 && (!EXACT || tot === BUD)) { const k = nxt.join(''); if (!seen.has(k)) { seen.add(k); rots.push({ o2: nxt, s: 0 }); } }
                if (depth < MAXH) expand(nxt, nm, tot, depth + 1);
              }
            }
          };
          expand(o, new Set<number>(), 0, 1);
        } else if (process.env.STANDING === 'U') {
          // U = passi UNITARI: la mossa normale (un gruppo, fino al primo allineamento) è sostituita da rotazioni di UNO scatto. UNIT=1: un solo gruppo; UNIT=12: uno o due gruppi diversi, ognuno di uno scatto;
          // UNIT=H12: una o due TESTE singole (si staccano dal gruppo), ognuna di uno scatto, senza oltrepassare allineamenti.
          rots.length = 0;
          const seenU = new Set<string>();
          const push = (o2: number[], sflag = 0) => { const k = o2.join(''); if (!seenU.has(k)) { seenU.add(k); rots.push({ o2, s: sflag }); } };
          const U = process.env.UNIT ?? '1';
          const units: [number, number][] = U.startsWith('H') ? o.map((_, i) => [i, i] as [number, number]).filter(([i]) => i !== sl) : gs;
          const roomOf = (x: number[], lo: number, hi: number) => {
            if (U.startsWith('H')) {
              const bel = lo === 0 ? mod6(0 - x[0]) || 6 : lo - 1 === sl ? 99 : mod6(x[lo - 1] - x[lo]) || 6;
              const abv = lo < N - 1 ? (lo + 1 === sl ? 99 : mod6(x[lo + 1] - x[lo]) || 6) : 99;
              return Math.min(bel, abv, 5);
            }
            return roomS(x, lo, hi);
          };
          for (const [lo, hi] of units) {
            if (roomOf(o, lo, hi) < 1) continue;
            const o1 = rot(o, lo, hi, 1);
            push(o1, 1); // la prima mossa della partita è una di queste (un gruppo, uno scatto)
            if (U === '1') continue;
            const units1: [number, number][] = U.startsWith('H') ? o1.map((_, i) => [i, i] as [number, number]).filter(([i]) => i !== sl) : runsOf(o1);
            for (const [lo2, hi2] of units1) {
              if (U.startsWith('H') ? lo2 === lo : (lo2 <= lo && lo <= hi2) || (lo <= lo2 && lo2 <= hi)) continue;
              if (U.startsWith('H') ? false : runsOf(o1).some(([a1, b1]) => a1 <= lo && lo <= b1 && a1 <= lo2 && lo2 <= b1)) continue;
              if (roomOf(o1, lo2, hi2) >= 1) push(rot(o1, lo2, hi2, 1));
            }
          }
        } else if (process.env.STANDING === 'D') {
          // D = DUE DIREZIONI: oltre alla rotazione in avanti (oraria) un gruppo può ruotare all'indietro (antioraria) di 1..scatti fino al primo allineamento in quella direzione.
          for (const [lo, hi] of gs) {
            if (lo === 0 && o[0] === 0) continue; // il gruppo allineato al Fuoco resta fermo
            const bel = lo === 0 ? mod6(0 - o[0]) : lo - 1 === sl ? 99 : mod6(o[lo - 1] - o[lo]);
            const abv = hi < N - 1 ? (hi + 1 === sl ? 99 : mod6(o[hi + 1] - o[hi])) : 99;
            const back = Math.min(bel >= 99 ? 99 : 6 - bel, abv >= 99 ? 99 : 6 - abv, 5);
            for (let sc = 1; sc <= back; sc++) rots.push({ o2: rot(o, lo, hi, 6 - sc), s: 0 });
          }
        } else if (process.env.STANDING === 'A1') {
          // A1 = primo turno di ciascun giocatore: una sola testa (gruppo); dal secondo turno si possono muovere DUE gruppi (rotazioni normali) ma al più UNA delle due può chiudere un allineamento.
          // MANDATORY=1: dal secondo turno si devono muovere due gruppi (se si può). Il conteggio dei turni è nei bit 27 e 28 di f (mossa 1 fatta, mossa 2 fatta).
          if ((f >> 28) & 1) {
            const closedA = (x: number[]) => { let c = 0; for (let l = 0; l < N; l++) if (linkEq(x, l)) c++; return c; };
            const dbl: { o2: number[]; s: number }[] = [];
            const seenA = new Set<string>();
            for (const [lo, hi] of gs) {
              const m1 = roomS(o, lo, hi);
              for (let s1 = 1; s1 <= m1; s1++) {
                const o1 = rot(o, lo, hi, s1);
                const c1 = closedA(o1) > closedA(o);
                const gs1 = runsOf(o1);
                const mine = gs1.find(([a1, b1]) => a1 <= lo && lo <= b1)!;
                for (const [lo2, hi2] of gs1) {
                  if (lo2 === mine[0]) continue;
                  const m2 = roomS(o1, lo2, hi2);
                  for (let s2 = 1; s2 <= m2; s2++) {
                    const o2 = rot(o1, lo2, hi2, s2);
                    if (c1 && closedA(o2) > closedA(o1)) continue; // un solo allineamento
                    const k = o2.join(''); if (!seenA.has(k)) { seenA.add(k); dbl.push({ o2, s: 0 }); }
                  }
                }
              }
            }
            if (process.env.MANDATORY === '1' && dbl.length) rots.length = 0;
            for (const d of dbl) rots.push(d);
          }
        } else if (process.env.STANDING === 'V') {
          // V = condizione VISIVA con due rotazioni normali: due gruppi A e B i cui volti sono a distanza d (in rotazioni di 60°, d = orientamento di B − orientamento di A, d in CHASE_D)
          // possono muoversi nello stesso turno: prima A (inseguitore), poi B (inseguito), ognuno con la sua rotazione normale (senza oltrepassare allineamenti). Niente conti di scatti.
          const D = (process.env.CHASE_D ?? '1').split('').map(Number);
          for (const [lo, hi] of gs) {
            const m1 = roomS(o, lo, hi);
            for (let s1 = 1; s1 <= m1; s1++) {
              const o1 = rot(o, lo, hi, s1);
              const gs1 = runsOf(o1);
              const mine = gs1.find(([a1, b1]) => a1 <= lo && lo <= b1)!;
              for (const [lo2, hi2] of gs1) {
                if (lo2 === mine[0]) continue;
                if (!D.includes(mod6(o[lo2] - o[lo]))) continue; // la condizione guarda le facce PRIMA di muovere
                const m2 = roomS(o1, lo2, hi2);
                for (let s2 = 1; s2 <= m2; s2++) rots.push({ o2: rot(o1, lo2, hi2, s2), s: 0 });
              }
            }
          }
        } else if (process.env.STANDING === 'C') {
          // C = condizione VISIVA: la testa A «insegue» la testa B quando i loro volti sono a distanza d (in rotazioni di 60°) con d in CHASE_D (es. «1», «3», «13»):
          // A ruota di d scatti (rotazione normale, quindi senza oltrepassare allineamenti) fino a guardare dove guarda B; poi B «scappa»: ruota da sola di 1–5 scatti,
          // libera (può spezzare o creare allineamenti, anche chiudere il totem).
          const D = (process.env.CHASE_D ?? '1').split('').map(Number);
          for (const [lo, hi] of gs) {
            const m1 = roomS(o, lo, hi);
            for (let b = 0; b < N; b++) {
              if (b === sl || (b >= lo && b <= hi)) continue;
              const d = mod6(o[b] - o[lo]);
              if (!D.includes(d) || d > m1) continue;
              const o1 = rot(o, lo, hi, d);
              if (allZero(o1)) { rots.push({ o2: o1, s: 0 }); continue; }
              // B scappa: libera con STANDING=C (può passare sopra gli allineamenti: il gioco non finisce più, patta); con C2 ruota da sola di 1..scatti fino al primo allineamento
              // (come ogni rotazione), quindi può staccarsi dal suo gruppo (spezza) e fermarsi su un allineamento (crea), ma non oltrepassarlo
              let mb = 5;
              if (process.env.CHASE_FREE !== '1') {
                const bel = b === 0 ? mod6(0 - o1[0]) || 6 : b - 1 === sl ? 99 : mod6(o1[b - 1] - o1[b]) || 6;
                const abv = b < N - 1 ? (b + 1 === sl ? 99 : mod6(o1[b + 1] - o1[b]) || 6) : 99;
                mb = Math.min(bel, abv, 5);
              }
              // CHASE_NET=1: la fuga è libera (1–5 scatti, può passare sugli allineamenti) ma la mossa doppia deve far AVANZARE il totem: più collegamenti chiusi di prima (altrimenti il gioco può girare in tondo)
              const closedN = (x: number[]) => { let c = 0; for (let l = 0; l < N; l++) if (linkEq(x, l)) c++; return c; };
              if (process.env.CHASE_NET === '1') {
                for (let sc = 1; sc <= 5; sc++) { const o2 = o1.map((v, i) => (i === b ? mod6(v + sc) : v)); if (closedN(o2) > closedN(o)) rots.push({ o2, s: 0 }); }
                continue;
              }
              for (let sc = 1; sc <= mb; sc++) rots.push({ o2: o1.map((v, i) => (i === b ? mod6(v + sc) : v)), s: 0 });
            }
          }
        } else {
          for (const [lo, hi] of gs) {
            const m1 = roomS(o, lo, hi);
            for (let s1 = 1; s1 <= m1; s1++) {
              const o1 = rot(o, lo, hi, s1);
              const gs1 = runsOf(o1);
              const mine = gs1.find(([a1, b1]) => a1 <= lo && lo <= b1)!;
              for (const [lo2, hi2] of gs1) {
                if (lo2 === mine[0]) continue;
                const m2 = roomS(o1, lo2, hi2);
                for (let s2 = Math.max(1, Number(process.env.STANDING_MIN ?? 5) - s1); s2 <= m2; s2++) rots.push({ o2: rot(o1, lo2, hi2, s2), s: 0 });
              }
            }
          }
        }
      }
      let ok = rots;
      if (type === 1) {
        ok = rots.filter(({ o2 }) => ![an, an + 1].some((l) => l < N && !linkEq(o, l) && linkEq(o2, l)));
        if (!ok.length) ok = rots;
      } else if (type === 2) {
        ok = rots.filter(({ o2 }) => o2[an] === o[an]);
        if (!ok.length) ok = rots;
      }
      for (const r of ok) out.push({ o: r.o2, x: R3 * nf, s: r.s });
      const mode2 = process.env.INSEG2 ?? '1';
      if (st === 0 && process.env.INSEG2 && types.includes('I') && !((f >> (2 * T.I)) & 1)) {
        // Inseguimento (regola dell'autore, 29/11): due rotazioni complete con le regole normali, su due teste diverse. Prima l'INSEGUITORE (la testa su cui si accende l'effetto,
        // che riceve l'effetto), poi l'INSEGUITO (un'altra testa, fuori dal gruppo dell'inseguitore dopo la sua mossa). Nessuna delle due può dormire (un solo effetto alla volta).
        // Ognuna delle due rotazioni può chiudere il totem (se la prima lo chiude la partita finisce).
        const runOf2 = (o2: number[], i: number) => { let lo = i, hi = i; while (lo > 0 && o2[lo - 1] === o2[i]) lo--; while (hi < N - 1 && o2[hi + 1] === o2[i]) hi++; return [lo, hi] as const; };
        const room = (o2: number[], lo: number, hi: number) => {
          if (lo === 0 && o2[0] === 0) return 0; // ancorato al Fuoco
          const below = lo === 0 ? mod6(0 - o2[0]) : mod6(o2[lo - 1] - o2[lo]);
          const above = hi < N - 1 ? mod6(o2[hi + 1] - o2[hi]) : 99;
          return Math.min(below, above, 5);
        };
        const f2 = swapF(f | (1 << (2 * T.I)));
        for (let a = 0; a < N; a++) {
          if (mode === 'tipiAnimale' && (f >> (20 + a)) & 1) continue;
          const nx = R3 * (mode === 'tipiAnimale' ? f2 | (1 << (20 + a)) : f2);
          if (mode2 === 'f') {
            // INSEGUIMENTO COME INTESO: l'inseguitore a e un inseguito b > a ruotano DA SOLI di 1–5 scatti a piacere (staccano e creano allineamenti); se a è in cima ruota solo lui
            for (let k1 = 1; k1 <= 5; k1++) {
              if (a === N - 1) { out.push({ o: o.map((v, i) => (i === a ? mod6(v + k1) : v)), x: nx, s: 0 }); continue; }
              for (let b = a + 1; b < N; b++) for (let k2 = 1; k2 <= 5; k2++) out.push({ o: o.map((v, i) => (i === a ? mod6(v + k1) : i === b ? mod6(v + k2) : v)), x: nx, s: 0 });
            }
            continue;
          }
          const [lo, hi] = runOf2(o, a);
          const m1 = room(o, lo, hi);
          for (let sc = 1; sc <= m1; sc++) {
            const o1 = o.map((v, i) => (i >= lo && i <= hi ? mod6(v + sc) : v));
            if (allZero(o1)) { out.push({ o: o1, x: nx, s: 0 }); continue; }
            if (mode2 === 'a') { const cl0 = (x: number[]) => { let c = 0; for (let l = 0; l < N; l++) if (linkEq(x, l)) c++; return c; }; if (cl0(o1) <= cl0(o)) continue; }
            const [alo, ahi] = runOf2(o1, a);
            for (let b = 0; b < N; b++) {
              if (b >= alo && b <= ahi) continue; // deve essere un'altra testa
              const [blo, bhi] = runOf2(o1, b);
              if (mode2 === '1' && b !== blo) continue; // un solo rappresentante per gruppo (nelle varianti che aprono collegamenti conta ogni testa)
              if (process.env.HIER === '1' && bhi <= a) continue; // gerarchia: l'inseguitore (testa `a`) può inseguire solo chi gli sta sopra
              if (mode2 === 'a') {
                // DOPPIO ALLINEAMENTO: tutte e due le rotazioni devono chiudere un collegamento (ognuna si ferma esattamente su un allineamento)
                const cl = (x: number[]) => { let c = 0; for (let l = 0; l < N; l++) if (linkEq(x, l)) c++; return c; };
                const m2a = room(o1, blo, bhi);
                for (let sc2 = 1; sc2 <= m2a; sc2++) { const oo = o1.map((v, i) => (i >= blo && i <= bhi ? mod6(v + sc2) : v)); if (cl(oo) > cl(o1)) out.push({ o: oo, x: nx, s: 0 }); }
              } else if (mode2 === '1') {
                const m2 = room(o1, blo, bhi);
                for (let sc2 = 1; sc2 <= m2; sc2++) out.push({ o: o1.map((v, i) => (i >= blo && i <= bhi ? mod6(v + sc2) : v)), x: nx, s: 0 });
              } else {
                // varianti che APRONO collegamenti: l'inseguito scappa da solo (si stacca dal suo gruppo e dal Fuoco) e non può chiudere nessun collegamento
                //  b = scappa di uno scatto; c = scappa di 1–5 scatti; d = come c ma solo se è allineato (con un vicino o con il Fuoco)
                const aligned = linkEq(o1, b) || (b + 1 < N && linkEq(o1, b + 1));
                if (mode2 === 'd' && !aligned) continue;
                for (let sc2 = 1; sc2 <= (mode2 === 'b' ? 1 : 5); sc2++) {
                  const o2 = o1.map((v, i) => (i === b ? mod6(v + sc2) : v));
                  if ([b, b + 1].some((l) => l < N && !linkEq(o1, l) && linkEq(o2, l))) continue;
                  out.push({ o: o2, x: nx, s: 0 });
                }
              }
            }
          }
        }
      } else if (st === 0 && types.includes('I') && !((f >> (2 * T.I)) & 1)) {
        // Inseguimento: il primo animale gira di almeno 1 (regole normali); poi un altro animale (il suo gruppo) gira in avanti fino ad avere la stessa direzione, saltando gli allineamenti
        const runOf = (o2: number[], i: number) => { let lo = i, hi = i; while (lo > 0 && o2[lo - 1] === o2[i]) lo--; while (hi < N - 1 && o2[hi + 1] === o2[i]) hi++; return [lo, hi] as const; };
        const f2 = swapF(f | (1 << (2 * T.I)));
        for (let a = 0; a < N; a++) {
          if (mode === 'tipiAnimale' && (f >> (20 + a)) & 1) continue;
          const [lo, hi] = runOf(o, a);
          if (lo === 0 && o[0] === 0) continue; // il gruppo ancorato al Fuoco non gira
          const below = lo === 0 ? mod6(0 - o[0]) : mod6(o[lo - 1] - o[lo]);
          const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
          for (let sc = 1; sc <= Math.min(below, above, 5); sc++) {
            const o1 = o.map((v, i) => (i >= lo && i <= hi ? mod6(v + sc) : v));
            const [alo, ahi] = runOf(o1, a);
            for (let b = 0; b < N; b++) {
              if (b >= alo && b <= ahi) continue; // l'inseguitore non è nel gruppo del primo
              const [blo, bhi] = runOf(o1, b);
              if (blo === 0 && o1[0] === 0) continue; // ancorato
              const d = mod6(o1[a] - o1[b]);
              if (d === 0 || b !== blo) continue; // un solo inseguitore per gruppo (il più basso)
              const o2 = o1.map((v, i) => (i >= blo && i <= bhi ? mod6(v + d) : v));
              out.push({ o: o2, x: R3 * (mode === 'tipiAnimale' ? f2 | (1 << (20 + a)) : f2), s: process.env.FIRSTSPECIAL ? 1 : 0 });
            }
          }
        }
      }
      if (st === 0) for (const tp of types) {
        if (tp === 'I') continue;
        const t = T[tp];
        if (mode === 'animale' ? false : mode === 'tipi' || mode === 'tipiAnimale' ? (f >> (2 * t)) & 1 : f & 0b0101010101) continue; // «una»/«fisso»: una sola azione speciale in tutto per giocatore
        for (let a = 0; a < N; a++) {
          if ((mode === 'animale' && (f >> a) & 1) || (mode === 'tipiAnimale' && (f >> (20 + a)) & 1)) continue; // ogni animale è bersaglio di una sola azione per partita
          if (mode === 'fisso' && types[a % types.length] !== tp) continue; // potere fisso: l'animale a ha il potere types[a mod numero di tipi]
          let o2 = o;
          if ((tp === 'A' || tp === 'C') && ((a > 0 && o[a - 1] === o[a]) || (a < N - 1 && o[a + 1] === o[a]))) { o2 = o.slice(); o2[a] = mod6(o2[a] + 1); }
          if (tp === 'P') { o2 = o.slice(); o2[a] = mod6(o2[a] + 3); }
          if (tp === 'X') { if (a >= N - 1 || o[a] === o[a + 1]) continue; o2 = o.slice(); o2[a] = o[a + 1]; o2[a + 1] = o[a]; }
          out.push({ o: o2, x: (tp === 'P' || tp === 'X' || tp === 'Z' ? 0 : 1 + STT[tp] * N + a) + R3 * (mode === 'animale' ? f | (1 << a) : mode === 'tipiAnimale' ? swapF(f | (1 << (2 * t)) | (1 << (20 + a))) : swapF(mode === 'tipi' ? f | (1 << (2 * t)) : f | 0b0101010101)), s: process.env.FIRSTSPECIAL ? 1 : 0 });
        }
      }
      if (process.env.STANDING === 'A1') for (const m of out) { const ff = Math.floor(m.x / R3); const nf2 = ((ff >> 27) & 1) ? ff | (1 << 28) : ff | (1 << 27); m.x = R3 * nf2 + (m.x % R3); }
      return out;
    },
  };
}
/**
 * Azioni speciali con la «Paura che toglie»: F = Paura: al posto della mossa si impaurisce un animale; tutto resta invariato durante la mossa dell'avversario; all'inizio del turno successivo
 * di chi l'ha giocata l'animale viene TOLTO dal totem per sempre (le teste sopra scendono, i vicini diventano adiacenti). Se togliendolo il totem è tutto allineato vince chi ha giocato la Paura.
 * S = Sonno e A = Rabbia come in `specialVariant`. Una volta per tipo e per giocatore; una sola condizione attiva (sonno, rabbia o paura in attesa) alla volta.
 * Le teste tolte restano nell'array con direzione 0 e un bit in `rem`. x = condizione + (1+2N)·(flag + 64·(paura in attesa + (N+1)·rem)) (+ W se chi muove ha già vinto).
 */
function fearVariant(name: string, desc: string, types: ('S' | 'A' | 'F')[], animalMask = false, preFlags = 0): Variant {
  const R3 = 1 + 2 * N, PM = N + 1, RM = 1 << N, FL = animalMask ? 64 * RM : 64; // con animalMask i bit alti di f sono gli animali già bersaglio di un effetto
  const Wf = R3 * FL * PM * RM;
  const T = { S: 0, A: 1, F: 2 } as const;
  const swapF = (f: number) => { let g = 0; for (let t = 0; t < 3; t++) { const me = (f >> (2 * t)) & 1, op = (f >> (2 * t + 1)) & 1; g |= (op << (2 * t)) | (me << (2 * t + 1)); } return g | (f & ~63); };
  return {
    name, desc, x0: R3 * preFlags, end: (o, x) => (allZero(o) ? (x >= Wf ? 'W' : 'L') : null),
    moves: (o, x) => {
      let r = x;
      const st = r % R3; r = Math.floor(r / R3);
      const f = r % FL; r = Math.floor(r / FL);
      const pend = r % PM; r = Math.floor(r / PM);
      const rem = r;
      const type = st === 0 ? -1 : Math.floor((st - 1) / N), an = st === 0 ? -1 : (st - 1) % N;
      const idx: number[] = []; for (let i = 0; i < N; i++) if (!((rem >> i) & 1)) idx.push(i);
      const lowest = idx[0];
      const sl = type === 0 ? an : -1;
      const segs = [idx.filter((i) => sl < 0 || i < sl), sl >= 0 ? idx.filter((i) => i > sl) : []];
      const out: Mv[] = [];
      const nf = swapF(f);
      const push = (o2: number[], stNew: number, fNew: number, pendNew: number, s: number) => {
        if (allZero(o2)) { out.push({ o: o2, x: stNew + R3 * (fNew + FL * (pendNew + PM * rem)), s }); return; }
        if (pend > 0) {
          const rem2 = rem | (1 << (pend - 1));
          const o3 = o2.slice(); o3[pend - 1] = 0;
          out.push({ o: o3, x: stNew + R3 * (fNew + FL * (pendNew + PM * rem2)) + (allZero(o3) ? Wf : 0), s });
          return;
        }
        out.push({ o: o2, x: stNew + R3 * (fNew + FL * (pendNew + PM * rem)), s });
      };
      // rotazioni (il dormiente divide il totem in due parti; la parte che comprende la testa più bassa esistente vede il Fuoco)
      const rots: { o2: number[]; s: number }[] = [];
      for (const seg of segs) {
        if (!seg.length) continue;
        const fromBase = seg[0] === lowest;
        let a = 0;
        while (a < seg.length) {
          let b = a; while (b + 1 < seg.length && o[seg[b + 1]] === o[seg[a]]) b++;
          if (!(fromBase && a === 0 && o[seg[0]] === 0)) {
            const below = a === 0 ? (fromBase ? mod6(0 - o[seg[0]]) : 99) : mod6(o[seg[a - 1]] - o[seg[a]]);
            const above = b < seg.length - 1 ? mod6(o[seg[b + 1]] - o[seg[b]]) : 99;
            for (let sc = 1; sc <= Math.min(below, above, 5); sc++) { const o2 = o.slice(); for (let j = a; j <= b; j++) o2[seg[j]] = mod6(o2[seg[j]] + sc); rots.push({ o2, s: sc }); }
          }
          a = b + 1;
        }
      }
      let ok = rots;
      if (type === 1) {
        const k = idx.indexOf(an), prev = k > 0 ? idx[k - 1] : -1, next = k < idx.length - 1 ? idx[k + 1] : -1;
        const newly = (o2: number[]) => (prev >= 0 ? o[prev] !== o[an] && o2[prev] === o2[an] : o[an] !== 0 && o2[an] === 0) || (next >= 0 && o[next] !== o[an] && o2[next] === o2[an]);
        ok = rots.filter(({ o2 }) => !newly(o2));
        if (!ok.length) ok = rots;
      }
      for (const rr of ok) push(rr.o2, 0, nf, 0, rr.s);
      if (st === 0 && pend === 0) for (const tp of types) {
        const t = T[tp];
        if ((f >> (2 * t)) & 1) continue;
        const f2b = swapF(f | (1 << (2 * t)));
        for (const a of idx) {
          if (animalMask && (f >> (6 + a)) & 1) continue;
          const f2 = f2b | (animalMask ? 1 << (6 + a) : 0);
          if (tp === 'S') out.push({ o, x: 1 + a + R3 * (f2 + FL * (0 + PM * rem)), s: 0 });
          else if (tp === 'A') {
            const k = idx.indexOf(a);
            const glued = (k > 0 && o[idx[k - 1]] === o[a]) || (k < idx.length - 1 && o[idx[k + 1]] === o[a]);
            let o2 = o; if (glued) { o2 = o.slice(); o2[a] = mod6(o2[a] + 1); }
            out.push({ o: o2, x: 1 + N + a + R3 * (f2 + FL * (0 + PM * rem)), s: 0 });
          } else out.push({ o, x: 0 + R3 * (f2 + FL * ((a + 1) + PM * rem)), s: 0 });
        }
      }
      return out;
    },
  };
}
const closes = (L: number) => (o: number[], o2: number[]) => !linkEq(o, L) && linkEq(o2, L) && !allZero(o2);
const leaves = (k: number) => (_o: number[], o2: number[]) => openLinks(o2) === k;
/** Scatti e blocchi mossi da o a o2, e se la mossa ha chiuso almeno un collegamento. */
const moveInfo = (o: number[], o2: number[]) => {
  let s = 0, g = 0, closed = false;
  for (let i = 0; i < N; i++) { if (o2[i] !== o[i]) { s = mod6(o2[i] - o[i]); g++; } if (!linkEq(o, i) && linkEq(o2, i)) closed = true; }
  return { s, g, closed };
};
const ANIMALI = ['Fuoco', 'Orso', 'Bisonte', 'Lupo', 'Puma', 'Gufo', 'Aquila'];
const RULES: [string, string, Rules][] = [
  ['misere', 'chi fa Makoka perde', { misere: true }],
  ['velocitaSu', 'ogni animale ha una velocità (Orso 2, Bisonte 2, Lupo 3, Puma 3, Gufo 4, Aquila 5): un gruppo gira al massimo quanto il più lento', { cap: (_g, lo, hi) => (lo === undefined || hi === undefined ? 99 : Math.min(...[2, 2, 3, 3, 4, 5].slice(lo, hi + 1))) }],
  ['lento3', 'un gruppo di tre o più teste gira al massimo di 1 scatto', { cap: (g) => (g >= 3 ? 1 : 99) }],
  ['max2', 'al massimo 2 scatti per mossa', { cap: () => 2 }],
  ['max3', 'al massimo 3 scatti per mossa', { cap: () => 3 }],
  ['pesante', 'un gruppo di g blocchi gira al massimo di 6−g scatti (il totem intero sempre almeno 1)', { cap: (g) => Math.max(1, 6 - g) }],
  ['sigillo0', 'il Fuoco si accende per ultimo: la base si allinea al Fuoco solo con l’ultima mossa', { forbid: closes(0) }],
  ['attraversa', 'il Fuoco per ultimo, ma la base può passare oltre il Fuoco (non fermarcisi) finché le altre teste non sono allineate', { forbid: closes(0), passFire: true }],
  ['sigillo3', `il legame ${ANIMALI[3]}–${ANIMALI[4]} si chiude solo per ultimo`, { forbid: closes(3) }],
  ['sigillo5', `il legame ${ANIMALI[5]}–${ANIMALI[6]} si chiude solo per ultimo`, { forbid: closes(5) }],
  ['vieta3', 'vietato lasciare esattamente 3 collegamenti aperti (se non c’è altro, si può)', { forbid: leaves(3) }],
  ['chiudi1', 'un collegamento si chiude solo con una mossa di un solo scatto', { forbid: (o, o2) => { const m = moveInfo(o, o2); return m.closed && m.s > 1; } }],
  ['chiudiSolo', 'un collegamento si chiude solo girando un blocco da solo (non un gruppo)', { forbid: (o, o2) => { const m = moveInfo(o, o2); return m.closed && m.g > 1; } }],
  ['fuoco+vieta3', 'il Fuoco per ultimo e vietato lasciare esattamente 3 collegamenti aperti', { forbid: (o, o2) => closes(0)(o, o2) || openLinks(o2) === 3 }],
  ['fuoco+pesante', 'il Fuoco per ultimo e un gruppo di g blocchi gira al massimo di 6−g scatti (il totem intero sempre almeno 1)', { forbid: closes(0), cap: (g) => Math.max(1, 6 - g) }],
  ['daSotto', 'si costruisce dal basso: un collegamento si chiude solo se tutti quelli sotto sono già chiusi', { forbid: (o, o2) => { for (let i = 1; i < N; i++) if (!linkEq(o, i) && linkEq(o2, i) && !allZero(o2)) for (let j = 0; j < i; j++) if (!linkEq(o2, j)) return true; return false; } }],
  ['daSopra', 'si costruisce dall’alto (il Fuoco resta per ultimo): un collegamento si chiude solo se tutti quelli sopra sono già chiusi', { forbid: (o, o2) => { for (let i = 0; i < N; i++) if (!linkEq(o, i) && linkEq(o2, i) && !allZero(o2)) for (let j = i + 1; j < N; j++) if (!linkEq(o2, j)) return true; return false; } }],
  ['fuoco+sigillo5', 'il Fuoco e il collegamento Gufo–Aquila si chiudono solo per ultimi', { forbid: (o, o2) => closes(0)(o, o2) || closes(5)(o, o2) }],
  ['vieta2', 'vietato lasciare esattamente 2 collegamenti aperti (se non c’è altro, si può)', { forbid: leaves(2) }],
];

const VARIANTS: Variant[] = [
  classicVariant('classico', 'regole di oggi senza Sonno'),
  ...RULES.map(([n, d, r]) => classicVariant(n, d, r)),
  // la base può passare oltre il Fuoco un numero limitato di volte (x = attraversamenti usati: io + 2·l'altro, oppure 1 = quello comune)
  ...([
    ['attraversa1', 'il Fuoco per ultimo; ognuno può far passare la base oltre il Fuoco una volta per partita', false],
    ['attraversaComune', 'il Fuoco per ultimo; la base può passare oltre il Fuoco una sola volta in tutta la partita (chi lo fa per primo)', true],
  ] as const).map(([name, desc, shared]): Variant => ({
    name, desc, x0: 0,
    moves: (o, x) => {
      const uM = shared ? x : x % 2, uO = shared ? x : Math.floor(x / 2);
      const can = !uM;
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => {
        const crossed = o[0] !== 0 && o2[0] !== o[0] && st > mod6(-o[0]);
        if (crossed && !can) return;
        if (closes(0)(o, o2)) return; // fermarsi sul Fuoco: solo con Makoka
        const nM = uM || (crossed ? 1 : 0);
        out.push({ o: o2, x: shared ? nM : uO + 2 * nM, s: st });
      }, can);
      return out.length ? out : plain(o).map((m) => ({ ...m, x }));
    },
    end: (o) => (allZero(o) ? 'L' : null),
  })),
  ...[8, 11, 14].map((B): Variant => ({
    name: `budget${B}`,
    desc: `ogni giocatore ha ${B} scatti dopo la prima mossa (chi inizia ne ha ${B + 1}, la prima ne costa uno): ogni mossa ne spende quanti ne gira; chi non può più muovere perde`,
    x0: B + 1 + 100 * B,
    moves: (o, x) => {
      const bM = x % 100, bO = Math.floor(x / 100);
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => { if (st <= bM) out.push({ o: o2, x: bO + 100 * (bM - st), s: st }); });
      return out;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  })),
  ...[8, 11].map((B): Variant => ({
    name: `budgetMorbido${B}`,
    desc: `come budget${B}, ma finiti gli scatti si può solo girare di 1 scatto: nessuno perde per esaurimento`,
    x0: B + 1 + 100 * B,
    moves: (o, x) => {
      const bM = x % 100, bO = Math.floor(x / 100);
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => { if (st <= Math.max(bM, 1)) out.push({ o: o2, x: bO + 100 * Math.max(0, bM - st), s: st }); });
      return out;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  })),
  {
    name: 'altroGruppo',
    desc: 'non puoi girare il gruppo che l’avversario ha appena girato (se non hai altro, puoi)',
    x0: 0,
    moves: (o, x) => {
      const all: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => { let lo = 0; while (o2[lo] === o[lo]) lo++; all.push({ o: o2, x: lo + 1, s: st }); });
      const ok = all.filter((m) => m.x !== x);
      return ok.length ? ok : all;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  },
  {
    name: 'altroPasso',
    desc: 'non puoi fare lo stesso numero di scatti dell’avversario (se non hai altro, puoi)',
    x0: 0,
    moves: (o, x) => {
      const all = plain(o).map((m) => ({ ...m, x: m.s }));
      const ok = all.filter((m) => m.s !== x);
      return ok.length ? ok : all;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  },
  // «Luna»: un secondo punto fisso sopra il totem, in direzione M. Il gruppo che arriva in cima e guarda la Luna è fermo come quello al Fuoco;
  // un gruppo che gira si ferma anche allineandosi alla Luna (se è in cima). Finisce quando nessun gruppo è libero: vince chi ha mosso per ultimo.
  ...[1, 2, 3, 4, 5].map((M): Variant => ({
    name: `luna${M}`,
    moon: M,
    desc: `la Luna in direzione ${M} (sopra il totem): la testa in cima che la guarda resta ferma; finisce quando nessun gruppo può più muoversi`,
    x0: 0,
    moves: (o) => {
      const out: Mv[] = [];
      let lo = 0;
      while (lo < N) {
        let hi = lo;
        while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
        const fireFixed = lo === 0 && o[0] === 0;
        const moonFixed = hi === N - 1 && o[hi] === M;
        if (!fireFixed && !moonFixed) {
          const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
          const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : mod6(M - o[hi]);
          const max = Math.min(below, above, 5);
          for (let st = 1; st <= max; st++) { const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + st); out.push({ o: r, x: 0, s: st }); }
        }
        lo = hi + 1;
      }
      return out;
    },
    end: () => null,
  })),
  // Ogni collegamento chiuso vale 1 punto; l'ultimo (la mossa che completa il totem) vale K (default teste−1). Vince chi ha più punti,
  // a parità chi ha fatto l'ultima mossa. x = 30 + (miei punti − punti dell'avversario), dal punto di vista di chi muove.
  ...([[1, 1], [1, 2], [1, 3], [1, 4], [1, N - 1], [2, N - 1], [3, N - 1]] as [number, number][]).map(([W, K]): Variant => ({
    name: `puntiUltimo_${W}_${K}`,
    desc: `ogni collegamento chiuso vale ${W} ${W === 1 ? 'punto' : 'punti'}, l'ultimo ne vale ${K}; vince chi ha più punti, a parità chi ha fatto l'ultima mossa`,
    x0: 30,
    moves: (o, x) => {
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st, closed) => {
        const gain = allZero(o2) ? K + W * Math.max(0, closed.length - 1) : W * closed.length;
        const d = Math.max(-30, Math.min(30, x - 30 + gain));
        out.push({ o: o2, x: 30 - d, s: st });
      });
      return out;
    },
    end: (o, x) => (allZero(o) ? (x - 30 > 0 ? 'W' : 'L') : null),
  })),
  // Punti per collegamento: ogni collegamento tra due teste vale 1 punto (N−1 in tutto), il collegamento con il Fuoco vale F (la proposta: N−2,
  // così non basta chiudere il Fuoco). Vince chi ha più punti quando il totem è completo; a parità chi ha fatto l'ultima mossa.
  ...([[1, 1], [1, 2], [1, N - 3], [1, N - 2], [1, N - 1], [1, N], [-1, N - 2]] as [number, number][]).filter(([g, f], i, a) => f >= 1 && a.findIndex(([g2, f2]) => g2 === g && f2 === f) === i).map(([SG, F]): Variant => ({
    name: SG > 0 ? `puntiUltimoF${F}` : `puntiUltimoRegaloF${F}`,
    desc: `${SG > 0 ? '' : 'REGALO: i punti di un collegamento chiuso vanno all’avversario. '}ogni collegamento tra teste vale 1 punto (${N - 1} in tutto), il collegamento con il Fuoco ne vale ${F}${F === N - 2 ? ' (teste−2: la proposta)' : ''}; vince chi ha più punti, a parità chi ha fatto l'ultima mossa`,
    x0: 30,
    moves: (o, x) => {
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st, closed) => {
        const gain = SG * closed.reduce((a, i) => a + (i === 0 ? F : 1), 0);
        const d = Math.max(-30, Math.min(30, x - 30 + gain));
        out.push({ o: o2, x: 30 - d, s: st });
      });
      return out;
    },
    end: (o, x) => (allZero(o) ? (x - 30 > 0 ? 'W' : 'L') : null),
  })),
  // ── Idee di fantasia (27/11) ──
  // Anello: l'Aquila ha come vicino anche l'Orso (il totem è un anello). Un gruppo è l'insieme delle teste uguali adiacenti, compresa la coppia Aquila–Orso.
  ...[false, true].map((fl): Variant => ({
    name: fl ? 'anello+fuoco' : 'anello',
    desc: `${fl ? 'il Fuoco per ultimo e ' : ''}anello: l'Aquila si ferma anche quando incontra l'Orso (e se hanno la stessa direzione sono incollati)`,
    x0: 0,
    moves: (o) => {
      const runId: number[] = []; let r = 0;
      for (let i = 0; i < N; i++) { if (i > 0 && o[i] !== o[i - 1]) r++; runId.push(r); }
      const merged = o[0] === o[N - 1] && r > 0;
      const idOf = (i: number) => (merged && runId[i] === r ? 0 : runId[i]);
      const members: number[][] = Array.from({ length: r + 1 }, () => []);
      for (let i = 0; i < N; i++) members[idOf(i)].push(i);
      const out: Mv[] = [], held: Mv[] = [];
      for (const mem of members) {
        if (!mem.length || (mem.includes(0) && o[0] === 0)) continue;
        let max = 5;
        for (const i of mem) {
          const nb = [i - 1, i + 1, ...(i === 0 ? [N - 1] : []), ...(i === N - 1 ? [0] : [])].filter((j) => j >= 0 && j < N && !mem.includes(j));
          for (const j of nb) max = Math.min(max, mod6(o[j] - o[i]));
          if (i === 0) max = Math.min(max, mod6(0 - o[0]));
        }
        for (let st = 1; st <= max; st++) {
          const o2 = o.slice(); for (const i of mem) o2[i] = mod6(o2[i] + st);
          (fl && closes(0)(o, o2) ? held : out).push({ o: o2, x: 0, s: st });
        }
      }
      return out.length ? out : held;
    },
    end: () => null,
  })),
  // Due Fuochi: la base si ferma (e resta ferma) su due direzioni, 0 e K.
  ...([[3, false], [3, true], [2, false]] as [number, boolean][]).map(([K, fl]): Variant => ({
    name: `duefuochi${K}${fl ? '+fuoco' : ''}`,
    desc: `${fl ? 'il Fuoco per ultimo e ' : ''}due Fuochi: la base si ferma su due direzioni (0 e ${K}), e vale anche per il Fuoco per ultimo`,
    x0: 0,
    moves: (o) => {
      const out: Mv[] = [], held: Mv[] = [];
      let lo = 0;
      while (lo < N) {
        let hi = lo; while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
        if (!(lo === 0 && (o[0] === 0 || o[0] === K))) {
          const below = lo === 0 ? Math.min(mod6(0 - o[0]), mod6(K - o[0])) : mod6(o[lo - 1] - o[lo]);
          const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
          for (let st = 1; st <= Math.min(below, above, 5); st++) {
            const o2 = rot(o, lo, hi, st);
            const lands = lo === 0 && (o2[0] === 0 || o2[0] === K) && !o2.every((v) => v === o2[0]);
            (fl && lands ? held : out).push({ o: o2, x: 0, s: st });
          }
        }
        lo = hi + 1;
      }
      return out.length ? out : held;
    },
    end: () => null,
  })),
  // Il Fuoco danza: ogni collegamento tra teste chiuso sposta il Fuoco di uno scatto (equivale a togliere 1 a tutte le teste).
  ...[false, true].map((fl): Variant => ({
    name: fl ? 'fuocoDanza+fuoco' : 'fuocoDanza',
    desc: `${fl ? 'il Fuoco per ultimo e ' : ''}il Fuoco danza: ogni collegamento tra teste chiuso sposta il Fuoco di uno scatto, quindi il bersaglio si muove mentre si costruisce`,
    x0: 0,
    moves: (o) => {
      const out: Mv[] = [], held: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => {
        if (allZero(o2)) { out.push({ o: o2, x: 0, s: st }); return; }
        let k = 0; for (let i = 1; i < N; i++) if (!linkEq(o, i) && linkEq(o2, i)) k++;
        (fl && closes(0)(o, o2) ? held : out).push({ o: o2.map((v) => mod6(v - k)), x: 0, s: st });
      });
      return out.length ? out : held;
    },
    end: () => null,
  })),
  // Fuoco ovunque: il Fuoco non è legato alla base. Ogni gruppo che arriva a guardare il Fuoco (direzione 0), ovunque sia nella pila, si ferma e resta fermo;
  // un gruppo che gira si ferma anche davanti al Fuoco. Finisce quando tutte le teste guardano il Fuoco: l'ultima a farlo è l'ultima rimasta non allineata.
  // «Zona vietata»: la direzione del Fuoco è vietata a tutti (non ci si ferma e non si supera) tranne alla mossa che completa il totem.
  ...[false, true].map((zone): Variant => ({
    name: zone ? 'zonaVietata' : 'fuocoOvunque',
    desc: zone ? 'la direzione del Fuoco è vietata a tutti i gruppi (non ci si ferma e non si supera) tranne alla mossa che completa il totem' : 'qualunque gruppo che arriva a guardare il Fuoco si ferma lì e resta fermo, in qualsiasi punto della pila; vince chi allinea l’ultima testa',
    x0: 0,
    moves: (o) => {
      const out: Mv[] = [], held: Mv[] = [];
      let lo = 0;
      while (lo < N) {
        let hi = lo; while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
        if (o[lo] !== 0) {
          const below = lo === 0 ? mod6(0 - o[0]) : mod6(o[lo - 1] - o[lo]);
          const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
          const z = mod6(0 - o[lo]);
          for (let st = 1; st <= Math.min(below, above, z, 5); st++) {
            const o2 = rot(o, lo, hi, st);
            (zone && o2[lo] === 0 && !allZero(o2) ? held : out).push({ o: o2, x: 0, s: st });
          }
        }
        lo = hi + 1;
      }
      return out.length ? out : held;
    },
    end: () => null,
  })),
  // Percorso sulla base: il totem parte da un buco sul bordo e deve arrivare al centro in K passi (x = passi che mancano). Una mossa è girare un gruppo
  // (regole classiche) oppure spostare tutto il totem di un passo. Finito quando le teste sono tutte allineate al Fuoco E il totem è al centro.
  //  - «percorsoTempo»: lo spostamento non cambia le teste (solo un passo da fare, una risorsa di tempo);
  //  - «percorso»: la direzione verso il Fuoco dipende da dove sta il totem: ogni passo la ruota di 60° (tutte le teste scalano di 1, visto dal Fuoco).
  ...[2, 4, 6].map((K): Variant => ({
    name: `percorso${K}+fuoco`,
    desc: `percorso a ${K} passi (il Fuoco gira) e il Fuoco per ultimo: né una rotazione né un passo può portare la base sul Fuoco, tranne la mossa che completa le teste`,
    x0: K,
    moves: (o, x) => {
      const out: Mv[] = [], held: Mv[] = [];
      rotations(o, noCut, noCap, (o2, st) => { (closes(0)(o, o2) ? held : out).push({ o: o2, x, s: st }); });
      if (x > 0) { const o2 = o.map((v) => mod6(v - 1)); (o[0] !== 0 && o2[0] === 0 && !allZero(o2) ? held : out).push({ o: o2, x: x - 1, s: 1 }); }
      return out.length ? out : held;
    },
    end: (o, x) => (allZero(o) && x === 0 ? 'L' : null),
  })),
  ...([false, true] as boolean[]).flatMap((coupled) => [1, 2, 3, 4, 5, 6].map((K): Variant => ({
    name: `${coupled ? 'percorso' : 'percorsoTempo'}${K}`,
    desc: `${coupled ? 'ogni passo del totem ruota di uno scatto il riferimento del Fuoco (le teste scalano di 1)' : 'lo spostamento del totem è un semplice passo (tempo)'}; il totem parte a ${K} passi dal centro; finito con tutte le teste al Fuoco e il totem al centro`,
    x0: K,
    moves: (o, x) => {
      const out: Mv[] = plain(o).map((m) => ({ o: m.o, x, s: m.s }));
      if (x > 0) out.push({ o: coupled ? o.map((v) => mod6(v - 1)) : o, x: x - 1, s: 1 });
      return out;
    },
    end: (o, x) => (allZero(o) && x === 0 ? 'L' : null),
  }))),
  // La base che sceglie la testa: oltre a girare un gruppo, si può girare la base: tutto il totem ruota in modo rigido (i legami restano) finché la testa scelta guarda il Fuoco.
  // «baseRot»: il Fuoco ferma solo la base come oggi; «baseSel»: il Fuoco ferma qualunque testa (Fuoco ovunque). «1»: ogni testa si può scegliere una sola volta per partita.
  ...([['baseRot', false, false], ['baseRot1', false, true], ['baseSel', true, false], ['baseSel1', true, true]] as const).map(([name, any, once]): Variant => ({
    name,
    desc: `si può girare la base: tutto il totem ruota in modo rigido finché la testa scelta guarda il Fuoco (${any ? 'il Fuoco ferma qualunque gruppo che lo guarda' : 'il Fuoco ferma solo la base, come oggi'}; ${once ? 'ogni testa si può scegliere una sola volta' : 'senza limiti'})`,
    x0: 0,
    moves: (o, x) => {
      const out: Mv[] = (any ? ovunqueMoves(o) : plain(o)).map((m) => ({ o: m.o, x, s: m.s }));
      for (let h = 0; h < N; h++) {
        if (once && x & (1 << h)) continue;
        const d = mod6(0 - o[h]);
        if (d === 0) continue;
        out.push({ o: o.map((v) => mod6(v + d)), x: once ? x | (1 << h) : 0, s: d });
      }
      return out;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  })),
  // La testa del Fuoco: le facce della base rappresentano le teste; la faccia davanti al Fuoco indica la sola testa che si allinea al Fuoco (all'inizio a caso).
  // Una sola volta per partita (per tutti) si può girare la base di K passi (1–5): il totem ruota in modo rigido (tutte le teste scalano di K rispetto al Fuoco)
  // e la nuova testa del Fuoco è quella la cui faccia arriva davanti al Fuoco (indice h − K). x = testa del Fuoco + 6·(azione già usata).
  ...([0, 1, 2, 3, 4, 5]).flatMap((h0) => [false, true].map((act): Variant => ({
    name: `faccia${act ? '' : 'Sola'}${h0}`,
    desc: `la testa del Fuoco è la numero ${h0} (0 = Orso … 5 = Aquila): è la sola che si allinea al Fuoco${act ? '; una volta per partita si può girare la base e cambiare testa (il totem ruota in modo rigido)' : ''}`,
    x0: h0,
    moves: (o, x) => {
      const h = x % 6, used = Math.floor(x / 6);
      const out: Mv[] = [];
      let lo = 0;
      while (lo < N) {
        let hi = lo; while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
        const hasH = lo <= h && h <= hi;
        if (!(hasH && o[h] === 0)) {
          const below = lo === 0 ? 99 : mod6(o[lo - 1] - o[lo]);
          const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
          const z = hasH ? mod6(0 - o[h]) : 99;
          for (let st = 1; st <= Math.min(below, above, z, 5); st++) out.push({ o: rot(o, lo, hi, st), x, s: st });
        }
        lo = hi + 1;
      }
      if (act && !used) for (let k = 1; k <= 5; k++) out.push({ o: o.map((v) => mod6(v + k)), x: mod6(h - k) + 6, s: k });
      return out;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  }))),
  // Chiralità: chi inizia gira solo in senso orario, l'altro solo in senso antiorario.
  {
    name: 'chiralita',
    desc: 'ognuno ha il suo verso: chi inizia gira solo in senso orario, l’altro solo antiorario',
    x0: 0,
    moves: (o, x) => {
      const d = x === 0 ? 1 : -1;
      const dist = (cur: number, target: number) => (d > 0 ? mod6(target - cur) : mod6(cur - target));
      const out: Mv[] = [];
      let lo = 0;
      while (lo < N) {
        let hi = lo; while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
        if (!(lo === 0 && o[0] === 0)) {
          const below = dist(o[lo], lo === 0 ? 0 : o[lo - 1]);
          const above = hi < N - 1 ? dist(o[hi], o[hi + 1]) : 99;
          for (let st = 1; st <= Math.min(below, above, 5); st++) out.push({ o: rot(o, lo, hi, d * st), x: 1 - x, s: st });
        }
        lo = hi + 1;
      }
      return out;
    },
    end: () => null,
  },
  {
    name: 'strappo',
    desc: 'un legame appena chiuso incolla solo dopo il turno dell’avversario; ognuno può staccarne uno fresco una volta per partita',
    x0: 0,
    moves: (o, x) => {
      const fresh = x % 64, uM = Math.floor(x / 64) % 2, uO = Math.floor(x / 128) % 2;
      const out: Mv[] = [];
      const freshOf = (o2: number[]) => { let f = 0; for (let i = 0; i < N; i++) if (!linkEq(o, i) && linkEq(o2, i)) f |= 1 << i; return f; };
      rotations(o, noCut, noCap, (o2, s) => out.push({ o: o2, x: freshOf(o2) + 64 * (uO + 2 * uM), s }));
      if (fresh && !uM) rotations(o, (i) => !!(fresh & (1 << i)), noCap, (o2, s) => {
        let tears = false;
        for (let i = 0; i < N; i++) if (fresh & (1 << i) && !linkEq(o2, i)) tears = true;
        if (tears) out.push({ o: o2, x: freshOf(o2) + 64 * (uO + 2 * 1), s });
      });
      return out;
    },
    end: (o) => (allZero(o) ? 'L' : null),
  },
  {
    name: 'fuoco4',
    desc: 'il Fuoco gira di uno scatto ogni 4 mezzi turni (le teste lo devono rincorrere)',
    x0: 0,
    moves: (o, x) => plain(o).map((m) => {
      if (allZero(m.o)) return { ...m, x: 0 };
      const t = x + 1;
      return t === 4 ? { o: m.o.map((v) => mod6(v - 1)), x: 0, s: m.s } : { ...m, x: t };
    }),
    end: (o) => (allZero(o) ? 'L' : null),
  },
  // «Il legame è tuo»: chi chiude un collegamento ci mette il suo segno. x = miei + 64·suoi (quelli già chiusi alla partenza non sono di nessuno).
  ...([
    ['maggioranza', 'il legame è tuo: a Makoka vince chi ha chiuso più collegamenti (a parità chi fa Makoka)', 0],
    ['tuo1scatto', 'il legame è tuo: un gruppo che contiene un collegamento dell’avversario lo giri solo di 1 scatto', 1],
    ['tuoNo', 'il legame è tuo: non puoi girare un gruppo che contiene solo collegamenti dell’avversario (se non hai altro, puoi)', 2],
  ] as const).map(([name, desc, kind]): Variant => ({
    name, desc, x0: 0,
    moves: (o, x) => {
      const closedMask = (q: number[]) => { let m = 0; for (let i = 0; i < N; i++) if (linkEq(q, i)) m |= 1 << i; return m; };
      const mineNow = x % 64, theirs = Math.floor(x / 64);
      const out: Mv[] = [];
      const blocked: Mv[] = [];
      let lo = 0;
      while (lo < N) {
        let hi = lo;
        while (hi + 1 < N && o[hi + 1] === o[lo]) hi++;
        if (!(lo === 0 && o[0] === 0)) {
          let inner = 0; for (let i = lo + 1; i <= hi; i++) inner |= 1 << i;
          const hasTheirs = !!(inner & theirs), onlyTheirs = inner !== 0 && (inner & theirs) === inner;
          const below = mod6((lo === 0 ? 0 : o[lo - 1]) - o[lo]);
          const above = hi < N - 1 ? mod6(o[hi + 1] - o[hi]) : 99;
          const max = Math.min(below, above, kind === 1 && hasTheirs ? 1 : 99);
          for (let st = 1; st <= max; st++) {
            const r = o.slice(); for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + st);
            const mine = mineNow | (closedMask(r) & ~closedMask(o));
            const m = { o: r, x: theirs + 64 * mine, s: st };
            (kind === 2 && onlyTheirs ? blocked : out).push(m);
          }
        }
        lo = hi + 1;
      }
      return out.length ? out : blocked;
    },
    end: (o, x) => {
      if (!allZero(o)) return null;
      if (kind !== 0) return 'L';
      // x = collegamenti di chi muove ora (l'altro ha appena fatto Makoka): vince lui solo con la maggioranza stretta
      let a = 0, b = 0; for (let i = 0; i < N; i++) { if (x & (1 << i)) a++; if (x & (64 << i)) b++; }
      return a > b ? 'W' : 'L';
    },
  })),
  {
    name: 'punti',
    desc: 'chi chiude un legame prende tanti punti quanti il numero del legame (Fuoco 1 … Aquila 6); a Makoka vince chi ha più punti, a parità chi fa Makoka',
    x0: 21,
    moves: (o, x) => {
      const out: Mv[] = [];
      rotations(o, noCut, noCap, (o2, s, closed) => {
        const d = x - 21 + closed.reduce((a, i) => a + i + 1, 0);
        out.push({ o: o2, x: -d + 21, s });
      });
      return out;
    },
    end: (o, x) => (allZero(o) ? (x - 21 > 0 ? 'W' : 'L') : null),
  },
  sleepVariant('sonno', 'gioco base di oggi: Classico + Sonno (regola dell’app)'),
  ...[0, 1, 2, 3, 4, 5].flatMap((h0) => [pedanaSleepVariant(`sonno+pedana${h0}+fuoco`, `Sonno, pedana (testa del Fuoco ${h0}, la base si gira una volta) e il Fuoco per ultimo`, h0, true, true), pedanaSleepVariant(`sonno+pedana${h0}`, `Sonno e pedana (testa del Fuoco ${h0}, la base si gira una volta), senza il Fuoco per ultimo`, h0, true, false), pedanaSleepVariant(`sonno+pedanaSola${h0}+fuoco`, `Sonno, testa del Fuoco ${h0} fissa (senza girare la base) e il Fuoco per ultimo`, h0, false, true)]),
  animalCapVariant('velSu', 'ogni animale ha una velocità (Orso 2, Bisonte 2, Lupo 3, Puma 3, Gufo 4, Aquila 5): un gruppo gira al massimo quanto il più lento', [2, 2, 3, 3, 4, 5], 'min'),
  animalCapVariant('velGiu', 'velocità al contrario (Orso 5 … Aquila 2): un gruppo gira al massimo quanto il più lento', [5, 4, 3, 3, 2, 2], 'min'),
  animalCapVariant('velAlt', 'velocità alternate (2, 4, 2, 4, 2, 4): un gruppo gira al massimo quanto il più lento', [2, 4, 2, 4, 2, 4], 'min'),
  animalCapVariant('velMax', 'velocità (2, 2, 3, 3, 4, 5): un gruppo gira al massimo quanto il più veloce', [2, 2, 3, 3, 4, 5], 'max'),
  ...(['inf', 'gioco', 'giocatore'] as const).flatMap((m) => [false, true].map((l3) => detachSleepVariant(`sonno+${l3 ? 'lento3+' : ''}stacca${m === 'inf' ? 'Inf' : m === 'gioco' ? 'Gioco' : 'Giocatore'}`, `Sonno${l3 ? ', i gruppi da 3 o più teste girano di 1 scatto' : ''} e si può staccare una testa da un allineamento (${m === 'inf' ? 'illimitato' : m === 'gioco' ? 'una volta per partita' : 'una volta a testa'})`, m, l3))),
  ...(['S', 'SA', 'SAR', 'SR', 'A', 'SAP', 'SAX', 'SP', 'SX'] as const).map((k) => specialVariant(`special-${k}`, `azioni speciali: ${k.split('').map((c) => ({ S: 'Sonno', A: 'Rabbia', R: 'Radice', P: 'Paura (l’animale ruota subito di 3 scatti)', X: 'Scambio (due animali vicini scambiano la direzione)' })[c]).join(' + ')} (una volta per tipo e per giocatore)`, k.split('') as ('S' | 'A' | 'R' | 'P' | 'X')[])),
  ...(['S', 'SF', 'SAF', 'F'] as const).map((k) => fearVariant(`fear-${k}`, `azioni speciali con la Paura che toglie l'animale: ${k.split('').map((c) => ({ S: 'Sonno', A: 'Rabbia', F: 'Paura che toglie' })[c]).join(' + ')}`, k.split('') as ('S' | 'A' | 'F')[])),
  specialVariant('mask-SA', 'Sonno e Rabbia monouso per giocatore + ogni animale riceve un solo effetto per partita', ['S', 'A'], 'tipiAnimale'),
  specialVariant('mask-SAI', 'Sonno, Rabbia e Inseguimento monouso per giocatore + ogni animale un solo effetto', ['S', 'A', 'I'], 'tipiAnimale'),
  specialVariant('mask-SI', 'Sonno e Inseguimento monouso per giocatore + ogni animale un solo effetto', ['S', 'I'], 'tipiAnimale'),
  specialVariant('mask-AI', 'Rabbia e Inseguimento monouso per giocatore + ogni animale un solo effetto', ['A', 'I'], 'tipiAnimale'),
  specialVariant('mask-SAP', 'Sonno, Rabbia e Paura (ruota di 3) monouso per giocatore + ogni animale un solo effetto', ['S', 'A', 'P'], 'tipiAnimale'),
  ...(['S', 'A', 'F'] as const).flatMap((X, tx) => (['S', 'A', 'F'] as const).map((Y, ty) => {
    let f0 = 0;
    for (let t = 0; t < 3; t++) { if (t !== tx) f0 |= 1 << (2 * t); if (t !== ty) f0 |= 1 << (2 * t + 1); }
    return fearVariant(`scelta-${X}${Y}`, `chi inizia ha scelto ${X}, l'altro ${Y} (un solo effetto a testa, monouso); S Sonno, A Rabbia, F Paura che toglie`, ['S', 'A', 'F'], false, f0);
  })),
  fearVariant('fearmask-SAF', 'Sonno, Rabbia e Paura che toglie, monouso per giocatore, ogni animale un solo effetto per partita', ['S', 'A', 'F'], true),
  fearVariant('fearmask-SF', 'Sonno e Paura che toglie, monouso per giocatore, ogni animale un solo effetto', ['S', 'F'], true),
  specialVariant('animale-Z5', 'prova pulita: ogni animale è bersaglio di una azione che non fa nulla (un passaggio); 5 usi in tutto', ['Z'], 'animale'),
  specialVariant('animale-Z4', 'come Z5 ma 4 usi in tutto (un animale non utilizzabile)', ['Z'], 'animale', 1),
  specialVariant('animale-Z3', 'come Z5 ma 3 usi in tutto', ['Z'], 'animale', 3),
  specialVariant('animale-Z2', 'come Z5 ma 2 usi in tutto', ['Z'], 'animale', 7),
  specialVariant('animale-S', 'ogni animale può essere bersaglio di una sola azione per partita, da chiunque: solo Sonno', ['S'], 'animale'),
  specialVariant('animale-A', 'ogni animale una sola azione per partita: solo Rabbia', ['A'], 'animale'),
  specialVariant('animale-SA', 'ogni animale una sola azione per partita, da chiunque, a scelta tra Sonno e Rabbia', ['S', 'A'], 'animale'),
  specialVariant('animale-SAP', 'ogni animale una sola azione per partita, a scelta tra Sonno, Rabbia e Paura', ['S', 'A', 'P'], 'animale'),
  specialVariant('special-SB', 'due sonni a testa (animali diversi, stesso effetto)', ['S', 'B']),
  specialVariant('special-AC', 'due rabbie a testa', ['A', 'C']),
  specialVariant('special-SBA', 'due sonni e una rabbia a testa', ['S', 'B', 'A']),
  specialVariant('special1-SA', 'una sola azione speciale a testa, a scelta tra Sonno e Rabbia', ['S', 'A'], 'una'),
  specialVariant('special1-SAP', 'una sola azione speciale a testa, a scelta tra Sonno, Rabbia e Paura (ruota di 3)', ['S', 'A', 'P'], 'una'),
  specialVariant('specialF-SAP', 'una sola azione speciale a testa, potere fisso per animale (Orso e Gufo Sonno, Bisonte e Aquila Rabbia, Lupo Paura)', ['S', 'A', 'P'], 'fisso'),
  twoActionVariant('due', 'Classico, due azioni per turno (anche il primo turno)', false, false),
  twoActionVariant('unoDue', 'Classico, due azioni per turno (il primo turno una sola)', false, true),
  twoActionVariant('sonno+due', 'Sonno, due azioni per turno (anche il primo turno)', true, false),
  twoActionVariant('due+max3', 'Classico, due azioni per turno, al massimo 3 scatti per rotazione', false, false, 3),
  twoActionVariant('sonno+due+max3', 'Sonno, due azioni per turno, al massimo 3 scatti per rotazione', true, false, 3),
  twoActionVariant('sonno+unoDue', 'Sonno, due azioni per turno (il primo turno una sola)', true, true),
  ringSleepVariant('anelloS+fuoco', 'controllo: anello + il Fuoco per ultimo, senza Sonno (deve coincidere con anello+fuoco)', true, false),
  ringSleepVariant('sonno+anello', 'Sonno e anello: l’Aquila (la testa più alta sveglia) ha come vicina la testa più bassa sveglia', false, true),
  ringSleepVariant('sonno+anello+fuoco', 'Sonno, anello e il Fuoco per ultimo', true, true),
  ...RULES.map(([n, d, r]) => sleepVariant(`sonno+${n}`, `Sonno e: ${d}`, r)),
  sleepVariant('sonno+fuocoOvunque', 'Sonno e Fuoco ovunque: qualunque gruppo che guarda il Fuoco si ferma lì e resta fermo', { fireAll: true }),
  sleepVariant('sonno+zonaVietata', 'Sonno e zona vietata: la direzione del Fuoco è vietata a tutti i gruppi tranne alla mossa che completa il totem', { fireAll: true, forbid: (o, o2) => !allZero(o2) && o.some((v, i) => v !== 0 && o2[i] === 0) }),
  ...[1, 3, 5].map((M) => sleepVariant(`sonno+luna${M}`, `Sonno e la Luna in direzione ${M}: la testa più alta sveglia che la guarda resta ferma; il totem è finito quando nessun gruppo può più ruotare`, { moon: M })),
];
/** Riferimento per l'«esperto»: chi conosce alla perfezione il gioco senza la regola nuova. */
const refOf = (v: Variant) => (v.name.startsWith('sonno') ? 'sonno' : 'classico');

// ───────────── Solutore retrogrado (vince / perde / patta, con distanza) ─────────────
/** Mappa a frammenti: una Map di JS non supera i 16,7 milioni di voci. */
class BigMap {
  private shards = Array.from({ length: 64 }, () => new Map<number, number>());
  get(k: number): number | undefined { return this.shards[k % 64].get(k); }
  set(k: number, v: number): void { this.shards[k % 64].set(k, v); }
}
interface Solved {
  idx: BigMap;
  keys: number[];
  /** 1 = vince chi muove, −1 = perde, 0 = patta */
  val: Int8Array;
  dist: Int32Array;
  kids: number[][];
}
const key = (o: number[], x: number) => enc(o) + P * x;

function solve(v: Variant, roots: number[][]): Solved {
  const idx = new BigMap();
  const keys: number[] = [];
  const kids: number[][] = [];
  const queue: number[] = [];
  const add = (o: number[], x: number) => {
    const k = key(o, x);
    let i = idx.get(k);
    if (i === undefined) { i = keys.length; idx.set(k, i); keys.push(k); kids.push([]); queue.push(i); }
    return i;
  };
  for (const o of roots) for (const m of v.moves(o, v.x0)) if (m.s === 1) add(m.o, m.x);
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const o = dec(keys[i] % P);
    const x = Math.floor(keys[i] / P);
    if (v.end(o, x)) continue;
    kids[i] = v.moves(o, x).map((m) => add(m.o, m.x));
  }
  const n = keys.length;
  const val = new Int8Array(n);
  const dist = new Int32Array(n).fill(-1);
  const left = new Int32Array(n);
  const parents: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) { left[i] = kids[i].length; for (const c of kids[i]) parents[c].push(i); }
  const done: number[] = [];
  for (let i = 0; i < n; i++) {
    const o = dec(keys[i] % P);
    const e = v.end(o, Math.floor(keys[i] / P));
    if (e) { val[i] = e === 'W' ? 1 : -1; dist[i] = 0; done.push(i); }
    else if (!kids[i].length) { val[i] = -1; dist[i] = 0; done.push(i); } // senza mosse: perde
  }
  for (let q = 0; q < done.length; q++) {
    const c = done[q];
    for (const p of parents[c]) {
      if (dist[p] >= 0) continue;
      if (val[c] === -1) { val[p] = 1; dist[p] = dist[c] + 1; done.push(p); }
      else if (--left[p] === 0) { val[p] = -1; dist[p] = dist[c] + 1; done.push(p); }
    }
  }
  return { idx, keys, val, dist, kids };
}

/** Valore della partenza (prima mossa di un scatto) per chi inizia, con la lunghezza della partita perfetta. */
function rootValue(v: Variant, S: Solved, o: number[]): { val: number; len: number } {
  let bestW = Infinity, worstL = -1, draw = false;
  for (const m of v.moves(o, v.x0)) {
    if (m.s !== 1) continue;
    const c = S.idx.get(key(m.o, m.x))!;
    if (S.val[c] === -1) bestW = Math.min(bestW, S.dist[c] + 1);
    else if (S.val[c] === 0) draw = true;
    else worstL = Math.max(worstL, S.dist[c] + 1);
  }
  if (bestW < Infinity) return { val: 1, len: bestW };
  if (draw) return { val: 0, len: -1 };
  return { val: -1, len: worstL };
}

// ───────────── Giocatori ─────────────
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
type Policy = (cands: number[]) => number;

/** Perfetto: vince nel minor numero di mosse, altrimenti patta, altrimenti resiste il più a lungo. */
const perfect = (S: Solved): Policy => (c) => {
  const w = c.filter((i) => S.val[i] === -1);
  if (w.length) { const d = Math.min(...w.map((i) => S.dist[i])); return pick(w.filter((i) => S.dist[i] === d)); }
  const d0 = c.filter((i) => S.val[i] === 0);
  if (d0.length) return pick(d0);
  const d = Math.max(...c.map((i) => S.dist[i]));
  return pick(c.filter((i) => S.dist[i] === d));
};
/** Orizzonte k: vede vittorie e sconfitte entro k mezzi turni, il resto lo sceglie a caso. */
const horizon = (S: Solved, k: number): Policy => (c) => {
  const w = c.filter((i) => S.val[i] === -1 && S.dist[i] + 1 <= k);
  if (w.length) { const d = Math.min(...w.map((i) => S.dist[i])); return pick(w.filter((i) => S.dist[i] === d)); }
  const safe = c.filter((i) => !(S.val[i] === 1 && S.dist[i] + 2 <= k));
  return pick(safe.length ? safe : c);
};
/**
 * Esperto del riferimento: gioca alla perfezione secondo un'altra regola (R) e ignora quella vera. Se R ha lo stesso «extra» (Sonno)
 * guarda lo stato intero, altrimenti solo gli orientamenti.
 */
const expert = (S: Solved, R: Solved, full: boolean): Policy => (c) => {
  const cv = (i: number) => { const ri = R.idx.get(full ? S.keys[i] : S.keys[i] % P); return ri === undefined ? { v: 1, d: 0 } : { v: R.val[ri], d: R.dist[ri] }; };
  const w = c.filter((i) => cv(i).v === -1);
  if (w.length) { const d = Math.min(...w.map((i) => cv(i).d)); return pick(w.filter((i) => cv(i).d === d)); }
  const d = Math.max(...c.map((i) => cv(i).d));
  return pick(c.filter((i) => cv(i).d === d));
};

interface GameLog { winner: 0 | 1 | -1; plies: number; opens: number[]; flips: number[]; flipAt: number[]; branch: number[]; final: number[] }
function play(v: Variant, S: Solved, o0: number[], pols: [Policy, Policy]): GameLog {
  const first = v.moves(o0, v.x0).filter((m) => m.s === 1).map((m) => S.idx.get(key(m.o, m.x))!);
  const opens = [openLinks(o0)];
  const flips: number[] = [];
  const flipAt: number[] = [];
  const branch: number[] = [];
  let cur = pols[0](first);
  let ply = 1;
  const rv = rootValue(v, S, o0).val;
  // valore teorico per il giocatore 0 prima e dopo ogni mossa: un cambio è un errore decisivo
  let theo = rv;
  for (;;) {
    const mover = (ply % 2) as 0 | 1;
    const t0 = mover === 0 ? S.val[cur] : -S.val[cur];
    if (t0 !== theo) { flips.push(opens[opens.length - 1]); flipAt.push(ply); theo = t0; }
    const o = dec(S.keys[cur] % P);
    opens.push(openLinks(o));
    if (!S.kids[cur].length) return { winner: S.val[cur] === 1 ? mover : ((1 - mover) as 0 | 1), plies: ply, opens, flips, flipAt, branch, final: o };
    if (ply >= 300) return { winner: -1, plies: ply, opens, flips, flipAt, branch, final: o };
    branch.push(S.kids[cur].length);
    cur = pols[mover](S.kids[cur]);
    ply++;
  }
}

// ───────────── Misure ─────────────
const starts: number[][] = [];
{ const rec = (a: number[]) => { if (a.length === N) { if (isValidStart(a)) starts.push(a); return; } for (let x = 0; x < 6; x++) rec([...a, x]); }; rec([]); }
if (process.env.ROOTS) { const keep = starts.filter((_, i) => i % Math.max(1, Math.floor(starts.length / Number(process.env.ROOTS))) === 0); starts.length = 0; starts.push(...keep); } // ROOTS=n: solo n partenze (per i giochi con molti stati)
const SAMPLE = Number(process.env.SAMPLE ?? 300);
const sample = starts.filter((_, i) => i % Math.floor(starts.length / SAMPLE) === 0);
const pct = (a: number, b: number) => `${((100 * a) / Math.max(b, 1)).toFixed(0)}%`;

const want = process.argv[2]?.split(',');
const list = VARIANTS.filter((v) => !want || want.includes(v.name));
const solved = new Map<string, Solved>();
const get = (name: string) => {
  let S = solved.get(name);
  if (!S) { S = solve(VARIANTS.find((v) => v.name === name)!, starts); solved.set(name, S); }
  return S;
};
const outcomes = (v: Variant) => starts.map((o) => rootValue(v, get(v.name), o));
const duel = (v: Variant, S: Solved, a: Policy, b: Policy) => {
  let won = 0, g = 0;
  for (const o of sample) { if (play(v, S, o, [a, b]).winner === 0) won++; if (play(v, S, o, [b, a]).winner === 1) won++; g += 2; }
  return pct(won, g);
};

if (process.env.MATRIX) {
  // Quanto vale la conoscenza di una regola nelle altre: esperto della riga contro il perfetto della colonna
  console.log(`| esperto di ↓ / gioca a → | ${list.map((v) => v.name).join(' | ')} |\n|---|${list.map(() => '---|').join('')}`);
  for (const r of list) {
    const row = list.map((v) => (v === r ? '–' : duel(v, get(v.name), expert(get(v.name), get(r.name), refOf(r) === refOf(v) && refOf(v) === 'sonno'), perfect(get(v.name)))));
    console.log(`| ${r.name} | ${row.join(' | ')} |`);
  }
} else {
  console.log(`Altezza ${N}, ${starts.length} partenze; partite simulate su ${sample.length} partenze × 2 (si scambia chi inizia)\n`);
  console.log('| variante | stati | chi inizia vince | patte | esiti cambiati (rif.) | mezzi turni (perfetto) | esperto del rif. vince | perfetto contro orizzonte (HZ) | mosse possibili per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti | partita decisa a (quota) | mezzi turni giocati (orizzonte 10) |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const v of list) {
    const t = Date.now();
    const S = get(v.name);
    const ref = VARIANTS.find((x) => x.name === refOf(v))!;
    const res = outcomes(v);
    const base = ref === v ? res : outcomes(ref);
    let w = 0, d = 0, ch = 0, len = 0, lenN = 0;
    res.forEach((r, i) => {
      if (r.val === 1) w++; else if (r.val === 0) d++;
      if (r.val !== base[i].val) ch++;
      if (r.len >= 0) { len += r.len; lenN++; }
    });
    const T = starts.length;
    const P0 = perfect(S);
    const exp = ref === v ? '–' : duel(v, S, expert(S, get(ref.name), ref.name === 'sonno'), P0);
    const hz = (process.env.HZ ?? '12,20').split(',').map(Number).map((k) => duel(v, S, P0, horizon(S, k))).join(' / ');
    // partite tra giocatori bravi ma non perfetti (orizzonte 10): dove si passa la partita e dove si decide
    let low = 0, all = 0, br = 0, brN = 0;
    const last = [0, 0, 0];
    let decAt = 0, decN = 0, plySum = 0, plyN = 0;
    const H = horizon(S, 10);
    for (const o of sample) for (let r = 0; r < 2; r++) {
      const g = play(v, S, o, [H, H]);
      plySum += g.plies; plyN++;
      all += g.opens.length; low += g.opens.filter((x) => x <= 2).length;
      br += g.branch.reduce((a, b) => a + b, 0); brN += g.branch.length;
      if (g.flipAt.length) { decAt += g.flipAt[g.flipAt.length - 1] / g.plies; decN++; }
      if (g.flips.length) { const f = g.flips[g.flips.length - 1]; last[f <= 2 ? 0 : f === 3 ? 1 : 2]++; }
    }
    const L = last[0] + last[1] + last[2];
    console.log(`| ${v.name} | ${S.keys.length} | ${pct(w, T)} | ${pct(d, T)} | ${ref === v ? '–' : pct(ch, T)} | ${(len / Math.max(lenN, 1)).toFixed(1)} | ${exp} | ${hz} | ${(br / Math.max(brN, 1)).toFixed(1)} | ${pct(low, all)} | ${last.map((x) => pct(x, L)).join(' / ')} | ${pct(decAt, decN)} | ${(plySum / Math.max(plyN, 1)).toFixed(1)} |`);
    if (process.env.ENDG) {
      // Quanto è «una tabellina» il finale: posizioni con k collegamenti aperti raggruppate per forma (distanze degli spazi aperti, in ordine) senza / con le variabili extra (x)
      const cls = (withX: boolean | 2) => {
        const m: Map<number, [number, number]>[] = Array.from({ length: N + 1 }, () => new Map());
        for (let i = 0; i < S.keys.length; i++) {
          if (S.val[i] === 0) continue;
          const o = dec(S.keys[i] % P), x = Math.floor(S.keys[i] / P);
          let c = 0, sig = 0;
          for (let l = 0; l < N; l++) if (!linkEq(o, l)) { c++; sig = sig * 6 + mod6((l === 0 ? 0 : o[l - 1]) - o[l]); }
          let mk = 0; for (let l = 0; l < N; l++) if (!linkEq(o, l)) mk |= 1 << l;
          const key = withX === 2 ? (sig * 64 + mk) * 100000 + x : withX ? sig * 100000 + x : sig;
          const e = m[c].get(key) ?? [0, 0];
          e[S.val[i] === 1 ? 0 : 1]++;
          m[c].set(key, e);
        }
        return m.map((mm) => { let tot = 0, ok = 0; for (const [w, l] of mm.values()) { tot += w + l; ok += Math.max(w, l); } return { n: mm.size, tot, pur: tot ? ok / tot : 1 }; });
      };
      const A = cls(false), B = cls(true), C = cls(2);
      for (let c = 1; c <= Math.min(5, N); c++) console.log(`E|${v.name}|${c} aperti|posizioni ${A[c].tot}|forme ${A[c].n}|purezza ${(100 * A[c].pur).toFixed(1)}%|con variabili extra: forme ${B[c].n}, purezza ${(100 * B[c].pur).toFixed(1)}%|con quali collegamenti sono aperti: forme ${C[c].n}, purezza ${(100 * C[c].pur).toFixed(1)}%`);
    }
    if (process.env.VERBOSE) console.error(`  ${v.name}: ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
  const pts = list.filter((v) => v.name.startsWith('puntiUltimo'));
  if (pts.length) {
    console.log('\nChi fa l’ultima mossa (completa il totem) perde? Partite tra giocatori bravi (orizzonte 10) e tra perfetti\n\n| variante | l’ultimo a muovere perde (orizzonte 10) | l’ultimo a muovere perde (perfetti) |\n|---|---|---|');
    for (const v of pts) {
      const S = get(v.name);
      const H = horizon(S, 10), P0 = perfect(S);
      const lost = (pol: Policy) => { let l = 0, g = 0; for (const o of sample) for (let r = 0; r < 2; r++) { const gm = play(v, S, o, [pol, pol]); g++; if (gm.winner === gm.plies % 2) l++; } return pct(l, g); };
      console.log(`| ${v.name} | ${lost(H)} | ${lost(P0)} |`);
    }
  }
  if (process.env.META) {
    // Scelta dell'effetto dopo aver visto il totem: per ogni partenza la matrice 3×3 (chi inizia ha scelto la riga, l'altro la colonna) e il gioco della scelta
    const L = ['S', 'A', 'F'];
    const M3: number[][][] = [];
    const vs = L.map((X) => L.map((Y) => VARIANTS.find((v) => v.name === `scelta-${X}${Y}`)!));
    starts.forEach((o) => { M3.push(vs.map((row) => row.map((v) => { const r = rootValue(v, get(v.name), o).val; return r === 1 ? 1 : r === 0 ? 0.5 : 0; }))); });
    const mean = (f: (m: number[][]) => number) => M3.reduce((a, m) => a + f(m), 0) / M3.length;
    const pr = (x: number) => `${(100 * x).toFixed(0)}%`;
    console.log('\nMETA|chi inizia vince per scelta (riga = scelta di chi inizia, colonna = dell\'altro; S Sonno, A Rabbia, F Paura che toglie)');
    for (let a = 0; a < 3; a++) console.log(`META|${L[a]}|${[0, 1, 2].map((b) => pr(mean((m) => m[a][b]))).join(' | ')}`);
    const mixed = (m: number[][]) => { let best = 0; for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20 - i; j++) { const p = [i / 20, j / 20, (20 - i - j) / 20]; const v = Math.min(...[0, 1, 2].map((b) => p[0] * m[0][b] + p[1] * m[1][b] + p[2] * m[2][b])); if (v > best) best = v; } return best; };
    console.log(`META|scelte segrete e contemporanee (valore del gioco per chi inizia)|${pr(mean(mixed))}`);
    console.log(`META|sceglie prima chi inizia, l'altro risponde vedendo|${pr(mean((m) => Math.max(...m.map((r) => Math.min(...r)))))}`);
    console.log(`META|sceglie prima l'altro, chi inizia risponde vedendo|${pr(mean((m) => Math.min(...[0, 1, 2].map((b) => Math.max(m[0][b], m[1][b], m[2][b])))))}`);
    console.log(`META|partenze in cui la scelta cambia l'esito|${pr(mean((m) => (m.flat().some((x) => x !== m[0][0]) ? 1 : 0)))}`);
    console.log(`META|partenze con un equilibrio in strategie pure|${pr(mean((m) => { const mm = Math.max(...m.map((r) => Math.min(...r))), nn = Math.min(...[0, 1, 2].map((b) => Math.max(m[0][b], m[1][b], m[2][b]))); return mm === nn ? 1 : 0; }))}`);
    console.log(`META|partenze in cui nessuna scelta fa vincere sicuramente chi inizia (valore contemporaneo tra 25% e 75%)|${pr(mean((m) => { const v = mixed(m); return v > 0.25 && v < 0.75 ? 1 : 0; }))}`);
  }
  const moons = list.filter((v) => v.moon);
  if (moons.length) {
    console.log('\nCome finisce la partita con la Luna (partite tra giocatori bravi, orizzonte 10): tutto al Fuoco / tutto alla Luna / diviso (teste alla Luna in media nei divisi)\n\n| variante | tutto al Fuoco | tutto alla Luna | diviso | teste alla Luna (divisi) |\n|---|---|---|---|---|');
    for (const v of moons) {
      const S = get(v.name);
      const H = horizon(S, 10);
      let f = 0, m = 0, d = 0, heads = 0, g = 0;
      for (const o of sample) for (let r = 0; r < 2; r++) {
        const fin = play(v, S, o, [H, H]).final;
        g++;
        if (fin.every((x) => x === 0)) f++;
        else if (fin.every((x) => x === v.moon)) m++;
        else { d++; heads += fin.filter((x) => x === v.moon).length; }
      }
      console.log(`| ${v.name} | ${pct(f, g)} | ${pct(m, g)} | ${pct(d, g)} | ${(heads / Math.max(d, 1)).toFixed(1)} su ${N} |`);
    }
  }
  console.log('\nVarianti (rif. = Classico, o Sonno per quelle che iniziano con «sonno»):');
  for (const v of list) console.log(`- **${v.name}**: ${v.desc}`);
}
