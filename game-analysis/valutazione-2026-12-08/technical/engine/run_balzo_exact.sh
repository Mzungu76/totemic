#!/bin/bash
# Calcoli esatti della variante Balzo (MAKOKA_VAR=balzo): un animale di terra sveglio e non allineato si scambia con il vicino sopra o
# sotto, una volta per Luna per animale; Volo, Sonno, Rabbia e Magie come oggi. Prima 4 teste, poi 6 (altezza da torneo), poi 5.
# Limite di 13 GB e 2 ore per i calcoli a 5 e 6 teste. Uscite in technical/results/variante_balzo/.
cd "$(dirname "$0")"; export MAKOKA_VAR=balzo; O=../results/variante_balzo; mkdir -p $O
./checkbalzo 3000  > $O/controllo_regole.txt
./solve 4 scint    > $O/esatto_n4_scint.txt
./solve 4 luna     > $O/esatto_n4_luna.txt
./solve 4 match    > $O/esatto_n4_match.txt
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
run() { local n=$1 m=$2; ( ulimit -v 13000000; timeout 7200 ./solve $n $m > $O/esatto_n${n}_$m.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n${n}_$m.txt; }
run 6 scintfast; run 6 matchlazy; run 5 scint; run 5 matchlazy; run 5 restrict
echo FINE_ESATTO > $O/fine.txt
