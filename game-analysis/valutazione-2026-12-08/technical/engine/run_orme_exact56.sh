#!/bin/bash
# Orme: calcoli esatti a 6 teste (prima, è l'altezza ufficiale da torneo) e a 5 teste. Limite di 13 GB e 2 ore ciascuno.
cd "$(dirname "$0")"; export MAKOKA_VAR=orme; O=../results/variante_orme
run() { local n=$1 m=$2; ( ulimit -v 13000000; timeout 7200 ./solve $n $m > $O/esatto_n${n}_$m.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n${n}_$m.txt; }
run 6 scintfast; run 6 matchlazy; run 5 scint; run 5 matchlazy; run 5 restrict
echo FINE > $O/fine_56.txt
