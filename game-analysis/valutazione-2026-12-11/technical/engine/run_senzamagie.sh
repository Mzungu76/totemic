#!/bin/bash
# Serie sulla variante senza Magie (nucleo + Volo + Balzo), richiesta dall'autore il 12/12. Quattro flussi paralleli.
B=$1; T=/tmp/claude-0/tourney; X=/tmp/claude-0/exact; O=$B/simulations/raw/senzamagie; G=$B/simulations/games/senzamagie; E=$B/technical/results/exact
ulimit -s unlimited
case $2 in
1) cd $E; for v in solovolo solobalzo; do $X 4 $v 28 > ex4_$v.csv 2> ex4_$v.log; done
   for v in solovolo solobalzo; do $X 5 $v 29 > ex5_$v.csv 2> ex5_$v.log; done ;;
2) for e in 0.02 0.05 0.1; do $T 4 1 eps$e eps$e 1000 801 $O/n4_eps${e}_self.csv "" magie0; done
   $T 4 1 perf perf 200 802 $O/n4_perf_self.csv $G/n4_perf_self.txt magie0
   for e in 0.02 0.05; do $T 4 1 eps$e ab6 400 803 $O/n4_eps${e}_vs_ab6.csv "" magie0; done ;;
3) for n in 4 5 6; do for a in tact ab4; do $T $n 1 $a $a 2000 81$n $O/n${n}_${a}_self.csv $G/n${n}_${a}_self.txt magie0; done; done
   for n in 4 5 6; do $T $n 1 ab6 ab6 600 82$n $O/n${n}_ab6_self.csv $G/n${n}_ab6_self.txt magie0; done ;;
4) for n in 4 5 6; do for d in 2 3 4 5 6; do p=$((d-1)); $T $n 1 ab$d ab$p 400 83$n$d $O/n${n}_ab${d}_vs_ab${p}.csv "" magie0; done; done
   for n in 4 5 6; do $T $n 1 ab2 tact 400 84$n $O/n${n}_ab2_vs_tact.csv "" magie0; $T $n 1 mcts1000 ab4 100 85$n $O/n${n}_mcts_vs_ab4.csv "" magie0; done
   $T 4 1 ab7 ab6 200 860 $O/n4_ab7_vs_ab6.csv "" magie0 ;;
esac
echo FINE > $O/flusso$2.done
