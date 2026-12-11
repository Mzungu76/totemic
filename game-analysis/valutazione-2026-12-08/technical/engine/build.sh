#!/bin/bash
# Compila tutti gli strumenti del laboratorio (g++ 13.3, C++17). Nessuna dipendenza esterna.
cd "$(dirname "$0")"
for p in solve validate solvecheck sim lines judge c1freq tree checkgiocatore superflue animali checkcaccia checkorma checkbalzo retro ribaltoni finale fasi; do
  g++ -O3 -march=native -std=c++17 -pthread -o $p $p.cpp || exit 1
done
cp solve solve_c1   # stesso sorgente: la variante C1 si attiva con MAKOKA_C1=regolamento
echo compilati: solve solve_c1 validate solvecheck sim lines judge c1freq tree checkgiocatore superflue animali checkcaccia checkorma checkbalzo retro
