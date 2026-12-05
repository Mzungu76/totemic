#!/bin/bash
cd "$(dirname "$0")"; R=../results
{
for n in 4 5 6; do for t in 2 1; do
  for T in 0 1 2 3 4 5; do ./exact rules $n $t $T 1 1 1 0; done
  ./exact rules $n $t 3 0 1 1 0; ./exact rules $n $t 3 2 1 1 0
  ./exact rules $n $t 3 1 1 0 0; ./exact rules $n $t 3 1 0 1 0
  ./exact rules $n $t 3 1 1 1 1
done; done
} > $R/rules_ablation.txt 2>&1
{
for n in 4 5 6; do for m in 1 2 3 4 8 16 32 64 128 256; do ./exact restr $n 2 $m; done; done
} > $R/restricted_exact.txt 2>&1
./exact enum 6 2 > $R/enum_n6_trelune.txt 2>&1
