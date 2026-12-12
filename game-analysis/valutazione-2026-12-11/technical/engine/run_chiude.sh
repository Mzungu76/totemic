#!/bin/bash
# Regola proposta dall'autore il 12/12: chi chiude l'apertura muove ancora (suffisso _chiude). Confronto con la regola attuale, stessi semi.
B=$1; T=/tmp/claude-0/tourney; O=$B/simulations/raw/chiude; G=$B/simulations/games/chiude
mkdir -p $O $G; ulimit -s unlimited
run() { # n agente partite seme
  for v in magie0 magie0_chiude; do $T $1 1 $2 $2 $3 $4 $O/n$1_$2_$v.csv $G/n$1_$2_$v.txt $v; done; }
case $2 in
1) run 4 perf 200 901; for e in 0.02 0.05 0.1 0.2; do run 4 eps$e 1000 902; done ;;
2) run 5 perf 200 911; for e in 0.02 0.05; do run 5 eps$e 1000 912; done ;;
3) for e in 0.1 0.2; do run 5 eps$e 1000 913; done; for n in 4 5 6; do run $n tact 1000 92$n; run $n ab4 1000 93$n; done ;;
4) for n in 4 5 6; do run $n ab6 300 94$n; done ;;
5) cd $B/technical/results/exact; timeout 3600 /tmp/claude-0/exact 6 magie0_chiude 30 > ex6_magie0_chiude.csv 2> ex6_magie0_chiude.log ;;
esac
echo FINE > $O/flusso$2.done
