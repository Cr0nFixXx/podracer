#!/bin/bash
# 3D-2b-3-4c: Cockpit-Bild mit und ohne Strahl (sieht man den eigenen Strahl im Cockpit?). GPU-Rechner, rund 2 min, danach /root/out/jets4c/cockpit_j0.jpg und cockpit_j2.jpg.
# Vorher nach /root kopieren: drive.js (aus 3D-2b-3-4b) und dieses Skript. Die Karte darf nicht anderweitig benutzt werden.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4c; mkdir -p $OUT; LOG=/root/jets4c_bild.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/false/" -e "s/__HELD__/false/" /root/drive.js; }
for J in 0 2; do
  export LIVE_PORT=5484
  (nohup node tools/harness/live.mjs start "engine=next&preset=high&jets=$J" 1280x720 > /root/live_4c_bild.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_4c_bild.out && break; sleep 2; done
  node tools/harness/live.mjs shot boonta start $OUT/probe_start_j$J.jpg >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(code 2)" >> $LOG 2>&1
  node tools/harness/live.mjs snap $OUT/cockpit_j$J.jpg >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(code 0)" >> $LOG 2>&1
  node tools/harness/live.mjs snap $OUT/chase_j$J.jpg >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
