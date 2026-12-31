#!/bin/bash
# 3D-2b-3-4b Ursachenprobe: warum kostet der Schalter auch bei versteckten Strahlen Hauptbild-Zeit?
#  rm    : jets=N, nach der Fahrt alle Strahl-Netze aus der Szene ENTFERNT (nicht nur versteckt)
#  noold : jets=0, alte Flammen (Kegel, Netze) versteckt  -> wie viel kosten die alten Flammen im Hauptbild?
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4b; LOG=/root/jets4b_exp.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
RM='for (const pj of g.jets.values()) for (const x of pj.jets) g.scene.remove(x.vol.mesh); g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
NOOLD='for (const p of g.pods) { const v = p.visual; v.flames?.forEach(f => { f.m.visible = false; if (f.core) f.core.visible = false; }); v.plumes?.forEach(m => { m.visible = false; }); } g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
code() { sed -e "s/__CAM__/2/" -e "s/__REAR__/false/" -e "s/__HELD__/false/" /root/drive.js | sed "s|^const on = |$1 const on = |"; }
run() { # jets rep tag extra
  export LIVE_PORT=$((5500 + RANDOM % 300))
  echo "##### $3 jets=$1 rep=$2 $(date -u +%H:%M:%S)" >> $LOG
  WITH="$(code "$4")" JSON_OUT=$OUT/k_$3_j$1_r$2.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=high&jets=$1" boonta start 40 >> $LOG 2>&1
  sleep 2
}
run 2 1 rm_cockpit "$RM"; run 2 2 rm_cockpit "$RM"; run 1 1 rm_cockpit "$RM"
run 0 1 noold_cockpit "$NOOLD"; run 0 2 noold_cockpit "$NOOLD"
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
