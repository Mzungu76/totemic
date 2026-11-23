# TOTEM — Benchmark dei bot

> Generato da `npm run bench:bots` (scripts/botBenchmark.ts) il 2026-11-23. Risultati reali di questa esecuzione: 500 partite per ogni coppia di livelli, seed diversi per ogni partita, posti alternati. Durata totale: 189 s su Node v22.23.5.

Regolamento: blocchi appoggiati (ruotano anche quelli sopra), blocchi allineati solidali, blocco inferiore bloccato sul Fuoco Sacro, rotazione che si ferma all’allineamento; vince chi crea l’ultimo collegamento. Il gioco è equivalente al Nim (docs/game-balance-report.md).

## Sintesi

- **Ordine di forza monotono.** Punteggio complessivo contro tutti gli altri livelli: L1 10.4%, L2 29.9%, L3 38.6%, L4 73.5%, L5 97.5%.
- **Scontro diretto L5 contro L4:** 91.6% per L5 (intervallo di confidenza al 95% ±2.4 punti): L5 è significativamente più forte.
- **L5 contro L1:** 99.8% per L5. Il Maestro gioca la strategia ottima del Nim: perde solo quando parte da una posizione persa e l’avversario non sbaglia mai.
- Le partite durano molte mosse (fino a 30), quindi la profondità di ricerca conta: L3 vede 2 semimosse, L4 fino a 6 con potatura, L5 calcola fino alla fine.

## 1. Due giocatori

Percentuale di vittorie del livello in riga contro quello in colonna (500 partite per coppia, metà con ciascun livello nel primo posto).

| Riga contro colonna | L1 Cucciolo | L2 Esploratore | L3 Stratega | L4 Sciamano | L5 Maestro |
|---|---|---|---|---|---|
| **L1 Cucciolo** | — | 32.0% | 8.6% | 1.0% | 0.2% |
| **L2 Esploratore** | 68.0% | — | 45.4% | 5.0% | 1.4% |
| **L3 Stratega** | 91.4% | 54.6% | — | 8.4% | 0.2% |
| **L4 Sciamano** | 99.0% | 95.0% | 91.6% | — | 8.4% |
| **L5 Maestro** | 99.8% | 98.6% | 99.8% | 91.6% | — |

| Livello | Partite | Vittorie | Punteggio |
|---|---|---|---|
| L1 Cucciolo | 2000 | 209 | 10.4% |
| L2 Esploratore | 2000 | 599 | 29.9% |
| L3 Stratega | 2000 | 773 | 38.6% |
| L4 Sciamano | 2000 | 1470 | 73.5% |
| L5 Maestro | 2000 | 1949 | 97.5% |

| Coppia | Partite | Mosse medie | Scatti medi per partita | Collegamenti per mossa | Fusioni per mossa | Vittorie di chi muove per primo |
|---|---|---|---|---|---|---|
| L1 – L2 | 500 | 11.36 | 15.2 | 0.45 | 0.24 | 48.8% |
| L1 – L3 | 500 | 11.17 | 15.2 | 0.45 | 0.25 | 52.0% |
| L1 – L4 | 500 | 10.07 | 15.3 | 0.50 | 0.28 | 53.4% |
| L1 – L5 | 500 | 8.84 | 15.3 | 0.57 | 0.31 | 51.0% |
| L2 – L3 | 500 | 14.46 | 15.0 | 0.35 | 0.20 | 47.0% |
| L2 – L4 | 500 | 13.04 | 15.0 | 0.39 | 0.22 | 52.0% |
| L2 – L5 | 500 | 11.37 | 14.8 | 0.44 | 0.24 | 54.6% |
| L3 – L4 | 500 | 13.15 | 14.7 | 0.38 | 0.21 | 52.6% |
| L3 – L5 | 500 | 11.64 | 14.5 | 0.43 | 0.23 | 52.6% |
| L4 – L5 | 500 | 12.36 | 15.0 | 0.40 | 0.22 | 57.2% |

«Fusioni per mossa» conta le mosse che uniscono un gruppo a un gruppo sottostante ancora libero.

## 2. Tre-sei giocatori

250 partite per configurazione, ordine di turno casuale (seedato) a ogni partita. Percentuale di vittorie per concorrente; la quota «equa» è 1/N.

| Configurazione | Vittorie per concorrente | Mosse medie | Vince chi muove per primo |
|---|---|---|---|
| 3 giocatori: L1, L3, L5 | L1: 9.6%, L3: 32.8%, L5: 57.6% | 8.7 | 40.0% |
| 3 giocatori: L2, L4, L5 | L2: 15.6%, L4: 41.6%, L5: 42.8% | 11.4 | 35.6% |
| 4 giocatori: L1, L2, L4, L5 | L1: 12.4%, L2: 18.8%, L4: 26.0%, L5: 42.8% | 11.2 | 26.8% |
| 5 giocatori: L1, L2, L3, L4, L5 | L1: 10.8%, L2: 23.2%, L3: 22.4%, L4: 24.0%, L5: 19.6% | 10.6 | 20.8% |
| 6 giocatori: L1, L2, L3, L4, L5, L5 | L1: 10.8%, L2: 15.2%, L3: 12.0%, L4: 18.4%, L5: 19.2%, L5: 24.4% | 10.7 | 16.8% |
| 6 giocatori: un L5 contro cinque L1 | L5: 28.4%, L1: 14.8%, L1: 15.6%, L1: 14.8%, L1: 13.6%, L1: 12.8% | 8.4 | 15.2% |
| 6 giocatori: un L1 contro cinque L5 | L1: 6.4%, L5: 19.6%, L5: 20.4%, L5: 18.8%, L5: 16.8%, L5: 18.0% | 8.7 | 24.4% |

Nota: con più bot dello stesso livello la percentuale è per singolo concorrente. Con più di due giocatori nessuna strategia garantisce la vittoria (kingmaking): L4 usa la ricerca paranoid, L5 Max-n esatto con spareggio contro avversari imperfetti.

## 3. Tempi di calcolo

Tempo per mossa con cache calde (come dopo le prime mosse nel Web Worker), in millisecondi:

| Livello | Mosse misurate | Media | 95° percentile | Massimo |
|---|---|---|---|---|
| L1 | 14379 | 0.02 | 0.03 | 4.1 |
| L2 | 14941 | 0.02 | 0.06 | 20.9 |
| L3 | 14130 | 0.16 | 0.55 | 7.8 |
| L4 | 15026 | 11.94 | 70.51 | 178.8 |
| L5 | 17645 | 0.17 | 0.07 | 271.2 |

Prima mossa a freddo (cache vuote, caso peggiore percepito dal giocatore):

| Livello | Situazione | Media | Massimo |
|---|---|---|---|
| L4 | 2 giocatori | 18.0 ms | 107.9 ms |
| L5 | 2 giocatori | 2.6 ms | 31.8 ms |
| L2 | 4 giocatori | 0.0 ms | 0.2 ms |
| L3 | 4 giocatori | 0.2 ms | 1.0 ms |
| L4 | 4 giocatori | 9.9 ms | 54.8 ms |
| L5 | 4 giocatori | 9.4 ms | 80.9 ms |

Misure su Node in ambiente di sviluppo; su smartphone di fascia media ci si aspetta un fattore 3-10. I bot girano in un Web Worker; L4 ha un budget di 60 000 nodi e 1,2 s.

## Riproducibilità

- `npm run bench:bots` rigenera questo file (`BENCH_GAMES` = partite per coppia, default 500).
- Il laboratorio in-app (`#/lab`, in sviluppo o con `?dev=1`) esegue tornei personalizzati nel Web Worker.
