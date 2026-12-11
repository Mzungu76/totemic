#!/bin/bash
# Calcoli esatti della variante «2 Magie a testa, nessun reintegro» a 4 teste: Scintilla, Lune, Tre Lune, restricted play (senza Volo, senza Balzo, solo rotazioni), apertura.
cd "$(dirname "$0")"; export MAKOKA_VAR=balzosalto MAKOKA_MAGIE=2 MAKOKA_SENZA=64
O=../results/variante_balzosalto_magie2; mkdir -p $O
for m in scint luna match restrict opening; do [ -s $O/esatto_n4_$m.txt ] || ./solve_m2 4 $m > $O/esatto_n4_$m.txt; done
echo FINE_ESATTO > $O/fine.txt
