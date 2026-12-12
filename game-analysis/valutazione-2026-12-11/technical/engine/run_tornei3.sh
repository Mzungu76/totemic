#!/bin/bash
# Coda di run_tornei2.sh divisa in due flussi paralleli (stessi semi e parametri). Uso: bash run_tornei3.sh <cartella> <flusso 1|2>
B=${TOURNEY:-/tmp/claude-0/tourney}
D=$1/simulations; n=6
if [ "$2" = 1 ]; then
  $B $n 1 ab4 ab4 2000 $((n*100+3)) $D/raw/scintilla/n${n}_ab4.csv
  $B $n 1 tact tact 2000 $((n*100+3)) $D/raw/scintilla/n${n}_tact.csv
  for p in "greedy rand" "tact greedy" "ab2 tact" "ab4 ab2" "ab6 ab4" "ab4 tact" "ab6 tact"; do set -- $p; $B $n 2 $1 $2 400 $((n*100+4)) $D/raw/ladder/n${n}_$1_vs_$2.csv; done
else
  for d in 1 2 3 4 5; do $B $n 2 ab$((d+1)) ab$d 400 $((n*100+5)) $D/raw/depth/n${n}_ab$((d+1))_vs_ab$d.csv; done
  for p in "mcts1000 tact" "mcts1000 ab4"; do set -- $p; $B $n 2 $1 $2 100 $((n*100+6)) $D/raw/ladder/n${n}_$1_vs_$2.csv; done
  $B 4 2 ab8 ab7 100 408 $D/raw/depth/n4_ab8_vs_ab7.csv
fi
echo FINE $2
