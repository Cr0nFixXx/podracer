#!/bin/bash
# 3D-2b-3-4b Eingrenzung: nur die Netze des Helden aus der Szene entfernt / nur die der Gegner (jets=2, Cockpit)
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4b; LOG=/root/jets4b_exp2.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
RMH='{ const pj = g.jets.get(g.player.visual); for (const x of pj.jets) g.scene.remove(x.vol.mesh); } g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
RMR='for (const [v, pj] of g.jets) if (v !== g.player.visual) for (const x of pj.jets) g.scene.remove(x.vol.mesh); g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
code() { sed -e "s/__CAM__/2/" -e "s/__REAR__/false/" -e "s/__HELD__/false/" /root/drive.js | sed "s|^const on = |$1 const on = |"; }
run() { export LIVE_PORT=$((5500 + RANDOM % 300)); echo "##### $2 jets=$1 $(date -u +%H:%M:%S)" >> $LOG
  WITH="$(code "$3")" JSON_OUT=$OUT/k_$2_j$1_r1.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=high&jets=$1" boonta start 40 >> $LOG 2>&1; sleep 2; }
run 2 rmhero_cockpit "$RMH"; run 2 rmrivals_cockpit "$RMR"
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
