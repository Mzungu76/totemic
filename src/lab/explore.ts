/**
 * Generatore di versioni: combina le opzioni del regolamento (prese dalle versioni presenti, o tutte) e misura ogni combinazione con
 * l'analisi esatta; poi le ordina secondo uno o più obiettivi. Gli obiettivi si possono cambiare dopo, senza rifare i calcoli.
 */
import type { LabRules } from './engine';
import type { ExactStats } from './solver';

/** Le opzioni che si combinano. */
type Dims = Pick<LabRules, 'opening' | 'shift' | 'shiftBreaks' | 'shiftLimit' | 'shiftSleep' | 'eagle' | 'magic' | 'magicStack'>;

const ALL: { [K in keyof Required<Dims>]: Required<Dims>[K][] } = {
  opening: [true, false],
  shift: ['none', 'up', 'down', 'any'],
  shiftBreaks: [true, false],
  shiftLimit: [0, 1, 2, 3, 5],
  shiftSleep: [false, true],
  eagle: ['free', 'top', 'fixed'],
  magic: [0, 1, 2, 3],
  magicStack: ['one', 'reply'],
};

/** Toglie le opzioni che non contano (senza spostamenti non contano limite, sonno, aquila; senza Magie non conta come si giocano). */
export function normalize(d: Dims): Required<Dims> {
  const shift = d.shift;
  const mg = d.magic ?? 0;
  return {
    opening: d.opening,
    shift,
    shiftBreaks: shift === 'none' ? true : d.shiftBreaks,
    shiftLimit: shift === 'none' ? 0 : d.shiftLimit,
    shiftSleep: shift === 'none' ? false : !!d.shiftSleep,
    eagle: shift === 'none' ? 'free' : (d.eagle ?? 'free'),
    magic: mg,
    magicStack: mg > 0 ? (d.magicStack ?? 'one') : 'one',
  };
}
export const ruleKey = (d: Dims): string => JSON.stringify(normalize(d));

/** Tutte le combinazioni: con `present` ogni opzione prende solo i valori usati da almeno una delle versioni date. Le più rapide prima. */
export function candidates(sources: readonly LabRules[], present: boolean): Required<Dims>[] {
  const labs = sources.filter((r) => r.kind === 'lab').map(normalize);
  const vals = <K extends keyof Required<Dims>>(k: K): Required<Dims>[K][] => {
    if (!present) return ALL[k];
    const seen = ALL[k].filter((v) => labs.some((r) => r[k] === v));
    return seen.length ? seen : [ALL[k][0]];
  };
  const out = new Map<string, Required<Dims>>();
  for (const opening of vals('opening'))
    for (const shift of vals('shift'))
      for (const shiftBreaks of vals('shiftBreaks'))
        for (const shiftLimit of vals('shiftLimit'))
          for (const shiftSleep of vals('shiftSleep'))
            for (const eagle of vals('eagle'))
              for (const magic of vals('magic'))
                for (const magicStack of vals('magicStack')) {
                  const d = normalize({ opening, shift, shiftBreaks, shiftLimit, shiftSleep, eagle, magic, magicStack });
                  out.set(JSON.stringify(d), d);
                }
  return [...out.values()].sort((a, b) => cost(a) - cost(b));
}
/** Stima grossolana di quanto costa l'analisi esatta (per fare prima le combinazioni rapide). */
const cost = (d: Required<Dims>): number => (d.magic > 0 ? 100 : 1) * (d.shift === 'none' ? 1 : 10) * (d.shiftSleep ? 3 : 1) * (d.eagle === 'free' ? 1 : 2) * (d.shiftLimit > 0 ? d.shiftLimit + 1 : 1);

export interface GenResult {
  key: string;
  dims: Required<Dims>;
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

export const OBJECTIVES: Objective[] = [
  { id: 'states', label: 'Più posizioni', help: 'Posizioni possibili (lo «spazio» del gioco).', get: (s) => Math.log10(s.states), show: (s) => `10^${f1(Math.log10(s.states))} posizioni` },
  { id: 'tree', label: 'Albero più grande', help: 'Mosse a turno elevato alla durata media col gioco perfetto (come Allis, ma esatto).', get: treeLog, show: (s) => `albero 10^${f1(treeLog(s))}` },
  { id: 'length', label: 'Lune più lunghe', help: 'Durata della Luna col gioco perfetto dalla partenza.', get: (s) => s.perfectLength ?? 0, show: (s) => (s.perfectLength === null ? 'patta' : `${s.perfectLength} mosse perfette`) },
  { id: 'matters', label: 'La scelta conta', help: 'Quota di posizioni in cui non tutte le mosse portano allo stesso esito.', get: (s) => s.matters, show: (s) => `la scelta conta ${pc(s.matters)}` },
  { id: 'severe', label: 'Più precisione', help: 'Poche mosse sicure: gli errori si pagano.', get: (s) => 1 - s.safeShare, show: (s) => `mosse sicure ${pc(s.safeShare)}` },
  { id: 'branch', label: 'Più scelta a turno', help: 'Mosse possibili in media dopo l’apertura.', get: (s) => s.branchingPlay, show: (s) => `${f1(s.branchingPlay)} mosse a turno` },
  { id: 'open', label: 'Partenza aperta', help: 'Più prime mosse vincenti: la partita non si decide alla prima mossa.', get: (s) => (s.startValue === 'first' ? s.firstWinning / Math.max(1, s.firstMoves) : 0), show: (s) => `${s.firstWinning}/${s.firstMoves} prime mosse vincenti` },
];

/**
 * Punteggio di ogni risultato (0..1): per ogni obiettivo il posto in classifica tra i risultati validi (1 = il migliore), poi la media.
 * Con `noDraw` si scartano le versioni patte col gioco perfetto (si gira in tondo).
 */
export function rank(results: readonly GenResult[], objectives: readonly string[], noDraw: boolean): { r: GenResult; score: number }[] {
  const ok = results.filter((r) => r.stats && !(noDraw && r.stats.startValue === 'draw'));
  const objs = OBJECTIVES.filter((o) => objectives.includes(o.id));
  if (!objs.length || !ok.length) return ok.map((r) => ({ r, score: 0 }));
  const pct = objs.map((o) => {
    const vals = ok.map((r) => o.get(r.stats!));
    return vals.map((v) => (ok.length === 1 ? 1 : vals.filter((w) => w < v).length / (ok.length - 1)));
  });
  return ok.map((r, i) => ({ r, score: pct.reduce((a, p) => a + p[i], 0) / objs.length })).sort((a, b) => b.score - a.score);
}

/** Nome breve di una combinazione. */
export function genName(d: Required<Dims>): string {
  const p: string[] = [];
  if (d.shift !== 'none') p.push(`sposta ${d.shift === 'up' ? 'su' : d.shift === 'down' ? 'giù' : 'ovunque'}${d.shiftLimit ? ` ${d.shiftLimit}` : ''}${d.shiftSleep ? ' e dorme' : ''}${d.eagle === 'top' ? ', aquila in cima' : d.eagle === 'fixed' ? ', aquila ferma' : ''}`);
  if (d.magic > 0) p.push(`${d.magic} Magie${d.magicStack === 'reply' ? ' insieme' : ''}`);
  if (!d.opening) p.push('senza apertura');
  return p.length ? p.join(' · ') : 'Base';
}
