#!/bin/bash
# 3D-2b-3-5a-0: welcher Pod ist der Spielerpod je Start? (Probe, kein Spielcode). Aufruf auf dem GPU-Rechner: bash /root/pod_probe_5a.sh
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
cd /root/podracer
LOG=/root/pod5a.log; : > $LOG
OUT=/root/out/pod5a; rm -rf $OUT; mkdir -p $OUT
echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
[ -f tools/harness/out/game.html ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)
run() { # Tag, Abfrage
  T=$1; Q=$2
  export LIVE_PORT=$((5900 + RANDOM % 90))
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_p5a.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_p5a.out && break; sleep 2; done
  echo "##### $T ($Q) $(date -u +%H:%M:%S)" >> $LOG
  node tools/harness/live.mjs shot boonta start $OUT/$T.jpg >> $LOG 2>&1
  node tools/harness/live.mjs eval "const p = g.player; return JSON.stringify({ profPod: g.profile.podId, podId: p.podId, defId: (p.def || {}).id, defName: (p.def || {}).name, keys: Object.keys(p).slice(0, 40), tod: g.profile.race.timeOfDay, wx: g.profile.race.weather, preset: g.profile.gfx.preset, jets: g.profile.gfx.podJets, humans: (g.humans || g.views || []).length })" >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
run j0 "engine=next&preset=ultra&jets=0"
run j2 "engine=next&preset=ultra&jets=2"
run j0b "engine=next&preset=ultra&jets=0"
run j2pod "engine=next&preset=ultra&jets=2&pod=cinder"
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
