#!/bin/bash
# 3D-2b-3-5a: Ausbrennen im Spiel als Paarvergleich (gleiche Stufe, jets=0 gegen jets=2, je 2 Starts) und der Fall Schaden
# (jets=2, hpL = hpR = 10, Verfolger und Cockpit); echte Karte (Radeon Pro VII), WebGPU. Aufruf auf dem GPU-Rechner: bash /root/jets_5a.sh
# Ausgabe /root/jets5a.log, Bilder /root/out/jets5a/. /root/drive.js stammt aus 3D-2b-3-4b (docs/verlauf/teil3/3D-2b-3-4b/drive.js).
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets5a; rm -rf $OUT; mkdir -p $OUT; LOG=/root/jets5a.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
(node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/$3/" /root/drive.js; }
DMG='g.player.hpL = 10; g.player.hpR = 10; for (let i = 0; i < 40; i++) g.update(1 / 60); g.render(1 / 60); await new Promise(r => setTimeout(r, 200)); return "hp=" + g.player.hpL + "/" + g.player.hpR + " jets=" + g.jets.size;'
CKP='g.camMode = 2; g.update(1 / 60); g.render(1 / 60); await new Promise(r => setTimeout(r, 200)); return "cam=" + g.camMode;'
run() { # Stufe, jets, Wiederholung
  L=$1; J=$2; R=$3; Q="engine=next&preset=$L&jets=$J"
  export LIVE_PORT=$((5900 + RANDOM % 90))
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_5a.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_5a.out && break; sleep 2; done
  echo "##### $L jets=$J rep=$R $(date -u +%H:%M:%S): $(tr '\n' ' ' < /root/live_5a.out | head -c 120)" >> $LOG
  node tools/harness/live.mjs shot boonta start $OUT/${L}_j${J}_r${R}_start.jpg >> $LOG 2>&1   # laedt Strecke und Spiel (ohne diesen Schritt ist g undefined)
  node tools/harness/live.mjs eval "return 'EBENE podJets=' + g.profile.gfx.podJets + ' preset=' + g.profile.gfx.preset + ' PodJets-Objekte=' + (g.jets ? g.jets.size : 'kein Feld')" >> $LOG 2>&1
  echo "## chase" >> $LOG
  node tools/harness/live.mjs eval "$(code 0 false false)" >> $LOG 2>&1
  node tools/harness/live.mjs snap $OUT/${L}_j${J}_r${R}_chase.jpg >> $LOG 2>&1
  if [ "$J" = 2 ] && [ "$R" = 1 ]; then
    echo "## chase schaden" >> $LOG
    node tools/harness/live.mjs eval "$DMG" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_j${J}_r${R}_chase_schaden.jpg >> $LOG 2>&1
    echo "## cockpit schaden" >> $LOG
    node tools/harness/live.mjs eval "$CKP" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_j${J}_r${R}_cockpit_schaden.jpg >> $LOG 2>&1
  fi
  node tools/harness/live.mjs log >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
for R in 1 2; do for J in 0 2; do run ultra $J $R; done; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
