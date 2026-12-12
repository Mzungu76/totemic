#!/bin/bash
# Variante «senza Magie»: Balzo con scavalcamento e Volo, nessun Sonno né Rabbia (MAKOKA_VAR=balzosalto MAKOKA_MAGIE=2 MAKOKA_SENZA=64). Rotazioni, Volo e Balzo come ora.
# Stessi agenti, semi e numeri di partite di run_balzosalto_sims.sh dove servono per il confronto; uscite in ../../simulations/variante_balzosalto_magie2/.
# Restricted play: senza Volo, senza Balzo e solo rotazioni (come nelle altre varianti).
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto MAKOKA_MAGIE=2 MAKOKA_SENZA=64
R=../../simulations/variante_balzosalto_magie2/raw; G=../../simulations/variante_balzosalto_magie2/games
mkdir -p $R/selfplay $R/ladder $R/depth $R/restricted $R/scintilla $G
run() { # gruppo teste target A B partite seme
  local grp=$1 n=$2 t=$3 a=$4 b=$5 k=$6 seed=$7 th=${8:-3}
  [ -n "$GRP" ] && [[ " $GRP " != *" $grp "* ]] && return  # GRP="depth scintilla": solo questi gruppi (per far girare più processi insieme)
  local tag="n${n}_t${t}_${a}_vs_${b}"
  [ -s $R/$grp/$tag.csv ] && return
  local j=0; [ "$n" = 4 ] && j=1
  ./sim_m2 $n $t $a $b $k $seed $R/$grp/$tag.csv $G/${grp}_$tag.txt $j $th >> $R/$grp/log.txt
}
for n in ${NS:-4 6}; do
  for a in rand greedy tact ab4; do run selfplay $n 2 $a $a 800 11; done
  run selfplay $n 2 ab6 ab6 400 11; run selfplay $n 2 mcts1000 mcts1000 400 11; run selfplay $n 2 ab8 ab8 200 11; run selfplay $n 2 mcts5000 mcts5000 200 11
  for p in "rand greedy" "greedy tact" "tact ab4" "ab4 ab6" "ab6 ab8" "tact ab6" "ab4 ab8" "mcts1000 ab4" "mcts5000 ab6"; do set -- $p; run ladder $n 2 $1 $2 200 23; done
  for d in 1 2 3 4 5 6; do run depth $n 2 ab$d ab$((d+1)) 200 37; done
  run scintilla $n 1 ab4 ab4 800 41; run scintilla $n 1 ab6 ab6 400 41
  k=400; [ $n = 6 ] && k=200
  for r in nofly nohunt onlyrot; do run restricted $n 2 ab6-$r ab6 $k 53; done
  if [ $n = 4 ]; then for a in perf; do run selfplay 4 2 $a $a 400 11; done; run scintilla 4 1 perf perf 200 41; fi
done
echo FINE > $R/fine_${NS// /_}.txt
