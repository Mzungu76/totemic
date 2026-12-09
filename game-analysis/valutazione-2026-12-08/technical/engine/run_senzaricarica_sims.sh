#!/bin/bash
# Esperimento «regole superflue»: Tre Lune senza la ricarica sull'1-1 (MAKOKA_SENZA=64), stessi agenti, semi e numeri di partite del
# self-play di run_sims.sh e run_oracle.sh. Uscite in ../../simulations/regole_superflue/senza_ricarica/.
cd "$(dirname "$0")"; export MAKOKA_SENZA=64
R=../../simulations/regole_superflue/senza_ricarica/raw; G=../../simulations/regole_superflue/senza_ricarica/games
mkdir -p $R/selfplay $G
run() { local n=$1 a=$2 k=$3; local tag="n${n}_t2_${a}_vs_${a}"; [ -s $R/selfplay/$tag.csv ] && return
  local j=0; [ "$n" = 4 ] && j=1
  ./sim $n 2 $a $a $k 11 $R/selfplay/$tag.csv $G/selfplay_$tag.txt $j 3 >> $R/selfplay/log.txt; }
for n in 4 5 6; do
  for a in rand greedy tact ab4; do run $n $a 800; done
  run $n ab6 400; run $n ab8 200
done
for a in perf eps5 eps20; do run 4 $a 400; done
echo FINE > $R/fine.txt
