# Identità segrete — simulazione

Generato da `npm run sim:secret` (400 partite per misura). I bot vedono solo ciò che vede un giocatore. **I bot sono semplici e molto coerenti**: i giocatori reali bluffano meglio e peggio, quindi i numeri danno l'ordine di grandezza, non il verdetto.

## 1. Solo punti (accuse disattivate): chi vince, per posizione iniziale della testa

Bot L2 (avidi). Percentuale di vittorie delle teste che partono in quella posizione (base → cima). Con N giocatori il valore equo è 100/N %.

| Valori | Giocatori | base | 2ª | 3ª | 4ª | 5ª | cima | Vittorie per posto | Turni | Segnalino |
|---|---|---|---|---|---|---|---|---|---|---|
| 6-5-4-3-2-1 | 2 | 50% | 64% | 62% | 52% | 37% | 34% | 59%/41% | 19 | 70% |
| 6-5-4-3-2-1 | 3 | 45% | 56% | 56% | 32% | 9% | 1% | 40%/30%/30% | 23 | 61% |
| 6-5-4-3-2-1 | 4 | 37% | 47% | 46% | 18% | 3% | 0% | 32%/23%/27%/19% | 26 | 55% |
| 6-3-2-2-1-1 | 2 | 75% | 53% | 49% | 32% | 44% | 47% | 63%/38% | 19 | 62% |
| 6-3-2-2-1-1 | 3 | 79% | 45% | 24% | 30% | 11% | 10% | 37%/31%/32% | 22 | 66% |
| 6-3-2-2-1-1 | 4 | 82% | 31% | 18% | 17% | 3% | 1% | 32%/23%/26%/19% | 24 | 69% |
| 6-5-4-3-3-3 | 2 | 39% | 54% | 44% | 68% | 53% | 39% | 55%/46% | 19 | 67% |
| 6-5-4-3-3-3 | 3 | 35% | 42% | 33% | 26% | 34% | 31% | 44%/30%/27% | 24 | 58% |
| 6-5-4-3-3-3 | 4 | 29% | 39% | 32% | 13% | 14% | 23% | 34%/22%/24%/20% | 27 | 43% |

## 2. Con l'accusa: quanto decide la partita

Bot che deducono le identità (L3), che deducono e si mascherano in modo semplice (L4) e che **bluffano** (L5: tengono il conto di quanto gli altri sospettano di loro e scelgono mosse che li tengono ambigui, anche rinunciando a punti). «Eliminazione» = partita decisa da un'accusa (ultimo sopravvissuto). Regola di base: accusa sbagliata = elimina chi accusa.

| Variante | Bot | Giocatori | Turni medi | 1ª accusa (turno) | Accuse giuste/sbagliate | Decise da eliminazione | Vince il posto 1 |
|---|---|---|---|---|---|---|---|
| base (punti: si ferma) | L3 | 2 | 6.9 | 4.6 | 332/0 | 83% | 43% |
| base (punti: si ferma) | L3 | 3 | 10.2 | 4.5 | 682/0 | 74% | 26% |
| base (punti: si ferma) | L3 | 4 | 13.0 | 4.7 | 1032/0 | 69% | 18% |
| base (punti: si ferma) | L4 | 2 | 7.6 | 4.6 | 308/0 | 77% | 47% |
| base (punti: si ferma) | L4 | 3 | 10.9 | 4.9 | 640/1 | 69% | 27% |
| base (punti: si ferma) | L4 | 4 | 13.9 | 5.1 | 976/1 | 63% | 21% |
| base (punti: si ferma) | L5 | 2 | 17.6 | 8.9 | 49/66 | 29% | 60% |
| base (punti: si ferma) | L5 | 3 | 22.8 | 11.6 | 105/87 | 15% | 36% |
| base (punti: si ferma) | L5 | 4 | 24.8 | 13.9 | 193/95 | 10% | 28% |
| punti anche in attraversamento | L3 | 2 | 8.6 | 5.8 | 320/0 | 80% | 45% |
| punti anche in attraversamento | L3 | 3 | 12.0 | 6.6 | 662/0 | 73% | 30% |
| punti anche in attraversamento | L3 | 4 | 14.7 | 7.0 | 1022/0 | 67% | 18% |
| punti anche in attraversamento | L4 | 2 | 11.1 | 7.3 | 206/62 | 67% | 53% |
| punti anche in attraversamento | L4 | 3 | 16.2 | 8.9 | 447/66 | 53% | 34% |
| punti anche in attraversamento | L4 | 4 | 19.0 | 10.0 | 757/55 | 49% | 28% |
| punti anche in attraversamento | L5 | 2 | 19.0 | 10.3 | 56/22 | 20% | 58% |
| punti anche in attraversamento | L5 | 3 | 22.7 | 13.6 | 166/48 | 12% | 40% |
| punti anche in attraversamento | L5 | 4 | 24.1 | 14.7 | 351/69 | 15% | 30% |
| solo teste con ≥6 punti | L3 | 2 | 8.0 | 4.5 | 301/0 | 75% | 47% |
| solo teste con ≥6 punti | L3 | 3 | 11.3 | 4.7 | 655/0 | 68% | 28% |
| solo teste con ≥6 punti | L3 | 4 | 15.0 | 4.8 | 975/0 | 59% | 22% |
| solo teste con ≥6 punti | L4 | 2 | 8.6 | 4.5 | 282/0 | 71% | 52% |
| solo teste con ≥6 punti | L4 | 3 | 12.5 | 5.0 | 601/0 | 62% | 29% |
| solo teste con ≥6 punti | L4 | 4 | 16.2 | 5.2 | 898/0 | 51% | 23% |
| solo teste con ≥6 punti | L5 | 2 | 18.1 | 8.3 | 28/65 | 23% | 62% |
| solo teste con ≥6 punti | L5 | 3 | 23.2 | 11.3 | 78/88 | 13% | 35% |
| solo teste con ≥6 punti | L5 | 4 | 25.0 | 13.7 | 152/96 | 8% | 29% |
| attraversamento + ≥6 punti | L3 | 2 | 10.5 | 6.2 | 279/0 | 70% | 52% |
| attraversamento + ≥6 punti | L3 | 3 | 13.8 | 6.9 | 603/0 | 61% | 33% |
| attraversamento + ≥6 punti | L3 | 4 | 16.5 | 7.1 | 953/0 | 56% | 24% |
| attraversamento + ≥6 punti | L4 | 2 | 16.1 | 7.4 | 126/1 | 32% | 67% |
| attraversamento + ≥6 punti | L4 | 3 | 20.3 | 9.5 | 339/6 | 26% | 35% |
| attraversamento + ≥6 punti | L4 | 4 | 23.3 | 10.0 | 559/3 | 20% | 34% |
| attraversamento + ≥6 punti | L5 | 2 | 19.6 | 10.5 | 42/19 | 15% | 60% |
| attraversamento + ≥6 punti | L5 | 3 | 22.9 | 13.5 | 153/50 | 11% | 40% |
| attraversamento + ≥6 punti | L5 | 4 | 24.4 | 14.7 | 329/69 | 13% | 30% |
| una sola accusa a testa | L3 | 2 | 6.9 | 4.6 | 332/0 | 83% | 43% |
| una sola accusa a testa | L3 | 3 | 12.6 | 4.5 | 618/0 | 58% | 31% |
| una sola accusa a testa | L3 | 4 | 19.8 | 4.7 | 803/0 | 13% | 23% |
| una sola accusa a testa | L4 | 2 | 7.6 | 4.6 | 308/0 | 77% | 47% |
| una sola accusa a testa | L4 | 3 | 13.0 | 4.9 | 585/0 | 55% | 30% |
| una sola accusa a testa | L4 | 4 | 20.2 | 5.1 | 761/0 | 9% | 24% |
| una sola accusa a testa | L5 | 2 | 17.6 | 8.9 | 49/66 | 29% | 60% |
| una sola accusa a testa | L5 | 3 | 23.2 | 11.6 | 95/83 | 12% | 38% |
| una sola accusa a testa | L5 | 4 | 24.9 | 13.9 | 179/93 | 8% | 29% |

## 3. L'abilità conta?

2 giocatori, posti alternati, regole di base. Percentuale di vittorie del livello in riga contro quello in colonna.

| | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| L1 | — | 0% | 8% | 9% | 12% |
| L2 | 100% | — | 13% | 14% | 24% |
| L3 | 92% | 87% | — | 50% | 26% |
| L4 | 92% | 86% | 53% | — | 27% |
| L5 | 90% | 78% | 77% | 74% | — |

## 4. Quanti round nella fase libera

Bot L5 (bluffano), regole di base. Un round = ogni giocatore vivo agisce una volta. Finiti i round il segnalino scatta da solo. «Per tempo» = % di partite che arrivano al limite; «azioni» = azioni totali per partita (tutti i giocatori, finale incluso); p90 = il 10% delle partite più lunghe. I valori consigliati (8 / 7 / 6 round per 2 / 3 / 4 giocatori) sono in grassetto.

| Giocatori | Round | Per tempo | Decise da eliminazione | Azioni medie | Azioni p90 | Azioni del finale |
|---|---|---|---|---|---|---|
| 2 | 4 | 66% | 12% | 14.3 | 19 | 7.1 |
| 2 | 6 | 55% | 21% | 15.9 | 23 | 6.3 |
| **2** | **8** | 39% | 30% | 17.3 | 26 | 5.7 |
| 2 | 10 | 29% | 37% | 18.1 | 29 | 5.2 |
| 2 | 12 | 23% | 41% | 18.8 | 33 | 4.8 |
| 3 | 4 | 70% | 6% | 18.3 | 23 | 7.7 |
| 3 | 6 | 52% | 12% | 21.5 | 29 | 7.2 |
| 3 | 8 | 39% | 18% | 23.5 | 33 | 6.7 |
| 3 | 10 | 27% | 27% | 24.5 | 38 | 6.0 |
| 3 | 12 | 20% | 31% | 25.5 | 43 | 5.8 |
| 4 | 4 | 62% | 7% | 20.9 | 26 | 7.3 |
| **4** | **6** | 42% | 11% | 24.4 | 33 | 7.0 |
| 4 | 8 | 27% | 18% | 26.4 | 39 | 6.7 |
| 4 | 10 | 17% | 24% | 27.2 | 43 | 6.1 |
| 4 | 12 | 11% | 27% | 27.6 | 46 | 5.9 |

_Tempo di calcolo: 112 s._

## 5. Cinque e sei giocatori

Bot L5, 200 partite per misura, regole di base. Con 6 giocatori tutte le teste hanno un proprietario: nessun depistaggio dalle teste «senza padrone» e le identità sono una permutazione, quindi ogni eliminazione fornisce informazione agli altri. Round scelti per avere circa il 40% di partite che arrivano al limite.

| Giocatori | Round | Per tempo | Decise da eliminazione | Azioni medie | Azioni p90 | Accuse giuste/sbagliate |
|---|---|---|---|---|---|---|
| 5 | 4 | 53% | 5% | 23.3 | 30 | 104/36 |
| **5** | **5** | 43% | 6% | 25.3 | 34 | 136/41 |
| 5 | 6 | 34% | 11% | 26.5 | 38 | 167/55 |
| 6 | 3 | 64% | 4% | 22.4 | 27 | 202/13 |
| **6** | **4** | 45% | 11% | 24.4 | 31 | 331/17 |
| 6 | 5 | 24% | 28% | 25.1 | 37 | 437/17 |

Consiglio: **5 round con 5 giocatori, 4 con 6**. Con 6 giocatori ogni round è lungo (6 azioni), quindi l'attesa tra un turno e il prossimo è la cosa da curare nell'interfaccia (mostrare cosa fanno gli altri).
