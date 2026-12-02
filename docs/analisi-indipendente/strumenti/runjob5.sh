#!/bin/bash
IFS='|' read pre args <<< "$1"
set -- $pre; nm=$1; shift
set -- $args
out=$(env $pre_env $(echo "$pre" | cut -d' ' -f2-) ./sim $1 $2 $3 $4 $5 $6 $7 $8 $9 logs_var/${nm}_$1_$2_$3_$4.log)
echo "[$nm $(echo "$pre" | cut -d' ' -f2-)] $out"
