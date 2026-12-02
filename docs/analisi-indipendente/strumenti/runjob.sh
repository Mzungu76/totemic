#!/bin/bash
read n t rA rB inv ws lab <<< "$1"
r=$(./solve $n $t wl $rA $rB $inv $ws 0 | head -1)
echo "$lab | $r"
