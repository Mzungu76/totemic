#!/bin/bash
# Partite tra i bot del gioco (codice del repository importato, nessuna modifica), poi giudizio mossa per mossa con il solutore esatto.
# Uso: repobots.sh fast | slow
# Nota: la fase slow è stata eseguita con le tre altezze in parallelo (stessi semi). A 6 teste Maestro–Maestro è stato giocato
# in due blocchi da 10 partite: semi 906 e 1906 (il secondo blocco aggiunto in coda allo stesso file).
#   fast = livelli 0 (Lepre Veloce) e 1 (Fiume Calmo), senza limiti di tempo: risultato indipendente dal carico della macchina
#   slow = livelli 2 (Falco Notturno) e 3 (Luna Grigia), con limiti di tempo: da eseguire con la CPU libera
cd "$(dirname "$0")/../../.."   # radice del repository
OUT=game-analysis/simulations/games/repobots
mkdir -p $OUT
run() { f=$OUT/n$1_L$2_vs_L$3.txt; [ -s $f ] && [ $(wc -l < $f) -ge $4 ] && return; npx tsx game-analysis/technical/validation/repoBots.ts $1 2 $2 $3 $4 $5 > $f; }
for n in 4 5 6; do
  if [ "$1" = fast ]; then run $n 0 0 200 $((500+n*10)); run $n 1 1 200 $((501+n*10)); run $n 0 1 200 $((600+n)); fi
  if [ "$1" = slow ]; then run $n 2 2 100 $((502+n*10)); run $n 1 2 100 $((700+n)); run $n 3 3 20 $((900+n)); run $n 2 3 20 $((950+n)); fi
done
