# TOTEM — Benchmark dei bot

> Generato da `npm run bench:bots` (scripts/botBenchmark.ts) il 2026-11-23. Risultati reali di questa esecuzione: 400 partite per ogni coppia di livelli, seed diversi per ogni partita, posti alternati. Durata totale: 185 s su Node v22.23.5.

Chi inizia: il giocatore al posto 2 guarda il Totem e sceglie chi muove per primo (ogni bot con la strategia del proprio livello). Regolamento: blocchi appoggiati (ruotano anche quelli sopra), blocchi allineati solidali, blocco inferiore bloccato sul Fuoco Sacro, rotazione che si ferma all’allineamento; vince chi crea l’ultimo collegamento. Il gioco è equivalente al Nim (docs/game-balance-report.md).

## Sintesi

- **Ordine di forza monotono.** Punteggio complessivo contro tutti gli altri livelli: L1 10.3%, L2 29.3%, L3 39.8%, L4 72.6%, L5 98.1%.
- **Scontro diretto L5 contro L4:** 94.3% per L5 (intervallo di confidenza al 95% ±2.3 punti): L5 è significativamente più forte.
- **L5 contro L1:** 99.8% per L5. Il Maestro gioca la strategia ottima del Nim: perde solo quando parte da una posizione persa e l’avversario non sbaglia mai.
- **Peso della scelta di chi inizia** (stesso livello da entrambi i lati, 200 partite): vince chi sceglie L1 44.5%, L2 53.0%, L3 49.5%, L4 59.5%, L5 100.0%. Il livello 5 sceglie sempre il lato vincente, quindi a pari livello il secondo giocatore vince sempre; tra livelli diversi conta di più l'abilità di gioco (colonna «Vince chi ha scelto» attorno al 50%).
- Le partite durano molte mosse (fino a 30), quindi la profondità di ricerca conta: L3 vede 2 semimosse, L4 fino a 6 con potatura, L5 calcola fino alla fine.

## 1. Due giocatori

Percentuale di vittorie del livello in riga contro quello in colonna (400 partite per coppia, metà con ciascun livello nel primo posto).

| Riga contro colonna | L1 Cucciolo | L2 Esploratore | L3 Stratega | L4 Sciamano | L5 Maestro |
|---|---|---|---|---|---|
| **L1 Cucciolo** | — | 32.0% | 8.5% | 0.5% | 0.3% |
| **L2 Esploratore** | 68.0% | — | 42.5% | 5.5% | 1.0% |
| **L3 Stratega** | 91.5% | 57.5% | — | 9.3% | 0.8% |
| **L4 Sciamano** | 99.5% | 94.5% | 90.8% | — | 5.8% |
| **L5 Maestro** | 99.8% | 99.0% | 99.3% | 94.3% | — |

| Livello | Partite | Vittorie | Punteggio |
|---|---|---|---|
| L1 Cucciolo | 1600 | 165 | 10.3% |
| L2 Esploratore | 1600 | 468 | 29.3% |
| L3 Stratega | 1600 | 636 | 39.8% |
| L4 Sciamano | 1600 | 1162 | 72.6% |
| L5 Maestro | 1600 | 1569 | 98.1% |

| Coppia | Partite | Mosse medie | Scatti medi per partita | Collegamenti per mossa | Fusioni per mossa | Vince chi ha scelto chi inizia |
|---|---|---|---|---|---|---|
| L1 – L2 | 400 | 11.39 | 15.1 | 0.44 | 0.24 | 53.0% |
| L1 – L3 | 400 | 11.30 | 15.2 | 0.45 | 0.24 | 51.0% |
| L1 – L4 | 400 | 10.00 | 15.2 | 0.51 | 0.28 | 50.5% |
| L1 – L5 | 400 | 8.80 | 15.4 | 0.57 | 0.31 | 50.3% |
| L2 – L3 | 400 | 14.46 | 15.0 | 0.35 | 0.20 | 50.5% |
| L2 – L4 | 400 | 12.98 | 15.0 | 0.39 | 0.21 | 49.0% |
| L2 – L5 | 400 | 11.39 | 14.9 | 0.44 | 0.25 | 51.0% |
| L3 – L4 | 400 | 13.12 | 14.7 | 0.38 | 0.21 | 48.8% |
| L3 – L5 | 400 | 11.59 | 14.5 | 0.43 | 0.24 | 50.8% |
| L4 – L5 | 400 | 12.44 | 15.2 | 0.40 | 0.22 | 55.8% |

«Fusioni per mossa» conta le mosse che uniscono un gruppo a un gruppo sottostante ancora libero.

## 2. Tre-sei giocatori

200 partite per configurazione, ordine di turno casuale (seedato) a ogni partita. Percentuale di vittorie per concorrente; la quota «equa» è 1/N.

| Configurazione | Vittorie per concorrente | Mosse medie | Vince chi sceglie chi inizia |
|---|---|---|---|
| 3 giocatori: L1, L3, L5 | L1: 13.0%, L3: 31.5%, L5: 55.5% | 8.8 | 34.5% |
| 3 giocatori: L2, L4, L5 | L2: 17.5%, L4: 38.0%, L5: 44.5% | 11.4 | 32.5% |
| 4 giocatori: L1, L2, L4, L5 | L1: 12.5%, L2: 18.5%, L4: 30.5%, L5: 38.5% | 11.5 | 26.5% |
| 5 giocatori: L1, L2, L3, L4, L5 | L1: 14.5%, L2: 22.0%, L3: 24.0%, L4: 19.0%, L5: 20.5% | 10.8 | 21.0% |
| 6 giocatori: L1, L2, L3, L4, L5, L5 | L1: 13.0%, L2: 14.0%, L3: 11.5%, L4: 14.5%, L5: 25.0%, L5: 22.0% | 10.9 | 12.5% |
| 6 giocatori: un L5 contro cinque L1 | L5: 28.0%, L1: 16.0%, L1: 13.5%, L1: 9.5%, L1: 15.5%, L1: 17.5% | 8.4 | 18.5% |
| 6 giocatori: un L1 contro cinque L5 | L1: 7.0%, L5: 16.0%, L5: 18.5%, L5: 19.0%, L5: 20.0%, L5: 19.5% | 8.7 | 35.0% |

Nota: con più bot dello stesso livello la percentuale è per singolo concorrente. Con più di due giocatori nessuna strategia garantisce la vittoria (kingmaking): L4 usa la ricerca paranoid, L5 Max-n esatto con spareggio contro avversari imperfetti.

## 3. Tempi di calcolo

Tempo per mossa con cache calde (come dopo le prime mosse nel Web Worker), in millisecondi:

| Livello | Mosse misurate | Media | 95° percentile | Massimo |
|---|---|---|---|---|
| L1 | 11403 | 0.02 | 0.03 | 2.3 |
| L2 | 12124 | 0.02 | 0.06 | 2.0 |
| L3 | 11467 | 0.14 | 0.45 | 3.3 |
| L4 | 11830 | 9.65 | 58.86 | 145.4 |
| L5 | 14269 | 0.15 | 0.06 | 152.5 |

Prima mossa a freddo (cache vuote, caso peggiore percepito dal giocatore):

| Livello | Situazione | Media | Massimo |
|---|---|---|---|
| L4 | 2 giocatori | 10.4 ms | 76.1 ms |
| L5 | 2 giocatori | 3.3 ms | 27.6 ms |
| L2 | 4 giocatori | 0.0 ms | 0.1 ms |
| L3 | 4 giocatori | 0.2 ms | 1.2 ms |
| L4 | 4 giocatori | 9.4 ms | 58.1 ms |
| L5 | 4 giocatori | 4.6 ms | 47.8 ms |

Misure su Node in ambiente di sviluppo; su smartphone di fascia media ci si aspetta un fattore 3-10. I bot girano in un Web Worker; L4 ha un budget di 60 000 nodi e 1,2 s.

## Riproducibilità

- `npm run bench:bots` rigenera questo file (`BENCH_GAMES` = partite per coppia, default 500).
- Il laboratorio in-app (`#/lab`, in sviluppo o con `?dev=1`) esegue tornei personalizzati nel Web Worker.
