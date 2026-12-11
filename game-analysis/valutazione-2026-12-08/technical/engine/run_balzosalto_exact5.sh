#!/bin/bash
# Ripresa della Tre Lune esatta a 5 teste del Balzo con scavalcamento dopo un secondo riavvio del computer (la Scintilla era già finita).
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto; O=../results/variante_balzosalto
( ulimit -v 13000000; timeout 7200 ./solve 5 matchlazy > $O/esatto_n5_matchlazy.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n5_matchlazy.txt
echo FINE_ESATTO > $O/fine.txt
