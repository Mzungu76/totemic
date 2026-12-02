#!/bin/bash
# righe: n target rA rB inv winnerStarts etichetta
cfgs=(
"0 0 0 0 base"
"0 0 1 0 A-senza-Sonno" "0 0 2 0 A-senza-Rabbia" "0 0 4 0 A-senza-Paura" "0 0 7 0 A-senza-effetti"
"0 0 8 0 B-senza-Sonno" "0 0 16 0 B-senza-Rabbia" "0 0 32 0 B-senza-Paura" "0 0 56 0 B-senza-effetti"
"0 0 63 0 nessun-effetto" "0 0 9 0 entrambi-senza-Sonno" "0 0 18 0 entrambi-senza-Rabbia" "0 0 36 0 entrambi-senza-Paura"
"2 0 0 0 A-solo-1-scatto" "0 2 0 0 B-solo-1-scatto"
"8 0 0 0 A-solo-massimo" "0 8 0 0 B-solo-massimo"
"4 0 0 0 A-no-effetti-in-apertura" "0 4 0 0 B-no-effetti-in-apertura"
"16 0 0 0 A-no-effetti-dopo-apertura" "0 16 0 0 B-no-effetti-dopo-apertura"
"1 0 0 0 A-puo-passare" "0 1 0 0 B-puo-passare"
)
for nt in "$@"; do
  for c in "${cfgs[@]}"; do set -- $c; echo "$nt $1 $2 $3 0 $4"; done
  if [[ "$nt" == *" 2" ]]; then echo "$nt 0 0 0 1 inizia-chi-vince-il-giro"; fi
done
