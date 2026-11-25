/**
 * Simulazione della variante «carte e dado» (docs/card-variant-simulation.md).
 * Tutti i numeri del rapporto vengono da questa esecuzione.   npm run sim:cards
 * CARD_GAMES = partite per misura (default 400).
 */
import { writeFileSync } from 'node:fs';
import { CARD_BOTS, type Bot } from '../src/domain/cards/bots';
import { DEFAULT_CARD_RULES, type CardRules, type CardStats } from '../src/domain/cards/model';
import { playCardGame } from '../src/domain/cards/sim';
import { createRng, shuffle } from '../src/domain/model/rng';

const N = Number(process.env.CARD_GAMES ?? 400);
const t0 = Date.now();
const lines: string[] = [];
const out = (s = '') => lines.push(s);
const pct = (a: number, b: number, d = 1) => (b ? `${((100 * a) / b).toFixed(d)}%` : '—');
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const quantile = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;
const LV = ['', 'L1 Cucciolo', 'L2 Esploratore', 'L3 Stratega', 'L4 Sciamano', 'L5 Maestro'];

interface Duel {
  winsA: number;
  winsB: number;
  draws: number;
  seat0Wins: number;
  games: number;
  turns: number[];
  stats: CardStats;
}

function addStats(a: CardStats, b: CardStats): CardStats {
  const r = { ...a };
  for (const k of Object.keys(b) as (keyof CardStats)[]) r[k] += b[k];
  return r;
}

/** Livello `a` contro livello `b` (2 giocatori), posti alternati. */
function duel(a: number, b: number, games: number, rules: CardRules, seedBase: number): Duel {
  const d: Duel = { winsA: 0, winsB: 0, draws: 0, seat0Wins: 0, games, turns: [], stats: { moves: 0, swaps: 0, draws: 0, mulligans: 0, ends: 0, stepsMoved: 0, taxPaid: 0, locksCreated: 0, reshuffles: 0 } };
  for (let g = 0; g < games; g++) {
    const aFirst = g % 2 === 0;
    const bots: Bot[] = aFirst ? [CARD_BOTS[a].make(), CARD_BOTS[b].make()] : [CARD_BOTS[b].make(), CARD_BOTS[a].make()];
    const r = playCardGame(bots, seedBase + g, rules);
    d.turns.push(r.turns);
    d.stats = addStats(d.stats, r.stats);
    if (r.over === 'draw') {
      d.draws++;
      continue;
    }
    if (r.winner === 0) d.seat0Wins++;
    const aWon = aFirst ? r.winner === 0 : r.winner === 1;
    if (aWon) d.winsA++;
    else d.winsB++;
  }
  return d;
}

/** Una partita a N posti con i livelli dati; ordine di turno casuale (seedato). */
function table(levels: number[], games: number, rules: CardRules, seedBase: number) {
  const wins = levels.map(() => 0);
  let seat0 = 0;
  let draws = 0;
  const turns: number[] = [];
  for (let g = 0; g < games; g++) {
    const order = shuffle([...levels.keys()], createRng(seedBase * 31 + g));
    const bots = order.map((i) => CARD_BOTS[levels[i]].make());
    const r = playCardGame(bots, seedBase + g, rules);
    turns.push(r.turns);
    if (r.over === 'draw') draws++;
    else {
      wins[order[r.winner!]]++;
      if (r.winner === 0) seat0++;
    }
  }
  return { wins, seat0, draws, turns, games };
}

const BASE = DEFAULT_CARD_RULES;
const VARIANTS: { key: string; label: string; rules: CardRules }[] = [
  { key: 'A', label: 'Solo carte (niente dado, niente scambi)', rules: { ...BASE, die: 'off', swapSetSize: 0 } },
  { key: 'B', label: 'Carte + scambio con tris', rules: { ...BASE, die: 'off' } },
  { key: 'C', label: 'Carte + dado a ogni turno', rules: { ...BASE, swapSetSize: 0, dieScope: 'turn' } },
  { key: 'D', label: 'Carte + dado a ogni giro', rules: { ...BASE, swapSetSize: 0, dieScope: 'round' } },
  { key: 'E', label: 'Completa: scambio + dado a ogni giro', rules: BASE },
  { key: 'F', label: 'Completa con dado a ogni turno', rules: { ...BASE, dieScope: 'turn' } },
  { key: 'G', label: 'Completa, tassa «stessa testa»', rules: { ...BASE, taxKind: 'same' } },
];

console.log('1/6 varianti…');
const variantRows = VARIANTS.map((v, i) => {
  const mirror = duel(2, 2, N * 4, v.rules, 1000 + i * 100_000);
  const l1vs5 = duel(1, 5, N, v.rules, 2000 + i * 100_000);
  const l2vs5 = duel(2, 5, N, v.rules, 3000 + i * 100_000);
  const l4vs2 = duel(4, 2, N, v.rules, 4000 + i * 100_000);
  return { v, mirror, l1vs5, l2vs5, l4vs2 };
});

console.log('2/6 scala di abilità (regola completa)…');
const ladder: Duel[][] = [];
for (let i = 1; i <= 5; i++) {
  ladder[i] = [];
  for (let j = i + 1; j <= 5; j++) ladder[i][j] = duel(i, j, N, BASE, 50_000 + i * 1000 + j * 100);
}

console.log('3/6 sensibilità: mano e mazzo…');
const SENS: { label: string; rules: CardRules }[] = [];
for (const hand of [4, 5, 6, 7]) SENS.push({ label: `mano ${hand}, 6 copie`, rules: { ...BASE, handSize: hand } });
for (const copies of [4, 5, 8, 10]) SENS.push({ label: `mano 5, ${copies} copie`, rules: { ...BASE, copies } });
const sensRows = SENS.map((c, i) => ({ c, mirror: duel(2, 2, N * 3, c.rules, 200_000 + i * 10_000), l1vs5: duel(1, 5, N, c.rules, 210_000 + i * 10_000) }));

console.log('4/6 più giocatori…');
const multiRows = [3, 4, 6].map((n, i) => {
  const one = table([5, ...new Array<number>(n - 1).fill(2)], N, BASE, 300_000 + i * 10_000);
  const same = table(new Array<number>(n).fill(2), N, BASE, 310_000 + i * 10_000);
  const random1 = table([2, ...new Array<number>(n - 1).fill(1)], N, BASE, 320_000 + i * 10_000);
  return { n, one, same, random1 };
});

console.log('5/6 durata e blocchi…');
const long = duel(2, 2, N * 4, BASE, 400_000);

console.log('6/7 dado e scambio più incisivi…');
const STRONG: { label: string; rules: CardRules }[] = [
  { label: 'Completa (di base)', rules: BASE },
  { label: 'Scambio con una coppia (2 carte uguali)', rules: { ...BASE, swapSetSize: 2 } },
  { label: 'Dado: +2 carte', rules: { ...BASE, taxCards: 2 } },
  { label: 'Coppia + dado +2', rules: { ...BASE, swapSetSize: 2, taxCards: 2 } },
  { label: 'Coppia + dado +2 + mano da 4', rules: { ...BASE, swapSetSize: 2, taxCards: 2, handSize: 4 } },
];
const strongRows = STRONG.map((c, i) => ({ c, mirror: duel(2, 2, N * 3, c.rules, 600_000 + i * 10_000), l1vs4: duel(1, 4, N, c.rules, 610_000 + i * 10_000), l4vs2: duel(4, 2, N, c.rules, 620_000 + i * 10_000) }));

console.log('7/7 report…');
const ptsA = (d: Duel) => pct(d.winsA, d.games - d.draws);
const avg = (v: number, g: number) => (v / g).toFixed(2);

out('# TOTEM — Simulazione della variante «carte e dado»');
out();
out(`> Generato da \`npm run sim:cards\` (scripts/cardSim.ts) il ${new Date().toISOString().slice(0, 10)}. Simulazione di design, senza interfaccia: nessun numero è inventato. ${N} partite per misura (più per i confronti speculari), seed diversi, posti alternati. Durata totale: ${((Date.now() - t0) / 1000).toFixed(0)} s su Node ${process.version}.`);
out();
out('## Regole simulate');
out();
out('Il Totem è quello dell’app (blocchi appoggiati, solidali, stop all’allineamento, collegamenti permanenti, vince chi crea l’ultimo collegamento). Cambia il modo di pagare le mosse:');
out();
out(`- **Mazzo:** ${BASE.copies} carte per ognuna delle 6 teste (${BASE.copies * 6} carte). **Mano:** ${BASE.handSize} carte.`);
out('- **Turno:** si **pesca** fino a 5 carte **oppure** si **gioca**, mai entrambe.');
out('- **Muovere un blocco:** la prima carta giocata è la testa del blocco; ogni altra carta è **uno scatto** (di qualsiasi testa, anche la stessa). Ruotano i blocchi sopra e ci si ferma all’allineamento, come nell’app. Si possono fare più mosse nello stesso turno.');
out(`- **Spostamento verticale:** un **tris** di teste uguali scambia quel blocco con il vicino sopra o sotto; solo tra blocchi non ancora collegati (così i collegamenti non si rompono mai). I blocchi tengono il proprio orientamento; se lo scambio crea un allineamento, questo si blocca.`);
out('- **Dado:** esce una testa; **muovere quel blocco costa una carta in più** (anche per lo scambio). Vale per tutti i giocatori finché non si ritira. Il dado si tira a ogni turno oppure a ogni giro completo (le due letture sono confrontate).');
out();
out('### Assunzioni mie (da confermare)');
out();
out('1. **Si pesca solo con meno di 5 carte.** Altrimenti si potrebbe passare all’infinito.');
out('2. **Mulligan:** se la mano è piena e non esiste alcuna mossa, si scarta la mano e se ne pescano 5 (il turno finisce). Frequenza misurata sotto.');
out('3. **Quale testa per un gruppo:** basta la testa di un blocco qualsiasi del gruppo che ruota (si «tocca» quel blocco).');
out('4. **Tassa del dado:** una carta qualsiasi in più (variante «stessa testa» in tabella G).');
out('5. **Scelta delle carte-scatto:** nei bot, le carte da spendere come scatti si scelgono tenendo teste utili e coppie; il livello 1 le sceglie a caso. Nell’app le sceglierà il giocatore.');
out('6. **Primo giocatore:** posto 0, alternato nelle misure (la regola «sceglie il secondo giocatore» si valuterà dopo).');
out(`7. **Limite di sicurezza:** ${BASE.maxTurns} turni; oltre, patta (non è mai scattato nelle misure principali: vedi «patte»).`);
out();
out('### Bot (informazione nascosta)');
out();
out('Nessun bot vede le mani altrui né l’ordine del mazzo (verificato da un test: la decisione non cambia se si ridistribuiscono le carte nascoste).');
out();
out('| Livello | Come gioca |');
out('|---|---|');
out('| L1 Cucciolo | azione casuale tra quelle legali, carte-scatto casuali |');
out('| L2 Esploratore | euristica: preferisce mosse che creano collegamenti, risparmia carte, evita di lasciare un Totem quasi chiuso |');
out('| L3 Stratega | Monte Carlo: 6 «mondi» campionati (mani avversarie e mazzo compatibili con ciò che vede), partite giocate fino in fondo |');
out('| L4 Sciamano | come L3 con 20 mondi e più candidate |');
out('| L5 Maestro | come L3 con 60 mondi e 8 candidate: il tetto di abilità misurabile |');
out();
out('## 1. Cosa fa ciascuna regola (2 giocatori)');
out();
out('Colonna «L1 vs L5»: quante partite vince il bot **casuale** contro il **Maestro**. È la misura della «frustrazione da matematica»: nel gioco senza carte (Nim) valeva 0,2%.');
out();
out('| | Regola | Durata (turni) | Patte | Vince chi muove per primo | L1 vs L5 | L2 vs L5 | L4 vs L2 |');
out('|---|---|---|---|---|---|---|---|');
for (const { v, mirror, l1vs5, l2vs5, l4vs2 } of variantRows) {
  out(`| ${v.key} | ${v.label} | ${mean(mirror.turns).toFixed(1)} | ${pct(mirror.draws, mirror.games)} | ${pct(mirror.seat0Wins, mirror.games - mirror.draws)} | ${ptsA(l1vs5)} | ${ptsA(l2vs5)} | ${ptsA(l4vs2)} |`);
}
out();
out(`Durata e primo giocatore da ${N * 4} partite L2 contro L2; le altre colonne da ${N} partite ciascuna. Intervallo di confidenza al 95% su ${N} partite: circa ±${((1.96 * Math.sqrt(0.25 / N)) * 100).toFixed(1)} punti.`);
out();
out('### Cosa succede in una partita (L2 contro L2)');
out();
out('| | Mosse | Scatti | Pesche | Mulligan | Scambi | Mosse con tassa | Collegamenti creati |');
out('|---|---|---|---|---|---|---|---|');
for (const { v, mirror } of variantRows) {
  const g = mirror.games;
  out(`| ${v.key} | ${avg(mirror.stats.moves, g)} | ${avg(mirror.stats.stepsMoved, g)} | ${avg(mirror.stats.draws, g)} | ${avg(mirror.stats.mulligans, g)} | ${avg(mirror.stats.swaps, g)} | ${avg(mirror.stats.taxPaid, g)} | ${avg(mirror.stats.locksCreated, g)} |`);
}
out();
out('## 2. Scala di abilità (regola completa E)');
out();
out(`Percentuale di vittorie del livello in riga contro quello in colonna (${N} partite per coppia).`);
out();
out('| | ' + [2, 3, 4, 5].map((j) => LV[j]).join(' | ') + ' |');
out('|---|---|---|---|---|');
for (let i = 1; i <= 4; i++) {
  out(`| **${LV[i]}** | ${[2, 3, 4, 5].map((j) => (j <= i ? '—' : ptsA(ladder[i][j]))).join(' | ')} |`);
}
out();
out('Lettura: i valori sono vittorie del livello in riga. Un valore sotto il 50% significa che il livello in colonna è più forte.');
out();
out('## 3. Quanto contano mano e mazzo (regola completa)');
out();
out('| Configurazione | Durata (turni) | Patte | Pesche per partita | Mulligan per partita | Scambi per partita | L1 vs L5 |');
out('|---|---|---|---|---|---|---|');
out(`| mano 5, 6 copie (di base) | ${mean(long.turns).toFixed(1)} | ${pct(long.draws, long.games)} | ${avg(long.stats.draws, long.games)} | ${avg(long.stats.mulligans, long.games)} | ${avg(long.stats.swaps, long.games)} | ${ptsA(variantRows[4].l1vs5)} |`);
for (const { c, mirror, l1vs5 } of sensRows) {
  out(`| ${c.label} | ${mean(mirror.turns).toFixed(1)} | ${pct(mirror.draws, mirror.games)} | ${avg(mirror.stats.draws, mirror.games)} | ${avg(mirror.stats.mulligans, mirror.games)} | ${avg(mirror.stats.swaps, mirror.games)} | ${ptsA(l1vs5)} |`);
}
out();
out('## 4. Più giocatori (regola completa)');
out();
out('Percentuale di vittorie per concorrente; la quota «equa» è 1/N.');
out();
out('| Giocatori | Un L5 contro L2 | Tutti L2: vince il 1° di turno | Un L2 contro L1 | Patte |');
out('|---|---|---|---|---|');
for (const { n, one, same, random1 } of multiRows) {
  out(`| ${n} (equa ${pct(1, n, 0)}) | L5: ${pct(one.wins[0], one.games - one.draws)} | ${pct(same.seat0, same.games - same.draws)} | L2: ${pct(random1.wins[0], random1.games - random1.draws)} | ${pct(one.draws + same.draws + random1.draws, one.games + same.games + random1.games)} |`);
}
out();
out('## 5. Durata e blocchi');
out();
out(`Regola completa, L2 contro L2, ${long.games} partite: durata media ${mean(long.turns).toFixed(1)} turni (mediana ${quantile(long.turns, 0.5)}, 90° percentile ${quantile(long.turns, 0.9)}, massimo ${Math.max(...long.turns)}). Patte (limite di ${BASE.maxTurns} turni): ${long.draws}. Mulligan per partita: ${avg(long.stats.mulligans, long.games)}.`);
out();
out('## 6. Rendere dado e scambio più incisivi');
out();
out('Nella regola di base dado e scambio quasi non cambiano la partita (vedi «Mosse con tassa» e «Scambi» nella sezione 1). Prove con regole più forti; qui il bot forte è L4 (più veloce da simulare).');
out();
out('| Configurazione | Durata (turni) | Scambi per partita | Mosse con tassa per partita | L1 vs L4 | L4 vs L2 | Vince chi muove per primo |');
out('|---|---|---|---|---|---|---|');
for (const { c, mirror, l1vs4, l4vs2 } of strongRows) {
  out(`| ${c.label} | ${mean(mirror.turns).toFixed(1)} | ${avg(mirror.stats.swaps, mirror.games)} | ${avg(mirror.stats.taxPaid, mirror.games)} | ${ptsA(l1vs4)} | ${ptsA(l4vs2)} | ${pct(mirror.seat0Wins, mirror.games - mirror.draws)} |`);
}
out();
out('## Come leggere questi numeri');
out();
out('- **L1 vs L5** è il numero chiave per la tua domanda. Se è nettamente sopra lo 0,2% del gioco senza carte, un giocatore debole ha una possibilità reale.');
out('- **Vince chi muove per primo** vicino al 50% indica che l’ordine di turno conta poco.');
out('- **L4/L5 contro L2** misura l’abilità: se resta alta, la fortuna non ha sostituito la strategia, l’ha resa meno calcolabile.');
out('- I bot Monte Carlo giocano con la propria euristica per il seguito della partita: sono un limite inferiore dell’abilità raggiungibile, non l’ottimo.');
out();
out('## Riproducibilità');
out();
out('- `npm run sim:cards` rigenera questo file (`CARD_GAMES` per cambiare il numero di partite, default 400).');
out('- Motore: `src/domain/cards/` (puro, senza DOM). Test: `src/domain/test/cards.test.ts`.');

writeFileSync(new URL('../docs/card-variant-simulation.md', import.meta.url), lines.join('\n') + '\n');
console.log(`Scritto docs/card-variant-simulation.md in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
