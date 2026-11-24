# Identità segrete — simulazione

Generato da `npm run sim:secret` (300 partite per misura). I bot vedono solo ciò che vede un giocatore. **I bot sono semplici e molto coerenti**: i giocatori reali bluffano meglio e peggio, quindi i numeri danno l'ordine di grandezza, non il verdetto.

## 1. Solo punti (accuse disattivate): chi vince, per posizione iniziale della testa

Bot L2 (avidi). Percentuale di vittorie delle teste che partono in quella posizione (base → cima). Con N giocatori il valore equo è 100/N %.

| Valori | Giocatori | base | 2ª | 3ª | 4ª | 5ª | cima | Vittorie per posto | Turni | Segnalino |
|---|---|---|---|---|---|---|---|---|---|---|
| 6-5-4-3-2-1 | 2 | 42% | 68% | 72% | 62% | 36% | 14% | 70%/30% | 23 | 53% |
| 6-5-4-3-2-1 | 3 | 40% | 62% | 55% | 33% | 8% | 0% | 40%/32%/28% | 28 | 42% |
| 6-5-4-3-2-1 | 4 | 37% | 50% | 43% | 18% | 2% | 0% | 34%/23%/28%/16% | 30 | 32% |
| 6-3-2-2-1-1 | 2 | 82% | 52% | 41% | 57% | 33% | 27% | 70%/30% | 23 | 46% |
| 6-3-2-2-1-1 | 3 | 81% | 50% | 21% | 30% | 10% | 5% | 40%/29%/31% | 27 | 47% |
| 6-3-2-2-1-1 | 4 | 83% | 34% | 16% | 14% | 3% | 1% | 34%/22%/28%/16% | 30 | 51% |
| 6-5-4-3-3-3 | 2 | 27% | 50% | 49% | 41% | 58% | 80% | 67%/33% | 23 | 41% |
| 6-5-4-3-3-3 | 3 | 32% | 51% | 34% | 20% | 26% | 36% | 35%/33%/32% | 29 | 25% |
| 6-5-4-3-3-3 | 4 | 33% | 42% | 32% | 9% | 11% | 21% | 37%/18%/31%/14% | 31 | 20% |

## 2. Con l'accusa: quanto decide la partita

Bot che deducono le identità (L3), che deducono e si mascherano in modo semplice (L4) e che **bluffano** (L5: tengono il conto di quanto gli altri sospettano di loro e scelgono mosse che li tengono ambigui, anche rinunciando a punti). «Eliminazione» = partita decisa da un'accusa (ultimo sopravvissuto). Regola di base: accusa sbagliata = elimina chi accusa.

| Variante | Bot | Giocatori | Turni medi | 1ª accusa (turno) | Accuse giuste/sbagliate | Decise da eliminazione | Vince il posto 1 |
|---|---|---|---|---|---|---|---|
| base (punti: si ferma) | L3 | 2 | 5.8 | 4.7 | 297/0 | 99% | 40% |
| base (punti: si ferma) | L3 | 3 | 8.7 | 4.6 | 599/0 | 100% | 23% |
| base (punti: si ferma) | L3 | 4 | 11.3 | 4.8 | 896/0 | 99% | 17% |
| base (punti: si ferma) | L4 | 2 | 6.4 | 4.7 | 288/0 | 96% | 42% |
| base (punti: si ferma) | L4 | 3 | 9.7 | 5.1 | 582/1 | 95% | 25% |
| base (punti: si ferma) | L4 | 4 | 12.7 | 5.1 | 867/1 | 91% | 20% |
| base (punti: si ferma) | L5 | 2 | 19.1 | 9.3 | 59/47 | 35% | 66% |
| base (punti: si ferma) | L5 | 3 | 24.9 | 12.2 | 121/75 | 21% | 37% |
| base (punti: si ferma) | L5 | 4 | 27.8 | 14.5 | 206/96 | 15% | 29% |
| punti anche in attraversamento | L3 | 2 | 7.7 | 5.9 | 285/0 | 95% | 43% |
| punti anche in attraversamento | L3 | 3 | 11.1 | 6.9 | 585/0 | 95% | 24% |
| punti anche in attraversamento | L3 | 4 | 13.4 | 7.1 | 877/0 | 93% | 15% |
| punti anche in attraversamento | L4 | 2 | 10.2 | 7.2 | 197/60 | 86% | 49% |
| punti anche in attraversamento | L4 | 3 | 15.9 | 9.0 | 430/63 | 75% | 33% |
| punti anche in attraversamento | L4 | 4 | 19.3 | 10.3 | 678/61 | 67% | 27% |
| punti anche in attraversamento | L5 | 2 | 20.1 | 10.2 | 61/18 | 26% | 64% |
| punti anche in attraversamento | L5 | 3 | 24.7 | 13.7 | 201/38 | 22% | 39% |
| punti anche in attraversamento | L5 | 4 | 26.1 | 14.8 | 414/77 | 28% | 28% |
| solo teste con ≥6 punti | L3 | 2 | 7.1 | 4.8 | 277/0 | 92% | 43% |
| solo teste con ≥6 punti | L3 | 3 | 10.5 | 4.8 | 567/0 | 90% | 28% |
| solo teste con ≥6 punti | L3 | 4 | 14.0 | 4.9 | 840/0 | 84% | 22% |
| solo teste con ≥6 punti | L4 | 2 | 7.4 | 4.8 | 271/0 | 90% | 45% |
| solo teste con ≥6 punti | L4 | 3 | 11.9 | 5.4 | 543/0 | 84% | 29% |
| solo teste con ≥6 punti | L4 | 4 | 16.3 | 5.2 | 779/0 | 71% | 24% |
| solo teste con ≥6 punti | L5 | 2 | 19.8 | 8.9 | 38/47 | 28% | 69% |
| solo teste con ≥6 punti | L5 | 3 | 25.3 | 12.0 | 97/76 | 18% | 36% |
| solo teste con ≥6 punti | L5 | 4 | 28.2 | 14.4 | 167/98 | 11% | 30% |
| attraversamento + ≥6 punti | L3 | 2 | 9.7 | 6.5 | 256/0 | 85% | 52% |
| attraversamento + ≥6 punti | L3 | 3 | 13.2 | 7.2 | 545/0 | 85% | 30% |
| attraversamento + ≥6 punti | L3 | 4 | 15.1 | 7.2 | 840/0 | 84% | 22% |
| attraversamento + ≥6 punti | L4 | 2 | 16.6 | 7.6 | 132/0 | 44% | 67% |
| attraversamento + ≥6 punti | L4 | 3 | 21.0 | 9.7 | 336/5 | 41% | 33% |
| attraversamento + ≥6 punti | L4 | 4 | 24.5 | 10.2 | 500/5 | 31% | 30% |
| attraversamento + ≥6 punti | L5 | 2 | 20.8 | 10.3 | 50/15 | 22% | 65% |
| attraversamento + ≥6 punti | L5 | 3 | 25.0 | 13.6 | 188/40 | 21% | 39% |
| attraversamento + ≥6 punti | L5 | 4 | 26.5 | 15.0 | 400/77 | 25% | 29% |
| una sola accusa a testa | L3 | 2 | 5.8 | 4.7 | 297/0 | 99% | 40% |
| una sola accusa a testa | L3 | 3 | 11.1 | 4.6 | 578/0 | 93% | 31% |
| una sola accusa a testa | L3 | 4 | 21.5 | 4.8 | 658/0 | 19% | 22% |
| una sola accusa a testa | L4 | 2 | 6.4 | 4.7 | 288/0 | 96% | 42% |
| una sola accusa a testa | L4 | 3 | 11.8 | 5.1 | 569/0 | 90% | 30% |
| una sola accusa a testa | L4 | 4 | 22.0 | 5.1 | 645/0 | 17% | 25% |
| una sola accusa a testa | L5 | 2 | 19.1 | 9.3 | 59/47 | 35% | 66% |
| una sola accusa a testa | L5 | 3 | 25.4 | 12.2 | 109/72 | 16% | 39% |
| una sola accusa a testa | L5 | 4 | 28.1 | 14.5 | 191/91 | 12% | 30% |

## 3. L'abilità conta?

2 giocatori, posti alternati, regole di base. Percentuale di vittorie del livello in riga contro quello in colonna.

| | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| L1 | — | 0% | 12% | 12% | 12% |
| L2 | 100% | — | 1% | 1% | 3% |
| L3 | 89% | 98% | — | 49% | 7% |
| L4 | 89% | 99% | 56% | — | 8% |
| L5 | 87% | 97% | 94% | 91% | — |

## 4. Quanti round nella fase libera

Bot L5 (bluffano), regole di base. Un round = ogni giocatore vivo agisce una volta. Finiti i round il segnalino scatta da solo. «Per tempo» = % di partite che arrivano al limite; «azioni» = azioni totali per partita (tutti i giocatori, finale incluso); p90 = il 10% delle partite più lunghe. I valori consigliati (8 / 7 / 6 round per 2 / 3 / 4 giocatori) sono in grassetto.

| Giocatori | Round | Per tempo | Decise da eliminazione | Azioni medie | Azioni p90 | Azioni del finale |
|---|---|---|---|---|---|---|
| 2 | 4 | 82% | 12% | 15.1 | 19 | 7.3 |
| 2 | 6 | 70% | 24% | 17.0 | 23 | 6.0 |
| **2** | **8** | 55% | 35% | 19.0 | 27 | 5.3 |
| 2 | 10 | 44% | 45% | 20.3 | 30 | 4.5 |
| 2 | 12 | 35% | 55% | 21.3 | 33 | 3.6 |
| 3 | 4 | 85% | 6% | 19.4 | 23 | 7.7 |
| 3 | 6 | 66% | 15% | 23.2 | 29 | 6.8 |
| 3 | 8 | 52% | 24% | 26.0 | 33 | 6.0 |
| 3 | 10 | 40% | 37% | 27.9 | 39 | 4.9 |
| 3 | 12 | 32% | 48% | 30.2 | 45 | 4.3 |
| 4 | 4 | 81% | 8% | 22.3 | 27 | 7.0 |
| **4** | **6** | 61% | 16% | 27.3 | 33 | 6.6 |
| 4 | 8 | 46% | 26% | 30.7 | 41 | 5.8 |
| 4 | 10 | 31% | 41% | 32.4 | 46 | 4.7 |
| 4 | 12 | 25% | 55% | 34.2 | 50 | 3.8 |

_Tempo di calcolo: 98 s._
