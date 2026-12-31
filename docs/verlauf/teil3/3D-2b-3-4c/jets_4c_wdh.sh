#!/bin/bash
# 3D-2b-3-4c: einzelne Laeufe der Messreihe wiederholen (z. B. wenn die Zeitstempel des Hauptbilds nicht zurueckkamen: nur "Render Pipeline" im Log).
# Aufruf: bash /root/jets_4c_wdh.sh <Lauf> ...    Laeufe: j0_base*, j2_base*, j2_hidden*, j2_all0*, j2_hero0*, j2_riv0*, j1_base*, j1_all0*, j2_teile*
# (ein beliebiger Zusatz nach dem Namen, z. B. j2_base3, markiert die Wiederholung). Die Definitionen kommen aus jets_4c_all.sh.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4c; mkdir -p $OUT; LOG=/root/jets4c_wdh.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
source <(sed -n '/^base()/,/^run 0 j0_base /p' /root/jets_4c_all.sh | sed '$d')
for T in "$@"; do
  case $T in
    j0_base*) run 0 $T "" ;;
    j2_base*) run 2 $T "" ;;
    j2_hidden*) run 2 $T "$(vary alle "$HIDE")" ;;
    j2_all0*) run 2 $T "$(vary alle "$TINY")" ;;
    j2_hero0*) run 2 $T "$(vary held "$TINY")" ;;
    j2_riv0*) run 2 $T "$(vary gegner "$TINY")" ;;
    j1_base*) run 1 $T "" ;;
    j1_all0*) run 1 $T "$(vary alle "$TINY")" ;;
    j2_teile*) export TEILE=1; run 2 $T ""; unset TEILE ;;
    *) echo "unbekannter Lauf $T" >> $LOG ;;
  esac
done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
