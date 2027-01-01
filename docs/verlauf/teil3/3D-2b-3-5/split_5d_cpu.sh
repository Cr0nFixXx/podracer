#!/bin/bash
# 3D-2b-3-5d-2: wohin gehen die ~2,4 s CPU-Zeit je Bild im Splitscreen? (live.mjs cpu = CDP-Profiler, Eigenzeit je Funktion). Split, next, high, jets=0, 3 Bilder.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
cd /root/podracer || exit 2
OUT=/root/out/split5d; LOG=/root/split_5d_cpu.log; : > $LOG
LIVE="node tools/harness/live.mjs"
echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
( { setsid nohup $LIVE start "engine=next&preset=high&fakepad=1&split=1&jets=0" 1280x720; } > $OUT/cpu_start.log 2>&1 < /dev/null & )
for i in $(seq 1 90); do $LIVE log > /dev/null 2>&1 && break; sleep 2; done
timeout 900 $LIVE shot boonta start $OUT/cpu_shot.jpg > /dev/null 2>&1; echo "shot exit $?" >> $LOG
timeout 600 $LIVE eval "$(cat /root/p5dt_drive.js)" >> $LOG 2>&1
timeout 1200 $LIVE cpu 3 > $OUT/cpu_profil.txt 2>&1; echo "cpu exit $?" >> $LOG
wc -l $OUT/cpu_profil.txt >> $LOG
timeout 120 $LIVE stop >> $LOG 2>&1; sleep 3; pgrep -fa '[l]ive.mjs' | cut -c1-80 >> $LOG
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
