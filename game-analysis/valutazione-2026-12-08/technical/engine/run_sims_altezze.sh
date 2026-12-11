#!/bin/bash
# Copia di run_caccia_sims.sh con le altezze scelte da NS (es. NS=6), per giocare una sola altezza in parallelo.
# Simulazioni delle varianti Caccia: ./run_caccia_sims.sh caccia1 | caccia2   (uscite in ../../simulations/variante_<var>/)
# PIANO RIDOTTO. Con la Caccia la ricerca alfa-beta è da 10 a 100 volte più lenta (mosse doppie): una partita a 6 teste costa circa
# 9 s ad AB4, 34 s ad AB6 e diversi minuti ad AB8 (misurato il 2026-12-10). Rispetto a run_sims.sh quindi: niente AB8; AB6 con meno
# partite; profondità da AB1 fino ad AB6; restricted play con AB4 (le stesse partite con AB4 e le regole attuali sono in
# ../../simulations/riferimento_ab4/, prodotte da run_riferimento_ab4.sh, per un confronto alla pari). Stessi semi di run_sims.sh.
cd "$(dirname "$0")"; V=$1; export MAKOKA_VAR=$V
R=../../simulations/variante_$V/raw; G=../../simulations/variante_$V/games
mkdir -p $R/selfplay $R/ladder $R/depth $R/restricted $R/scintilla $R/lines $G
run() { # gruppo teste target A B partite seme [thread]
  local grp=$1 n=$2 t=$3 a=$4 b=$5 k=$6 seed=$7 th=${8:-3}
  local tag="n${n}_t${t}_${a}_vs_${b}"
  [ -s $R/$grp/$tag.csv ] && return
  # giudice esatto (4 teste) solo dove serve: autogioco e agenti con l'oracolo; con la Caccia costruirlo costa circa 4 minuti a serie
  local j=0; [ "$n" = 4 ] && { [ "$grp" = selfplay ] || [[ "$a$b" == *perf* ]] || [[ "$a$b" == *eps* ]]; } && j=1
  ./sim $n $t $a $b $k $seed $R/$grp/$tag.csv $G/${grp}_$tag.txt $j $th >> $R/$grp/log.txt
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
  if [ $n = 4 ]; then
    for a in perf eps5 eps20; do run selfplay 4 2 $a $a 200 11; done
    run scintilla 4 1 perf perf 200 41; run scintilla 4 1 eps5 eps5 200 41
    for p in "perf ab6" "eps5 ab6" "eps20 ab6" "eps5 eps20" "perf eps5" "perf eps20" "eps20 ab4"; do set -- $p; run ladder 4 2 $1 $2 100 23; done
    for a in perf ab6 greedy rand; do [ -s $R/lines/lines_$a.csv ] || ./lines $a 200 61 $R/lines/lines_$a.csv; done
  fi
done
echo FINE > $R/fine_${NS// /_}.txt
