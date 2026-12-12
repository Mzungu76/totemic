#!/bin/bash
# Batch dei tornei (motore indipendente). Riproducibile: semi fissi. Uso: bash run_tornei.sh <cartella game-analysis/valutazione-...>
B=${TOURNEY:-/tmp/claude-0/tourney}
D=$1/simulations
for n in 4 5 6; do
  for a in rand greedy tact ab2 ab4; do $B $n 2 $a $a 2000 $((n*100+1)) $D/raw/selfplay/n${n}_$a.csv $D/games/selfplay_n${n}_$a.txt; done
  $B $n 2 ab6 ab6 1000 $((n*100+2)) $D/raw/selfplay/n${n}_ab6.csv $D/games/selfplay_n${n}_ab6.txt
  $B $n 1 ab4 ab4 2000 $((n*100+3)) $D/raw/scintilla/n${n}_ab4.csv
  $B $n 1 tact tact 2000 $((n*100+3)) $D/raw/scintilla/n${n}_tact.csv
  for p in "greedy rand" "tact greedy" "ab2 tact" "ab4 ab2" "ab6 ab4" "ab4 tact" "ab6 tact"; do set -- $p; $B $n 2 $1 $2 400 $((n*100+4)) $D/raw/ladder/n${n}_$1_vs_$2.csv; done
  for d in 1 2 3 4 5 6 7; do $B $n 2 ab$((d+1)) ab$d 400 $((n*100+5)) $D/raw/depth/n${n}_ab$((d+1))_vs_ab$d.csv; done
  for p in "mcts1000 tact" "mcts1000 ab4"; do set -- $p; $B $n 2 $1 $2 100 $((n*100+6)) $D/raw/ladder/n${n}_$1_vs_$2.csv; done
done
echo FINE
