# Valutazione indipendente di MAKOKA — 11/12/2026

Rapporto: **`reports/rapporto.pdf`** (stesso contenuto in `reports/rapporto.md`).
Verdetto: **PROGETTO DA RIVEDERE** (§ 23); lettera all'autore: «Il verdetto dell'esperto», in fondo al rapporto.

Nessun file del gioco è stato modificato; questa cartella non è stata aggiunta a git né inviata al repository remoto.

| Cartella | Contenuto |
|---|---|
| `technical/engine/` | motore indipendente C++ (`engine.hpp`), solutore esatto (`solver.hpp`, `exact.cpp`), agenti (`agents.hpp`), tornei (`tourney.cpp`), errori con oracolo (`errors.cpp`), restricted play (`restricted.cpp`), mosse legali (`branching.cpp`), script delle serie (`run_tornei*.sh`) |
| `technical/validation/` | adattatori isolati verso il motore dell'app (`dumpGames.ts`, `repoBots.ts`), confronto (`validate.cpp`), partite di validazione compresse (`dati/`) |
| `technical/results/` | validazione del motore, soluzioni esatte per variante (`exact/`), errori con oracolo, restricted play, distribuzioni delle mosse legali |
| `technical/analysis/` | `analizza.py` (statistiche, Bradley–Terry, entropia, grafici), `assembla.py` (compone il rapporto dai dati) |
| `simulations/` | sintesi CSV (`vantaggio_primo.csv`, `scala_agenti.csv`, `bradley_terry.csv`, `entropia_aperture.csv`, `risultati.json`); dati partita per partita in `raw/`; archivio mossa per mossa in `games/` (formato: `#indice n= target= A= B= starter= winner= : mosse`, `|` separa le Lune) |
| `comparison/` | ricerca dei giochi comparabili (`confronto.md`) |
| `sources/` | fonti metodologiche e sui giochi comparabili, con URL (`fonti.md`) |
| `reports/` | rapporto (MD, HTML, PDF), parti sorgente, figure, foglio di stile |

Notazione delle mosse: `Rp+k` rotazione del gruppo che contiene la posizione *p* di *k* scatti; `Sp` Sonno; `Ap` Rabbia (*angry*);
`Vp>q` Volo; `Bp>q` Balzo. Posizioni contate dal basso, da 0.

Riproduzione: vedi l'Appendice del rapporto.
