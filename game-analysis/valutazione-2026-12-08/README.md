# Valutazione indipendente di MAKOKA — 8 dicembre 2026

Rapporto scientifico e comparativo sul gioco MAKOKA (D. Mansetti), regole del 07/12/2026, repository `mzungu76/totemic` al commit
`a895a75`. Tutto il materiale di questa cartella è nuovo: nessun file del gioco è stato modificato e nessuno strumento delle analisi
precedenti è stato riutilizzato.

## Dove trovare che cosa
| Percorso | Contenuto |
|---|---|
| `reports/rapporto.md`, `reports/rapporto.pdf` | il rapporto completo (22 sezioni) |
| `reports/figures/` | grafici del rapporto |
| `simulations/*.csv`, `simulations/risultati.json` | riassunti statistici (vantaggio di chi inizia, coppie, profondità, restricted play, rating, errori, aperture, bot del repository) |
| `simulations/raw/<gruppo>/*.csv` | una riga per partita simulata (vedi intestazioni) |
| `simulations/games/*.txt` | archivio delle partite: tutte le mosse di ogni partita, Lune separate da `|vincitore` |
| `technical/engine/` | motore C++ indipendente, solutore esatto, agenti, simulatore, giudice (`build.sh` compila tutto) |
| `technical/validation/` | script TypeScript che importano il codice dell'app **in sola lettura** per la validazione incrociata |
| `technical/analysis/analyze.py` | analisi statistica e grafici |
| `technical/results/` | uscite dei calcoli esatti e delle validazioni |
| `comparison/confronto.md` | confronto con nove giochi esistenti |
| `sources/fonti.md` | fonti e riferimenti, con che cosa è stato verificato |

## Riprodurre
```bash
cd technical/engine && ./build.sh                  # compila (g++ 13, C++17)
./solve 4 match; ./solve 4 luna; ./solve 4 restrict; ./solve 4 opening; ./solve 5 scint; ./solve 6 scintfast   # calcoli esatti
./run_sims.sh; ./run_oracle.sh; ./run_repobots.sh  # tutti i tornei (semi fissi; ore di calcolo su 4 core)
cd ../analysis && python3 analyze.py               # riassunti e grafici
python3 tables.py && python3 build_report.py       # tabelle del rapporto, poi rapporto .md/.html/.pdf (pandoc + Chromium)
```
Validazione contro l'app (dalla radice del repository, richiede `npm install`): `npx tsx game-analysis/valutazione-2026-12-08/technical/validation/dump.ts <teste> <partite> <target> <seme> > file`
e poi `technical/engine/validate file <target>`; analogamente `solvecheck.ts` + `solvecheck`, `repobots.ts` + `judge`.

## Note di riproducibilità
- I risultati esatti e quelli degli agenti deterministici dati i semi sono riproducibili bit per bit. Fanno eccezione i bot del repository,
  che pensano **a tempo**: i loro risultati dipendono dalla velocità e dal carico della macchina.
- I conteggi delle posizioni a 4 teste sono stati rigenerati dopo la correzione di una chiave della memoria che contava due volte alcune
  posizioni; esiti, durate e percentuali non sono cambiati.
- Totale: 46.400 partite simulate dal motore indipendente più 150 partite tra i bot dell'app (4 teste), giudicate mossa per mossa.
- Gli eseguibili non sono nel repository (compilati con `-march=native`): si rigenerano con `build.sh`.
- Non ci sono dati di giocatori umani (database di playtest vuoto all'8/12/2026).
