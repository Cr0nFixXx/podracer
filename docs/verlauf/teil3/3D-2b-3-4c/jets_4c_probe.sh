#!/bin/bash
# 3D-2b-3-4c-0: Geometrie-Probe (Kamera in der Huelle? Bildanteil der Huelle je Strahl) und Reset-Test. GPU-Rechner, rund 3 min.
# Vorher nach /root kopieren: drive.js (aus 3D-2b-3-4b), hull_probe.js, reset_check.js, dieses Skript.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
mkdir -p /root/out/jets4c; LOG=/root/jets4c_probe.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/false/" /root/drive.js; }
J=2
export LIVE_PORT=5483
(nohup node tools/harness/live.mjs start "engine=next&preset=high&jets=$J" 1280x720 > /root/live_4c.out 2>&1 < /dev/null &)
for i in $(seq 1 150); do grep -q bereit /root/live_4c.out && break; sleep 2; done
# erst `shot` laedt die Strecke und legt `g` an (ohne diesen Schritt ist `g` in `eval` undefiniert)
node tools/harness/live.mjs shot boonta start /root/out/jets4c/probe_start.jpg >> $LOG 2>&1
for V in "2 false cockpit" "0 false chase" "2 true rear"; do
  set -- $V
  echo "## jets=$J $3" >> $LOG
  node tools/harness/live.mjs eval "$(code $1 $2)" >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(cat /root/hull_probe.js)" >> $LOG 2>&1
done
echo "## Reset-Test (Cockpit)" >> $LOG
node tools/harness/live.mjs eval "$(code 2 false)" >> $LOG 2>&1
node tools/harness/live.mjs eval "$(cat /root/reset_check.js)" >> $LOG 2>&1
node tools/harness/live.mjs stop >> $LOG 2>&1
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
