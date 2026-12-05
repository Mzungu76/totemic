#!/bin/bash
# esegue un torneo: EXP n target A B partite seme [oracle tokens refill sleep rage winnerStarts]
cd "$(dirname "$0")"
EXP=$1; shift
n=$1; t=$2; A=$3; B=$4; G=$5; S=$6; shift 6
OUT=../../simulations/raw/$EXP; GOUT=../../simulations/games/$EXP
mkdir -p $OUT $GOUT
tag="n${n}_t${t}_${A}_vs_${B}$( [ $# -gt 1 ] && echo _rules_$(echo ${@:2} | tr ' ' '-') )"
tag=${tag//:/-}
[ -s $OUT/$tag.csv ] && [ $(wc -l < $OUT/$tag.csv) -gt $G ] && exit 0
./tourney $n $t $A $B $G $S $OUT/$tag.csv $GOUT/$tag.txt "$@"
