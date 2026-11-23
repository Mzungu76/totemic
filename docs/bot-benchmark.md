# TOTEM — Benchmark dei bot

> Generato da `npm run bench:bots` (scripts/botBenchmark.ts) il 2026-11-23. Risultati reali di questa esecuzione: 2000 partite per ogni coppia di livelli nella variante, seed diversi per ogni partita, posti alternati a ogni partita. Durata totale: 8 s su Node v22.23.5.

## Sintesi

- **Regolamento base:** i livelli 2-5 sono indistinguibili. Chi muove per primo vince 100.0% delle partite tra livelli 2-5, sempre alla prima mossa: è la conseguenza della vittoria immediata dimostrata in docs/game-balance-report.md. Non esiste una differenza di forza da misurare e non la simuliamo.
- **Variante «Aggancio singolo»:** i livelli si separano. Punteggio complessivo contro tutti gli altri livelli: L1 24.7%, L2 35.4%, L3 55.7%, L4 66.3%, L5 67.9%.
- **Ordine di forza monotono** sul punteggio complessivo. Scontro diretto L5 contro L4: 50.8% (intervallo di confidenza al 95% ±2.2 punti): statisticamente un pareggio. L4 esplora quasi tutta la partita (al massimo 6 mosse), quindi il margine del solver esatto è piccolo; L5 resta il migliore contro i livelli inferiori.
- **3-6 giocatori:** a 3-4 giocatori i livelli alti superano la quota equa; a 5-6 giocatori i risultati sono quasi uniformi perché ognuno muove in media meno di una volta (partite ≤ 6 mosse): conta l’ordine di turno più dell’abilità.
- I risultati sono limitati dal vantaggio del primo giocatore: da molte posizioni iniziali anche il gioco perfetto perde (vedi report di bilanciamento), quindi nessun livello può vincere il 100% delle partite.

## 1. Due giocatori — variante «Aggancio singolo» (stopOnFirstLock)

Percentuale di vittorie del livello in riga contro il livello in colonna (2000 partite per coppia, metà con ciascun livello nel primo posto).

| Riga contro colonna | L1 Cucciolo | L2 Esploratore | L3 Stratega | L4 Sciamano | L5 Maestro |
|---|---|---|---|---|---|
| **L1 Cucciolo** | — | 38.4% | 23.3% | 20.2% | 17.0% |
| **L2 Esploratore** | 61.6% | — | 31.8% | 25.3% | 22.9% |
| **L3 Stratega** | 76.8% | 68.2% | — | 38.8% | 39.1% |
| **L4 Sciamano** | 79.8% | 74.8% | 61.3% | — | 49.2% |
| **L5 Maestro** | 83.0% | 77.0% | 60.9% | 50.8% | — |

Punteggio complessivo (tutte le partite contro gli altri livelli):

| Livello | Partite | Vittorie | Percentuale |
|---|---|---|---|
| L1 Cucciolo | 8000 | 1977 | 24.7% |
| L2 Esploratore | 8000 | 2832 | 35.4% |
| L3 Stratega | 8000 | 4456 | 55.7% |
| L4 Sciamano | 8000 | 5300 | 66.3% |
| L5 Maestro | 8000 | 5435 | 67.9% |

| Coppia | Partite | Mosse medie | Scatti medi per partita | Collegamenti per mossa | Fusioni per mossa | Vittorie di chi muove per primo |
|---|---|---|---|---|---|---|
| L1 – L2 | 2000 | 4.73 | 12.1 | 1.06 | 0.66 | 49.2% |
| L1 – L3 | 2000 | 4.60 | 11.8 | 1.09 | 0.66 | 49.3% |
| L1 – L4 | 2000 | 4.57 | 11.8 | 1.10 | 0.67 | 52.8% |
| L1 – L5 | 2000 | 4.54 | 11.5 | 1.11 | 0.71 | 54.1% |
| L2 – L3 | 2000 | 4.78 | 12.5 | 1.05 | 0.62 | 46.9% |
| L2 – L4 | 2000 | 4.73 | 12.4 | 1.06 | 0.63 | 53.1% |
| L2 – L5 | 2000 | 4.70 | 12.3 | 1.06 | 0.66 | 55.4% |
| L3 – L4 | 2000 | 4.70 | 12.6 | 1.06 | 0.62 | 60.8% |
| L3 – L5 | 2000 | 4.67 | 12.2 | 1.07 | 0.65 | 60.4% |
| L4 – L5 | 2000 | 4.59 | 12.2 | 1.09 | 0.68 | 69.0% |

## 2. Due giocatori — regolamento base

500 partite per coppia.

| Riga contro colonna | L1 Cucciolo | L2 Esploratore | L3 Stratega | L4 Sciamano | L5 Maestro |
|---|---|---|---|---|---|
| **L1 Cucciolo** | — | 3.4% | 4.4% | 4.8% | 4.8% |
| **L2 Esploratore** | 96.6% | — | 51.2% | 47.8% | 46.4% |
| **L3 Stratega** | 95.6% | 48.8% | — | 46.2% | 47.6% |
| **L4 Sciamano** | 95.2% | 52.2% | 53.8% | — | 50.0% |
| **L5 Maestro** | 95.2% | 53.6% | 52.4% | 50.0% | — |

| Livello | Punteggio complessivo |
|---|---|
| L1 Cucciolo | 4.3% |
| L2 Esploratore | 60.5% |
| L3 Stratega | 59.5% |
| L4 Sciamano | 62.8% |
| L5 Maestro | 62.8% |

| Coppia | Partite | Mosse medie | Scatti medi per partita | Collegamenti per mossa | Fusioni per mossa | Vittorie di chi muove per primo |
|---|---|---|---|---|---|---|
| L1 – L2 | 500 | 1.44 | 9.3 | 3.51 | 2.62 | 55.8% |
| L1 – L3 | 500 | 1.42 | 9.2 | 3.58 | 2.68 | 58.2% |
| L1 – L4 | 500 | 1.41 | 9.3 | 3.57 | 2.67 | 58.8% |
| L1 – L5 | 500 | 1.44 | 9.4 | 3.51 | 2.61 | 56.0% |
| L2 – L3 | 500 | 1.00 | 8.6 | 5.06 | 3.91 | 100.0% |
| L2 – L4 | 500 | 1.00 | 8.5 | 5.04 | 3.88 | 100.0% |
| L2 – L5 | 500 | 1.00 | 8.3 | 4.99 | 3.82 | 100.0% |
| L3 – L4 | 500 | 1.00 | 8.4 | 4.97 | 3.83 | 100.0% |
| L3 – L5 | 500 | 1.00 | 8.5 | 4.97 | 3.83 | 100.0% |
| L4 – L5 | 500 | 1.00 | 8.3 | 4.97 | 3.80 | 100.0% |

## 3. Tre-sei giocatori

1500 partite circa per configurazione nella variante, meno nel regolamento base; ordine di turno casuale (seedato) a ogni partita. Percentuale di vittorie per concorrente; la quota «equa» è 1/N.

| Configurazione | Regole | Vittorie per concorrente | Mosse medie | Fusioni per mossa | Vince chi muove per primo |
|---|---|---|---|---|---|
| 3 giocatori: L1, L3, L5 | variante | L1: 23.3%, L3: 36.7%, L5: 40.1% | 4.56 | 0.69 | 36.6% |
| 3 giocatori: L1, L3, L5 | base | L1: 2.7%, L3: 46.9%, L5: 50.4% | 1.29 | 2.90 | 71.5% |
| 3 giocatori: L2, L4, L5 | variante | L2: 24.2%, L4: 36.3%, L5: 39.5% | 4.74 | 0.65 | 31.1% |
| 3 giocatori: L2, L4, L5 | base | L2: 36.0%, L4: 33.1%, L5: 30.9% | 1.00 | 3.89 | 100.0% |
| 4 giocatori: L1, L2, L4, L5 | variante | L1: 21.6%, L2: 22.8%, L4: 27.1%, L5: 28.5% | 4.77 | 0.66 | 43.7% |
| 4 giocatori: L1, L2, L4, L5 | base | L1: 1.6%, L2: 36.8%, L4: 28.2%, L5: 33.3% | 1.25 | 3.03 | 75.3% |
| 5 giocatori: L1, L2, L3, L4, L5 | variante | L1: 16.8%, L2: 22.4%, L3: 17.9%, L4: 20.1%, L5: 22.7% | 4.82 | 0.66 | 27.9% |
| 5 giocatori: L1, L2, L3, L4, L5 | base | L1: 0.5%, L2: 25.1%, L3: 27.2%, L4: 24.5%, L5: 22.7% | 1.18 | 3.21 | 82.4% |
| 6 giocatori: L1, L2, L3, L4, L5, L5 | variante | L1: 15.5%, L2: 17.9%, L3: 15.7%, L4: 17.4%, L5: 16.5%, L5: 16.9% | 4.73 | 0.67 | 0.4% |
| 6 giocatori: L1, L2, L3, L4, L5, L5 | base | L1: 1.6%, L2: 20.7%, L3: 18.5%, L4: 20.7%, L5: 18.8%, L5: 19.6% | 1.16 | 3.26 | 84.1% |
| 6 giocatori: un L5 contro cinque L1 | variante | L5: 17.6%, L1: 17.9%, L1: 16.0%, L1: 16.7%, L1: 16.9%, L1: 14.8% | 4.47 | 0.71 | 0.1% |
| 6 giocatori: un L5 contro cinque L1 | base | L5: 46.2%, L1: 11.6%, L1: 9.9%, L1: 11.0%, L1: 11.0%, L1: 10.2% | 2.30 | 1.50 | 22.8% |
| 6 giocatori: un L1 contro cinque L5 | variante | L1: 16.8%, L5: 17.2%, L5: 16.0%, L5: 15.3%, L5: 17.1%, L5: 17.5% | 4.44 | 0.70 | 0.2% |
| 6 giocatori: un L1 contro cinque L5 | base | L1: 0.8%, L5: 21.0%, L5: 21.2%, L5: 18.0%, L5: 19.4%, L5: 19.6% | 1.19 | 3.03 | 81.5% |

Nota: nelle configurazioni con più bot dello stesso livello la percentuale è per singolo concorrente.

**Lettura.** A 3-4 giocatori i livelli alti vincono più della quota equa e i livelli bassi meno. A 5-6 giocatori le percentuali si appiattiscono attorno a 1/N, anche nella configurazione «un L5 contro cinque L1»: le partite durano al massimo 6 mosse, quindi ogni giocatore muove in media meno di una volta e a decidere è soprattutto l’ordine di turno, non l’abilità. È un limite del regolamento con molti giocatori (vedi docs/game-balance-report.md), non un difetto dei bot: non è stata simulata una differenza di forza che il gioco non consente.

Un primo benchmark con i posti soltanto ruotati (ordine ciclico fisso) mostrava i livelli 1-2 sopra i livelli 3-5 a 5 giocatori: era un artefatto del metodo, perché ogni concorrente seguiva sempre lo stesso avversario. Con l’ordine casuale l’effetto scompare.

## 4. Tempi di calcolo

Tempo per mossa con cache calde (come dopo la prima mossa nel Web Worker), in millisecondi:

| Livello | Regole | Mosse misurate | Media | 95° percentile | Massimo |
|---|---|---|---|---|---|
| L1 | variante | 30699 | 0.01 | 0.02 | 2.2 |
| L2 | variante | 25039 | 0.01 | 0.03 | 3.7 |
| L3 | variante | 23839 | 0.03 | 0.08 | 1.1 |
| L4 | variante | 26034 | 0.09 | 0.35 | 1.8 |
| L5 | variante | 36409 | 0.01 | 0.04 | 3.1 |
| L1 | base | 943 | 0.05 | 0.08 | 0.7 |
| L2 | base | 1210 | 0.02 | 0.03 | 1.0 |
| L3 | base | 1191 | 0.02 | 0.04 | 0.5 |
| L4 | base | 1256 | 0.15 | 0.36 | 1.2 |
| L5 | base | 1256 | 0.01 | 0.04 | 0.5 |

Prima mossa a freddo (cache vuote, caso peggiore percepito dal giocatore):

| Livello | Situazione | Media | Massimo |
|---|---|---|---|
| L4 | variante, 2 giocatori | 0.2 ms | 0.8 ms |
| L5 | variante, 2 giocatori | 0.1 ms | 0.3 ms |
| L3 | variante, 3 giocatori | 0.0 ms | 0.1 ms |
| L4 | variante, 3 giocatori | 0.1 ms | 0.4 ms |
| L5 | variante, 3 giocatori | 0.1 ms | 0.2 ms |
| L4 | base, 2 giocatori | 0.3 ms | 0.8 ms |
| L5 | base, 2 giocatori | 0.0 ms | 0.0 ms |

I tempi sono misurati su Node in questo ambiente di sviluppo; su smartphone di fascia media ci si aspetta un fattore 3-10 più lento, comunque sotto il secondo. I livelli 4 e 5 girano comunque in un Web Worker con budget di tempo (1,2 s) e di nodi (60 000).

## 5. Come leggere questi numeri

- **Differenze tra livelli.** Gli algoritmi sono realmente diversi (vedi `src/domain/ai/botFactory.ts`): casuale per gruppo (L1), euristica a 1 ply con controllo della risposta (L2), look-ahead a 2 semimosse (L3), iterative deepening alpha-beta / paranoid con tabella di trasposizione (L4), solver esatto (L5).
- **Spazio degli stati piccolo.** Le partite durano al massimo 6 mosse e le posizioni sono 46 656: anche L3-L4 vedono quasi tutta la partita, quindi la distanza tra L3, L4 e L5 è piccola. È una proprietà del gioco, non un difetto dei bot: non abbiamo introdotto errori artificiali per gonfiare le differenze.
- **Multigiocatore.** Con 3-6 giocatori l’esito dipende molto da chi «regala» la vittoria a chi (kingmaking). L4 usa la ricerca paranoid (prudente), L5 Max-n esatto con spareggio uniforme: nessuno dei due può garantire la vittoria contro avversari che non seguono il modello.
- **Regolamento base.** Tutti i bot dal livello 2 in su trovano sempre la vittoria immediata, quindi vince chi muove per primo: vedi la proposta di variante in docs/game-balance-report.md.

## Riproducibilità

- `npm run bench:bots` rigenera questo file (variabile `BENCH_GAMES` per cambiare il numero di partite per coppia, default 2000).
- Il laboratorio in-app (`#/lab`, visibile in sviluppo o con `?dev=1`) esegue tornei personalizzati nel Web Worker.
