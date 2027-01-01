#!/bin/bash
# I54-L: Bildprobe der Fahnenlaenge, nur WebGPU (GPU-Rechner). Vorher-Baum = dd105aa (Nennlaenge 21 m je m), Nachher-Baum = /root/podracer (5b7aa3a, 18 m je m).
# Kontrolle "nojet" = Strahl aus (JET=0). Racer idx 25 (Cinder), Ansichten chase und mont, Zustaende run (Boost 0) und boost (Boost 1), JETALL=1 (beide Triebwerke). Log /root/i54l.log
export PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1 JETALL=1
L=/root/i54l.log; : > $L
echo "nachher HEAD $(cd /root/podracer && git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $L
cd /root/podracer && git worktree prune; rm -rf /root/podracer_before
git -C /root/podracer worktree add -f --detach /root/podracer_before dd105aa >> $L 2>&1
ln -s /root/podracer/node_modules /root/podracer_before/node_modules
(cd /root/podracer_before && node tools/harness/build.mjs > /root/i54l_build_before.log 2>&1; echo "build vorher exit $?" >> $L)
(cd /root/podracer && node tools/harness/build.mjs > /root/i54l_build_after.log 2>&1; echo "build nachher exit $?" >> $L)
cd /root/pw
rm -f /root/out/jet_i54l*
for t in before after nojet; do
  T=/root/podracer; [ $t = before ] && T=/root/podracer_before
  J=1; [ $t = nojet ] && J=0
  echo "##### probe $t $(date -u +%H:%M:%S)" >> $L
  JET=$J STATES="run boost" VIEWS="chase mont" timeout 900 node probe_jet.mjs $T i54l$t webgpu 25 >> $L 2>&1; echo "probe $t exit $?" >> $L
done
echo "--- neue Dateien:" >> $L; ls -lat /root/out 2>/dev/null | grep i54l | head -14 >> $L
echo "FERTIG $(date -u +%H:%M:%S)" >> $L
