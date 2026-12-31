#!/bin/bash
# 3D-2b-3-5a: Ausbrennen im Spiel als ECHTES Paar. Gleicher Spielzustand, nur der Strahl ein gegen aus:
#   ein Start je Stufe (preset=<Stufe>, mit dem Wert podJets der Stufe), 150 Schritte Vollgas, dann je Ansicht
#   - AN : alle PodJets enabled, ein Update, 40 Bilder (TRAA konvergiert), Aufnahme
#   - AUS: alle PodJets.setEnabled(false) (die alten Flammen und Netze erscheinen wieder), KEIN Update, 40 Bilder, Aufnahme
# Sonne, Kamera, Gegner, Zufallsstrom sind in beiden Bildern gleich; der Unterschied ist nur der Strahl.
# (Die Paarprobe jets_5a.sh verglich zwei Starts mit drive.js: dort bleibt g.paused = false, Game.loop rechnet in Echtzeit weiter, die Zahl der
#  Schritte haengt von der Bildzeit ab (jets=2 ist langsamer), Gegner und Bahn laufen auseinander. Hier steht der Zustand still: paused = true.)
# Aufruf auf dem GPU-Rechner: bash /root/jets_5a2.sh   Ausgabe /root/jets5a2.log, Bilder /root/out/jets5a2/
# Stufen: LEVELS="medium high ultra extreme" (Standard); Ansichten: chase cockpit rear
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets5a2; rm -rf $OUT; mkdir -p $OUT; LOG=/root/jets5a2.log; : > $LOG
LEVELS=${LEVELS:-"medium high ultra extreme"}
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
[ -f tools/harness/out/game.js ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)

cat > /root/p5a_drive.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
for (let i = 0; i < 150; i++) g.update(1 / 60);
g.paused = true; // Game.loop rechnet bei paused=false in Echtzeit weiter (update(dt) selbst hat keinen Schutz): sonst laeuft der Zustand zwischen AN und AUS davon
return 'gefahren v=' + g.player.vel.length().toFixed(1) + ' jets=' + g.jets.size + ' podJets=' + g.profile.gfx.podJets;
EOF
cat > /root/p5a_on.js <<'EOF'
for (const j of g.jets.values()) j.setEnabled(true);
g.keys.delete(g.keymap.rear[0]); if (__REAR__) g.keys.add(g.keymap.rear[0]);
g.camMode = __CAM__; g.paused = false; g.update(1 / 60); g.paused = true; // (synchron: die rAF-Schleife kann dazwischen nicht laufen)
for (let k = 0; k < 40; k++) g.render(1 / 60);
await new Promise(r => setTimeout(r, 300));
const on = [...g.jets.values()].filter(j => j.jets && j.jets.some(x => x.vol.mesh.visible)).length;
return 'AN cam=' + g.camMode + ' rear=' + g.cur.rearView + ' sichtbar=' + on + ' v=' + g.player.vel.length().toFixed(2);
EOF
cat > /root/p5a_off.js <<'EOF'
for (const j of g.jets.values()) j.setEnabled(false);
for (let k = 0; k < 40; k++) g.render(1 / 60);
await new Promise(r => setTimeout(r, 300));
const on = [...g.jets.values()].filter(j => j.jets && j.jets.some(x => x.vol.mesh.visible)).length;
return 'AUS cam=' + g.camMode + ' rear=' + g.cur.rearView + ' sichtbar=' + on + ' v=' + g.player.vel.length().toFixed(2);
EOF
code() { sed -e "s/__CAM__/$1/" -e "s/__REAR__/$2/" "$3"; }

run() { # Stufe
  L=$1; Q="engine=next&preset=$L"
  export LIVE_PORT=$((5900 + RANDOM % 90))
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_5a2.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_5a2.out && break; sleep 2; done
  echo "##### $L ($Q) $(date -u +%H:%M:%S)" >> $LOG
  node tools/harness/live.mjs shot boonta start $OUT/${L}_start.jpg >> $LOG 2>&1   # laedt Strecke und Spiel
  node tools/harness/live.mjs eval "return 'EBENE podJets=' + g.profile.gfx.podJets + ' preset=' + g.profile.gfx.preset + ' aa=' + g.profile.gfx.aa + ' Pod=' + g.player.def.id + ' PodJets-Objekte=' + (g.jets ? g.jets.size : 'kein Feld')" >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(cat /root/p5a_drive.js)" >> $LOG 2>&1
  for V in "chase 0 false" "cockpit 2 false" "rear 0 true"; do
    set -- $V; N=$1; C=$2; R=$3
    echo "## $L $N" >> $LOG
    node tools/harness/live.mjs eval "$(code $C $R /root/p5a_on.js)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_${N}_on.jpg >> $LOG 2>&1
    node tools/harness/live.mjs eval "$(cat /root/p5a_off.js)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_${N}_off.jpg >> $LOG 2>&1
  done
  node tools/harness/live.mjs log >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
for L in $LEVELS; do run $L; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
