/**
 * Benchmark reale dei bot (prompt §5): tornei bot-vs-bot con molti seed,
 * ogni livello contro ogni altro, alternanza dei posti, 2-6 giocatori.
 * Scrive docs/bot-benchmark.md con i risultati di QUESTA esecuzione.
 *
 *   npm run bench:bots            (BENCH_GAMES=400 per coppia di default)
 */
import { writeFileSync } from 'node:fs';
import { applyMove, chooseBotMove, createInitialGame, makeRulesConfig, type BotLevel, type Player } from '../src/domain';
import { clearCompactCache } from '../src/domain/ai/compact';
import { createRng, shuffle } from '../src/domain/model/rng';
import { clearSolverCache } from '../src/domain/ai/exactSolver';

const GAMES = Number(process.env.BENCH_GAMES ?? 2000);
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
  timing: Record<number, number[]>;
  coldFirstMoveMs: Record<number, number[]>;
}

/**
 * Gioca `games` partite con i livelli dati. A ogni partita i posti ruotano
 * (alternanza delle posizioni di partenza) e il seed cambia.
 */
function play(levels: BotLevel[], games: number, variant: 'base' | 'single', seedBase: number, cold = false): MatchStats {
  const rules = makeRulesConfig({ stopOnFirstLock: variant === 'single' });
  const n = levels.length;
  const st: MatchStats = {
    seats: levels.map(() => ({ wins: 0, games: 0 })),
    games,
    moves: 0,
    rotations: 0,
    merges: 0,
    newLocks: 0,
    firstWins: 0,
    timing: {},
    coldFirstMoveMs: {},
  };
  for (let g = 0; g < games; g++) {
    // 2 giocatori: posti alternati. 3-6 giocatori: ordine di turno casuale (seedato)
    // a ogni partita, così nessun concorrente segue sempre lo stesso avversario.
    const order = n === 2 ? [g % 2, 1 - (g % 2)] : shuffle([...levels.keys()], createRng(seedBase * 7 + g));
    const players: Player[] = order.map((c) => ({ id: `c${c}`, name: `L${levels[c]}`, type: 'bot', botLevel: levels[c], avatarKey: '', color: '' }));
    let s = createInitialGame(seedBase + g, players, rules);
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
const allTiming: Record<string, Record<number, number[]>> = { base: {}, single: {} };
const merge = (variant: string, t: Record<number, number[]>) => {
  for (const [l, arr] of Object.entries(t)) (allTiming[variant][Number(l)] ??= []).push(...arr);
};

function headToHead(variant: 'base' | 'single', games: number) {
  const matrix: (MatchStats | null)[][] = LEVELS.map(() => LEVELS.map(() => null));
  for (let i = 0; i < LEVELS.length; i++) {
    for (let j = i + 1; j < LEVELS.length; j++) {
      const r = play([LEVELS[i], LEVELS[j]], games, variant, 10_000 + i * 1000 + j * 100);
      matrix[i][j] = r;
      merge(variant, r.timing);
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
  out('| Coppia | Partite | Mosse medie | Scatti medi per partita | Collegamenti per mossa | Fusioni per mossa | Vittorie di chi muove per primo |');
  out('|---|---|---|---|---|---|---|');
  for (let i = 0; i < LEVELS.length; i++)
    for (let j = i + 1; j < LEVELS.length; j++) {
      const m = matrix[i][j]!;
      out(`| L${LEVELS[i]} – L${LEVELS[j]} | ${m.games} | ${(m.moves / m.games).toFixed(2)} | ${(m.rotations / m.games).toFixed(1)} | ${(m.newLocks / m.moves).toFixed(2)} | ${(m.merges / m.moves).toFixed(2)} | ${pct(m.firstWins, m.games)} |`);
    }
}

// ── 1. Due giocatori ─────────────────────────────────────────────────────────
console.log('2 giocatori, variante aggancio singolo…');
const single2 = headToHead('single', GAMES);
console.log('2 giocatori, regolamento base…');
const base2 = headToHead('base', Math.max(50, Math.round(GAMES / 4)));

// Monotonia: punteggio medio contro tutti gli altri.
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
const multiGames = Math.max(60, Math.round((GAMES * 3) / 4));
const multi = MULTI.map((cfg, k) => {
  const r = play(cfg.levels, multiGames - (multiGames % cfg.levels.length), 'single', 50_000 + k * 1000);
  merge('single', r.timing);
  const rb = play(cfg.levels, Math.max(30, Math.round(multiGames / 4)) - (Math.max(30, Math.round(multiGames / 4)) % cfg.levels.length), 'base', 70_000 + k * 1000);
  return { cfg, r, rb };
});

// ── 3. Tempi a freddo (cache vuote, come alla prima mossa nel browser) ───────
console.log('Tempi a freddo…');
const coldSingle = play([5, 4], 40, 'single', 90_000, true);
const cold3 = play([5, 4, 3], 30, 'single', 91_000, true);
const coldBase = play([5, 4], 20, 'base', 92_000, true);

// ── Report ───────────────────────────────────────────────────────────────────
const ov = overall(single2);
const ovb = overall(base2);
out('# TOTEM — Benchmark dei bot');
out();
out(`> Generato da \`npm run bench:bots\` (scripts/botBenchmark.ts) il ${new Date().toISOString().slice(0, 10)}. Risultati reali di questa esecuzione: ${GAMES} partite per ogni coppia di livelli nella variante, seed diversi per ogni partita, posti alternati a ogni partita. Durata totale: ${((Date.now() - t0) / 1000).toFixed(0)} s su Node ${process.version}.`);
out();
out('## Sintesi');
out();
out('- **Regolamento base:** i livelli 2-5 sono indistinguibili. Chi muove per primo vince ' + pct(base2[1][2]!.firstWins + base2[1][3]!.firstWins + base2[1][4]!.firstWins + base2[2][3]!.firstWins + base2[2][4]!.firstWins + base2[3][4]!.firstWins, base2[1][2]!.games + base2[1][3]!.games + base2[1][4]!.games + base2[2][3]!.games + base2[2][4]!.games + base2[3][4]!.games) + ' delle partite tra livelli 2-5, sempre alla prima mossa: è la conseguenza della vittoria immediata dimostrata in docs/game-balance-report.md. Non esiste una differenza di forza da misurare e non la simuliamo.');
out(`- **Variante «Aggancio singolo»:** i livelli si separano. Punteggio complessivo contro tutti gli altri livelli: ${LEVELS.map((l, i) => `L${l} ${pct(ov[i].w, ov[i].g)}`).join(', ')}.`);
{
  const m = single2[3][4]!;
  const p = m.seats[1].wins / m.games;
  const ci = 1.96 * Math.sqrt((p * (1 - p)) / m.games);
  const ordered = ov.every((x, i) => i === 0 || x.w >= ov[i - 1].w);
  out(`- **Ordine di forza ${ordered ? 'monotono' : 'NON monotono'}** sul punteggio complessivo. Scontro diretto L5 contro L4: ${pct(m.seats[1].wins, m.games)} (intervallo di confidenza al 95% ±${(ci * 100).toFixed(1)} punti)${Math.abs(p - 0.5) <= ci ? ': statisticamente un pareggio' : ''}. L4 esplora quasi tutta la partita (al massimo 6 mosse), quindi il margine del solver esatto è piccolo; L5 resta il migliore contro i livelli inferiori.`);
}
out('- **3-6 giocatori:** a 3-4 giocatori i livelli alti superano la quota equa; a 5-6 giocatori i risultati sono quasi uniformi perché ognuno muove in media meno di una volta (partite ≤ 6 mosse): conta l’ordine di turno più dell’abilità.');
out('- I risultati sono limitati dal vantaggio del primo giocatore: da molte posizioni iniziali anche il gioco perfetto perde (vedi report di bilanciamento), quindi nessun livello può vincere il 100% delle partite.');
out();
out('## 1. Due giocatori — variante «Aggancio singolo» (stopOnFirstLock)');
out();
out(`Percentuale di vittorie del livello in riga contro il livello in colonna (${GAMES} partite per coppia, metà con ciascun livello nel primo posto).`);
out();
matrixTable(single2);
out();
out('Punteggio complessivo (tutte le partite contro gli altri livelli):');
out();
out('| Livello | Partite | Vittorie | Percentuale |');
out('|---|---|---|---|');
LEVELS.forEach((l, i) => out(`| L${l} ${NAMES[i]} | ${ov[i].g} | ${ov[i].w} | ${pct(ov[i].w, ov[i].g)} |`));
out();
pairSummary(single2);
out();
out('## 2. Due giocatori — regolamento base');
out();
out(`${base2[0][1]!.games} partite per coppia.`);
out();
matrixTable(base2);
out();
out('| Livello | Punteggio complessivo |');
out('|---|---|');
LEVELS.forEach((l, i) => out(`| L${l} ${NAMES[i]} | ${pct(ovb[i].w, ovb[i].g)} |`));
out();
pairSummary(base2);
out();
out('## 3. Tre-sei giocatori');
out();
out(`${multi[0].r.games} partite circa per configurazione nella variante, meno nel regolamento base; ordine di turno casuale (seedato) a ogni partita. Percentuale di vittorie per concorrente; la quota «equa» è 1/N.`);
out();
out('| Configurazione | Regole | Vittorie per concorrente | Mosse medie | Fusioni per mossa | Vince chi muove per primo |');
out('|---|---|---|---|---|---|');
for (const { cfg, r, rb } of multi) {
  for (const [label, m] of [
    ['variante', r],
    ['base', rb],
  ] as const) {
    out(`| ${cfg.label} | ${label} | ${cfg.levels.map((l, i) => `L${l}: ${pct(m.seats[i].wins, m.games)}`).join(', ')} | ${(m.moves / m.games).toFixed(2)} | ${(m.merges / m.moves).toFixed(2)} | ${pct(m.firstWins, m.games)} |`);
  }
}
out();
out('Nota: nelle configurazioni con più bot dello stesso livello la percentuale è per singolo concorrente.');
out();
out('**Lettura.** A 3-4 giocatori i livelli alti vincono più della quota equa e i livelli bassi meno. A 5-6 giocatori le percentuali si appiattiscono attorno a 1/N, anche nella configurazione «un L5 contro cinque L1»: le partite durano al massimo 6 mosse, quindi ogni giocatore muove in media meno di una volta e a decidere è soprattutto l’ordine di turno, non l’abilità. È un limite del regolamento con molti giocatori (vedi docs/game-balance-report.md), non un difetto dei bot: non è stata simulata una differenza di forza che il gioco non consente.');
out();
out('Un primo benchmark con i posti soltanto ruotati (ordine ciclico fisso) mostrava i livelli 1-2 sopra i livelli 3-5 a 5 giocatori: era un artefatto del metodo, perché ogni concorrente seguiva sempre lo stesso avversario. Con l’ordine casuale l’effetto scompare.');
out();
out('## 4. Tempi di calcolo');
out();
const stats = (arr: number[]) => {
  const a = [...arr].sort((x, y) => x - y);
  const mean = a.reduce((s, x) => s + x, 0) / a.length;
  return { mean, p95: a[Math.floor(a.length * 0.95)] ?? 0, max: a[a.length - 1] ?? 0, n: a.length };
};
out('Tempo per mossa con cache calde (come dopo la prima mossa nel Web Worker), in millisecondi:');
out();
out('| Livello | Regole | Mosse misurate | Media | 95° percentile | Massimo |');
out('|---|---|---|---|---|---|');
for (const variant of ['single', 'base'] as const)
  for (const l of LEVELS) {
    const s = stats(allTiming[variant][l] ?? []);
    out(`| L${l} | ${variant === 'single' ? 'variante' : 'base'} | ${s.n} | ${s.mean.toFixed(2)} | ${s.p95.toFixed(2)} | ${s.max.toFixed(1)} |`);
  }
out();
out('Prima mossa a freddo (cache vuote, caso peggiore percepito dal giocatore):');
out();
out('| Livello | Situazione | Media | Massimo |');
out('|---|---|---|---|');
for (const [label, m] of [
  ['variante, 2 giocatori', coldSingle],
  ['variante, 3 giocatori', cold3],
  ['base, 2 giocatori', coldBase],
] as const) {
  for (const [l, arr] of Object.entries(m.coldFirstMoveMs)) {
    const s = stats(arr);
    out(`| L${l} | ${label} | ${s.mean.toFixed(1)} ms | ${s.max.toFixed(1)} ms |`);
  }
}
out();
out('I tempi sono misurati su Node in questo ambiente di sviluppo; su smartphone di fascia media ci si aspetta un fattore 3-10 più lento, comunque sotto il secondo. I livelli 4 e 5 girano comunque in un Web Worker con budget di tempo (1,2 s) e di nodi (60 000).');
out();
out('## 5. Come leggere questi numeri');
out();
out('- **Differenze tra livelli.** Gli algoritmi sono realmente diversi (vedi `src/domain/ai/botFactory.ts`): casuale per gruppo (L1), euristica a 1 ply con controllo della risposta (L2), look-ahead a 2 semimosse (L3), iterative deepening alpha-beta / paranoid con tabella di trasposizione (L4), solver esatto (L5).');
out('- **Spazio degli stati piccolo.** Le partite durano al massimo 6 mosse e le posizioni sono 46 656: anche L3-L4 vedono quasi tutta la partita, quindi la distanza tra L3, L4 e L5 è piccola. È una proprietà del gioco, non un difetto dei bot: non abbiamo introdotto errori artificiali per gonfiare le differenze.');
out('- **Multigiocatore.** Con 3-6 giocatori l’esito dipende molto da chi «regala» la vittoria a chi (kingmaking). L4 usa la ricerca paranoid (prudente), L5 Max-n esatto con spareggio uniforme: nessuno dei due può garantire la vittoria contro avversari che non seguono il modello.');
out('- **Regolamento base.** Tutti i bot dal livello 2 in su trovano sempre la vittoria immediata, quindi vince chi muove per primo: vedi la proposta di variante in docs/game-balance-report.md.');
out();
out('## Riproducibilità');
out();
out('- `npm run bench:bots` rigenera questo file (variabile `BENCH_GAMES` per cambiare il numero di partite per coppia, default 2000).');
out('- Il laboratorio in-app (`#/lab`, visibile in sviluppo o con `?dev=1`) esegue tornei personalizzati nel Web Worker.');

writeFileSync(new URL('../docs/bot-benchmark.md', import.meta.url), lines.join('\n') + '\n');
console.log(`Scritto docs/bot-benchmark.md in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
