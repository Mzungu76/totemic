#!/bin/bash
# Calcoli esatti delle varianti con la Magia Caccia: ./run_caccia_exact.sh caccia1 | caccia2
#   caccia1: la Caccia ruota il gruppo dell'animale scelto e poi, se si vuole, un altro gruppo che non lo contiene;
#   caccia2: la Caccia ruota due volte il gruppo dell'animale scelto (la seconda facoltativa).
# La Caccia è una terza Magia accanto a Sonno e Rabbia (stesse 3 Magie per partita, stesse regole). Limite di 13 GB e 2 ore a 6 teste.
cd "$(dirname "$0")"; V=$1; export MAKOKA_VAR=$V; O=../results/variante_$V; mkdir -p $O
./checkcaccia 5000 > $O/controllo_regole.txt
./solve 4 scint    > $O/esatto_n4_scint.txt
./solve 4 luna     > $O/esatto_n4_luna.txt
./solve 4 match    > $O/esatto_n4_match.txt
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
( ulimit -v 13000000; timeout 7200 ./solve 5 scint > $O/esatto_n5_scint.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n5_scint.txt
( ulimit -v 13000000; timeout 7200 ./solve 5 matchlazy > $O/esatto_n5_match.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n5_match.txt
( ulimit -v 13000000; timeout 7200 ./solve 5 restrict > $O/esatto_n5_restrict.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n5_restrict.txt
( ulimit -v 13000000; timeout 7200 ./solve 6 scintfast > $O/esatto_n6_scint.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_scint.txt
( ulimit -v 13000000; timeout 7200 ./solve 6 matchlazy > $O/esatto_n6_match.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_match.txt
echo FINE_ESATTO > $O/fine.txt
