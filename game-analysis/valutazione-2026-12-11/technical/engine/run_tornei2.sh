#!/bin/bash
# Seconda parte del batch (sostituisce la coda di run_tornei.sh, troppo lenta con ab8): profondità 7-8 solo a 4 teste e con meno partite.
B=${TOURNEY:-/tmp/claude-0/tourney}
D=$1/simulations
$B 4 2 ab7 ab6 200 405 $D/raw/depth/n4_ab7_vs_ab6.csv
for n in 4 5 6; do
  [ $n = 4 ] || { for a in rand greedy tact ab2 ab4; do $B $n 2 $a $a 2000 $((n*100+1)) $D/raw/selfplay/n${n}_$a.csv $D/games/selfplay_n${n}_$a.txt; done
    $B $n 2 ab6 ab6 600 $((n*100+2)) $D/raw/selfplay/n${n}_ab6.csv $D/games/selfplay_n${n}_ab6.txt; }
  $B $n 1 ab4 ab4 2000 $((n*100+3)) $D/raw/scintilla/n${n}_ab4.csv
  $B $n 1 tact tact 2000 $((n*100+3)) $D/raw/scintilla/n${n}_tact.csv
  [ $n = 4 ] || { for p in "greedy rand" "tact greedy" "ab2 tact" "ab4 ab2" "ab6 ab4" "ab4 tact" "ab6 tact"; do set -- $p; $B $n 2 $1 $2 400 $((n*100+4)) $D/raw/ladder/n${n}_$1_vs_$2.csv; done
    for d in 1 2 3 4 5; do $B $n 2 ab$((d+1)) ab$d 400 $((n*100+5)) $D/raw/depth/n${n}_ab$((d+1))_vs_ab$d.csv; done; }
  for p in "mcts1000 tact" "mcts1000 ab4"; do set -- $p; $B $n 2 $1 $2 100 $((n*100+6)) $D/raw/ladder/n${n}_$1_vs_$2.csv; done
done
$B 4 2 ab8 ab7 100 408 $D/raw/depth/n4_ab8_vs_ab7.csv
echo FINE
