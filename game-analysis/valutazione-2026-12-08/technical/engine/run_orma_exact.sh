#!/bin/bash
# Calcoli esatti a 4 teste delle varianti Orma: ./run_orma_exact.sh ormaA | ormaB | ormaC | ormaCm   (uscite in ../results/variante_<var>/)
# SUF: suffisso della cartella (es. _attesa1 con MAKOKA_ATTESA=1). Orma: oltre alle 3 Magie, una doppia rotazione per giocatore e per partita (vedi orma() in makoka.hpp). Limite di 13 GB e 2 ore.
cd "$(dirname "$0")"; V=$1; export MAKOKA_VAR=$V; O=../results/variante_$V${SUF}; mkdir -p $O; SOLVE=${SOLVE:-./solve}  # SOLVE: eseguibile del solutore
./checkorma 3000 > $O/controllo_regole.txt
for m in scint luna match restrict opening; do
  ( ulimit -v 13000000; timeout 7200 $SOLVE 4 $m > $O/esatto_n4_$m.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n4_$m.txt
done
echo FINE_ESATTO > $O/fine.txt
