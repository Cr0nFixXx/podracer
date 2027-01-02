#!/bin/bash
# fuehrt alle Konfigurationen der Probe nacheinander aus und schreibt eine Zusammenfassung nach /root/heatprobe/heatprobe_lauf.txt
S=docs/verlauf/teil3/3D-3/heatprobe/heatprobe.ts
O=/root/heatprobe/heatprobe_lauf.txt
: > $O
echo "# heatprobe: $(cd /root/podracer && git rev-parse --short HEAD), $(date -u '+%F %T') UTC, $(hostname)" >> $O
for q in "?only=1,2,3,4" "?only=1" "?only=2" "?only=3" "?only=4" "?only=1,2,3,4,5&w=1920" "?only=5&w=1920&t=0.3" "?only=5&w=1920&t=1.7" "?only=5&w=1920&t=2.6" "?only=5&w=1920&t=5.1"; do
  bash /root/heatprobe_run.sh $S "$q" > /root/heatprobe/raw_tmp.txt 2>&1
  echo "" >> $O; echo "######## $q" >> $O
  python3 /root/heatprobe_report.py /root/heatprobe/raw_tmp.txt >> $O 2>&1
done
echo "" >> $O; echo "# fertig $(date -u '+%T') UTC" >> $O
