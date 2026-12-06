/**
 * Generatore di versioni: combina le opzioni del regolamento (prese dalle versioni presenti, o tutte) e misura ogni combinazione con
 * l'analisi esatta; poi le ordina secondo uno o più obiettivi. Gli obiettivi si possono cambiare dopo, senza rifare i calcoli.
 */
import type { LabRules } from './engine';
import type { ExactStats } from './solver';

/** Le opzioni che si combinano. */
type Dims = Pick<
  LabRules,
  'opening' | 'shift' | 'shiftBreaks' | 'shiftLimit' | 'shiftSleep' | 'shiftAlign' | 'shiftRest' | 'shiftWho' | 'eagle' | 'magic' | 'magicStack' | 'magicTypes' | 'openMax' | 'maxSteps' | 'turnExact' | 'bothWays' | 'fireLast' | 'misere'
>;
export type GenDims = Required<Dims>;

const ALL: { [K in keyof GenDims]: GenDims[K][] } = {
  opening: [true, false],
  shift: ['none', 'up', 'down', 'any'],
  shiftBreaks: [true, false],
  shiftLimit: [0, 1, 2, 3, 5],
  shiftSleep: [false, true],
  shiftAlign: [false, true],
  shiftWho: ['all', 'birds'],
  shiftRest: ['none', 'next', 'mine', 'both'],
  eagle: ['free', 'top', 'fixed'],
  magic: [0, 1, 2, 3, 4],
  magicStack: ['one', 'reply'],
  magicTypes: ['both', 'sleep', 'rage'],
  openMax: [5, 4, 3, 2],
  maxSteps: [5, 3, 2],
  turnExact: [false, true],
  bothWays: [false, true],
  fireLast: [false, true],
  misere: [false, true],
};
const KEYS = Object.keys(ALL) as (keyof GenDims)[];

/** Toglie le opzioni che non contano (senza spostamenti non contano limite, sonno, aquila; senza Magie non conta come si giocano). */
export function normalize(d: Dims): GenDims {
  const shift = d.shift;
  const mg = d.magic ?? 0;
  return {
    opening: d.opening,
    shift,
    shiftBreaks: shift === 'none' ? true : d.shiftBreaks,
    shiftLimit: shift === 'none' ? 0 : d.shiftLimit,
    shiftSleep: shift === 'none' ? false : !!d.shiftSleep,
    shiftAlign: shift === 'none' ? false : !!d.shiftAlign,
    shiftWho: shift === 'none' ? 'all' : (d.shiftWho ?? 'all'),
    shiftRest: shift === 'none' ? 'none' : (d.shiftRest ?? 'none'),
    eagle: shift === 'none' ? 'free' : (d.eagle ?? 'free'),
    magic: mg,
    magicStack: mg > 0 ? (d.magicStack ?? 'one') : 'one',
    magicTypes: mg > 0 ? (d.magicTypes ?? 'both') : 'both',
    openMax: d.opening ? (d.openMax ?? 5) : 5,
    maxSteps: d.maxSteps ?? 5,
    turnExact: !!d.turnExact,
    bothWays: !!d.bothWays,
    fireLast: !!d.fireLast,
    misere: !!d.misere,
  };
}
export const ruleKey = (d: Dims): string => JSON.stringify(normalize(d));

/** Tutte le combinazioni: con `present` ogni opzione prende solo i valori usati da almeno una delle versioni date. Le più rapide prima. */
export function candidates(sources: readonly LabRules[], present: boolean): GenDims[] {
  const labs = sources.filter((r) => r.kind === 'lab').map(normalize);
  const vals = <K extends keyof GenDims>(k: K): GenDims[K][] => {
    if (!present) return ALL[k];
    const seen = ALL[k].filter((v) => labs.some((r) => r[k] === v));
    return seen.length ? seen : [ALL[k][0]];
  };
  const out = new Map<string, GenDims>();
  // prodotto cartesiano su tutte le opzioni (ognuna con i valori usati dalle versioni); le opzioni che non contano prendono un valore solo
  let partial: Partial<GenDims>[] = [{}];
  for (const k of KEYS) partial = partial.flatMap((p) => ((counts(k, p) ? vals(k) : [ALL[k][0]]) as unknown[]).map((v) => ({ ...p, [k]: v })));
  for (const p of partial) {
    const d = normalize(p as GenDims);
    out.set(JSON.stringify(d), d);
  }
  return [...out.values()].sort((a, b) => cost(a) - cost(b));
}

/** L'opzione `k` conta, viste quelle già scelte (in `KEYS` apertura, Sposta e Magie vengono prima di quelle che ne dipendono)? */
const SHIFT_KEYS: (keyof GenDims)[] = ['shiftBreaks', 'shiftLimit', 'shiftSleep', 'shiftAlign', 'shiftWho', 'shiftRest', 'eagle'];
const counts = (k: keyof GenDims, p: Partial<GenDims>): boolean =>
  SHIFT_KEYS.includes(k) ? p.shift !== 'none' : k === 'magicStack' || k === 'magicTypes' ? (p.magic ?? 0) > 0 : k === 'openMax' ? p.opening !== false : true;

/** Quante combinazioni diverse esistono con tutte le opzioni (senza doppioni). */
export function allCount(): number {
  const shiftCombos = 1 + (ALL.shift.length - 1) * ALL.shiftBreaks.length * ALL.shiftLimit.length * ALL.shiftSleep.length * ALL.shiftAlign.length * ALL.shiftWho.length * ALL.shiftRest.length * ALL.eagle.length;
  const magicCombos = 1 + (ALL.magic.length - 1) * ALL.magicStack.length * ALL.magicTypes.length;
  const rot = ALL.maxSteps.length * ALL.turnExact.length * ALL.bothWays.length * ALL.fireLast.length * ALL.misere.length;
  return shiftCombos * magicCombos * rot * (1 + ALL.openMax.length);
}

/** Una combinazione a caso tra tutte. */
export function randomDims(rand: () => number): GenDims {
  const d = Object.fromEntries(KEYS.map((k) => [k, ALL[k][Math.floor(rand() * ALL[k].length)]])) as unknown as GenDims;
  return normalize(d);
}

/** Le combinazioni che differiscono da `d` per una sola opzione (per migliorare le migliori). */
export function neighbors(d: GenDims): GenDims[] {
  const me = JSON.stringify(normalize(d));
  const out = new Map<string, GenDims>();
  for (const k of KEYS)
    for (const v of ALL[k] as unknown[]) {
      const x = normalize({ ...d, [k]: v } as GenDims);
      const key = JSON.stringify(x);
      if (key !== me) out.set(key, x);
    }
  return [...out.values()].sort((a, b) => cost(a) - cost(b));
}
/** Stima grossolana di quanto costa l'analisi esatta (per fare prima le combinazioni rapide). */
const cost = (d: GenDims): number => (d.magic > 0 ? 100 : 1) * (d.bothWays ? 2 : 1) * (d.shift === 'none' ? 1 : 10) * (d.shiftSleep ? 3 : 1) * (d.shiftRest === 'none' ? 1 : d.shiftRest === 'both' ? 10 : 3) * (d.shiftWho === 'birds' ? 12 : 1) * (d.eagle === 'free' ? 1 : 2) * (d.shiftLimit > 0 ? d.shiftLimit + 1 : 1);

export interface GenResult {
  key: string;
  dims: GenDims;
  /** null = troppe posizioni per l'analisi esatta. */
  stats: ExactStats | null;
}

export interface Objective {
  id: string;
  label: string;
  help: string;
  /** Più alto = meglio. */
  get: (s: ExactStats) => number;
  show: (s: ExactStats) => string;
}
const f1 = (x: number) => x.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const pc = (x: number) => `${Math.round(x * 100)}%`;
/** Complessità dell'albero dalla tavola esatta: log10(mosse a turno ^ durata media col gioco perfetto). */
export const treeLog = (s: ExactStats): number => s.avgDepth * Math.log10(Math.max(1, s.branchingPlay));

/** Quante regole aggiunge rispetto al gioco base (ogni opzione diversa dal solito conta 1). */
export function complexity(d: GenDims): number {
  return (
    (d.shift !== 'none' ? 1 : 0) +
    (!d.shiftBreaks ? 1 : 0) +
    (d.shiftLimit > 0 ? 1 : 0) +
    (d.shiftSleep ? 1 : 0) +
    (d.shiftRest !== 'none' ? 1 : 0) +
    (d.shiftAlign ? 1 : 0) +
    (d.shiftWho !== 'all' ? 1 : 0) +
    (d.eagle !== 'free' ? 1 : 0) +
    (d.magic > 0 ? 1 : 0) +
    (d.magicStack !== 'one' ? 1 : 0) +
    (d.magicTypes !== 'both' ? 1 : 0) +
    (!d.opening ? 1 : 0) +
    (d.openMax !== 5 ? 1 : 0) +
    (d.maxSteps !== 5 ? 1 : 0) +
    (d.turnExact ? 1 : 0) +
    (d.bothWays ? 1 : 0) +
    (d.fireLast ? 1 : 0) +
    (d.misere ? 1 : 0)
  );
}

export const OBJECTIVES: Objective[] = [
  { id: 'states', label: 'Più posizioni', help: 'Posizioni possibili (lo «spazio» del gioco).', get: (s) => Math.log10(s.states), show: (s) => `10^${f1(Math.log10(s.states))} posizioni` },
  { id: 'tree', label: 'Albero più grande', help: 'Mosse a turno elevato alla durata media col gioco perfetto (come Allis, ma esatto).', get: treeLog, show: (s) => `albero 10^${f1(treeLog(s))}` },
  { id: 'length', label: 'Lune più lunghe', help: 'Durata della Luna col gioco perfetto dalla partenza.', get: (s) => s.perfectLength ?? 0, show: (s) => (s.perfectLength === null ? 'patta' : `${s.perfectLength} mosse perfette`) },
  { id: 'matters', label: 'La scelta conta', help: 'Quota di posizioni in cui non tutte le mosse portano allo stesso esito.', get: (s) => s.matters, show: (s) => `la scelta conta ${pc(s.matters)}` },
  { id: 'severe', label: 'Più precisione', help: 'Poche mosse sicure: gli errori si pagano.', get: (s) => 1 - s.safeShare, show: (s) => `mosse sicure ${pc(s.safeShare)}` },
  { id: 'branch', label: 'Più scelta a turno', help: 'Mosse possibili in media dopo l’apertura.', get: (s) => s.branchingPlay, show: (s) => `${f1(s.branchingPlay)} mosse a turno` },
  {
    id: 'elo',
    label: 'Elo: quanto si può migliorare',
    help: 'Punti Elo tra chi gioca a caso e chi gioca perfetto (partite tra bot): più sono, più livelli di bravura ci sono. Serve «misura anche l’Elo».',
    get: (s) => s.elo?.[3] ?? -1,
    show: (s) => (s.elo ? `Elo 0 → ${Math.round(s.elo[3])}` : 'Elo non misurato'),
  },
  {
    id: 'eloNeed',
    label: 'Elo: quanto serve per vincere',
    help: 'Punti Elo tra un buon giocatore (il bot Medio) e il gioco perfetto: quanto deve ancora migliorare chi gioca bene. A pari Elo (il Perfetto vince sempre) conta quanto sbaglia il Medio.',
    get: (s) => (s.elo ? s.elo[3] - s.elo[2] + (s.mediumErr ?? 0) * 100 : -1),
    show: (s) => (s.elo ? `Medio → Perfetto +${Math.round(s.elo[3] - s.elo[2])} Elo${s.mediumErr !== undefined ? ` (il Medio sbaglia il ${Math.round(s.mediumErr * 100)}% delle mosse)` : ''}` : 'Elo non misurato'),
  },
  { id: 'simple', label: 'Meno regole', help: 'Quante regole si aggiungono al gioco base (meno = più semplice da spiegare).', get: () => 0, show: () => '' },
  { id: 'open', label: 'Partenza aperta', help: 'Più prime mosse vincenti: la partita non si decide alla prima mossa.', get: (s) => (s.startValue === 'first' ? s.firstWinning / Math.max(1, s.firstMoves) : 0), show: (s) => `${s.firstWinning}/${s.firstMoves} prime mosse vincenti` },
];

/**
 * Punteggio di ogni risultato (0..1): per ogni obiettivo il posto in classifica tra i risultati validi (1 = il migliore), poi la media.
 * Con `noDraw` si scartano le versioni patte col gioco perfetto (si gira in tondo).
 */
export function rank(results: readonly GenResult[], objectives: readonly string[], noDraw: boolean, simplest = false): { r: GenResult; score: number }[] {
  let ok = results.filter((r) => r.stats && !(noDraw && r.stats.startValue === 'draw'));
  const objs = OBJECTIVES.filter((o) => objectives.includes(o.id));
  // con un obiettivo Elo restano in classifica solo le versioni con l'Elo misurato
  if (objs.some((o) => o.id.startsWith('elo'))) ok = ok.filter((r) => r.stats!.elo);
  if (simplest) ok = frontier(ok, objs.filter((o) => o.id !== 'simple'));
  if (!objs.length || !ok.length) return ok.map((r) => ({ r, score: 0 }));
  const pct = objs.map((o) => {
    const vals = ok.map((r) => valueOf(o, r));
    return vals.map((v) => (ok.length === 1 ? 1 : vals.filter((w) => w < v).length / (ok.length - 1)));
  });
  return ok.map((r, i) => ({ r, score: pct.reduce((a, p) => a + p[i], 0) / objs.length })).sort((a, b) => b.score - a.score);
}

const valueOf = (o: Objective, r: GenResult): number => (o.id === 'simple' ? -complexity(r.dims) : o.get(r.stats!));

/**
 * Solo le più semplici a parità di risultati: si scarta una versione se un'altra ha non più regole e numeri non peggiori in tutti gli
 * obiettivi scelti (e meglio in almeno uno, o meno regole).
 */
export function frontier(results: readonly GenResult[], objs: readonly Objective[]): GenResult[] {
  const vals = results.map((r) => ({ c: complexity(r.dims), v: objs.map((o) => o.get(r.stats!)) }));
  return results.filter((_, i) =>
    !vals.some((b, j) => j !== i && b.c <= vals[i].c && b.v.every((x, k) => x >= vals[i].v[k]) && (b.c < vals[i].c || b.v.some((x, k) => x > vals[i].v[k]))),
  );
}

/**
 * Un passo di miglioramento: tra le vicine già misurate di `seed` (un'opzione diversa), quella con il punteggio più alto, se supera
 * quello di `seed`; altrimenti null (la versione non migliora più cambiando una sola regola).
 */
export function bestStep(seed: GenDims, results: readonly GenResult[], objectives: readonly string[], noDraw: boolean): GenDims | null {
  const sc = new Map(rank(results, objectives, noDraw).map((x) => [x.r.key, x.score]));
  const mine = sc.get(JSON.stringify(seed)) ?? -1;
  let best: GenDims | null = null;
  let bestScore = mine;
  for (const d of neighbors(seed)) {
    const s = sc.get(JSON.stringify(d));
    if (s !== undefined && s > bestScore) {
      bestScore = s;
      best = d;
    }
  }
  return best;
}

const REST_SHORT: Record<GenDims['shiftRest'], string> = { none: '', next: ', ferma nella mossa dopo', mine: ', ferma al mio turno dopo', both: ', ferma un giro' };

/** Nome breve di una combinazione. */
export function genName(d: GenDims): string {
  const p: string[] = [];
  if (d.shift !== 'none') p.push(`${d.shiftWho === 'birds' ? 'uccelli: ' : ''}sposta ${d.shift === 'up' ? 'su' : d.shift === 'down' ? 'giù' : 'ovunque'}${d.shiftLimit ? ` ${d.shiftLimit}` : ''}${d.shiftAlign ? ' per incastrarsi' : ''}${d.shiftSleep ? ' e dorme' : ''}${REST_SHORT[d.shiftRest]}${d.eagle === 'top' ? ', aquila in cima' : d.eagle === 'fixed' ? ', aquila ferma' : ''}`);
  if (d.magic > 0) p.push(`${d.magic} Magie${d.magicStack === 'reply' ? ' insieme' : ''}`);
  if (d.magic > 0 && d.magicTypes !== 'both') p[p.length - 1] += d.magicTypes === 'sleep' ? ' (solo Sonno)' : ' (solo Rabbia)';
  if (!d.opening) p.push('senza apertura');
  else if (d.openMax !== 5) p.push(`apertura ${d.openMax}`);
  if (d.maxSteps !== 5) p.push(`giri fino a ${d.maxSteps}`);
  if (d.turnExact) p.push('giro esatto');
  if (d.bothWays) p.push('due sensi');
  if (d.fireLast) p.push('Fuoco per ultimo');
  if (d.misere) p.push('chi chiude perde');
  return p.length ? p.join(' · ') : 'Base';
}
