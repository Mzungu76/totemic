#!/bin/bash
# torneo a girone: tour.sh n target giochi seed agenti...
n=$1; t=$2; g=$3; seed=$4; shift 4
ag=("$@")
for ((i=0;i<${#ag[@]};i++)); do for ((j=i+1;j<${#ag[@]};j++)); do echo "${ag[$i]} ${ag[$j]}"; done; done | \
  xargs -P${P:-4} -L1 bash -c './sim '"$n $t"' $0 $1 '"$g $seed"' 0 0 '"${INV:-0}"' logs/tour${TAG}_n'"$n"'_t'"$t"'_$0_$1.log'
