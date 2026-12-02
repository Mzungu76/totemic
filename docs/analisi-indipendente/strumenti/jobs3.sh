#!/bin/bash
cd "$(dirname "$0")"
( ./laptable 5 0 > lap5.txt 2>&1; ./laptable 6 0 > lap6.txt 2>&1 ) &
( ./firstmoves 5 1 > fm_5_1.txt; ./firstmoves 6 1 > fm_6_1.txt; ./firstmoves 5 2 > fm_5_2.txt ) &
( ./solve 4 2 full 0 0 0 0 1 > full_4_2_paths.txt; ./solve 5 1 full 0 0 0 0 1 > full_5_1_paths.txt; ./solve 6 1 full > full_6_1.txt ) &
wait
