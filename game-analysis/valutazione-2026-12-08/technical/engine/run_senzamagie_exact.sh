#!/bin/bash
# Calcoli esatti della variante «senza Magie» a 4 teste: Scintilla, Lune, Tre Lune, restricted play (senza Volo, senza Balzo, solo rotazioni), apertura.
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto MAKOKA_SENZAMAGIE=1
O=../results/variante_balzosenzamagie; mkdir -p $O
for m in scint luna match restrict opening; do [ -s $O/esatto_n4_$m.txt ] || ./solve 4 $m > $O/esatto_n4_$m.txt; done
echo FINE_ESATTO > $O/fine.txt
