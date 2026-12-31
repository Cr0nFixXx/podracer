#!/bin/bash
# 3D-2b-3-5b: Bildzeit des Strahls im VERFOLGER (Kamera 0), WebGPU, echte Karte (Radeon Pro VII). Kopie von 3D-2b-3-4e/steps_4e_time.sh,
# nur die Kamera (0 statt 2) und die Namen sind neu. Der Arbeitsbaum ist der gepushte Stand (kein Patch).
# Vier Laeufe je Stufe: jets=0, jets=2, jets=2 (Wiederholung), jets=0 (Wiederholung); ein Lauf ohne Zeitstempel des Hauptbilds wird bis zu zweimal wiederholt.
# Vorher nach /root: drive.js (aus 3D-2b-3-4b, liegt dort schon) und dieses Skript. Keine Bildprobe und kein gates.sh gleichzeitig (die Karte gehoert der Messung).
# Aufruf: LEVELS="high ultra" bash /root/steps_5b_time.sh      Ausgabe /root/steps_5b_time.log, Rohwerte /root/out/steps5b/
# Auswertung: grep -E '^#####|Hauptbild|Dreiecke|UNGUELTIG' /root/steps_5b_time.log   (massgeblich ist der Durchgang "Hauptbild", nicht "Gesamt"; Rauschband 0,13 ms)
# Ziel (3D-2b-3-5-0): jets=2 hoechstens +0,9 ms gegen jets=0 im Hauptbild des Verfolgers.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/steps5b; rm -rf $OUT; mkdir -p $OUT; LOG=/root/steps_5b_time.log; : > $LOG
LEVELS=${LEVELS:-"high"}
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
# Verfolgerkamera (0), Rueckblick aus, kein Held-Sonderfall; vor `const on = ` einmal rendern und 150 ms warten (wie in 3D-2b-3-4c)
SYNC='g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
code() { sed -e "s/__CAM__/0/" -e "s/__REAR__/false/" -e "s/__HELD__/false/" /root/drive.js | sed "s|^const on = |$SYNC const on = |"; }
run() { # $1 = Stufe, $2 = jets (0, 2), $3 = Name des Laufs
  for try in 1 2 3; do
    export LIVE_PORT=$((5500 + RANDOM % 300))
    echo "##### $1 $3 jets=$2 (Versuch $try) $(date -u +%H:%M:%S)" >> $LOG
    WITH="$(code)" JSON_OUT=$OUT/k_$1_$3.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=$1&jets=$2" boonta start 40 > $OUT/k_$1_$3.log 2>&1
    cat $OUT/k_$1_$3.log >> $LOG
    grep -q Hauptbild $OUT/k_$1_$3.log && break
    echo "UNGUELTIG: keine Hauptbild-Zeitstempel in $1 $3" >> $LOG
    sleep 3
  done
  sleep 2
}
for L in $LEVELS; do
  run $L 0 j0_a
  run $L 2 j2_a
  run $L 2 j2_b
  run $L 0 j0_b
done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
