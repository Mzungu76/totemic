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

## Variante «animali di terra» (9/12/2026)
Misurata su richiesta dell'autore, **non implementata nell'app**. Il motore la gioca con `MAKOKA_VAR=terra`; gli script di analisi
lavorano sui suoi dati con `MAKOKA_SET=variante_terra`.

| Percorso | Contenuto |
|---|---|
| `reports/variante_terra/confronto.pdf` (e `.md`, `.html`) | confronto completo con le regole attuali |
| `technical/results/variante_terra/` | calcoli esatti a 4, 5 e 6 teste (`technical/engine/run_terra_exact.sh`) |
| `simulations/variante_terra/` | partite, riassunti e albero di gioco (`technical/engine/run_terra_sims.sh`) |
| `reports/variante_terra/parti/`, `figures/` | tabelle e grafici della variante; `confronto_*.png` da `technical/analysis/compare_variant.py` |

```bash
cd technical/engine && ./run_terra_exact.sh && ./run_terra_sims.sh
cd ../.. && MAKOKA_SET=variante_terra python3 technical/analysis/analyze.py && MAKOKA_SET=variante_terra python3 technical/analysis/tables.py
for f in simulations/variante_terra/games/{selfplay,scintilla}_*.txt; do MAKOKA_VAR=terra technical/engine/tree $f simulations/variante_terra/albero_di_gioco_partite.csv; done
MAKOKA_SET=variante_terra python3 technical/analysis/tree_summary.py && MAKOKA_SET=variante_terra python3 technical/analysis/tables.py
python3 technical/analysis/compare_variant.py && python3 technical/analysis/build_variant_report.py
```

## Via intermedia «terra con Magie» (9/12/2026)
Regole attuali con Sonno e Rabbia solo sugli animali di terra. Misurata su richiesta dell'autore, **non implementata nell'app**. Motore:
`MAKOKA_VAR=terramagie`; analisi: `MAKOKA_SET=variante_terra_magie`.

| Percorso | Contenuto |
|---|---|
| `reports/variante_terra_magie/confronto.pdf` (e `.md`, `.html`) | confronto tra regole attuali, variante «terra» e via intermedia |
| `technical/results/variante_terra_magie/` | calcoli esatti a 4, 5 e 6 teste (`technical/engine/run_terramagie_exact.sh`) |
| `simulations/variante_terra_magie/` | partite, riassunti e albero di gioco (`technical/engine/run_terramagie_sims.sh`) |
| `reports/variante_terra_magie/parti/`, `figures/` | tabelle e grafici; `confronto_*.png` da `MAKOKA_CMP=terramagie technical/analysis/compare_variant.py` |

```bash
cd technical/engine && ./run_terramagie_exact.sh && ./run_terramagie_sims.sh
cd ../.. && export MAKOKA_SET=variante_terra_magie && python3 technical/analysis/analyze.py && python3 technical/analysis/tables.py
for f in simulations/variante_terra_magie/games/{selfplay,scintilla}_*.txt; do MAKOKA_VAR=terramagie technical/engine/tree $f simulations/variante_terra_magie/albero_di_gioco_partite.csv; done
python3 technical/analysis/tree_summary.py && python3 technical/analysis/tables.py
MAKOKA_CMP=terramagie python3 technical/analysis/compare_variant.py && python3 technical/analysis/build_variant_report.py
```

## Variante «una volta a partita» (9/12/2026)
Ogni giocatore può addormentare oppure arrabbiare ciascun animale di terra una sola volta per partita; niente Magie né ricarica.
Misurata su richiesta dell'autore, **non implementata nell'app**. Motore: `MAKOKA_VAR=terrapartita`; analisi:
`MAKOKA_SET=variante_terra_partita`. La Tre Lune esatta a 6 teste usa il modo `matchlazy` (tabelle tra le Lune calcolate su richiesta).

| Percorso | Contenuto |
|---|---|
| `reports/variante_terra_partita/confronto.pdf` (e `.md`, `.html`) | confronto tra i quattro regolamenti |
| `technical/results/variante_terra_partita/` | calcoli esatti (`technical/engine/run_terrapartita_exact.sh`, poi `solve 6 matchlazy`) |
| `simulations/variante_terra_partita/` | partite, riassunti e albero di gioco (`technical/engine/run_terrapartita_sims.sh`) |
| `reports/variante_terra_partita/parti/`, `figures/` | tabelle e grafici; `confronto_*.png` da `MAKOKA_CMP=terrapartita technical/analysis/compare_variant.py` |

```bash
cd technical/engine && ./run_terrapartita_exact.sh && ./run_terrapartita_sims.sh
MAKOKA_VAR=terrapartita ./solve 6 matchlazy > ../results/variante_terra_partita/esatto_n6_match.txt
cd ../.. && export MAKOKA_SET=variante_terra_partita && python3 technical/analysis/analyze.py && python3 technical/analysis/tables.py
for f in simulations/variante_terra_partita/games/{selfplay,scintilla}_*.txt; do MAKOKA_VAR=terrapartita technical/engine/tree $f simulations/variante_terra_partita/albero_di_gioco_partite.csv; done
python3 technical/analysis/tree_summary.py && python3 technical/analysis/tables.py
MAKOKA_CMP=terrapartita python3 technical/analysis/compare_variant.py && python3 technical/analysis/build_variant_report.py
```

## Variante «una volta per giocatore» (9/12/2026)
Variante «terra» senza il limite condiviso per Luna: in ogni Luna ciascun giocatore può addormentare oppure arrabbiare ciascun animale di
terra una volta (al massimo 2 usi per animale e per Luna); niente Magie, ogni Luna riparte da capo. Misurata su richiesta dell'autore,
**non implementata nell'app**. Motore: `MAKOKA_VAR=terragiocatore`; analisi: `MAKOKA_SET=variante_terra_giocatore`.

| Percorso | Contenuto |
|---|---|
| `reports/variante_terra_giocatore/confronto.pdf` (e `.md`, `.html`) | confronto tra i cinque regolamenti |
| `technical/results/variante_terra_giocatore/` | calcoli esatti e controllo delle regole (`technical/engine/run_terragiocatore_exact.sh`, `checkgiocatore.cpp`) |
| `simulations/variante_terra_giocatore/` | partite, riassunti e albero di gioco (`technical/engine/run_terragiocatore_sims.sh`) |
| `reports/variante_terra_giocatore/parti/`, `figures/` | tabelle e grafici; `confronto_*.png` da `MAKOKA_CMP=terragiocatore technical/analysis/compare_variant.py` |

```bash
cd technical/engine && ./run_terragiocatore_exact.sh && ./run_terragiocatore_sims.sh
cd ../.. && export MAKOKA_SET=variante_terra_giocatore && python3 technical/analysis/analyze.py && python3 technical/analysis/tables.py
for f in simulations/variante_terra_giocatore/games/{selfplay,scintilla}_*.txt; do MAKOKA_VAR=terragiocatore technical/engine/tree $f simulations/variante_terra_giocatore/albero_di_gioco_partite.csv; done
python3 technical/analysis/tree_summary.py && python3 technical/analysis/tables.py
MAKOKA_CMP=terragiocatore python3 technical/analysis/compare_variant.py && python3 technical/analysis/build_variant_report.py
```
