#!/bin/bash
# Balzo senza limite (MAKOKA_VAR=balzolibero) con l'analisi retrograda che riconosce le patte, poi ripresa dei calcoli esatti del
# Balzo con limite rimasti interrotti dal riavvio della sessione (6 teste Tre Lune, poi 5 teste). Limite di 13 GB e 2 ore ciascuno.
cd "$(dirname "$0")"; L=../results/variante_balzolibero; O=../results/variante_balzo; mkdir -p $L
( ulimit -v 13000000; MAKOKA_VAR=balzolibero timeout 7200 ./retro 5 > $L/retro_n5_scint.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $L/retro_n5_scint.txt
export MAKOKA_VAR=balzo
run() { local n=$1 m=$2; ( ulimit -v 13000000; timeout 7200 ./solve $n $m > $O/esatto_n${n}_$m.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n${n}_$m.txt; }
run 6 matchlazy; run 5 scint; run 5 matchlazy; run 5 restrict
echo FINE_ESATTO > $O/fine.txt
