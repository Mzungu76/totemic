#!/bin/bash
# Variante Balzo con scavalcamento (MAKOKA_VAR=balzosalto): stessi tornei, agenti, semi e numeri di partite di run_sims.sh e run_oracle.sh,
# uscite in ../../simulations/variante_balzosalto/. Confronto diretto con le regole attuali.
# nohunt = senza Balzo (le colonne huntA/huntB dei CSV contano i Balzi).
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto
R=../../simulations/variante_balzosalto/raw; G=../../simulations/variante_balzosalto/games
mkdir -p $R/selfplay $R/ladder $R/depth $R/restricted $R/scintilla $R/lines $G
run() { # gruppo teste target A B partite seme [thread]
  local grp=$1 n=$2 t=$3 a=$4 b=$5 k=$6 seed=$7 th=${8:-3}
  local tag="n${n}_t${t}_${a}_vs_${b}"
  [ -s $R/$grp/$tag.csv ] && return
  local j=0; [ "$n" = 4 ] && j=1
  ./sim $n $t $a $b $k $seed $R/$grp/$tag.csv $G/${grp}_$tag.txt $j $th >> $R/$grp/log.txt
}
for n in ${NS:-4 5 6}; do  # NS: altezze da giocare (per lanciarne più in parallelo)
  for a in rand greedy tact ab4; do run selfplay $n 2 $a $a 800 11; done
  run selfplay $n 2 ab6 ab6 400 11; run selfplay $n 2 mcts1000 mcts1000 400 11; run selfplay $n 2 ab8 ab8 200 11; run selfplay $n 2 mcts5000 mcts5000 200 11
  for p in "rand greedy" "greedy tact" "tact ab4" "ab4 ab6" "ab6 ab8" "tact ab6" "ab4 ab8" "greedy mcts1000" "tact mcts1000" "mcts1000 ab4" "mcts1000 mcts5000" "mcts5000 ab6" "mcts5000 ab4" "rand mcts1000"; do
    set -- $p; run ladder $n 2 $1 $2 200 23; done
  for d in 1 2 3 4 5 6 7 8; do run depth $n 2 ab$d ab$((d+1)) 200 37; done
  run scintilla $n 1 ab4 ab4 800 41; run scintilla $n 1 ab6 ab6 400 41; run scintilla $n 1 rand rand 800 41; run scintilla $n 1 greedy greedy 800 41
  k=400; [ $n = 6 ] && k=200
  run restricted $n 2 ab6 ab6 $k 53
  for r in nofly nomagic nosleep norage nohunt onlyrot step1 step2; do run restricted $n 2 ab6-$r ab6 $k 53; done
  if [ $n = 4 ]; then
    # agenti con l'oracolo esatto della variante (solo 4 teste)
    for a in perf eps5 eps20; do run selfplay 4 2 $a $a 400 11; done
    run scintilla 4 1 perf perf 200 41; run scintilla 4 1 eps5 eps5 400 41
    for p in "perf ab8" "eps5 ab8" "eps20 ab8" "eps20 ab6" "eps5 eps20" "perf eps5" "perf eps20" "eps20 ab4" "eps5 ab6"; do set -- $p; run ladder 4 2 $1 $2 200 23; done
    for a in perf ab6 greedy rand; do [ -s $R/lines/lines_$a.csv ] || ./lines $a 200 61 $R/lines/lines_$a.csv; done
  fi
done
echo FINE > $R/fine_${NS// /_}.txt
