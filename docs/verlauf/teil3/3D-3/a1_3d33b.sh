#!/bin/bash
# 3D-3-3b, Abnahme A1: der Schalter im Grade-Durchgang aendert kein Bild. Nur WebGPU, nur der GPU-Rechner. Keine Zugangsdaten.
#   bash /root/a1_3d33b.sh <stufe: high|ultra|medium|extreme> <port>      Log /root/a1_3d33b_<stufe>.log, Bilder /root/out/a1_3d33b/
# Sieben Sitzungen je Stufe (jede laedt die Strecke neu, gleicher Wuerfelwurf, gleiche Schritte):
#   vor1, vor2   Vorher-Baum /root/podracer_before (19978c5), ohne Schalter               -> Rauschband "Vorher gegen Vorher"
#   nach_h0      Nachher-Baum /root/podracer (Commit dieses Schritts), heat=0             -> A1 (i):  gegen vor1 = 0 Pixel
#   nach_h0z0    Nachher, heat=0, hz=0 (Staerke 0)                                        -> Basis fuer (ii)
#   nach_h0z0b   Nachher, heat=0, hz=0, noch einmal                                       -> Rauschband des Nachher-Baums
#   nach_h1z0    Nachher, heat=1, hz=0: das Volumen mit Staerke 0                         -> A1 (ii): gegen nach_h0z0 = 0 Pixel
#   nach_h1      Nachher, heat=1: das Volumen mit Staerke 1                               -> Gegenprobe (muss sich von nach_h0 UNTERSCHEIDEN, sonst ist die Probe leer; das ist noch nicht A2)
# Je Sitzung: Strecke laden (shot), 360 Schritte fahren (Schub), einschwingen (160 Bilder), Aufnahme (snap), Zustand ins Log (Modus, Staerke, Slots).
# Auswertung: python3 /root/a1_3d33b_auswertung.py /root/out/a1_3d33b <stufe>
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
LV=${1:-high}; PORT=${2:-5901}; OUT=/root/out/a1_3d33b; mkdir -p $OUT; LOG=/root/a1_3d33b_$LV.log; : > $LOG
export LIVE_PORT=$PORT
Q="engine=next&preset=$LV"
cat > /root/a1_drive.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
for (let i = 0; i < 360; i++) g.update(1 / 60);
g.paused = true;
return 'gefahren v=' + g.player.vel.length().toFixed(1) + ' Pod=' + g.player.def.id + ' Pods=' + g.pods.length;
EOF
cat > /root/a1_settle.js <<'EOF'
g.camMode = 0; g.paused = false; g.update(1 / 60); g.paused = true;
for (let k = 0; k < 160; k++) g.render(1 / 60);
await new Promise(r => setTimeout(r, 1500));
for (let k = 0; k < 10; k++) g.render(1 / 60);
const hz = g.post.heat, H = globalThis.__HEAT;
return JSON.stringify({ stufe: g.profile.gfx.preset, modus: H ? H.mode : 'kein Feld', heatHaze: g.profile.gfx.heatHaze ?? 'Vorgabe', staerke: hz ? +hz.strength.value.toFixed(3) : null, fahnenAlt: hz ? hz.plumes.filter(p => p.value.w > 0).length : null, slotsNeu: H ? H.wPh.filter(u => u.value.x > 0).length : null });
EOF
run() { # name baum zusatz
  N=$1; T=$2; X=$3
  cd $T
  rm -f /tmp/a1_${LV}_$N.log
  (setsid nohup node tools/harness/live.mjs start "$Q$X" 1280x720 > /tmp/a1_${LV}_$N.log 2>&1 < /dev/null &)
  for i in $(seq 1 200); do grep -q bereit /tmp/a1_${LV}_$N.log && break; sleep 2; done
  echo "##### $LV $N ($T, $Q$X) $(date -u +%H:%M:%S) HEAD $(git rev-parse --short HEAD)" >> $LOG
  timeout 1500 node tools/harness/live.mjs shot boonta start $OUT/${LV}_${N}_start.jpg >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(cat /root/a1_drive.js)" >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(cat /root/a1_settle.js)" >> $LOG 2>&1
  node tools/harness/live.mjs snap $OUT/${LV}_${N}.jpg >> $LOG 2>&1
  node tools/harness/live.mjs log >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
B=/root/podracer_before; A=/root/podracer
run vor1 $B ""
run vor2 $B ""
run nach_h0 $A "&heat=0"
run nach_h0z0 $A "&heat=0&hz=0"
run nach_h0z0b $A "&heat=0&hz=0"
run nach_h1z0 $A "&heat=1&hz=0"
run nach_h1 $A "&heat=1"
echo "FERTIG $LV $(date -u +%H:%M:%S)" >> $LOG
