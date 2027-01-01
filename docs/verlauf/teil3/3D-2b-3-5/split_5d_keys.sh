#!/bin/bash
# 3D-2b-3-5d-2: Ursache der ~2,4 s je Bild im Splitscreen eingrenzen (Zaehler, kein Eingriff). Solo und Split, jets=0, WebGPU, high.
# Aufruf auf dem GPU-Rechner (vorher ps und top):  bash /root/split_5d_keys.sh    Ausgabe /root/split_5d_keys.log
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
cd /root/podracer || exit 2
OUT=/root/out/split5d; mkdir -p $OUT; LOG=/root/split_5d_keys.log; : > $LOG
LIVE="node tools/harness/live.mjs"
echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG; top -bn1 | head -4 >> $LOG
one() { # $1 Fall, $2 Anfrage
  echo "##### $1  [$2]" >> $LOG
  ( { setsid nohup $LIVE start "$2" 1280x720; } > $OUT/keys_$1.start.log 2>&1 < /dev/null & )
  for i in $(seq 1 90); do $LIVE log > /dev/null 2>&1 && break; sleep 2; done
  timeout 900 $LIVE shot boonta start $OUT/keys_$1_shot.jpg > /dev/null 2>&1; echo "shot exit $?" >> $LOG
  timeout 600 $LIVE eval "$(cat /root/p5dt_drive.js)" >> $LOG 2>&1
  timeout 1200 $LIVE eval "$(cat /root/p5dt_keys.js)" > $OUT/keys_$1.json 2>&1; echo "keys exit $?" >> $LOG
  cut -c1-3000 $OUT/keys_$1.json >> $LOG; echo >> $LOG
  timeout 120 $LIVE stop >> $LOG 2>&1; sleep 3
  pgrep -fa '[l]ive.mjs' | cut -c1-80 >> $LOG; echo "(Ende $1)" >> $LOG
}
Q="engine=next&preset=high&fakepad=1&jets=0"
one solo "$Q"
one split "$Q&split=1"
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
