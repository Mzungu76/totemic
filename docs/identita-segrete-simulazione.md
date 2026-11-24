# Identità segrete — simulazione

Generato da `npm run sim:secret` (300 partite per misura). I bot vedono solo ciò che vede un giocatore. **I bot sono semplici e molto coerenti**: i giocatori reali bluffano meglio e peggio, quindi i numeri danno l'ordine di grandezza, non il verdetto.

## 1. Solo punti (accuse disattivate): chi vince, per posizione iniziale della testa

Bot L2 (avidi). Percentuale di vittorie delle teste che partono in quella posizione (base → cima). Con N giocatori il valore equo è 100/N %.

| Valori | Giocatori | base | 2ª | 3ª | 4ª | 5ª | cima | Vittorie per posto | Turni |
|---|---|---|---|---|---|---|---|---|---|
| 6-5-4-3-2-1 | 2 | 42% | 67% | 72% | 61% | 37% | 16% | 70%/30% | 25 |
| 6-5-4-3-2-1 | 3 | 40% | 61% | 55% | 33% | 8% | 0% | 39%/31%/30% | 29 |
| 6-5-4-3-2-1 | 4 | 34% | 50% | 44% | 18% | 2% | 0% | 34%/22%/29%/16% | 32 |
| 6-3-2-2-1-1 | 2 | 78% | 50% | 41% | 61% | 36% | 28% | 73%/27% | 25 |
| 6-3-2-2-1-1 | 3 | 79% | 51% | 21% | 30% | 10% | 7% | 38%/30%/32% | 29 |
| 6-3-2-2-1-1 | 4 | 82% | 35% | 16% | 14% | 3% | 1% | 34%/21%/29%/16% | 32 |
| 6-5-4-3-3-3 | 2 | 27% | 49% | 49% | 41% | 59% | 81% | 68%/32% | 25 |
| 6-5-4-3-3-3 | 3 | 30% | 49% | 34% | 20% | 29% | 36% | 34%/34%/32% | 29 |
| 6-5-4-3-3-3 | 4 | 31% | 40% | 34% | 10% | 12% | 23% | 36%/17%/32%/15% | 32 |

## 2. Con l'accusa: quanto decide la partita

Bot che deducono le identità (L3), che deducono e si mascherano in modo semplice (L4) e che **bluffano** (L5: tengono il conto di quanto gli altri sospettano di loro e scelgono mosse che li tengono ambigui, anche rinunciando a punti). «Eliminazione» = partita decisa da un'accusa (ultimo sopravvissuto). Regola di base: accusa sbagliata = elimina chi accusa.

| Variante | Bot | Giocatori | Turni medi | 1ª accusa (turno) | Accuse giuste/sbagliate | Decise da eliminazione | Vince il posto 1 |
|---|---|---|---|---|---|---|---|
| base (punti: si ferma) | L3 | 2 | 5.8 | 4.7 | 298/0 | 99% | 39% |
| base (punti: si ferma) | L3 | 3 | 8.7 | 4.6 | 599/0 | 100% | 22% |
| base (punti: si ferma) | L3 | 4 | 11.3 | 4.8 | 898/0 | 99% | 17% |
| base (punti: si ferma) | L4 | 2 | 6.4 | 4.7 | 288/0 | 96% | 42% |
| base (punti: si ferma) | L4 | 3 | 9.7 | 5.2 | 582/1 | 95% | 24% |
| base (punti: si ferma) | L4 | 4 | 12.8 | 5.1 | 868/1 | 91% | 20% |
| base (punti: si ferma) | L5 | 2 | 19.0 | 9.5 | 67/46 | 38% | 66% |
| base (punti: si ferma) | L5 | 3 | 25.1 | 12.5 | 128/78 | 23% | 36% |
| base (punti: si ferma) | L5 | 4 | 28.5 | 14.9 | 235/98 | 17% | 31% |
| punti anche in attraversamento | L3 | 2 | 7.7 | 6.0 | 286/0 | 95% | 44% |
| punti anche in attraversamento | L3 | 3 | 11.0 | 6.9 | 587/0 | 96% | 23% |
| punti anche in attraversamento | L3 | 4 | 13.3 | 7.1 | 886/0 | 96% | 13% |
| punti anche in attraversamento | L4 | 2 | 10.2 | 7.2 | 199/62 | 87% | 50% |
| punti anche in attraversamento | L4 | 3 | 15.8 | 9.1 | 435/66 | 77% | 31% |
| punti anche in attraversamento | L4 | 4 | 19.1 | 10.4 | 695/68 | 72% | 26% |
| punti anche in attraversamento | L5 | 2 | 20.4 | 10.5 | 71/18 | 30% | 63% |
| punti anche in attraversamento | L5 | 3 | 24.8 | 14.2 | 226/42 | 27% | 37% |
| punti anche in attraversamento | L5 | 4 | 26.5 | 15.2 | 437/85 | 31% | 27% |
| solo teste con ≥6 punti | L3 | 2 | 7.1 | 4.8 | 278/0 | 93% | 43% |
| solo teste con ≥6 punti | L3 | 3 | 10.4 | 4.8 | 574/0 | 93% | 27% |
| solo teste con ≥6 punti | L3 | 4 | 13.9 | 4.9 | 850/0 | 87% | 22% |
| solo teste con ≥6 punti | L4 | 2 | 7.4 | 4.9 | 272/0 | 91% | 45% |
| solo teste con ≥6 punti | L4 | 3 | 11.8 | 5.4 | 546/0 | 85% | 29% |
| solo teste con ≥6 punti | L4 | 4 | 16.3 | 5.2 | 788/0 | 73% | 24% |
| solo teste con ≥6 punti | L5 | 2 | 19.8 | 9.1 | 44/46 | 30% | 68% |
| solo teste con ≥6 punti | L5 | 3 | 25.5 | 12.2 | 104/78 | 20% | 35% |
| solo teste con ≥6 punti | L5 | 4 | 29.0 | 14.9 | 189/100 | 13% | 32% |
| attraversamento + ≥6 punti | L3 | 2 | 9.8 | 6.5 | 257/0 | 86% | 53% |
| attraversamento + ≥6 punti | L3 | 3 | 13.1 | 7.3 | 549/0 | 86% | 30% |
| attraversamento + ≥6 punti | L3 | 4 | 14.9 | 7.2 | 854/0 | 89% | 20% |
| attraversamento + ≥6 punti | L4 | 2 | 16.6 | 7.9 | 143/0 | 48% | 68% |
| attraversamento + ≥6 punti | L4 | 3 | 20.9 | 9.9 | 345/5 | 44% | 32% |
| attraversamento + ≥6 punti | L4 | 4 | 24.4 | 10.4 | 521/5 | 36% | 29% |
| attraversamento + ≥6 punti | L5 | 2 | 21.0 | 10.7 | 60/15 | 25% | 64% |
| attraversamento + ≥6 punti | L5 | 3 | 25.0 | 14.1 | 213/44 | 26% | 38% |
| attraversamento + ≥6 punti | L5 | 4 | 26.9 | 15.3 | 424/84 | 28% | 28% |
| una sola accusa a testa | L3 | 2 | 5.8 | 4.7 | 298/0 | 99% | 39% |
| una sola accusa a testa | L3 | 3 | 10.9 | 4.6 | 591/0 | 97% | 31% |
| una sola accusa a testa | L3 | 4 | 22.1 | 4.8 | 658/0 | 19% | 21% |
| una sola accusa a testa | L4 | 2 | 6.4 | 4.7 | 288/0 | 96% | 42% |
| una sola accusa a testa | L4 | 3 | 11.7 | 5.2 | 574/0 | 92% | 30% |
| una sola accusa a testa | L4 | 4 | 22.7 | 5.1 | 646/0 | 17% | 24% |
| una sola accusa a testa | L5 | 2 | 19.0 | 9.5 | 67/46 | 38% | 66% |
| una sola accusa a testa | L5 | 3 | 25.6 | 12.5 | 116/75 | 18% | 38% |
| una sola accusa a testa | L5 | 4 | 29.0 | 14.9 | 219/93 | 13% | 30% |

## 3. L'abilità conta?

2 giocatori, posti alternati, regole di base. Percentuale di vittorie del livello in riga contro quello in colonna.

| | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| L1 | — | 0% | 21% | 21% | 11% |
| L2 | 100% | — | 1% | 0% | 1% |
| L3 | 81% | 99% | — | 49% | 6% |
| L4 | 82% | 99% | 56% | — | 7% |
| L5 | 92% | 99% | 95% | 93% | — |

## 4. Quanti round nella fase libera

Bot L5 (bluffano), regole di base. Un round = ogni giocatore vivo agisce una volta. Nessuno può chiudere prima: la fase libera dura tutti i round, poi il finale parte da solo. «Per tempo» = % di partite che arrivano ai round previsti (le altre finiscono prima perché restano meno giocatori); «azioni» = azioni totali per partita (tutti i giocatori, finale incluso); p90 = il 10% delle partite più lunghe. I valori in uso (8 / 7 / 6 round per 2 / 3 / 4 giocatori) sono in grassetto.

| Giocatori | Round | Per tempo | Decise da eliminazione | Azioni medie | Azioni p90 | Azioni del finale |
|---|---|---|---|---|---|---|
| 2 | 4 | 88% | 12% | 15.1 | 19 | 7.3 |
| 2 | 6 | 73% | 27% | 16.9 | 23 | 5.8 |
| **2** | **8** | 63% | 37% | 19.0 | 27 | 5.1 |
| 2 | 10 | 54% | 46% | 20.6 | 31 | 4.3 |
| 2 | 12 | 46% | 54% | 21.9 | 34 | 3.6 |
| 3 | 4 | 94% | 6% | 19.3 | 23 | 7.6 |
| 3 | 6 | 85% | 15% | 23.5 | 29 | 6.7 |
| 3 | 8 | 71% | 29% | 26.8 | 34 | 5.7 |
| 3 | 10 | 57% | 43% | 29.0 | 39 | 4.6 |
| 3 | 12 | 50% | 50% | 31.2 | 45 | 4.1 |
| 4 | 4 | 92% | 8% | 22.4 | 27 | 7.0 |
| **4** | **6** | 84% | 16% | 28.1 | 34 | 6.6 |
| 4 | 8 | 71% | 29% | 32.1 | 41 | 5.7 |
| 4 | 10 | 49% | 51% | 33.6 | 47 | 3.9 |
| 4 | 12 | 38% | 62% | 35.0 | 52 | 3.2 |

_Tempo di calcolo: 107 s._
