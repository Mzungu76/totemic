/**
 * Simulazione della variante «identità segrete» → docs/identita-segrete-simulazione.md.   npm run sim:secret
 * SECRET_GAMES = partite per misura (default 600).
 */
import { writeFileSync } from 'node:fs';
import { DEFAULT_BOT } from '../src/domain/secret/bots';
import { DEFAULT_SECRET_RULES, VALUES_FLAT, VALUES_LINEAR, type SecretRules } from '../src/domain/secret/model';
import { playSecret } from '../src/domain/secret/sim';

const N = Number(process.env.SECRET_GAMES ?? 600);
const t0 = Date.now();
const L: string[] = [];
const out = (s = '') => L.push(s);
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '—');

out('# Identità segrete — simulazione');
out('');
out(`Generato da \`npm run sim:secret\` (${N} partite per misura). I bot vedono solo ciò che vede un giocatore. **I bot sono semplici e molto coerenti**: i giocatori reali bluffano meglio e peggio, quindi i numeri danno l'ordine di grandezza, non il verdetto.`);
out('');

// 1. gioco dei punti senza accuse: valore delle posizioni
out('## 1. Solo punti (accuse disattivate): chi vince, per posizione iniziale della testa');
out('');
out('Bot L2 (avidi). Percentuale di vittorie delle teste che partono in quella posizione (base → cima). Con N giocatori il valore equo è 100/N %.');
out('');
out('| Valori | Giocatori | base | 2ª | 3ª | 4ª | 5ª | cima | Vittorie per posto | Turni |');
out('|---|---|---|---|---|---|---|---|---|---|');
for (const [name, values] of [['6-5-4-3-2-1', VALUES_LINEAR], ['6-3-2-2-1-1', VALUES_FLAT], ['6-5-4-3-3-3', [6, 5, 4, 3, 3, 3]]] as const) {
  for (const players of [2, 3, 4]) {
    const owned = new Array(6).fill(0);
    const won = new Array(6).fill(0);
    const seat = new Array(players).fill(0);
    let turns = 0;
    for (let g = 0; g < N; g++) {
      const r = playSecret(new Array(players).fill(2), 20000 + g, { ...DEFAULT_SECRET_RULES, values, maxAccusations: 0 });
      r.ownerPos.forEach((p) => owned[p]++);
      won[r.ownerPos[r.winner]]++;
      seat[r.winner]++;
      turns += r.turns;
    }
    out(`| ${name} | ${players} | ${owned.map((o, i) => pct(won[i], o)).join(' | ')} | ${seat.map((x) => pct(x, N)).join('/')} | ${(turns / N).toFixed(0)} |`);
  }
}
out('');

// 2. accuse
out('## 2. Con l\'accusa: quanto decide la partita');
out('');
out('Bot che deducono le identità (L3), che deducono e si mascherano in modo semplice (L4) e che **bluffano** (L5: tengono il conto di quanto gli altri sospettano di loro e scelgono mosse che li tengono ambigui, anche rinunciando a punti). «Eliminazione» = partita decisa da un\'accusa (ultimo sopravvissuto). Regola di base: accusa sbagliata = elimina chi accusa.');
out('');
out('| Variante | Bot | Giocatori | Turni medi | 1ª accusa (turno) | Accuse giuste/sbagliate | Decise da eliminazione | Vince il posto 1 |');
out('|---|---|---|---|---|---|---|---|');
const variants: [string, Partial<SecretRules>][] = [
  ['base (punti: si ferma)', {}],
  ['punti anche in attraversamento', { scoring: 'cross' }],
  ['solo teste con ≥6 punti', { accuseMinPoints: 6 }],
  ['attraversamento + ≥6 punti', { scoring: 'cross', accuseMinPoints: 6 }],
  ['una sola accusa a testa', { maxAccusations: 1 }],
];
for (const [label, patch] of variants) {
  for (const lv of [3, 4, 5]) {
    for (const players of [2, 3, 4]) {
      let turns = 0;
      let ok = 0;
      let bad = 0;
      let elim = 0;
      let seat0 = 0;
      let first = 0;
      let firstN = 0;
      for (let g = 0; g < N; g++) {
        const r = playSecret(new Array(players).fill(lv), 40000 + g, { ...DEFAULT_SECRET_RULES, ...patch }, DEFAULT_BOT);
        turns += r.turns;
        ok += r.accusations.correct;
        bad += r.accusations.wrong;
        if (r.state.log.at(-1)?.accusation) elim++;
        if (r.winner === 0) seat0++;
        const e = r.state.log.find((x) => x.accusation);
        if (e) {
          first += e.turn;
          firstN++;
        }
      }
      out(`| ${label} | L${lv} | ${players} | ${(turns / N).toFixed(1)} | ${firstN ? (first / firstN).toFixed(1) : '—'} | ${ok}/${bad} | ${pct(elim, N)} | ${pct(seat0, N)} |`);
    }
  }
}
out('');

// 3. abilità
out('## 3. L\'abilità conta?');
out('');
out('2 giocatori, posti alternati, regole di base. Percentuale di vittorie del livello in riga contro quello in colonna.');
out('');
out('| | L1 | L2 | L3 | L4 | L5 |');
out('|---|---|---|---|---|---|');
for (const a of [1, 2, 3, 4, 5]) {
  const row: string[] = [];
  for (const b of [1, 2, 3, 4, 5]) {
    if (a === b) {
      row.push('—');
      continue;
    }
    let w = 0;
    for (let g = 0; g < N; g++) {
      const swap = g % 2 === 1;
      const r = playSecret(swap ? [b, a] : [a, b], 60000 + g, DEFAULT_SECRET_RULES, DEFAULT_BOT);
      if (r.winner === (swap ? 1 : 0)) w++;
    }
    row.push(pct(w, N));
  }
  out(`| L${a} | ${row.join(' | ')} |`);
}
out('');
// 4. round
out('## 4. Quanti round nella fase libera');
out('');
out('Bot L5 (bluffano), regole di base. Un round = ogni giocatore vivo agisce una volta. Nessuno può chiudere prima: la fase libera dura tutti i round, poi il finale parte da solo. «Per tempo» = % di partite che arrivano ai round previsti (le altre finiscono prima perché restano meno giocatori); «azioni» = azioni totali per partita (tutti i giocatori, finale incluso); p90 = il 10% delle partite più lunghe. I valori in uso (8 / 7 / 6 round per 2 / 3 / 4 giocatori) sono in grassetto.');
out('');
out('| Giocatori | Round | Per tempo | Decise da eliminazione | Azioni medie | Azioni p90 | Azioni del finale |');
out('|---|---|---|---|---|---|---|');
const rec: Record<number, number> = { 2: 8, 3: 7, 4: 6 };
for (const players of [2, 3, 4]) {
  for (const R of [4, 6, 8, 10, 12]) {
    let up = 0;
    let el = 0;
    let fin = 0;
    const tot: number[] = [];
    for (let g = 0; g < N; g++) {
      const r = playSecret(new Array(players).fill(5), 120000 + g, { ...DEFAULT_SECRET_RULES, freeRounds: R }, DEFAULT_BOT);
      if (r.timeUp) up++;
      if (r.state.log.at(-1)?.accusation) el++;
      fin += r.finalActions;
      tot.push(r.turns);
    }
    tot.sort((a, b) => a - b);
    const mk = R === rec[players] ? '**' : '';
    out(`| ${mk}${players}${mk} | ${mk}${R}${mk} | ${pct(up, N)} | ${pct(el, N)} | ${(tot.reduce((a, b) => a + b, 0) / N).toFixed(1)} | ${tot[Math.floor(N * 0.9)]} | ${(fin / N).toFixed(1)} |`);
  }
}
out('');
out(`_Tempo di calcolo: ${((Date.now() - t0) / 1000).toFixed(0)} s._`);
writeFileSync('docs/identita-segrete-simulazione.md', L.join('\n') + '\n');
console.log(L.join('\n'));
