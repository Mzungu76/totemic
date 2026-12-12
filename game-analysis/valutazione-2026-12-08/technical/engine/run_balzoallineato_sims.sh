#!/bin/bash
# Variante «Balzo anche da allineati» (MAKOKA_VAR=balzosalto MAKOKA_BZ_ALIGNED=1): stesso piano di run_sims_altezze.sh, senza gli
# agenti con l'oracolo esatto (nessuna tavola calcolata per questa variante). Uscite in ../../simulations/variante_balzo_allineato/.
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto MAKOKA_BZ_ALIGNED=1
R=../../simulations/variante_balzo_allineato/raw; G=../../simulations/variante_balzo_allineato/games
mkdir -p $R/selfplay $R/ladder $R/depth $R/restricted $R/scintilla $G
run() { # gruppo teste target A B partite seme [thread]
  local grp=$1 n=$2 t=$3 a=$4 b=$5 k=$6 seed=$7 th=${8:-3}
  local tag="n${n}_t${t}_${a}_vs_${b}"
  [ -s $R/$grp/$tag.csv ] && return
  ./sim $n $t $a $b $k $seed $R/$grp/$tag.csv $G/${grp}_$tag.txt 0 $th >> $R/$grp/log.txt
}
for n in ${NS:-4 5 6}; do
  k6=200; [ $n = 6 ] && k6=100
  for a in rand greedy tact; do run selfplay $n 2 $a $a 800 11; done
  run selfplay $n 2 ab4 ab4 400 11; run selfplay $n 2 mcts1000 mcts1000 400 11; run selfplay $n 2 mcts5000 mcts5000 200 11; run selfplay $n 2 ab6 ab6 $k6 11
  for p in "rand greedy" "greedy tact" "tact ab4" "ab4 ab6" "tact ab6" "greedy mcts1000" "tact mcts1000" "mcts1000 ab4" "mcts1000 mcts5000" "mcts5000 ab6" "mcts5000 ab4" "rand mcts1000"; do
    set -- $p; run ladder $n 2 $1 $2 100 23; done
  for d in 1 2 3 4 5; do run depth $n 2 ab$d ab$((d+1)) 100 37; done
  run scintilla $n 1 ab4 ab4 400 41; run scintilla $n 1 ab6 ab6 $k6 41; run scintilla $n 1 rand rand 800 41; run scintilla $n 1 greedy greedy 800 41
  k=200; [ $n = 6 ] && k=100
  run restricted $n 2 ab4 ab4 $k 53
  for r in nofly nomagic nosleep norage nohunt onlyrot step1 step2; do run restricted $n 2 ab4-$r ab4 $k 53; done
done
echo FINE > $R/fine_${NS// /_}.txt
