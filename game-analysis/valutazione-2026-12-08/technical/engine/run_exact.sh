#!/bin/bash
# Soluzioni esatte a 5 e 6 teste (lunghe): una alla volta per non esaurire la memoria.
cd "$(dirname "$0")/.."
engine/solve 5 matchfast > results/esatto_n5_match.txt 2>&1
engine/solve 5 luna 0 > results/esatto_n5_luna_senzaVolo.txt 2>&1
engine/solve 5 scint > results/esatto_n5_scint.txt 2>&1
timeout 5400 engine/solve 6 scintfast > results/esatto_n6_scintfast.txt 2>&1 || echo "interrotto (tempo o memoria): $?" >> results/esatto_n6_scintfast.txt
