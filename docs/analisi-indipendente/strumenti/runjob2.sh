#!/bin/bash
set -- $1
tag=$1; shift
if [ "$1" = ORACLE ]; then shift; export ORACLE=1; fi
n=$1; t=$2; a=$3; b=$4; g=$5; seed=$6; ra=$7; rb=$8; inv=$9
out=$(./sim $n $t $a $b $g $seed $ra $rb $inv logs/${tag}_${a}_${b}_${ra}_${rb}_${inv}.log)
echo "[$tag] $out"
