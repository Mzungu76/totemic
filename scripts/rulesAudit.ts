/**
 * Audit matematico del regolamento (prompt §4.5): verifiche esaustive su tutte
 * le 6^6 = 46 656 posizioni. Scrive docs/game-balance-report.md con i risultati
 * reali di questa esecuzione.   npm run audit:rules
 */
import { writeFileSync } from 'node:fs';
import { NUM_STATES, WIN_CODE, childrenOf, decode, heaps, missingLinks, nimSum } from '../src/domain/ai/compact';
import { solveMaxN, solveTwoPlayer } from '../src/domain/ai/exactSolver';
import { createInitialGame, locksFromOrientations, type Player } from '../src/domain';

const t0 = Date.now();
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const lines: string[] = [];
const out = (s = '') => lines.push(s);
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

// ── 1. Verifiche strutturali ─────────────────────────────────────────────────
let states = 0;
let noMoves = 0;
let multiHeapMoves = 0;
let brokenLocks = 0;
let bouton = 0;
let p1win = 0;
let mistakePossible = 0;
let sumPerfect = 0;
let maxBranch = 0;
let sumBranch = 0;
const longest = new Map<number, number>([[WIN_CODE, 0]]);
const lp = (c: number): number => {
  const h = longest.get(c);
  if (h !== undefined) return h;
  let b = 0;
  for (const k of childrenOf(c)) b = Math.max(b, 1 + lp(k.child));
  longest.set(c, b);
  return b;
};
let longestEqualsSteps = true;
const byMissing: Record<number, { n: number; win: number }> = {};
for (let c = 1; c < NUM_STATES; c++) {
  states++;
  const kids = childrenOf(c);
  if (!kids.length) noMoves++;
  sumBranch += kids.length;
  maxBranch = Math.max(maxBranch, kids.length);
  const h = heaps(c);
  const before = locksFromOrientations(decode(c));
  for (const k of kids) {
    const h2 = heaps(k.child);
    if (h.filter((x, i) => x !== h2[i]).length !== 1) multiHeapMoves++;
    const after = locksFromOrientations(decode(k.child));
    if (before.some((l, i) => l && !after[i])) brokenLocks++;
  }
  if (lp(c) !== sum(h)) longestEqualsSteps = false;
  const v = solveTwoPlayer(c);
  if (v.win === (nimSum(c) !== 0)) bouton++;
  if (v.win) p1win++;
  sumPerfect += v.distance;
  const outcomes = kids.map((k) => k.child === WIN_CODE || !solveTwoPlayer(k.child).win);
  if (outcomes.some(Boolean) && outcomes.some((x) => !x)) mistakePossible++;
  const m = missingLinks(c);
  (byMissing[m] ??= { n: 0, win: 0 }).n++;
  if (v.win) byMissing[m].win++;
}
const maxLen = Math.max(...longest.values());

// Mosse vincenti disponibili quando si è in vantaggio (quanto è "stretta" la strada).
let winningMovesSum = 0;
let winningStates = 0;
for (let c = 1; c < NUM_STATES; c++) {
  if (!solveTwoPlayer(c).win) continue;
  winningStates++;
  winningMovesSum += childrenOf(c).filter((k) => k.child === WIN_CODE || !solveTwoPlayer(k.child).win).length / childrenOf(c).length;
}

// ── 2. Setup reale (distribuzione dei seed) ──────────────────────────────────
const players: Player[] = [0, 1].map((i) => ({ id: `s${i}`, name: `S${i}`, type: 'human', avatarKey: 'x', color: '#000' }));
const SAMPLES = 20000;
let setupP1 = 0;
let setupSteps = 0;
const setupMissing: Record<number, number> = {};
for (let seed = 0; seed < SAMPLES; seed++) {
  const st = createInitialGame(seed, players);
  const code = st.blocks.reduce((acc, b, i) => acc + b.orientation * 6 ** i, 0);
  if (nimSum(code) !== 0) setupP1++;
  setupSteps += sum(heaps(code));
  const m = st.locks.filter((l) => !l.locked).length;
  setupMissing[m] = (setupMissing[m] ?? 0) + 1;
}

// ── 3. Più giocatori ─────────────────────────────────────────────────────────
const maxn: Record<number, number[]> = {};
for (const n of [3, 4, 5, 6]) {
  const acc = new Array<number>(n).fill(0);
  for (let c = 1; c < NUM_STATES; c++) solveMaxN(c, n).forEach((x, i) => (acc[i] += x));
  maxn[n] = acc.map((x) => x / states);
}

// ── Report ───────────────────────────────────────────────────────────────────
out('# TOTEM — Audit matematico delle regole e bilanciamento');
out();
out(`> Generato da \`npm run audit:rules\` (scripts/rulesAudit.ts) il ${new Date().toISOString().slice(0, 10)}. Verifiche esaustive su tutte le ${NUM_STATES.toLocaleString('it-IT')} posizioni (6⁶ orientamenti) e su ${SAMPLES.toLocaleString('it-IT')} setup reali. Tempo di calcolo: ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
out();
out('## Regolamento analizzato');
out();
out('1. Ruotando un blocco ruotano anche **tutti i blocchi sopra** (sono appoggiati); quelli sotto restano fermi.');
out('2. Due blocchi allineati diventano **solidali** e ruotano solo insieme.');
out('3. Il blocco più basso **si blocca sul Fuoco Sacro** quando si allinea con la base.');
out('4. Quando un blocco si allinea la **rotazione si ferma**: si sceglie da 1 scatto fino all’allineamento, non oltre. Solo senso orario.');
out('5. Vince chi crea **l’ultimo collegamento** (Totem completo).');
out();
out('Il regolamento precedente (rotazione con fusioni a catena) è stato sostituito: l’audit aveva dimostrato che si vinceva sempre alla prima mossa.');
out();
out('## Sintesi');
out();
out(`1. **TOTEM è esattamente il gioco del Nim.** Ruotare il gruppo che parte dal blocco *i* fa girare anche tutti i blocchi sopra, quindi cambia solo il collegamento sotto *i*. Ogni collegamento mancante è un «mucchio» di h = 6 − d scatti (da 1 a 5); una mossa toglie da 1 a h scatti da un solo mucchio; il collegamento nasce quando il mucchio arriva a 0; vince chi svuota l’ultimo mucchio. Verificato su tutte le posizioni: mosse che cambiano più di un collegamento = ${multiHeapMoves}.`);
out(`2. **La partita termina sempre**: ogni mossa consuma almeno uno scatto e gli scatti non tornano indietro. Durata massima = scatti mancanti (verificato: ${longestEqualsSteps ? 'sì' : '**no**'}), al più ${maxLen} mosse. Posizioni senza mosse: ${noMoves}. Collegamenti rotti: ${brokenLocks}.`);
out(`3. **Strategia ottimale nota** (teorema di Bouton, 1901): a 2 giocatori chi muove vince se e solo se lo XOR dei mucchi (Nim-somma) è diverso da 0. Il solver esatto, che non usa la formula, concorda in ${bouton.toLocaleString('it-IT')} posizioni su ${states.toLocaleString('it-IT')}.`);
out(`4. **Vantaggio del primo giocatore**: con gioco perfetto il primo vince da ${pct(setupP1 / SAMPLES)} dei setup reali (${pct(p1win / states)} di tutte le posizioni). È alto, ma la strada vincente è stretta: in media solo il ${pct(winningMovesSum / winningStates)} delle mosse disponibili mantiene la vittoria, quindi un errore la consegna all’avversario. Tra giocatori umani e bot imperfetti l’esito è aperto (vedi docs/bot-benchmark.md).`);
out(`5. **Le scelte contano**: nel ${pct(mistakePossible / states)} delle posizioni esistono sia mosse vincenti sia perdenti.`);
out();
out('## 1. Modello matematico');
out();
out('- Orientamenti `o[i] ∈ {0..5}` (60° per unità, senso orario). Collegamenti relativi `d[0] = o[0] − 0`, `d[i] = o[i] − o[i−1]` (mod 6). Allineato ⇔ `d[i] = 0`.');
out('- Ruotare di uno scatto le posizioni `[lo..5]` cambia solo `d[lo]` (+1): tutti gli altri `d` restano uguali perché i blocchi sopra girano insieme.');
out('- Mucchio `h[i] = 6 − d[i]` per i collegamenti mancanti. La regola «stop all’allineamento» limita la mossa a `1 ≤ k ≤ h[lo]`.');
out('- **Invariante**: in ogni stato `locked[i] ⇔ d[i] = 0`. Lo stato è determinato dagli orientamenti; lo stato vinto è unico (tutti a 0).');
out('- Nessuna riduzione per simmetria: la base fissa rompe le simmetrie rotazionali e l’ordine dal basso quelle di riflessione.');
out();
out('## 2. Verifiche obbligatorie (prompt §4.5)');
out();
out('| Verifica | Risultato |');
out('|---|---|');
out(`| Posizioni non finali analizzate | ${states.toLocaleString('it-IT')} |`);
out(`| Posizioni senza mosse legali | ${noMoves} |`);
out(`| Mosse che cambiano più di un collegamento | ${multiHeapMoves} |`);
out(`| Mosse che rompono un collegamento | ${brokenLocks} |`);
out(`| Durata massima = scatti mancanti in ogni posizione | ${longestEqualsSteps ? 'sì' : 'no'} |`);
out(`| Durata massima possibile di una partita | ${maxLen} mosse |`);
out(`| Mosse legali per posizione (media / max) | ${(sumBranch / states).toFixed(1)} / ${maxBranch} |`);
out(`| Solver esatto = teorema di Bouton | ${bouton} / ${states} |`);
out(`| 2 giocatori: vince chi muove, tutte le posizioni | ${pct(p1win / states)} |`);
out(`| 2 giocatori: vince chi muove, setup reali | ${pct(setupP1 / SAMPLES)} |`);
out(`| Posizioni in cui una scelta sbagliata cambia l’esito | ${pct(mistakePossible / states)} |`);
out(`| Quota di mosse vincenti quando si è in vantaggio (media) | ${pct(winningMovesSum / winningStates)} |`);
out(`| Durata media con gioco perfetto | ${(sumPerfect / states).toFixed(2)} mosse |`);
out(`| Scatti mancanti al setup (media) | ${(setupSteps / SAMPLES).toFixed(1)} |`);
out();
out('### Configurazioni iniziali');
out();
out('- Setup già completo: 1 configurazione su 46 656 (tutto a 0): il setup la scarta e rigenera.');
out(`- Collegamenti mancanti al setup su ${SAMPLES.toLocaleString('it-IT')} seed: ${Object.entries(setupMissing).sort().map(([m, n]) => `${m}: ${pct(n / SAMPLES)}`).join(', ')}.`);
out(`- Setup «già decisi» per il secondo giocatore (Nim-somma 0, chi inizia perde con gioco perfetto): ${pct(1 - setupP1 / SAMPLES)}. Non vengono rigenerati: con gioco perfetto la partita è decisa, ma la strategia richiede calcolo e le partite reali restano aperte.`);
out();
out('### Esito per numero di collegamenti mancanti (2 giocatori, gioco perfetto)');
out();
out('| Mancanti | Posizioni | Vince chi muove |');
out('|---|---|---|');
for (let m = 1; m <= 6; m++) out(`| ${m} | ${byMissing[m].n} | ${pct(byMissing[m].win / byMissing[m].n)} |`);
out();
out('Con 1 collegamento mancante chi muove vince sempre (allinea l’ultimo). Con 2 mancanti vince solo se i due mucchi sono diversi: pareggiandoli, l’avversario resta in svantaggio.');
out();
out('## 3. Più di due giocatori (Max-n esatto con spareggio uniforme)');
out();
out('Probabilità di vittoria per posto nell’ordine di turno, mediata su tutte le posizioni, assumendo che ognuno massimizzi la propria vittoria e scelga a caso tra mosse per lui equivalenti.');
out();
out('| Giocatori | Vittorie per posto (1° / 2° / …) |');
out('|---|---|');
for (const n of [3, 4, 5, 6]) out(`| ${n} | ${maxn[n].map((x) => pct(x, 0)).join(' / ')} |`);
out();
out('Con più di due giocatori il Nim non ha una strategia vincente garantita: chi non può vincere decide chi far vincere (kingmaking). I valori sopra sono un modello neutro, non una previsione. Le partite però sono lunghe (fino a 30 mosse), quindi ognuno muove più volte e l’abilità conta (vedi docs/bot-benchmark.md).');
out();
out('## 3b. Chi inizia lo sceglie il secondo giocatore');
out();
out('Regola dell\'app: il giocatore al posto 2 guarda il Totem e sceglie chi muove per primo (anche sé stesso). A 2 giocatori il Nim è risolto: con Nim-somma ≠ 0 vince chi muove per primo, con Nim-somma = 0 vince il secondo. **Chi sceglie, con gioco perfetto, vince sempre**: gli basta scegliere il lato vincente.');
out();
out(`Il vantaggio non sparisce: passa dal primo giocatore (${pct(setupP1 / SAMPLES)} dei setup) al secondo, che sceglie (100% con gioco perfetto). La scelta però richiede di valutare la posizione: contro un avversario che non conosce la strategia l'esito resta aperto. Il benchmark dei bot (docs/bot-benchmark.md) misura quanto pesa in pratica.`);
out();
out('## 4. Possibili varianti (non implementate)');
out();
out('- **Ridurre il vantaggio del primo giocatore**: rigenerare i setup con Nim-somma ≠ 0 *e* far scegliere al secondo giocatore chi inizia; oppure partite al meglio di più round alternando chi inizia.');
out('- **Misère** (perde chi completa il Totem): strategia quasi identica al Nim normale, poco interesse aggiunto.');
out('- **Rotazione anche antioraria fino all’allineamento**: mucchi raggiungibili da entrambi i lati; richiede uno studio dedicato per garantire la terminazione.');
out();
out('## 5. Riproducibilità');
out();
out('- `npm run audit:rules` rigenera questo file; `npm test` esegue le stesse verifiche (`src/domain/test/audit.test.ts`).');
out('- Il setup usa un generatore seedabile (mulberry32): a parità di seed la configurazione è identica.');

writeFileSync(new URL('../docs/game-balance-report.md', import.meta.url), lines.join('\n') + '\n');
console.log(`Scritto docs/game-balance-report.md in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
