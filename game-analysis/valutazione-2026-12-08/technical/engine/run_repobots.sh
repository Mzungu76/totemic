#!/bin/bash
# Partite tra i bot del repository (Tre Lune, 4 teste, tempi pieni del livello) giudicate dall'oracolo esatto.
# I bot pensano a tempo: i risultati dipendono dalla macchina e dal carico (dichiarato nel rapporto).
cd "$(dirname "$0")"
R=../../simulations/raw/repobots; mkdir -p $R
V=../validation/repobots.ts
run() { local a=$1 b=$2 k=$3 seed=$4; local f=$R/games_L${a}_vs_L${b}.txt
  [ -s $R/judged_L${a}_vs_L${b}.csv ] && return
  (cd ../../../.. && npx tsx game-analysis/valutazione-2026-12-08/technical/validation/repobots.ts 4 $a $b $k $seed) > $f
  ./judge $f $R/judged_L${a}_vs_L${b}.csv; }
run 0 1 40 71; run 1 2 40 72; run 2 3 30 73; run 3 3 20 74; run 2 2 20 75
echo FINE_BOT >> ../../simulations/raw/log_fine.txt
