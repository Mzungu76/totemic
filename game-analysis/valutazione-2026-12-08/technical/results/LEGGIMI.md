# Uscite dei calcoli esatti e delle validazioni

| File | Comando | Contenuto |
|---|---|---|
| `validazione_motore.txt` | `dump.ts` + `validate` | confronto mossa per mossa con il codice dell'app (3000 partite per altezza e modalità) |
| `validazione_solutore.txt` | `solvecheck.ts` + `solvecheck` | confronto con il solutore dell'app (`sleepSolve`) su 3000 posizioni a 4 teste |
| `discrepanze.txt` | `discrepanze.ts` | casi riprodotti dell'incongruenza C1 e dei comportamenti impliciti del Sonno |
| `esatto_n4_luna.txt`, `esatto_n4_luna_senzaVolo.txt` | `solve 4 luna [0]` | tabella delle Lune per tutte le combinazioni di Magie; statistiche dello spazio |
| `esatto_n4_scint.txt`, `esatto_n4_scint_senzaVolo.txt` | `solve 4 scint [0]` | Scintilla completa |
| `esatto_n4_match.txt` | `solve 4 match` | Tre Lune completa (tabelle V2, V3, prima Luna) |
| `esatto_n4_restrict.txt` | `solve 4 restrict` | restricted play esatto |
| `esatto_n4_apertura*.txt` | `solve 4 opening [0]` | esito dei 625 totem che chiudono l'apertura |
| `esatto_n4_*_C1regolamento.txt` | `MAKOKA_C1=regolamento solve_c1 4 luna|match` | il gioco con la lettura del regolamento per C1 |
| `esatto_n5_scint.txt`, `esatto_n5_scint_senzaVolo.txt` | `solve 5 scint [0]` | Scintilla completa a 5 teste |
| `esatto_n5_scintfast.txt`, `esatto_n5_match.txt`, `esatto_n5_luna_senzaVolo.txt` | `solve 5 scintfast`, `matchfast`, `luna 0` | esiti a 5 teste |
| `esatto_n6_scintfast.txt`, `esatto_n6_match.txt` | `solve 6 scintfast`, `matchfast` | esiti a 6 teste |
| `run_sims.log` | `run_sims.sh` | registro del lancio dei tornei |

Note.
- Nelle modalità rapide (`scintfast`, `matchfast`) il solutore si ferma alla prima mossa vincente: l'esito è esatto, ma la durata stampata
  («prima Luna: 1 mezzi turni») **non** è calcolata e va ignorata; il numero di posizioni è quello visitato, non lo spazio raggiungibile.
- `solve_c1` è lo stesso programma di `solve` con in più la variante C1 attivabile da variabile d'ambiente; senza la variabile dà risultati
  identici (verificato su `4 luna`, `4 match`).
- I file a 4 e 5 teste sono stati rigenerati dopo la correzione di una chiave della memoria che contava due volte alcune posizioni: esiti,
  durate e percentuali sono identici a quelli di prima, i conteggi delle posizioni sono dimezzati.

## Albero di gioco per partita intera (4, 5 e 6 teste)
- `simulations/albero_di_gioco_partite.csv`: una riga per partita archiviata (self-play Tre Lune e Scintilla), prodotta da
  `technical/engine/tree <file_partite> <csv>`. Il programma rigioca ogni partita, controlla che ogni mossa sia legale e che il vincitore
  di ogni Luna sia quello registrato (23.400 partite, nessuna scartata), e somma log10 delle mosse legali a ogni mezzo turno.
- `simulations/albero_di_gioco_riassunto.csv`: medie per modalità, altezza e agente (`technical/analysis/tree_summary.py`); le partite
  gemelle del self-play sono contate una volta.
