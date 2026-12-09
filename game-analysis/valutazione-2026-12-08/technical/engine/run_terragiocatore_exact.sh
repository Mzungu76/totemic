#!/bin/bash
# Calcoli esatti della variante «una volta per giocatore» (MAKOKA_VAR=terragiocatore): variante «terra» senza il limite condiviso per Luna;
# in ogni Luna ciascun giocatore può addormentare oppure arrabbiare ciascun animale di terra una volta. Le Lune sono indipendenti, quindi per la
# Tre Lune a 5 e 6 teste basta il calcolo su richiesta (matchlazy). Limite di 13 GB e di 2 ore a 6 teste. Uscite in technical/results/variante_terra_giocatore/.
cd "$(dirname "$0")"; export MAKOKA_VAR=terragiocatore; O=../results/variante_terra_giocatore; mkdir -p $O
./checkgiocatore 20000 > $O/controllo_regole.txt
./solve 4 scint    > $O/esatto_n4_scint.txt
./solve 4 luna     > $O/esatto_n4_luna.txt
./solve 4 match    > $O/esatto_n4_match.txt
./solve 4 restrict > $O/esatto_n4_restrict.txt
./solve 4 opening  > $O/esatto_n4_opening.txt
./solve 5 scint    > $O/esatto_n5_scint.txt
./solve 5 matchlazy > $O/esatto_n5_match.txt
./solve 5 restrict > $O/esatto_n5_restrict.txt
( ulimit -v 13000000; timeout 7200 ./solve 6 scint > $O/esatto_n6_scint.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_scint.txt
( ulimit -v 13000000; timeout 7200 ./solve 6 matchlazy > $O/esatto_n6_match.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n6_match.txt
echo FINE_ESATTO > $O/fine.txt
