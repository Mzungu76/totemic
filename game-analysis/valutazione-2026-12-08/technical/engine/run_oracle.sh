#!/bin/bash
# Parte «oracolo» di run_sims.sh (solo 4 teste), eseguibile a parte con 1 thread; run_sims.sh salta i CSV già fatti.
cd "$(dirname "$0")"
R=../../simulations/raw; G=../../simulations/games
run() { local grp=$1 n=$2 t=$3 a=$4 b=$5 k=$6 seed=$7; local tag="n${n}_t${t}_${a}_vs_${b}"
  [ -s $R/$grp/$tag.csv ] && return
  ./sim $n $t $a $b $k $seed $R/$grp/$tag.csv $G/${grp}_$tag.txt 1 1 >> $R/$grp/log.txt; }
for a in perf eps5 eps20; do run selfplay 4 2 $a $a 400 11; done
run scintilla 4 1 perf perf 200 41; run scintilla 4 1 eps5 eps5 400 41
for p in "perf ab8" "eps5 ab8" "eps20 ab8" "eps20 ab6" "eps5 eps20" "perf eps5" "perf eps20" "eps20 ab4" "eps5 ab6"; do set -- $p; run ladder 4 2 $1 $2 200 23; done
for a in perf ab6 greedy rand; do [ -s $R/lines/lines_$a.csv ] || ./lines $a 200 61 $R/lines/lines_$a.csv; done
echo FINE_ORACOLO >> $R/log_fine.txt
