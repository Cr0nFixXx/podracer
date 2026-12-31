#!/bin/bash
# 3D-2b-3-4b: echte Bildfolge (update + render + requestAnimationFrame), WebGL2 und WebGPU, Cockpit und Verfolger, jets=0|1|2, je 2 Sitzungen
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw LIVE_PORT=5486
OUT=/root/out/jets4b; LOG=/root/jets4b_fps.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/$3/" /root/drive.js; }
for BK in webgl gpu; do for REP in 1 2; do for J in 0 1 2; do
  Q="engine=next&preset=high&jets=$J"; [ $BK = webgl ] && Q="$Q&webgl"
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_4b6.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_4b6.out && break; sleep 2; done
  node tools/harness/live.mjs shot boonta start $OUT/w.jpg >> $LOG 2>&1
  for V in "2 false false cockpit" "0 false false chase"; do
    set -- $V
    echo "## FPS $BK jets=$J rep=$REP $4" >> $LOG
    node tools/harness/live.mjs eval "$(code $1 $2 $3)" >> $LOG 2>&1
    node tools/harness/live.mjs eval "$(cat /root/measure_fps.js)" >> $LOG 2>&1
  done
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
done; done; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
