#!/bin/bash
# 3D-2b-3-4b: (1) Bilder jets=0 und jets=2 (Verfolger, Cockpit, Rueckblick), (2) Messreihe kosten.mjs (GPU-Zeit je Durchgang), WebGPU, echte Karte
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4b; mkdir -p $OUT; LOG=/root/jets4b_all.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/$3/" /root/drive.js; }
for J in 0 2; do
  export LIVE_PORT=5483
  (nohup node tools/harness/live.mjs start "engine=next&preset=high&jets=$J" 1280x720 > /root/live_4b3.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_4b3.out && break; sleep 2; done
  node tools/harness/live.mjs shot boonta start $OUT/x.jpg >> $LOG 2>&1
  for V in "0 false false chase" "2 false false cockpit" "2 true false rear"; do
    set -- $V
    echo "## Bild jets=$J $4" >> $LOG
    node tools/harness/live.mjs eval "$(code $1 $2 $3)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/look_j${J}_$4.jpg >> $LOG 2>&1
  done
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
done
echo "BILDER FERTIG $(date -u +%H:%M:%S)" >> $LOG
run() { # cam rear held jets rep tag
  export LIVE_PORT=$((5500 + RANDOM % 300))
  echo "##### $6 jets=$4 rep=$5 $(date -u +%H:%M:%S)" >> $LOG
  WITH="$(code $1 $2 $3)" JSON_OUT=$OUT/k_$6_j$4_r$5.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=high&jets=$4" boonta start 40 >> $LOG 2>&1
  sleep 2
}
for REP in 1 2; do for J in 0 1 2; do run 2 false false $J $REP cockpit; run 0 false false $J $REP chase; done; done
for J in 0 2; do run 2 false true $J 1 held_cockpit; done
for REP in 1 2; do for J in 0 2; do run 2 true false $J $REP rear; done; done
for J in 0 1 2; do run 2 false false $J 3 cockpit; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
