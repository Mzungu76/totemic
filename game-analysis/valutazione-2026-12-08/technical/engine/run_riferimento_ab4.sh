#!/bin/bash
# Riferimento per le varianti Caccia: restricted play con AB4 e le regole attuali (stessi semi e numeri di run_caccia_sims.sh).
cd "$(dirname "$0")"; unset MAKOKA_VAR
R=../../simulations/riferimento_ab4/raw; G=../../simulations/riferimento_ab4/games; mkdir -p $R/restricted $G
for n in 4 5 6; do
  k=200; [ $n = 6 ] && k=100
  for a in ab4 ab4-nofly ab4-nomagic ab4-nosleep ab4-norage ab4-onlyrot ab4-step1 ab4-step2; do
    tag="n${n}_t2_${a}_vs_ab4"; [ -s $R/restricted/$tag.csv ] || ./sim $n 2 $a ab4 $k 53 $R/restricted/$tag.csv $G/restricted_$tag.txt $([ $n = 4 ] && echo 1 || echo 0) 3 >> $R/restricted/log.txt
  done
done
echo FINE > $R/fine.txt
