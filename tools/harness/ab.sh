#!/bin/bash
# One session, one picture as it is and one more per piece of code: name_0.jpg, name_1.jpg …
#   bash tools/harness/ab.sh <name> <port> "<query>" <track> <view> ["code" …]     (SIZE=1280x720, pictures in $OUT, messages in /tmp/<name>.out)
# Different ports may run side by side on a machine with enough memory (some 2 GB each).
export LIVE_PORT=$2 PLAYWRIGHT_DIR=${PLAYWRIGHT_DIR:-/root/pw}; N=$1; Q=$3; T=$4; V=$5; shift 5; O=${OUT:-/root/out}; mkdir -p "$O"; cd "$(dirname "$0")/../.."
rm -f $O/$N*.jpg /tmp/$N.*; L="node tools/harness/live.mjs"; S=$(date +%s); el(){ echo "$(( $(date +%s)-S )) s"; }
setsid nohup $L start "$Q" ${SIZE:-1280x720} > /tmp/$N.log 2>&1 < /dev/null &
for i in $(seq 1 90); do grep -q bereit /tmp/$N.log && break; sleep 1; done
timeout 1500 $L shot "$T" "$V" $O/${N}_0.jpg > /tmp/$N.out 2>&1; echo "[Bild 0 nach $(el)]" >> /tmp/$N.out; $L log >> /tmp/$N.out 2>&1
k=1; for c in "$@"; do timeout 900 $L again $O/${N}_$k.jpg "$c" >> /tmp/$N.out 2>&1; echo "[Bild $k nach $(el)]" >> /tmp/$N.out; k=$((k+1)); done
$L log >> /tmp/$N.out 2>&1; $L stop >> /tmp/$N.out 2>&1; echo "exit nach $(el)" >> /tmp/$N.out
