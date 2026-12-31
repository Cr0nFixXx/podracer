#!/bin/bash
# 3D-2b-3-4b: WebGL2 (&webgl), echte GPU-Zeit je Bild mit EXT_disjoint_timer_query_webgl2, Cockpit und Verfolger
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw LIVE_PORT=5485
OUT=/root/out/jets4b; LOG=/root/jets4b_gl2.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/$3/" /root/drive.js; }
for SPEC in "1 0" "1 1" "1 2" "2 0" "2 2"; do
  set -- $SPEC; REP=$1; J=$2
  (nohup node tools/harness/live.mjs start "engine=next&preset=high&jets=$J&webgl" 1280x720 > /root/live_4b5.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_4b5.out && break; sleep 2; done
  node tools/harness/live.mjs shot boonta start $OUT/z.jpg >> $LOG 2>&1
  for V in "2 false false cockpit" "0 false false chase"; do
    set -- $V
    echo "## GL2 jets=$J rep=$REP $4" >> $LOG
    node tools/harness/live.mjs eval "$(code $1 $2 $3)" >> $LOG 2>&1
    node tools/harness/live.mjs eval "$(cat /root/measure_gl2.js)" >> $LOG 2>&1
  done
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
