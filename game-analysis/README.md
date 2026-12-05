# game-analysis — Valutazione indipendente di MAKOKA

Cartella di lavoro separata dal gioco. Il codice del repository **non è stato modificato**: il gioco è solo importato, in sola lettura,
dagli script di validazione (`technical/validation/*.ts`).

| Cartella | Contenuto |
|---|---|
| `reports/` | **`rapporto.pdf`** e **`rapporto.md`** (il dossier), `figures/` (grafici), `parte*.md` e `frammenti/` (sorgenti del rapporto) |
| `simulations/` | CSV riassuntivi delle analisi statistiche, `risultati_statistici.json`, `raw/` (una riga per partita), `games/` (archivio delle partite, mossa per mossa) |
| `technical/engine/` | motore C++ indipendente, solutore esatto, agenti, tornei, analisi esatte |
| `technical/validation/` | confronto con il motore del gioco, prova del bug del passo, partite dei bot del gioco |
| `technical/results/` | uscite di tutte le analisi esatte (soluzioni, tabelle, restricted play, varianti) |
| `technical/analysis/` | statistica, grafici, generazione del rapporto e del PDF |
| `comparison/` | schede dei giochi comparabili |
| `sources/` | fonti consultate |

Formato delle partite in `simulations/games/`: una riga per partita, `#k n=.. A=.. B=.. starter=.. winner=.. : mosse`. Le mosse sono
`i+s` (gira di s scatti il gruppo la cui testa più bassa è la i; in apertura, la sola testa i), `Si` (Sonno sull'animale i), `Ri` (Rabbia sull'animale i), `|0` / `|1`
(fine Luna e vincitore, giocatore 0 = chi inizia la partita). Le teste sono numerate dal basso (0 = base).

Riproduzione: vedi l'Appendice B del rapporto.
