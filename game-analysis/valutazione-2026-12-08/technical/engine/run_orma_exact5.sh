#!/bin/bash
# Orma: Scintilla esatta a 5 teste per le tre versioni (B per prima). Limite di 13 GB e 2 ore ciascuna.
cd "$(dirname "$0")"
for V in ormaB ormaA ormaC; do
  O=../results/variante_$V
  ( export MAKOKA_VAR=$V; ulimit -v 13000000; timeout 7200 ./solve 5 scint > $O/esatto_n5_scint.txt 2>&1 ) || echo "interrotto (tempo o memoria): $?" >> $O/esatto_n5_scint.txt
done
echo FINE > ../results/variante_ormaB/fine_n5.txt
