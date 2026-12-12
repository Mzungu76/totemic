---
title: "MAKOKA — Confronto tra le regole attuali, il Balzo, le 2 Magie e il gioco senza Magie"
subtitle: "Calcolo esatto a 4 teste e partite tra programmi a 4 e 6 teste, 12 dicembre 2026"
date: "12 dicembre 2026"
---

# Sintesi

Quattro regolamenti misurati con lo stesso motore, gli stessi agenti, gli stessi semi e lo stesso numero di partite: **attuali** (prima del Balzo),
**Balzo con 3 Magie** (le regole ufficiali di oggi), **2 Magie a testa per tutta la partita senza reintegro** e **senza Magie** (Volo e Balzo). Nessuna
è stata decisa: servono giocatori. Classi di affidabilità come nel rapporto principale (A dimostrato, B probabile, C indizio, D ipotesi, E parere).

1. **Con 2 Magie la battaglia delle Magie a due collegamenti pesa la metà** (A): una Magia ribalta il 15% delle posizioni perse con due collegamenti aperti, contro il 30% di oggi, e a tre collegamenti quasi mai (0,1%).
2. **Con 2 Magie il gioco ha più scelta** (A): le posizioni vinte con una sola mossa giusta scendono al 15,9% (27,5% oggi) e le prime mosse vincenti salgono da 2 a 4.
3. **Le partite sono più corte e il finale pesa meno** (C): AB6 a 6 teste gioca 85 mezzi turni invece di 103, e la fase finale pesa il 64% invece del 72%.
4. **Senza Magie il finale è molto più corto e le Lune diventano indipendenti** (C): chi perde la prima Luna perde la partita con gioco perfetto. Gli AB giocano male in questa regola (MCTS li batte nel 94–96%): leggere con cautela.
5. **Con gioco perfetto vince sempre chi inizia** in tutte e quattro le regole, e chi chiude l'apertura perde l'87% delle volte in tutte.

**Cosa non misura**: facilità di apprendimento, divertimento, durata in tempo reale. Servono i playtest.


Stato al 12/12/2026. **Tutte le serie sono complete** per le quattro regole (le serie «Attuali» e «Balzo+3M» sono quelle già fatte in precedenza; dove manca un dato è segnato «-»).

- **Attuali:** Volo, 3 Magie, +1 sull'1-1, senza Balzo. **Balzo+3M:** le regole ufficiali di oggi (Volo, Balzo con scavalcamento, 3 Magie, +1 sull'1-1). **2 Magie:** come Balzo+3M ma 2 Magie a testa per tutta la partita e nessun reintegro. **Senza Magie:** Volo e Balzo, nessun Sonno né Rabbia.
- Interpretazione di «2 Magie»: 2 per ciascun giocatore. Dati in `technical/results/` e `simulations/`.

# 1. Calcolo esatto a 4 teste (una Luna)

| | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| Chi vince con gioco perfetto | chi inizia | chi inizia | chi inizia | chi inizia |
| Luna perfetta (mezzi turni) | 109 | 145 | 119 | 99 |
| Prime mosse vincenti (su 20) | 3 | 2 | 4 | 4 |
| Posizioni di una Luna | 1,27 M | 5,07 M | 3,80 M | 31.751 |
| Posizioni vinte con una sola mossa giusta | 29% | 27,5% | 15,9% | 43,5% |
| Posizioni perse a 2 collegamenti ribaltate da una Magia | 33,4% | 30,2% | 15,2% | n.a. |
| ...a 3 collegamenti | 10,2% | 9,2% | 0,1% | n.a. |
| Chi chiude l'apertura perde | 87,7% | 87,7% | 87,2% | 87,7% |

Tre Lune con gioco perfetto: vince chi inizia in tutte. Con 2 Magie chi perde la prima Luna vince la partita solo con più Magie dell'avversario alla seconda; senza Magie non può vincerla. Restricted (esatto): con 2 Magie, senza Volo, senza Balzo, senza Sonno, senza Rabbia o con le sole rotazioni chi inizia perde.

# 2. Partite tra programmi contro sé stessi (mezzi turni / terza Luna / vittorie di chi inizia / errori decisivi ogni 100 mosse, 4 teste)

| 4 teste | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| AB4 | 82 / 47% / 50% / 17,2 | 93 / 50% / 51% / 18,1 | 72 / 35% / 55% / 21,8 | 49 / 48% / 51% / 28,5 |
| AB6 | 80 / 51% / 48% / 16,6 | 89 / 50% / 51% / 18,4 | 69 / 29% / 53% / 22,5 | 56 / 55% / 58% / 26,7 |
| AB8 | 78 / 53% / 51% / 18,4 | 90 / 56% / 47% / 18,9 | 73 / 40% / 47% / 22,7 | 60 / 59% / 51% / 24,3 |
| MCTS 5000 | 58 / 44% / 43% / 17,5 | 64 / 47% / 55% / 17,4 | 57 / 50% / 46% / 18,2 | 55 / 59% / 53% / 20,5 |
| 6 teste | | | | |
| AB4 | 92 / 25% / 47% | 106 / 29% / 54% | 88 / 30% / 50% | 64 / 45% / 51% |
| AB6 | 88 / 17% / 50% | 103 / 24% / 52% | 85 / 24% / 47% | 69 / 48% / 53% |
| AB8 | 82 / 26% / 39% | 95 / 25% / 47% | 81 / 26% / 38% | 74 / 51% / 51% |
| MCTS 5000 | 75 / 49% / 47% | 78 / 47% / 46% | 77 / 53% / 50% | 69 / 39% / 47% |

Giocatore perfetto a 4 teste (Tre Lune): chi inizia vince sempre; 181 mezzi turni a partita con le regole attuali, 226 con 2 Magie, 163 senza Magie. Scintilla, AB4 contro AB4: chi inizia vince il 53% (attuali), 58% (2 Magie), 50% (senza Magie).

Terza Luna al 50% = Lune indipendenti. Con 2 Magie a 4 teste scende al 29–40% per gli AB: chi vince la prima Luna tende a vincere anche la seconda (cause non verificate; coerente con la tabella esatta delle Lune, dove chi perde la prima Luna può rimontare solo con più Magie). Senza Magie torna al 50–59%.

# 3. Fase finale (due collegamenti o meno): mezzi turni per Luna (quota del gioco dopo l'apertura)

| AB6 | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| 4 teste | 21,0 (79%) | 24,6 (81%) | 19,2 (77%) | 11,3 (67%) |
| 6 teste | 23,4 (73%) | 26,8 (72%) | 19,0 (64%) | 9,0 (46%) |

# 4. Ribaltoni nelle partite (4 teste, oracolo esatto della Tre Lune)

Primo episodio per Luna e giocatore con due collegamenti mancanti, una Magia giocabile e nessuna mossa senza Magia che vinca (la partita) con gioco perfetto.
| | Attuali (ribaltabili / Magia giocata / Luna vinta) | 2 Magie |
|---|---|---|
| AB4 | 15% / 96% / 69% | 11% / 99% / 51% |
| AB6 | 26% / 100% / 72% | 19% / 98% / 76% |
| Tattico | 37% / 100% / 65% | 35% / 100% / 70% |
| Greedy | 38% / 79% / 60% | 31% / 64% / 55% |

Gli episodi con 2 Magie sono circa la metà (AB4: 1256 contro 2232). MCTS 1000 con 2 Magie ha solo 154 episodi: il suo 100% non è solido.

# 5. Scala di forza (vittorie del secondo nome, 4 teste)

| Coppia | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| Greedy contro Tattico | 98,5 | 98,5 | 92,5 | 83,5 |
| Tattico contro AB4 | 96,0 | 97,0 | 90,5 | 84,5 |
| AB4 contro AB6 | 90,0 | 94,0 | 91,0 | 95,5 |
| AB6 contro AB8 | 56,0 | 69,5 | 80,5 | 96,5 |
| AB4 contro AB8 | 82,0 | 88,5 | 95,0 | 100 |
| MCTS 1000 contro AB4 (vittorie di AB4) | 93,5 | - | 73,0 | 5,5 |
| MCTS 5000 contro AB6 (vittorie di AB6) | 98,5 | - | 89,5 | 4,5 |

Profondità AB d contro d+1, 4 teste: attuali 100/98/96/98,5/69/67%; 2 Magie 100/93,5/87,5/95,5/83/76,5%; senza Magie 97,5/83,5/86,5/86/89/87,5%. A 6 teste i quattro regolamenti danno lo stesso quadro.

# 6. Restricted play (AB6 limitato contro AB6 completo: vittorie del limitato)

| | Attuali | 2 Magie | Senza Magie |
|---|---|---|---|
| Senza Volo (4 teste) | 44,8% | 53,5% | 65,0% |
| Solo rotazioni (4 teste) | 5,0% | 27,0% | 72,0% |
| Solo rotazioni (6 teste) | 5,5% | 25,0% | 61,5% |

Con le regole attuali giocare solo con rotazioni è fatale (5%). Con 2 Magie meno (27%), senza Magie l'AB limitato batte il completo (72%): è l'anomalia che indica un problema di valutazione degli AB senza Magie.

# 7. Cautele

- **Gli AB giocano male senza Magie** (MCTS li batte nel 94–96%, il limitato batte il completo): per quella regola contano soprattutto calcolo esatto, durate e fasi. Con 2 Magie l'anomalia è molto attenuata ma il vantaggio degli AB sul MCTS cala (73–90% contro 93–99%).
- **Errore statistico:** ±3,5 punti con 800 partite, ±5 con 400, ±7 con 200. Non ho calcolato intervalli di confidenza né test di significatività.
- **Quello che non misura:** facilità di apprendimento, divertimento, durata in tempo reale, chiarezza delle regole per le persone. Va verificato con il playtest (proposta A2 del rapporto).
- Il calcolo esatto di questo confronto è solo a 4 teste. Per le regole attuali il rapporto ha anche 5 e 6 teste; per le altre tre a 5 e 6 teste ci sono solo le partite tra programmi.
