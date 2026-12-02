#!/bin/bash
set -- $1
tag=$1; shift
case "$1" in ORACLE) export ORACLE=1;; ENDG) export ORACLE=1 ENDG=1;; esac; shift
n=$1; t=$2; a=$3; b=$4; g=$5; seed=$6; ra=$7; rb=$8; inv=$9
out=$(./sim $n $t $a $b $g $seed $ra $rb $inv logs_nofx/${tag}_${a}_${b}_${ra}_${rb}_${inv}.log)
echo "[$tag] $out"
