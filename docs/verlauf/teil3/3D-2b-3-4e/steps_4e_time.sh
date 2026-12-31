#!/bin/bash
# 3D-2b-3-4e (Experiment, gerettet aus der unterbrochenen Sitzung): Messreihe Hauptbild im Cockpit mit dem Patch exhaust_4e_experiment.patch im Arbeitsbaum (HEAD cb41be4). Kopie von steps_4d_time.sh, nur der Name ist neu.
# Wie jets_4c_all.sh (3D-2b-3-4c), nur die drei Fälle `jets=0|1|2`, je zweimal; ein Lauf ohne Zeitstempel des Hauptbilds (rund 3 von 7 Läufen) wird bis zu zweimal wiederholt.
# Vorher nach /root kopieren: drive.js (aus 3D-2b-3-4b, liegt dort schon) und dieses Skript. Keine Bildprobe und kein gates.sh gleichzeitig (die Karte gehört der Messung).
# Auswertung: grep -E '^#####|Hauptbild|Dreiecke|UNGUELTIG' /root/steps_4e_time.log   (maßgeblich ist der Durchgang „Hauptbild“, nicht „Gesamt“; Rauschband 0,13 ms)
# Vergleichswerte vor der Maßnahme (3D-2b-3-4c, Hauptbild ×4, ms): jets=0 6,36 / 6,47 (Mittel 6,42); jets=2 8,44 / 8,52 (+2,06); jets=1 7,29 / 7,20 (+0,83). Ziel: jets=2 unter +1 ms gegen jets=0.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/steps4e; mkdir -p $OUT; LOG=/root/steps_4e_time.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
# Cockpitkamera (2), Rückblick aus, kein Held-Sonderfall; vor `const on = ` einmal rendern und 150 ms warten (wie in 3D-2b-3-4c)
SYNC='g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
code() { sed -e "s/__CAM__/2/" -e "s/__REAR__/false/" -e "s/__HELD__/false/" /root/drive.js | sed "s|^const on = |$SYNC const on = |"; }
run() { # $1 = jets (0, 1, 2), $2 = Name des Laufs
  for try in 1 2 3; do
    export LIVE_PORT=$((5500 + RANDOM % 300))
    echo "##### $2 jets=$1 (Versuch $try) $(date -u +%H:%M:%S)" >> $LOG
    WITH="$(code)" JSON_OUT=$OUT/k_$2.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=high&jets=$1" boonta start 40 > $OUT/k_$2.log 2>&1
    cat $OUT/k_$2.log >> $LOG
    grep -q Hauptbild $OUT/k_$2.log && break
    echo "UNGUELTIG: keine Hauptbild-Zeitstempel in $2" >> $LOG
    sleep 3
  done
  sleep 2
}
run 0 j0_base
run 2 j2_base
run 2 j2_base2
run 0 j0_base2
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
