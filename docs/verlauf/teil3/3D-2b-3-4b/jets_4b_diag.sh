#!/bin/bash
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw LIVE_PORT=5487
LOG=/root/jets4b_diag.log; : > $LOG; cd /root/podracer
(nohup node tools/harness/live.mjs start "engine=next&preset=high&jets=2" 1280x720 > /root/live_4b7.out 2>&1 < /dev/null &)
for i in $(seq 1 150); do grep -q bereit /root/live_4b7.out && break; sleep 2; done
node tools/harness/live.mjs shot boonta start /root/out/jets4b/d.jpg >> $LOG 2>&1
node tools/harness/live.mjs eval "$(sed -e 's/__CAM__/2/' -e 's/__REAR__/false/' -e 's/__HELD__/false/' /root/drive.js)" >> $LOG 2>&1
node tools/harness/live.mjs eval "$(cat /root/diag.js)" >> $LOG 2>&1
node tools/harness/live.mjs stop >> $LOG 2>&1
echo FERTIG >> $LOG
