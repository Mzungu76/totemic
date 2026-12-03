# Analisi indipendente di Makoka (modalità «Tre giri»)

Analisi del 2 dicembre 2026 sulla versione del repository al commit `616d59d` (PR #59: Tre Lune online, eliminazione di Caos e Inseguimento).
Nessun file del gioco è stato modificato: questa cartella contiene solo i rapporti, gli strumenti e i dati.

| File | Contenuto |
|---|---|
| `01-analisi-scientifica.html` | Rapporto tecnico: regole dal codice, formalizzazione, complessità, solutore esatto, tornei tra agenti, restricted play, proposte |
| `02-rapporto-conclusivo.md` / `.pdf` | Valutazione indipendente conclusiva: sintesi, punti di forza, criticità, confronto con giochi simili, posizionamento, giudizio |
| `03-senza-effetti-e-finale.md` / `.pdf` | Rianalisi del gioco senza effetti, confronto tra i due sistemi, diagnosi e soluzione del finale a due collegamenti |
| `04-spezza-e-sigilla.md` / `.pdf` | Regole nuove per il gioco senza effetti: prove su undici regole, proposta «Spezza e Sigilla» |
| `05-giocatori-umani.md` | Bot «umani» (neofita, medio, esperto): fasi decisive, percezione, colpi di scena e controllo, classico contro «Tre effetti per giro» |
| `06-gettoni-per-partita.md` | Variante «3 effetti per tutta la partita, senza ricarica»: solutore esatto della partita intera, bot umani giro per giro, confronto con la ricarica |
| `07-gettoni-e-spareggio.md` | Regola adottata nell'app: 3 gettoni (Sonno o Rabbia) per la partita, +1 allo spareggio; bot che pianificano, 3 contro 4 gettoni, regola «vince chi ha usato meno effetti» (scartata) |
| `fonti.md` | Fonti esterne usate per il confronto con altri giochi |
| `strumenti/` | Motore C++ indipendente, solutore esatto, agenti, tornei, script di confronto con il motore TypeScript |
| `dati/` | Risultati grezzi delle esecuzioni e partite registrate (`partite-registrate.tgz`) |

## Riprodurre

Requisiti: g++ con C++20, Node 22 con le dipendenze del progetto (`npm ci`).

```bash
cd docs/analisi-indipendente/strumenti
for f in solve sim validate xcheck laptable firstmoves pv oracle; do g++ -O3 -march=native -std=c++20 $f.cpp -o $f; done

# 1. Validazione del motore C++ contro il motore del gioco (il dump si genera dalla radice del repository)
(cd ../../.. && npx tsx docs/analisi-indipendente/strumenti/ts/dump.ts 1500 /tmp/dump.txt)
./validate /tmp/dump.txt                 # atteso: 0 discrepanze

# 2. Valore esatto (n teste; 1 = Scintilla, 2 = Tre Lune)
./solve 4 2 wl                           # «chi inizia VINCE»
./restr.sh "4 1" "4 2" > jobs.txt && cat jobs.txt | xargs -P4 -I{} ./runjob.sh "{}"   # restricted play esatto
./laptable 6 0                           # esito del giro in funzione degli effetti rimasti

# 3. Tornei (seed fissi; le partite finiscono in logs/)
mkdir -p logs && ORACLE=1 ./tour.sh 4 2 100 2026 rand greedy tact ab3 abt20 mcts2000 perf
cat jobs2.txt | xargs -P3 -I{} ./runjob2.sh "{}"   # auto-gioco con errori, profondità, restricted play statistico

# 4. Bot del gioco contro l'oracolo esatto (dalla radice del repository, dopo aver compilato oracle)
(cd ../../.. && npx tsx docs/analisi-indipendente/strumenti/ts/repoBots.ts 4 2 40 21 0:1 1:2 0:P 1:P)
```

Senza effetti: passare `63` come inventario iniziale (`./sim n t A B giochi seed 0 0 63`, `INV=63 ./firstmoves`, `INV=63 ./pv`, `INV=63 TAG=_nf ./tour.sh …`). Bot del gioco senza effetti: `INV=63 NOFX=1 npx tsx docs/analisi-indipendente/strumenti/ts/repoBots.ts …`.
Finale e varianti: `./endtable n k [63|all]` (forme del finale e purezza), `ENDG=1 ORACLE=1 ./sim …` (coda e errori per fase), `ADJ=1` (Annuncio di Makoka), `CAP=1` (un gruppo gira al massimo di tante teste quante ne ha), `RENEW=m` (effetti rinnovati a ogni giro; m = effetti non disponibili). Esecuzioni: `jobs4.txt` con `runjob4.sh`, `jobs5.txt` con `runjob5.sh`.

Regole nuove: `./variant n FLAG [agenteA agenteB partite]…` (solutore con cicli + simulazioni). Flag sommabili: 1 spezza, 1024 sigillo, 2048 spezza anche dal Fuoco, 4096 spezza di uno scatto, 2 antiorario, 4 scambio, 8 cima sotto, 16 Fuoco, 512 Fuoco con la base, 32 trascina le teste sopra, 8192 costruzione, 128 apertura classica, 64 senza ko. Proposta: `./variant 6 3265 eps0.02 eps0.02 2000 ab5 ab5 300`; gioco base: flag `192`.

Agenti di `sim`: `rand`, `greedy`, `tact`, `abN` (alpha-beta a N mezzi turni), `abtMS` (approfondimento iterativo, MS millisecondi a mossa), `mctsN`, `perf` (solutore esatto), `epsX` (perfetto con probabilità X di mossa casuale).
Restrizioni (bit): 1 può passare, 2 solo 1 scatto, 4 niente effetti in apertura, 8 solo rotazioni massime, 16 effetti solo in apertura.
