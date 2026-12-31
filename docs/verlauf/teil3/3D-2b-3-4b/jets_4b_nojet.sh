#!/bin/bash
# 3D-2b-3-4b Kontrolle: jets=2 (und 1), aber ALLE Strahlen nach der Fahrt versteckt: kostet schon der Schalter (Tiefenkopie, Zustand) oder erst das Zeichnen?
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4b; LOG=/root/jets4b_nojet.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
HIDEJ='for (const j of g.jets.values()) j.update(g.clock, 0, 0, false); g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/$3/" /root/drive.js | sed "s|^const on = |$HIDEJ const on = |"; }
run() { # cam rear held jets rep tag
  export LIVE_PORT=$((5500 + RANDOM % 300))
  echo "##### $6 jets=$4 rep=$5 $(date -u +%H:%M:%S)" >> $LOG
  WITH="$(code $1 $2 $3)" JSON_OUT=$OUT/k_$6_j$4_r$5.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=high&jets=$4" boonta start 40 >> $LOG 2>&1
  sleep 2
}
for REP in 1 2; do run 2 false false 2 $REP nojet_cockpit; done
run 2 false false 1 1 nojet_cockpit
run 2 false false 2 3 cockpit
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
