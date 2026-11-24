# Identità segrete — simulazione

Generato da `npm run sim:secret` (400 partite per misura). I bot vedono solo ciò che vede un giocatore. **I bot sono semplici e molto coerenti**: i giocatori reali bluffano meglio e peggio, quindi i numeri danno l'ordine di grandezza, non il verdetto.

## 1. Solo punti (accuse disattivate): chi vince, per posizione iniziale della testa

Bot L2 (avidi). Percentuale di vittorie delle teste che partono in quella posizione (base → cima). Con N giocatori il valore equo è 100/N %.

| Valori | Giocatori | base | 2ª | 3ª | 4ª | 5ª | cima | Vittorie per posto | Turni | Segnalino |
|---|---|---|---|---|---|---|---|---|---|---|
| 6-5-4-3-2-1 | 2 | 45% | 64% | 68% | 53% | 37% | 31% | 47%/53% | 26 | 100% |
| 6-5-4-3-2-1 | 3 | 44% | 52% | 59% | 33% | 9% | 2% | 41%/31%/29% | 29 | 100% |
| 6-5-4-3-2-1 | 4 | 34% | 50% | 50% | 14% | 3% | 0% | 31%/28%/22%/20% | 34 | 100% |
| 6-3-2-2-1-1 | 2 | 78% | 56% | 41% | 36% | 43% | 46% | 43%/57% | 31 | 100% |
| 6-3-2-2-1-1 | 3 | 83% | 38% | 35% | 30% | 7% | 7% | 38%/34%/28% | 30 | 100% |
| 6-3-2-2-1-1 | 4 | 84% | 35% | 16% | 15% | 1% | 1% | 26%/27%/24%/23% | 30 | 100% |
| 6-5-4-3-3-3 | 2 | 33% | 54% | 47% | 71% | 59% | 34% | 42%/59% | 27 | 100% |
| 6-5-4-3-3-3 | 3 | 32% | 39% | 37% | 24% | 32% | 36% | 45%/30%/25% | 31 | 100% |
| 6-5-4-3-3-3 | 4 | 27% | 38% | 32% | 10% | 16% | 27% | 28%/29%/21%/22% | 38 | 100% |

## 2. Con l'accusa: quanto decide la partita

Bot che deducono le identità (L3), che deducono e si mascherano in modo semplice (L4) e che **bluffano** (L5: tengono il conto di quanto gli altri sospettano di loro e scelgono mosse che li tengono ambigui, anche rinunciando a punti). «Eliminazione» = partita decisa da un'accusa (ultimo sopravvissuto). Regola di base: accusa sbagliata = elimina chi accusa.

| Variante | Bot | Giocatori | Turni medi | 1ª accusa (turno) | Accuse giuste/sbagliate | Decise da eliminazione | Vince il posto 1 |
|---|---|---|---|---|---|---|---|
| base (punti: si ferma) | L3 | 2 | 6.9 | 4.7 | 334/0 | 84% | 43% |
| base (punti: si ferma) | L3 | 3 | 10.2 | 4.5 | 682/0 | 74% | 26% |
| base (punti: si ferma) | L3 | 4 | 13.0 | 4.7 | 1035/0 | 69% | 18% |
| base (punti: si ferma) | L4 | 2 | 8.2 | 5.6 | 310/10 | 80% | 46% |
| base (punti: si ferma) | L4 | 3 | 11.3 | 4.9 | 646/2 | 71% | 26% |
| base (punti: si ferma) | L4 | 4 | 14.2 | 5.2 | 991/5 | 67% | 21% |
| base (punti: si ferma) | L5 | 2 | 20.8 | 16.2 | 108/92 | 50% | 48% |
| base (punti: si ferma) | L5 | 3 | 28.9 | 19.7 | 238/137 | 35% | 36% |
| base (punti: si ferma) | L5 | 4 | 29.6 | 19.1 | 394/158 | 32% | 27% |
| punti anche in attraversamento | L3 | 2 | 9.3 | 6.4 | 324/5 | 82% | 43% |
| punti anche in attraversamento | L3 | 3 | 12.2 | 6.6 | 665/1 | 74% | 30% |
| punti anche in attraversamento | L3 | 4 | 14.7 | 7.0 | 1027/0 | 68% | 18% |
| punti anche in attraversamento | L4 | 2 | 12.9 | 9.5 | 215/87 | 76% | 48% |
| punti anche in attraversamento | L4 | 3 | 17.8 | 10.4 | 472/111 | 65% | 32% |
| punti anche in attraversamento | L4 | 4 | 19.4 | 10.9 | 802/113 | 64% | 27% |
| punti anche in attraversamento | L5 | 2 | 23.3 | 19.0 | 114/54 | 42% | 49% |
| punti anche in attraversamento | L5 | 3 | 25.7 | 17.5 | 264/106 | 36% | 40% |
| punti anche in attraversamento | L5 | 4 | 26.0 | 15.8 | 480/105 | 36% | 31% |
| solo teste con ≥6 punti | L3 | 2 | 11.0 | 4.5 | 302/0 | 76% | 43% |
| solo teste con ≥6 punti | L3 | 3 | 13.0 | 4.9 | 662/0 | 69% | 27% |
| solo teste con ≥6 punti | L3 | 4 | 17.3 | 4.8 | 985/0 | 61% | 22% |
| solo teste con ≥6 punti | L4 | 2 | 12.8 | 4.5 | 282/0 | 71% | 45% |
| solo teste con ≥6 punti | L4 | 3 | 15.0 | 5.5 | 622/0 | 65% | 26% |
| solo teste con ≥6 punti | L4 | 4 | 19.5 | 5.2 | 930/0 | 57% | 23% |
| solo teste con ≥6 punti | L5 | 2 | 23.8 | 17.6 | 83/90 | 43% | 47% |
| solo teste con ≥6 punti | L5 | 3 | 29.6 | 20.8 | 211/145 | 32% | 35% |
| solo teste con ≥6 punti | L5 | 4 | 30.8 | 20.1 | 341/162 | 26% | 27% |
| attraversamento + ≥6 punti | L3 | 2 | 15.9 | 6.3 | 281/0 | 70% | 43% |
| attraversamento + ≥6 punti | L3 | 3 | 15.6 | 7.3 | 621/0 | 64% | 33% |
| attraversamento + ≥6 punti | L3 | 4 | 18.1 | 7.2 | 969/0 | 58% | 23% |
| attraversamento + ≥6 punti | L4 | 2 | 33.1 | 8.5 | 132/2 | 34% | 35% |
| attraversamento + ≥6 punti | L4 | 3 | 32.0 | 10.5 | 374/11 | 32% | 33% |
| attraversamento + ≥6 punti | L4 | 4 | 35.0 | 10.2 | 600/13 | 29% | 26% |
| attraversamento + ≥6 punti | L5 | 2 | 26.4 | 20.0 | 95/44 | 35% | 48% |
| attraversamento + ≥6 punti | L5 | 3 | 26.2 | 18.1 | 250/112 | 35% | 41% |
| attraversamento + ≥6 punti | L5 | 4 | 26.7 | 16.1 | 462/106 | 34% | 31% |
| una sola accusa a testa | L3 | 2 | 6.9 | 4.7 | 334/0 | 84% | 43% |
| una sola accusa a testa | L3 | 3 | 12.5 | 4.5 | 625/0 | 60% | 31% |
| una sola accusa a testa | L3 | 4 | 24.6 | 4.7 | 803/0 | 13% | 21% |
| una sola accusa a testa | L4 | 2 | 8.2 | 5.6 | 310/10 | 80% | 46% |
| una sola accusa a testa | L4 | 3 | 13.5 | 4.9 | 595/1 | 58% | 29% |
| una sola accusa a testa | L4 | 4 | 26.6 | 5.2 | 770/0 | 11% | 22% |
| una sola accusa a testa | L5 | 2 | 20.8 | 16.2 | 108/92 | 50% | 48% |
| una sola accusa a testa | L5 | 3 | 30.9 | 19.7 | 217/128 | 27% | 36% |
| una sola accusa a testa | L5 | 4 | 32.6 | 19.1 | 341/152 | 21% | 26% |

## 3. L'abilità conta?

2 giocatori, posti alternati, regole di base. Percentuale di vittorie del livello in riga contro quello in colonna.

| | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| L1 | — | 0% | 9% | 10% | 19% |
| L2 | 100% | — | 12% | 14% | 23% |
| L3 | 91% | 88% | — | 50% | 26% |
| L4 | 91% | 86% | 53% | — | 28% |
| L5 | 79% | 78% | 77% | 76% | — |

_Tempo di calcolo: 80 s._
