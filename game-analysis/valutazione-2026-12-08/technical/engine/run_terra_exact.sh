#!/bin/bash
# Calcoli esatti della variante «animali di terra» (MAKOKA_VAR=terra). Uscite in technical/results/variante_terra/.
cd "$(dirname "$0")"; export MAKOKA_VAR=terra; O=../results/variante_terra; mkdir -p $O
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
./solve 5 scint    > $O/esatto_n5_scint.txt
./solve 5 match    > $O/esatto_n5_match.txt
./solve 5 restrict > $O/esatto_n5_restrict.txt
./solve 6 scint    > $O/esatto_n6_scint.txt
./solve 6 match    > $O/esatto_n6_match.txt
echo FINE_ESATTO > $O/fine.txt
