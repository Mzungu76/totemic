# Confronto parziale: regole attuali, Balzo con 3 Magie, 2 Magie senza reintegro, senza Magie

Stato al 12/12/2026. **Parziale**: le serie con 2 Magie sono a metà (scala di forza, profondità, Scintilla e restricted play mancano; AB8 e MCTS 5000 a 4 teste ancora in corso). Dati in `technical/results/` e `simulations/`.

Le quattro regole: **Attuali** (Volo, 3 Magie, +1 sull'1-1, senza Balzo); **Balzo+3M** (regole ufficiali di oggi: Volo, Balzo con scavalcamento, 3 Magie, +1 sull'1-1); **2 Magie** (come Balzo+3M ma 2 Magie a testa per tutta la partita, nessun reintegro); **Senza Magie** (Volo e Balzo, nessun Sonno né Rabbia).

## Calcolo esatto a 4 teste (Scintilla = una Luna)
| | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| Chi vince con gioco perfetto | chi inizia | chi inizia | chi inizia | chi inizia |
| Luna perfetta (mezzi turni) | 109 | 145 | 119 | 99 |
| Prime mosse vincenti (su 20) | 3 | 2 | 4 | 4 |
| Posizioni di una Luna | 1,27 M | 5,07 M | 3,80 M | 31.751 |
| Posizioni vinte con una sola mossa giusta | 29% | 27,5% | 15,9% | 43,5% |
| Posizioni perse con 2 collegamenti aperti ribaltate da una Magia | 33,4% | 30,2% | 15,2% | n.d. |
| ... con 3 collegamenti aperti | 10,2% | 9,2% | 0,1% | n.d. |
| Chi chiude l'apertura perde | 87,7% | 87,7% | 87,2% | 87,7% |

**Tre Lune con gioco perfetto:** vince chi inizia in tutte e tre le regole. Con 2 Magie chi perde la prima Luna può ancora vincere la partita **solo** se arriva alla seconda Luna con più Magie dell'avversario (tabella V2: a=2 contro b=0 sì, altrimenti no). Senza Magie chi perde la prima Luna perde la partita.
**Restricted play (esatto, 2 Magie):** senza Volo, senza Balzo o con le sole rotazioni chi inizia perde; senza Sonno o senza Rabbia anche.

## Partite tra programmi contro sé stessi (mezzi turni a partita / terza Luna / vittorie di chi inizia)
| 4 teste | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| AB4 | 82 / 47% / 50% | 93 / 50% / 51% | 72 / 35% / 55% | 49 / 48% / 51% |
| AB6 | 80 / 51% / 48% | 89 / 50% / 51% | 69 / 29% / 53% | 56 / 55% / 58% |
| MCTS 1000 | 52 / 44% / 50% | 57 / 42% / 50% | 50 / 46% / 52% | 44 / 50% / 50% |
| 6 teste | | | | |
| AB4 | 92 / 25% / 47% | 106 / 29% / 54% | 88 / 30% / 50% | 64 / 45% / 51% |
| AB6 | 88 / 17% / 50% | 103 / 24% / 52% | 85 / 24% / 47% | 69 / 48% / 53% |
| AB8 | 82 / 26% / 39% | 95 / 25% / 47% | 81 / 26% / 38% | 74 / 51% / 51% |

Terza Luna al 50% = Lune indipendenti tra programmi uguali. Molto sotto = chi vince la prima Luna tende a vincere anche la seconda.

## Fase finale (due collegamenti o meno), mezzi turni per Luna e quota del gioco dopo l'apertura
| AB6 | Attuali | Balzo+3M | 2 Magie | Senza Magie |
|---|---|---|---|---|
| 4 teste | 21,0 (79%) | 24,6 (81%) | 19,2 (77%) | 11,3 (67%) |
| 6 teste | 23,4 (73%) | 26,8 (72%) | 19,0 (64%) | 9,0 (46%) |

## Cautele
- **Gli AB giocano male senza Magie:** MCTS batte AB4 e AB6 nel 94–96% e l'AB limitato a sole rotazioni batte quello completo. I risultati AB senza Magie vanno letti con cautela; reggono calcolo esatto, durate e fasi.
- **Serie parziali:** nessun intervallo di confidenza calcolato; per 200 partite l'errore è circa ±7 punti, per 800 circa ±3,5.
- **Non è una misura sulle persone:** la facilità di apprendimento e il divertimento restano da verificare con il playtest.
