#!/bin/bash
# 3D-2b-3-5e-2: Bildprobe der Boost-Lanze, nur WebGPU. Vorher-Baum = 2de9ef3 (ohne Lanzenterm), Nachher-Baum = /root/podracer (b6ee7ba). Log /root/l5e2.log
export PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1
L=/root/l5e2.log; : > $L
echo "nachher HEAD $(cd /root/podracer && git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $L
cd /root/podracer && git worktree prune; rm -rf /root/podracer_before
git -C /root/podracer worktree add -f --detach /root/podracer_before 2de9ef3 >> $L 2>&1
ln -s /root/podracer/node_modules /root/podracer_before/node_modules
(cd /root/podracer_before && node tools/harness/build.mjs > /root/l5e2_build_before.log 2>&1; echo "build vorher exit $?" >> $L)
(cd /root/podracer && node tools/harness/build.mjs > /root/l5e2_build_after.log 2>&1; echo "build nachher exit $?" >> $L)
cd /root/pw
for t in before after; do
  T=/root/podracer; [ $t = before ] && T=/root/podracer_before
  echo "##### probe $t $(date -u +%H:%M:%S)" >> $L
  JET=1 STATES="run boost" VIEWS="chase" timeout 900 node probe_jet.mjs $T l5$t webgpu 25 >> $L 2>&1; echo "probe $t exit $?" >> $L
done
echo "--- neue Dateien:" >> $L; ls -lat /root/out 2>/dev/null | head -14 >> $L
echo "FERTIG $(date -u +%H:%M:%S)" >> $L
