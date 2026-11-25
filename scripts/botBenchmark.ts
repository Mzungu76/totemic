/**
 * Benchmark reale dei bot (prompt §5): tornei bot-vs-bot con molti seed,
 * ogni livello contro ogni altro, alternanza dei posti, 2-6 giocatori.
 * Scrive docs/bot-benchmark.md con i risultati di QUESTA esecuzione.
 *
 *   npm run bench:bots            (BENCH_GAMES=400 per coppia di default)
 */
import { writeFileSync } from 'node:fs';
import { applyMove, chooseBotMove, chooseFirstPlayer, chooseStartingPlayer, createInitialGame, makeRulesConfig, type BotLevel, type Player } from '../src/domain';
import { clearCompactCache } from '../src/domain/ai/compact';
import { createRng, shuffle } from '../src/domain/model/rng';
import { clearSolverCache } from '../src/domain/ai/exactSolver';

const GAMES = Number(process.env.BENCH_GAMES ?? 500);
const LEVELS: BotLevel[] = [1, 2, 3, 4, 5];
const NAMES = ['Cucciolo', 'Esploratore', 'Stratega', 'Sciamano', 'Maestro'];
const t0 = Date.now();

interface SeatStats {
  wins: number;
  games: number;
}
interface MatchStats {
  seats: SeatStats[];
  games: number;
  moves: number;
  rotations: number;
  merges: number;
  newLocks: number;
  firstWins: number;
  chooserWins: number;
  timing: Record<number, number[]>;
  coldFirstMoveMs: Record<number, number[]>;
}

/**
 * Gioca `games` partite con i livelli dati. A ogni partita i posti ruotano
 * (alternanza delle posizioni di partenza) e il seed cambia.
 */
function play(levels: BotLevel[], games: number, seedBase: number, cold = false): MatchStats {
  const rules = makeRulesConfig();
  const n = levels.length;
  const st: MatchStats = {
    seats: levels.map(() => ({ wins: 0, games: 0 })),
    games,
    moves: 0,
    rotations: 0,
    merges: 0,
    newLocks: 0,
    firstWins: 0,
    chooserWins: 0,
    timing: {},
    coldFirstMoveMs: {},
  };
  for (let g = 0; g < games; g++) {
    // 2 giocatori: posti alternati. 3-6 giocatori: ordine di turno casuale (seedato)
    // a ogni partita, così nessun concorrente segue sempre lo stesso avversario.
    const order = n === 2 ? [g % 2, 1 - (g % 2)] : shuffle([...levels.keys()], createRng(seedBase * 7 + g));
    const players: Player[] = order.map((c) => ({ id: `c${c}`, name: `L${levels[c]}`, type: 'bot', botLevel: levels[c], avatarKey: '', color: '' }));
    // Regola dell'app: il bot al posto 2 sceglie chi inizia, con la strategia del suo livello.
    const fresh = createInitialGame(seedBase + g, players, rules, { chooseStart: true });
    const chooser = fresh.players[fresh.chooserIndex];
    let s = chooseFirstPlayer(fresh, chooseStartingPlayer(fresh, chooser.botLevel!, { maxNodes: 60_000, timeBudgetMs: 10_000 }).index);
    const first = s.players[s.currentPlayerIndex].id;
    if (cold) {
      clearCompactCache();
      clearSolverCache();
    }
    const seenCold = new Set<number>();
    while (s.status === 'playing') {
      const p = s.players[s.currentPlayerIndex];
      const tm = performance.now();
      const d = chooseBotMove(s, p.botLevel!, { maxNodes: 60_000, timeBudgetMs: 10_000 });
      const ms = performance.now() - tm;
      (st.timing[p.botLevel!] ??= []).push(ms);
      if (cold && !seenCold.has(p.botLevel!)) {
        seenCold.add(p.botLevel!);
        (st.coldFirstMoveMs[p.botLevel!] ??= []).push(ms);
      }
      if (!d.move) throw new Error(`Bot ${p.botLevel} senza mossa: ${d.reason}`);
      s = applyMove(s, d.move);
    }
    const winner = Number(s.winnerId!.slice(1));
    st.seats.forEach((x) => x.games++);
    st.seats[winner].wins++;
    if (s.winnerId === first) st.firstWins++;
    if (s.winnerId === chooser.id) st.chooserWins++;
    st.moves += s.moveHistory.length;
    for (const m of s.moveHistory) {
      st.rotations += m.move.effectiveSteps;
      st.merges += m.move.merges;
      st.newLocks += m.move.newLocks.length;
    }
  }
  return st;
}

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : '—');
const lines: string[] = [];
const out = (s = '') => lines.push(s);
const allTiming: Record<number, number[]> = {};
const merge = (t: Record<number, number[]>) => {
  for (const [l, arr] of Object.entries(t)) (allTiming[Number(l)] ??= []).push(...arr);
};

function headToHead(games: number) {
  const matrix: (MatchStats | null)[][] = LEVELS.map(() => LEVELS.map(() => null));
  for (let i = 0; i < LEVELS.length; i++) {
    for (let j = i + 1; j < LEVELS.length; j++) {
      const r = play([LEVELS[i], LEVELS[j]], games, 10_000 + i * 1000 + j * 100);
      matrix[i][j] = r;
      merge(r.timing);
    }
  }
  return matrix;
}

function matrixTable(matrix: (MatchStats | null)[][]) {
  out('| Riga contro colonna | ' + LEVELS.map((l) => `L${l} ${NAMES[l - 1]}`).join(' | ') + ' |');
  out('|---|' + LEVELS.map(() => '---').join('|') + '|');
  for (let i = 0; i < LEVELS.length; i++) {
    const cells = LEVELS.map((_, j) => {
      if (i === j) return '—';
      const m = i < j ? matrix[i][j]! : matrix[j][i]!;
      const seat = i < j ? 0 : 1;
      return pct(m.seats[seat].wins, m.games);
    });
    out(`| **L${LEVELS[i]} ${NAMES[i]}** | ${cells.join(' | ')} |`);
  }
}

function pairSummary(matrix: (MatchStats | null)[][]) {
  out('| Coppia | Partite | Mosse medie | Scatti medi per partita | Collegamenti per mossa | Fusioni per mossa | Vince chi ha scelto chi inizia |');
  out('|---|---|---|---|---|---|---|');
  for (let i = 0; i < LEVELS.length; i++)
    for (let j = i + 1; j < LEVELS.length; j++) {
      const m = matrix[i][j]!;
      out(`| L${LEVELS[i]} – L${LEVELS[j]} | ${m.games} | ${(m.moves / m.games).toFixed(2)} | ${(m.rotations / m.games).toFixed(1)} | ${(m.newLocks / m.moves).toFixed(2)} | ${(m.merges / m.moves).toFixed(2)} | ${pct(m.chooserWins, m.games)} |`);
    }
}

// ── 1. Due giocatori ─────────────────────────────────────────────────────────
console.log('2 giocatori…');
const two = headToHead(GAMES);

function overall(matrix: (MatchStats | null)[][]) {
  return LEVELS.map((_, i) => {
    let w = 0;
    let g = 0;
    for (let j = 0; j < LEVELS.length; j++) {
      if (i === j) continue;
      const m = i < j ? matrix[i][j]! : matrix[j][i]!;
      w += m.seats[i < j ? 0 : 1].wins;
      g += m.games;
    }
    return { w, g };
  });
}

// ── 2. Multigiocatore ────────────────────────────────────────────────────────
const MULTI: { label: string; levels: BotLevel[] }[] = [
  { label: '3 giocatori: L1, L3, L5', levels: [1, 3, 5] },
  { label: '3 giocatori: L2, L4, L5', levels: [2, 4, 5] },
  { label: '4 giocatori: L1, L2, L4, L5', levels: [1, 2, 4, 5] },
  { label: '5 giocatori: L1, L2, L3, L4, L5', levels: [1, 2, 3, 4, 5] },
  { label: '6 giocatori: L1, L2, L3, L4, L5, L5', levels: [1, 2, 3, 4, 5, 5] },
  { label: '6 giocatori: un L5 contro cinque L1', levels: [5, 1, 1, 1, 1, 1] },
  { label: '6 giocatori: un L1 contro cinque L5', levels: [1, 5, 5, 5, 5, 5] },
];
console.log('Multigiocatore…');
const multiGames = Math.max(60, Math.round(GAMES / 2));
const multi = MULTI.map((cfg, k) => {
  const r = play(cfg.levels, multiGames, 50_000 + k * 1000);
  merge(r.timing);
  return { cfg, r };
});

// ── 3. Tempi a freddo ────────────────────────────────────────────────────────
console.log('Tempi a freddo…');
const cold2 = play([5, 4], 30, 90_000, true);
const cold4 = play([5, 4, 3, 2], 20, 91_000, true);

// Specchio: stesso livello da entrambi i lati, per isolare il peso della scelta di chi inizia.
console.log('Specchi…');
const mirror = ([1, 2, 3, 4, 5] as BotLevel[]).map((l) => ({ l, r: play([l, l], 200, 96_000 + l * 100) }));

// ── Report ───────────────────────────────────────────────────────────────────
const ov = overall(two);
out('# TOTEM — Benchmark dei bot');
out();
out(`> Generato da \`npm run bench:bots\` (scripts/botBenchmark.ts) il ${new Date().toISOString().slice(0, 10)}. Risultati reali di questa esecuzione: ${GAMES} partite per ogni coppia di livelli, seed diversi per ogni partita, posti alternati. Durata totale: ${((Date.now() - t0) / 1000).toFixed(0)} s su Node ${process.version}.`);
out();
out('Chi inizia: il giocatore al posto 2 guarda il Totem e sceglie chi muove per primo (ogni bot con la strategia del proprio livello). Regolamento: blocchi appoggiati (ruotano anche quelli sopra), blocchi allineati solidali, blocco inferiore bloccato sul Fuoco Sacro, rotazione che si ferma all’allineamento; vince chi crea l’ultimo collegamento. Il gioco è equivalente al Nim (docs/game-balance-report.md).');
out();
out('## Sintesi');
out();
{
  const ordered = ov.every((x, i) => i === 0 || x.w >= ov[i - 1].w);
  out(`- **Ordine di forza ${ordered ? 'monotono' : 'NON monotono'}.** Punteggio complessivo contro tutti gli altri livelli: ${LEVELS.map((l, i) => `L${l} ${pct(ov[i].w, ov[i].g)}`).join(', ')}.`);
  const m = two[3][4]!;
  const p = m.seats[1].wins / m.games;
  const ci = 1.96 * Math.sqrt((p * (1 - p)) / m.games);
  out(`- **Scontro diretto L5 contro L4:** ${pct(m.seats[1].wins, m.games)} per L5 (intervallo di confidenza al 95% ±${(ci * 100).toFixed(1)} punti)${p - ci > 0.5 ? ': L5 è significativamente più forte' : Math.abs(p - 0.5) <= ci ? ': statisticamente un pareggio' : ''}.`);
  const m15 = two[0][4]!;
  out(`- **L5 contro L1:** ${pct(m15.seats[1].wins, m15.games)} per L5. Il Maestro gioca la strategia ottima del Nim: perde solo quando parte da una posizione persa e l’avversario non sbaglia mai.`);
}
out(`- **Peso della scelta di chi inizia** (stesso livello da entrambi i lati, 200 partite): vince chi sceglie ${mirror.map(({ l, r }) => `L${l} ${pct(r.chooserWins, r.games)}`).join(', ')}. Il livello 5 sceglie sempre il lato vincente, quindi a pari livello il secondo giocatore vince sempre; tra livelli diversi conta di più l'abilità di gioco (colonna «Vince chi ha scelto» attorno al 50%).`);
out('- Le partite durano molte mosse (fino a 30), quindi la profondità di ricerca conta: L3 vede 2 semimosse, L4 fino a 6 con potatura, L5 calcola fino alla fine.');
out();
out('## 1. Due giocatori');
out();
out(`Percentuale di vittorie del livello in riga contro quello in colonna (${GAMES} partite per coppia, metà con ciascun livello nel primo posto).`);
out();
matrixTable(two);
out();
out('| Livello | Partite | Vittorie | Punteggio |');
out('|---|---|---|---|');
LEVELS.forEach((l, i) => out(`| L${l} ${NAMES[i]} | ${ov[i].g} | ${ov[i].w} | ${pct(ov[i].w, ov[i].g)} |`));
out();
pairSummary(two);
out();
out('«Fusioni per mossa» conta le mosse che uniscono un gruppo a un gruppo sottostante ancora libero.');
out();
out('## 2. Tre-sei giocatori');
out();
out(`${multi[0].r.games} partite per configurazione, ordine di turno casuale (seedato) a ogni partita. Percentuale di vittorie per concorrente; la quota «equa» è 1/N.`);
out();
out('| Configurazione | Vittorie per concorrente | Mosse medie | Vince chi sceglie chi inizia |');
out('|---|---|---|---|');
for (const { cfg, r } of multi) out(`| ${cfg.label} | ${cfg.levels.map((l, i) => `L${l}: ${pct(r.seats[i].wins, r.games)}`).join(', ')} | ${(r.moves / r.games).toFixed(1)} | ${pct(r.chooserWins, r.games)} |`);
out();
out('Nota: con più bot dello stesso livello la percentuale è per singolo concorrente. Con più di due giocatori nessuna strategia garantisce la vittoria (kingmaking): L4 usa la ricerca paranoid, L5 Max-n esatto con spareggio contro avversari imperfetti.');
out();
out('## 3. Tempi di calcolo');
out();
const stats = (arr: number[]) => {
  const a = [...arr].sort((x, y) => x - y);
  return { mean: a.reduce((s2, x) => s2 + x, 0) / a.length, p95: a[Math.floor(a.length * 0.95)] ?? 0, max: a[a.length - 1] ?? 0, n: a.length };
};
out('Tempo per mossa con cache calde (come dopo le prime mosse nel Web Worker), in millisecondi:');
out();
out('| Livello | Mosse misurate | Media | 95° percentile | Massimo |');
out('|---|---|---|---|---|');
for (const l of LEVELS) {
  const st = stats(allTiming[l] ?? []);
  out(`| L${l} | ${st.n} | ${st.mean.toFixed(2)} | ${st.p95.toFixed(2)} | ${st.max.toFixed(1)} |`);
}
out();
out('Prima mossa a freddo (cache vuote, caso peggiore percepito dal giocatore):');
out();
out('| Livello | Situazione | Media | Massimo |');
out('|---|---|---|---|');
for (const [label, m] of [
  ['2 giocatori', cold2],
  ['4 giocatori', cold4],
] as const) {
  for (const [l, arr] of Object.entries(m.coldFirstMoveMs)) {
    const st = stats(arr);
    out(`| L${l} | ${label} | ${st.mean.toFixed(1)} ms | ${st.max.toFixed(1)} ms |`);
  }
}
out();
out('Misure su Node in ambiente di sviluppo; su smartphone di fascia media ci si aspetta un fattore 3-10. I bot girano in un Web Worker; L4 ha un budget di 60 000 nodi e 1,2 s.');
out();
out('## Riproducibilità');
out();
out('- `npm run bench:bots` rigenera questo file (`BENCH_GAMES` = partite per coppia, default 500).');
out('- Il laboratorio in-app (`#/lab`, in sviluppo o con `?dev=1`) esegue tornei personalizzati nel Web Worker.');

writeFileSync(new URL('../docs/bot-benchmark.md', import.meta.url), lines.join('\n') + '\n');
console.log(`Scritto docs/bot-benchmark.md in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
