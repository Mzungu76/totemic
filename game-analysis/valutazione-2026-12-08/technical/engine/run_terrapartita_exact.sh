#!/bin/bash
# Calcoli esatti della variante «una volta a partita» (MAKOKA_VAR=terrapartita): ogni giocatore può addormentare oppure arrabbiare ciascun
# animale di terra una sola volta per partita; resta «una volta per animale e per Luna»; niente Magie, niente ricarica. Stessi modi delle
# regole attuali. A 6 teste il calcolo può non entrare in memoria: limite di 13 GB e di 2 ore. Uscite in technical/results/variante_terra_partita/.
cd "$(dirname "$0")"; export MAKOKA_VAR=terrapartita; O=../results/variante_terra_partita; mkdir -p $O
./solve 4 scint    > $O/esatto_n4_scint.txt
./solve 4 luna     > $O/esatto_n4_luna.txt
./solve 4 match    > $O/esatto_n4_match.txt
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
./solve 5 scint    > $O/esatto_n5_scint.txt
./solve 5 matchfast > $O/esatto_n5_match.txt
./solve 5 restrict > $O/esatto_n5_restrict.txt
( ulimit -v 13000000; timeout 7200 ./solve 6 scint > $O/esatto_n6_scint.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_scint.txt
( ulimit -v 13000000; timeout 7200 ./solve 6 matchfast > $O/esatto_n6_match.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_match.txt
echo FINE_ESATTO > $O/fine.txt
