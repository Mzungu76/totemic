#!/bin/bash
# Ripresa dei calcoli esatti del Balzo con scavalcamento dopo un riavvio del computer: Lune e Tre Lune a 4 teste erano già finite.
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto; O=../results/variante_balzosalto
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
run() { local n=$1 m=$2; ( ulimit -v 13000000; timeout 7200 ./solve $n $m > $O/esatto_n${n}_$m.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n${n}_$m.txt; }
run 5 scint; run 5 matchlazy
echo FINE_ESATTO > $O/fine.txt
