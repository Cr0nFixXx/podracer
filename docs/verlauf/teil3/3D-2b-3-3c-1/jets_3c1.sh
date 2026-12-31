#!/bin/bash
# 3D-2b-3-3c-1: Spielstart je Stufe OHNE jets= (es gilt der Wert der Stufe), Verfolger, Cockpit, Rueckblick; echte Karte (Radeon Pro VII).
# WebGPU: low, medium, high, ultra, extreme; WebGL2 (&webgl): low, medium, high. Aufruf auf dem GPU-Rechner: bash /root/jets_3c1.sh (Ausgabe /root/jets3c1.log, Bilder /root/out/jets3c1/)
# /root/drive.js stammt aus 3D-2b-3-4b (docs/verlauf/teil3/3D-2b-3-4b/): setzt Rennen, Kamera (__CAM__), Rueckblick (__REAR__), versteckt Gegner (__HELD__) und meldet die Zahl der PodJets und der sichtbaren Volumen.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets3c1; mkdir -p $OUT; LOG=/root/jets3c1.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
(node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" -e "s/__HELD__/$3/" /root/drive.js; }
run() { # Stufe, Backend (gpu | webgl)
  L=$1; B=$2; Q="engine=next&preset=$L"; [ "$B" = webgl ] && Q="$Q&webgl"
  export LIVE_PORT=$((5700 + RANDOM % 200))
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_3c1.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_3c1.out && break; sleep 2; done
  echo "##### $L $B $(date -u +%H:%M:%S): $(tr '\n' ' ' < /root/live_3c1.out | head -c 140)" >> $LOG
  node tools/harness/live.mjs shot boonta start $OUT/${B}_${L}_start.jpg >> $LOG 2>&1
  node tools/harness/live.mjs eval "return 'EBENE podJets=' + g.profile.gfx.podJets + ' preset=' + g.profile.gfx.preset + ' PodJets-Objekte=' + (g.jets ? g.jets.size : 'kein Feld') + ' Backend=' + (g.renderer && g.renderer.backend && g.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2')" >> $LOG 2>&1
  for V in "0 false false chase" "2 false false cockpit" "2 true false rear"; do set -- $V
    echo "## $L $B $4" >> $LOG
    node tools/harness/live.mjs eval "$(code $1 $2 $3)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${B}_${L}_$4.jpg >> $LOG 2>&1
  done
  node tools/harness/live.mjs log >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
for L in low medium high ultra extreme; do run $L gpu; done
for L in low medium high; do run $L webgl; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
