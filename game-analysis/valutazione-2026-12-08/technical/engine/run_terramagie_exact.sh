#!/bin/bash
# Calcoli esatti della via intermedia «terra con Magie» (MAKOKA_VAR=terramagie): regole attuali, Sonno e Rabbia solo sugli animali
# di terra. Stessi modi delle regole attuali (matchfast a 5 e 6 teste). Uscite in technical/results/variante_terra_magie/.
cd "$(dirname "$0")"; export MAKOKA_VAR=terramagie; O=../results/variante_terra_magie; mkdir -p $O
./solve 4 scint    > $O/esatto_n4_scint.txt
./solve 4 luna     > $O/esatto_n4_luna.txt
./solve 4 match    > $O/esatto_n4_match.txt
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
./solve 5 scint    > $O/esatto_n5_scint.txt
./solve 5 matchfast > $O/esatto_n5_match.txt
./solve 5 restrict > $O/esatto_n5_restrict.txt
timeout 7200 ./solve 6 matchfast > $O/esatto_n6_match.txt 2>&1 || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_match.txt
echo FINE_ESATTO > $O/fine.txt
