#!/bin/sh
# run.sh PLAN.json OUT_DIR look|film [workers]   shares the shots out over a few browsers
P=$1;O=$2;W=$3;N=${4:-3};cd "$(dirname "$0")/../..";mkdir -p "$O"
for i in $(seq 0 $((N-1)));do ids=$(python3 -c "import json,sys;print(','.join([s['id'] for s in json.load(open('$P'))['shots']][$i::$N]))");[ -n "$ids" ]&&{ sed "s/^{/{\"sheet\":\"look$i\",/" "$P" >"$O/plan$i.json";nice -n 4 python3 tools/film/shoot.py "$O/plan$i.json" "$O" $W "$ids" >"$O/log$i.txt" 2>&1 & };done;wait;grep -h FAILED "$O"/log?.txt;echo "finished $W: $(grep -hc 'pictures\|kept\|view\|walked' "$O"/log?.txt|paste -sd+|bc) shots"
