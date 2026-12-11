#!/bin/bash
# Calcoli esatti del Balzo con scavalcamento (MAKOKA_VAR=balzosalto). Aspetta la fine della Scintilla esatta a 5 teste del Balzo con
# limite (già in corso), ferma il resto di quella serie e ricompila; poi 4 teste (Lune, Tre Lune, restricted play, apertura) e 5 teste
# (Scintilla, Tre Lune). Le 6 teste non entrano in memoria (13 GB), come per il Balzo con limite. Uscite in technical/results/variante_balzosalto/.
cd "$(dirname "$0")"
while pgrep -f "solve 5 scint" >/dev/null; do sleep 30; done
pkill -f run_balzolibero_resume.sh; pkill -f "solve 5 matchlazy"
./build.sh > /dev/null 2>&1
export MAKOKA_VAR=balzosalto; O=../results/variante_balzosalto; mkdir -p $O
./solve 4 luna     > $O/esatto_n4_luna.txt
./solve 4 match    > $O/esatto_n4_match.txt
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
run() { local n=$1 m=$2; ( ulimit -v 13000000; timeout 7200 ./solve $n $m > $O/esatto_n${n}_$m.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n${n}_$m.txt; }
run 5 scint; run 5 matchlazy
echo FINE_ESATTO > $O/fine.txt
