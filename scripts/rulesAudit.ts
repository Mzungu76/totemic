/**
 * Audit matematico delle regole (prompt §4.5). Esegue verifiche esaustive su
 * tutte le 6^6 = 46 656 posizioni e simulazioni, poi scrive
 * docs/game-balance-report.md con i risultati REALI di questa esecuzione.
 *
 *   npm run audit:rules
 */
import { writeFileSync } from 'node:fs';
import { NUM_STATES, WIN_CODE, childrenOf, decode, hasImmediateWin, missingLinks, type CompactRules } from '../src/domain/ai/compact';
import { retrogradeTwoPlayer, solveMaxN, solveTwoPlayer } from '../src/domain/ai/exactSolver';
import { applyMove, createInitialGame, getLegalMoves, getStateHash, locksFromOrientations, makeRulesConfig, runRotation } from '../src/domain';
import type { Player, RulesConfig } from '../src/domain';
import { createRng } from '../src/domain/model/rng';

const t0 = Date.now();
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const lines: string[] = [];
const out = (s = '') => lines.push(s);

interface Variant {
  key: string;
  label: string;
  rules: CompactRules;
}
const VARIANTS: Variant[] = [
  { key: 'base', label: 'Regolamento base (prompt §3.5): fusione e prosecuzione, 30 scatti', rules: { mustCreateLockPerMove: true, maxStepsPerMove: 30, stopOnFirstLock: false } },
  { key: 'base5', label: 'Base con limite di 5 scatti per mossa', rules: { mustCreateLockPerMove: true, maxStepsPerMove: 5, stopOnFirstLock: false } },
  { key: 'single', label: 'Variante sperimentale «Aggancio singolo» (stop al primo lock)', rules: { mustCreateLockPerMove: true, maxStepsPerMove: 30, stopOnFirstLock: true } },
];

// ── 1. Verifiche strutturali esaustive ───────────────────────────────────────
interface Structural {
  states: number;
  noMoves: number;
  badMoves: number;
  brokenLocks: number;
  maxLongest: number;
  longestWithinMissing: boolean;
  immediate: number;
  p1Win2: number;
  mistakePossible: number;
  avgPerfectLength: number;
  avgBranching: number;
  maxBranching: number;
  byMissing: Record<number, { n: number; imm: number; win: number }>;
  maxn: Record<number, number[]>;
}

function structural(rules: CompactRules): Structural {
  const longest = new Map<number, number>([[WIN_CODE, 0]]);
  const lp = (c: number): number => {
    const h = longest.get(c);
    if (h !== undefined) return h;
    let b = 0;
    for (const k of childrenOf(c, rules)) b = Math.max(b, 1 + lp(k.child));
    longest.set(c, b);
    return b;
  };
  const r: Structural = {
    states: 0, noMoves: 0, badMoves: 0, brokenLocks: 0, maxLongest: 0, longestWithinMissing: true,
    immediate: 0, p1Win2: 0, mistakePossible: 0, avgPerfectLength: 0, avgBranching: 0, maxBranching: 0,
    byMissing: {}, maxn: {},
  };
  let sumLen = 0;
  let sumBr = 0;
  for (let c = 1; c < NUM_STATES; c++) {
    r.states++;
    const kids = childrenOf(c, rules);
    const m = missingLinks(c);
    (r.byMissing[m] ??= { n: 0, imm: 0, win: 0 }).n++;
    if (kids.length === 0) {
      r.noMoves++;
      continue;
    }
    sumBr += kids.length;
    r.maxBranching = Math.max(r.maxBranching, kids.length);
    const before = locksFromOrientations(decode(c));
    for (const k of kids) {
      if (k.newLocks <= 0) r.badMoves++;
      const after = locksFromOrientations(decode(k.child));
      if (before.some((l, i) => l && !after[i])) r.brokenLocks++;
    }
    const L = lp(c);
    r.maxLongest = Math.max(r.maxLongest, L);
    if (L > m) r.longestWithinMissing = false;
    if (hasImmediateWin(c, rules)) {
      r.immediate++;
      r.byMissing[m].imm++;
    }
    const v = solveTwoPlayer(c, rules);
    if (v.win) {
      r.p1Win2++;
      r.byMissing[m].win++;
    }
    sumLen += v.distance;
    const outcomes = kids.map((k) => k.child === WIN_CODE || !solveTwoPlayer(k.child, rules).win);
    if (outcomes.some(Boolean) && outcomes.some((x) => !x)) r.mistakePossible++;
  }
  const playable = r.states - r.noMoves;
  r.avgPerfectLength = sumLen / playable;
  r.avgBranching = sumBr / playable;
  for (const n of [3, 4, 5, 6]) {
    const acc = new Array<number>(n).fill(0);
    for (let c = 1; c < NUM_STATES; c++) {
      if (childrenOf(c, rules).length === 0) continue;
      solveMaxN(c, n, rules).forEach((x, i) => (acc[i] += x));
    }
    r.maxn[n] = acc.map((x) => x / playable);
  }
  return r;
}

// ── 2. Variante senza obbligo di progresso: cicli ────────────────────────────
interface CycleStats {
  games: number;
  finished: number;
  hitSafety: number;
  avgMoves: number;
  gamesWithRepetition: number;
  maxRepetitions: number;
  retro: Record<string, number>;
  acyclic: boolean;
  longest: number;
}

function cycles(base: RulesConfig, games: number): CycleStats {
  const rules = makeRulesConfig({ ...base, mustCreateLockPerMove: false, maxMovesSafety: 200 });
  const players: Player[] = [0, 1].map((i) => ({ id: `r${i}`, name: `R${i}`, type: 'bot', botLevel: 1, avatarKey: 'x', color: '#000' }));
  const s: CycleStats = { games, finished: 0, hitSafety: 0, avgMoves: 0, gamesWithRepetition: 0, maxRepetitions: 0, retro: {}, acyclic: true, longest: 0 };
  let totalMoves = 0;
  for (let g = 0; g < games; g++) {
    const rng = createRng(1000 + g);
    let st = createInitialGame(1000 + g, players, rules);
    // Giocatori casuali che evitano le mosse che creano collegamenti quando possono:
    // modella giocatori che "temporeggiano", il caso peggiore per la terminazione.
    while (st.status === 'playing') {
      const legal = getLegalMoves(st);
      const stalling = legal.filter((m) => m.newLocks.length === 0);
      const pool = stalling.length && rng.next() < 0.9 ? stalling : legal;
      st = applyMove(st, pool[rng.int(pool.length)]);
    }
    totalMoves += st.moveHistory.length;
    if (st.status === 'won') s.finished++;
    else s.hitSafety++;
    const reps = Math.max(...Object.values(st.repeatedStateKeys));
    if (reps > 1) s.gamesWithRepetition++;
    s.maxRepetitions = Math.max(s.maxRepetitions, reps);
    void getStateHash;
  }
  s.avgMoves = totalMoves / games;
  const retro = retrogradeTwoPlayer({ mustCreateLockPerMove: false, maxStepsPerMove: base.maxStepsPerMove, stopOnFirstLock: base.stopOnFirstLock });
  for (const o of retro.slice(1)) s.retro[o] = (s.retro[o] ?? 0) + 1;
  // Ricerca esaustiva di cicli e del cammino più lungo (DFS con marcatura).
  const cr: CompactRules = { mustCreateLockPerMove: false, maxStepsPerMove: base.maxStepsPerMove, stopOnFirstLock: base.stopOnFirstLock };
  const state = new Uint8Array(NUM_STATES); // 0 nuovo, 1 in corso, 2 chiuso
  const longest = new Int32Array(NUM_STATES);
  for (let root = 1; root < NUM_STATES; root++) {
    if (state[root]) continue;
    const stack: { c: number; kids: number[]; i: number }[] = [{ c: root, kids: childrenOf(root, cr).map((k) => k.child), i: 0 }];
    state[root] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.i < top.kids.length) {
        const k = top.kids[top.i++];
        if (k === WIN_CODE) continue;
        if (state[k] === 1) s.acyclic = false;
        else if (state[k] === 0) {
          state[k] = 1;
          stack.push({ c: k, kids: childrenOf(k, cr).map((x) => x.child), i: 0 });
        }
      } else {
        let best = 0;
        for (const k of top.kids) best = Math.max(best, 1 + (k === WIN_CODE ? 0 : longest[k]));
        longest[top.c] = best;
        state[top.c] = 2;
        stack.pop();
      }
    }
  }
  s.longest = Math.max(...longest);
  return s;
}

// ── 3. Setup: distribuzione delle configurazioni iniziali ────────────────────
function setupStats(samples: number) {
  const players: Player[] = [0, 1].map((i) => ({ id: `s${i}`, name: `S${i}`, type: 'human', avatarKey: 'x', color: '#000' }));
  const missing: Record<number, number> = {};
  let firstIdx0 = 0;
  for (let seed = 0; seed < samples; seed++) {
    const st = createInitialGame(seed, players);
    const m = st.locks.filter((l) => !l.locked).length;
    missing[m] = (missing[m] ?? 0) + 1;
    if (st.firstPlayerIndex === 0) firstIdx0++;
  }
  return { missing, firstIdx0 };
}

// ── Report ───────────────────────────────────────────────────────────────────
const results = VARIANTS.map((v) => ({ v, s: structural(v.rules) }));
const cyc = [
  { label: 'Base', s: cycles(makeRulesConfig(), 500) },
  { label: 'Aggancio singolo', s: cycles(makeRulesConfig({ stopOnFirstLock: true }), 500) },
];
const setup = setupStats(20000);

// Esempio concreto della vittoria immediata nel regolamento base.
const exO = [3, 1, 4, 0, 2, 5];
const exR = runRotation(exO, locksFromOrientations(exO), 5, 30);

out('# TOTEM — Audit matematico delle regole e bilanciamento');
out();
out(`> Report generato automaticamente da \`npm run audit:rules\` (scripts/rulesAudit.ts) il ${new Date().toISOString().slice(0, 10)}. Tutti i numeri provengono da questa esecuzione: verifiche esaustive su tutte le ${NUM_STATES.toLocaleString('it-IT')} posizioni (6⁶ orientamenti) e simulazioni con seed fissi. Tempo di calcolo: ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
out();
out('## Sintesi');
out();
const base = results[0].s;
const single = results[2].s;
out(`1. **Il motore è corretto e la partita termina sempre.** Con \`mustCreateLockPerMove = true\` ogni posizione non finale ha almeno una mossa legale (stati senza mosse: ${base.noMoves}), ogni mossa legale crea almeno un collegamento (violazioni: ${base.badMoves}), nessun collegamento si rompe (violazioni: ${base.brokenLocks}) e la durata massima di una partita è ${base.maxLongest} mosse, sempre ≤ ai collegamenti mancanti.`);
out(`2. **Il regolamento base è strategicamente degenere: chi muove per primo vince sempre alla prima mossa.** Vittoria immediata disponibile nel ${pct(base.immediate / base.states)} delle posizioni. Non è un'ipotesi statistica: è dimostrato (vedi §3) e verificato su tutte le posizioni dal test \`audit.test.ts › CONTRADDIZIONE DOCUMENTATA\`.`);
out(`3. **Il regolamento base NON è stato modificato.** L'app lo usa come predefinito, come richiesto. È disponibile, separata e dichiarata come sperimentale, la variante **«Aggancio singolo»** (\`stopOnFirstLock = true\`): vittorie immediate nel ${pct(single.immediate / single.states)} delle posizioni, partite di ${single.avgPerfectLength.toFixed(2)} mosse in media con gioco perfetto, scelte che contano nel ${pct(single.mistakePossible / single.states)} delle posizioni.`);
out(`4. **Il bilanciamento non è perfetto nemmeno nella variante:** a due giocatori con gioco perfetto il primo giocatore vince da ${pct(single.p1Win2 / single.states)} delle posizioni iniziali. Con giocatori reali (e bot imperfetti) il vantaggio è minore: vedi docs/bot-benchmark.md.`);
out();
out('## 1. Modello matematico verificato');
out();
out('- Orientamenti `o[i] ∈ {0..5}` (60° per unità, senso orario). Collegamenti relativi `d[0] = o[0] − 0`, `d[i] = o[i] − o[i−1]` (mod 6). Allineato ⇔ `d[i] = 0`.');
out('- Ruotare di uno scatto il gruppo rigido `[lo..hi]` cambia solo i due collegamenti di confine: `d[lo] += 1`, `d[hi+1] −= 1`. I collegamenti interni restano 0.');
out('- **Invariante** verificata: in ogni stato raggiunto `locked[i] ⇔ d[i] = 0`. Lo stato logico è quindi determinato dai soli orientamenti; lo stato vinto è unico (tutti a 0).');
out('- Il collegamento sotto un gruppo non ancorato si allinea entro 5 scatti: con la regola di progressione **non esistono stalli** e una «rotazione a vuoto» di 360° è impossibile.');
out('- Nessuna riduzione per simmetria: la base fissa a 0° rompe la simmetria rotazionale e l’ordine dal basso rompe quella di riflessione.');
out();
out('## 2. Verifiche obbligatorie (prompt §4.5)');
out();
out('| Verifica | ' + VARIANTS.map((v) => v.key).join(' | ') + ' |');
out('|---|' + VARIANTS.map(() => '---').join('|') + '|');
const row = (name: string, f: (s: Structural) => string) => out(`| ${name} | ${results.map((r) => f(r.s)).join(' | ')} |`);
row('Posizioni non finali analizzate', (s) => s.states.toLocaleString('it-IT'));
row('Posizioni senza mosse legali', (s) => String(s.noMoves));
row('Mosse legali che non creano collegamenti', (s) => String(s.badMoves));
row('Mosse che rompono un collegamento', (s) => String(s.brokenLocks));
row('Durata massima di una partita (mosse)', (s) => String(s.maxLongest));
row('Durata ≤ collegamenti mancanti in ogni stato', (s) => (s.longestWithinMissing ? 'sì' : '**no**'));
row('Mosse distinte per posizione (media / max)', (s) => `${s.avgBranching.toFixed(1)} / ${s.maxBranching}`);
row('Posizioni con vittoria immediata', (s) => pct(s.immediate / s.states));
row('2 giocatori: vince chi muove (gioco perfetto)', (s) => pct(s.p1Win2 / s.states));
row('Posizioni in cui una scelta sbagliata cambia l’esito', (s) => pct(s.mistakePossible / s.states));
row('Durata media con gioco perfetto (mosse)', (s) => s.avgPerfectLength.toFixed(2));
out();
out(`Legenda: **base** = ${VARIANTS[0].label}; **base5** = ${VARIANTS[1].label}; **single** = ${VARIANTS[2].label}.`);
out();
out(`Il limite di 5 scatti (base5) non crea stalli (${results[1].s.noMoves} posizioni senza mosse) ma lascia una vittoria immediata nel ${pct(results[1].s.immediate / results[1].s.states)} delle posizioni e un vantaggio del primo giocatore del ${pct(results[1].s.p1Win2 / results[1].s.states)}: attenua il problema senza risolverlo. Limiti inferiori a 5 scatti creano posizioni senza mosse legali, perché un collegamento può richiedere fino a 5 scatti per allinearsi.`);
out();
out('### Configurazioni iniziali');
out();
out(`- Setup completamente allineato: 1 configurazione su 46 656 (tutti gli orientamenti a 0). Il setup la scarta e rigenera (verificato da \`engine.test.ts\`).`);
out('- Configurazioni iniziali senza mosse: 0 (vedi tabella).');
out(`- Distribuzione dei collegamenti mancanti al setup su 20 000 seed: ${Object.entries(setup.missing).sort().map(([m, n]) => `${m} mancanti: ${pct(n / 20000)}`).join(', ')}.`);
out(`- Il sorteggio del primo giocatore (2 giocatori) assegna il primo turno al posto 1 nel ${pct(setup.firstIdx0 / 20000)} dei seed.`);
out();
out('### Esito per numero di collegamenti mancanti (2 giocatori, gioco perfetto)');
out();
out('| Mancanti | Posizioni | Vittoria immediata (base) | Vince chi muove (base) | Vittoria immediata (single) | Vince chi muove (single) |');
out('|---|---|---|---|---|---|');
for (let m = 1; m <= 6; m++) {
  const b = base.byMissing[m];
  const s = single.byMissing[m];
  out(`| ${m} | ${b.n} | ${pct(b.imm / b.n)} | ${pct(b.win / b.n)} | ${pct(s.imm / s.n)} | ${pct(s.win / s.n)} |`);
}
out();
out('## 3. Contraddizione: il regolamento base si risolve alla prima mossa');
out();
out('**Teorema.** Nel regolamento base (fusione e prosecuzione, fino a 30 scatti, ancoraggio che ferma la rotazione) da ogni posizione non finale chi muove vince immediatamente selezionando il gruppo in cima e ruotandolo di 30 scatti.');
out();
out('**Dimostrazione.** Il gruppo G che contiene il blocco più alto non ha vicini sopra. Se G non è ancorato, il suo collegamento inferiore aumenta di 1 a ogni scatto e si allinea entro 5 scatti: G si fonde con il gruppo sottostante. Se quel gruppo era ancorato, tutti i blocchi sono ora collegati al Fuoco Sacro: vittoria. Altrimenti il gruppo fuso contiene ancora il blocco più alto, non ha vicini sopra e continua a ruotare. Ogni fusione costa al massimo 5 scatti e i collegamenti mancanti sono al massimo 6, quindi bastano 5 × 6 = 30 scatti: esattamente il limite del regolamento. ∎');
out();
out(`Esempio: orientamenti \`[${exO.join(', ')}]\` (dal basso). Ruotando il blocco in cima di 30 scatti la rotazione si ferma dopo ${exR.effectiveSteps} scatti con tutti i collegamenti bloccati: ${exR.locked.every(Boolean) ? 'Totem completo' : 'ERRORE'}.`);
out();
out('Conseguenze verificate: (a) a qualsiasi numero di giocatori vince sempre il primo; (b) i bot di livello 2-5 sono indistinguibili (vincono tutti alla prima mossa); (c) la partita tra umani dura una mossa appena un giocatore scopre la strategia «blocco in cima, tanti scatti».');
out();
out('## 4. Proposta correttiva separata (non applicata al regolamento base)');
out();
out('**Variante «Aggancio singolo»** — `stopOnFirstLock = true`: la rotazione termina allo scatto in cui si crea il primo nuovo collegamento (se nello stesso scatto si allineano entrambi i confini, si creano entrambi). Resta invariato tutto il resto: senso orario, 1-30 scatti, obbligo di creare un collegamento, gruppi rigidi, ancoraggio.');
out();
out(`- Terminazione garantita (≤ ${single.maxLongest} mosse), nessuno stallo (${single.noMoves} posizioni senza mosse).`);
out(`- Vittorie immediate: ${pct(single.immediate / single.states)} delle posizioni (contro ${pct(base.immediate / base.states)}).`);
out(`- Durata media con gioco perfetto: ${single.avgPerfectLength.toFixed(2)} mosse.`);
out(`- Le scelte contano: nel ${pct(single.mistakePossible / single.states)} delle posizioni esistono sia mosse vincenti sia perdenti.`);
out(`- 2 giocatori, gioco perfetto: chi muove vince da ${pct(single.p1Win2 / single.states)} delle posizioni. È un vantaggio del primo giocatore reale ma non assoluto; con 1 collegamento mancante chi muove vince sempre, con 2 mancanti senza vittoria immediata perde sempre.`);
out();
out('Si attiva in **Nuova partita → Regole della partita → Aggancio singolo (sperimentale)**. Nell’app è sempre etichettata come sperimentale.');
out();
out('Ulteriori varianti da valutare in playtest (non implementate):');
out('- compensazione del secondo giocatore (es. il secondo giocatore sceglie l’orientamento iniziale di un blocco);');
out('- limite di scatti inferiore a 5 con una regola di «passo» quando non esistono mosse legali (senza il passo produce stalli);');
out('- vittoria assegnata a chi crea il collegamento con il Fuoco Sacro dell’ultimo gruppo, anziché a chi completa il Totem.');
out();
out('## 5. Più di due giocatori (Max-n esatto con spareggio uniforme)');
out();
out('Probabilità di vittoria per posizione nell’ordine di turno, mediata su tutte le posizioni, assumendo che ogni giocatore massimizzi la propria vittoria e scelga a caso tra mosse per lui equivalenti.');
out();
out('| Giocatori | Base | Aggancio singolo |');
out('|---|---|---|');
for (const n of [3, 4, 5, 6]) out(`| ${n} | ${base.maxn[n].map((x) => pct(x, 0)).join(' / ')} | ${single.maxn[n].map((x) => pct(x, 0)).join(' / ')} |`);
out();
out('Con più giocatori il risultato dipende molto da come gli sconfitti «scelgono» chi far vincere (kingmaking): lo spareggio uniforme è un modello neutro, non una previsione.');
out();
out(`**Limite strutturale con molti giocatori.** Una partita dura al massimo 6 mosse (in media ${single.avgPerfectLength.toFixed(2)} con gioco perfetto nella variante), quindi con N giocatori ognuno muove al più ⌈6/N⌉ volte: a 5-6 giocatori quasi tutti muovono una volta sola e l’esito dipende soprattutto dall’ordine di turno. Con 6 giocatori il primo può vincere solo alla prima mossa (vittoria immediata: ${pct(single.immediate / single.states)} delle posizioni nella variante). Il benchmark dei bot conferma che a 5-6 giocatori l’abilità conta poco (docs/bot-benchmark.md). Possibile correttivo da sperimentare: partite «al meglio di N round» con punteggio, oppure più blocchi per partite con molti giocatori.`);
out();
out('## 6. Variante `mustCreateLockPerMove = false` (solo simulatore)');
out();
out('Senza obbligo di progresso sono ammesse anche rotazioni che non creano collegamenti. Ci si aspettava la comparsa di cicli: **i dati e una dimostrazione mostrano il contrario.**');
out();
out('| Misura | ' + cyc.map((c) => c.label).join(' | ') + ' |');
out('|---|---|---|');
out(`| Grafo delle posizioni aciclico (DFS esaustiva su 46 656 stati) | ${cyc.map((c) => (c.s.acyclic ? 'sì' : '**no**')).join(' | ')} |`);
out(`| Durata massima possibile di una partita (mosse) | ${cyc.map((c) => String(c.s.longest)).join(' | ')} |`);
out(`| Analisi retrograda 2 giocatori: vinte / perse / patta infinita | ${cyc.map((c) => `${c.s.retro.win ?? 0} / ${c.s.retro.loss ?? 0} / ${c.s.retro.draw ?? 0}`).join(' | ')} |`);
out(`| Simulazione: partite concluse con vittoria | ${cyc.map((c) => `${c.s.finished}/${c.s.games}`).join(' | ')} |`);
out(`| Simulazione: partite fermate dal limite di 200 mosse | ${cyc.map((c) => String(c.s.hitSafety)).join(' | ')} |`);
out(`| Simulazione: durata media (mosse) | ${cyc.map((c) => c.s.avgMoves.toFixed(1)).join(' | ')} |`);
out(`| Simulazione: partite con posizioni ripetute | ${cyc.map((c) => `${c.s.gamesWithRepetition}/${c.s.games}`).join(' | ')} |`);
out();
out('Simulazione: 500 partite a 2 giocatori per regolamento, con giocatori casuali che nel 90% dei casi scelgono una mossa «di attesa» (senza nuovi collegamenti) quando esiste.');
out();
out('**Perché non ci sono cicli.** Sia `x_k` la rotazione totale accumulata dal blocco k (cresce soltanto: la rotazione è oraria). Finché nessun collegamento nuovo si crea, `d[0] = d₀[0] + x_0` cresce di 1 a ogni scatto del blocco 0 e si allineerebbe entro 5 scatti, quindi `x_0 ≤ 5`; per induzione anche ogni `x_k` è limitato. Tornare a una posizione già vista richiederebbe `x_k ≡ 0 (mod 6)` per ogni blocco mosso, cioè un giro completo che porta un collegamento a 0 e lo blocca: impossibile senza cambiare l’insieme dei collegamenti, che cresce soltanto. Quindi ogni partita termina anche senza la regola di progressione.');
out();
out('Conclusione: la regola `mustCreateLockPerMove = true` **non serve per la terminazione** ma riduce la durata massima (da ' + cyc.map((c) => `${c.s.longest}`).join(' / ') + ' a 6 mosse) e le mosse di pura attesa. L’app la mantiene attiva come richiesto; la variante `false` resta disponibile solo nel simulatore.');
out();
out('## 7. Riproducibilità');
out();
out('- `npm run audit:rules` rigenera questo file.');
out('- `npm test` esegue le stesse verifiche esaustive (`src/domain/test/audit.test.ts`).');
out('- Il setup usa un generatore seedabile (mulberry32): a parità di seed la configurazione è identica.');

writeFileSync(new URL('../docs/game-balance-report.md', import.meta.url), lines.join('\n') + '\n');
console.log(`Scritto docs/game-balance-report.md in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
void getLegalMoves;
