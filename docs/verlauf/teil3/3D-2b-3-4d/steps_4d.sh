#!/bin/bash
# 3D-2b-3-4d: Bildprobe des Strahls, Vorher gegen Nachher (GPU-Rechner, WebGPU und WebGL2, rund 15 min). Die Karte darf niemand sonst nutzen: kein gates.sh und keine Messreihe gleichzeitig.
# Aufruf: bash /root/steps_4d.sh [Vorher-Commit]     (Standard 9535753 = Stand vor 3D-2b-3-4d). Nachher = der Arbeitsbaum /root/podracer.
# Vorher nach /root kopieren: dieses Skript und steps_4d_cmp.py. `probe_podjets.mjs` liegt in /root/pw (aus 3D-2b-3-3b-1).
# Ausgabe: /root/steps_4d.log, Bilder /root/out/jet_s0d_* (vorher) und jet_s1d_* (nachher); mit GROUND=1 (Tiefenzweig, `depth`) jet_g0d_* und jet_g1d_*; Vergleich /root/out/steps_4d_cmp.txt.
# Anders als bei 3D-2b-3-3a/-3b ist hier KEIN exakter Vergleich (0 Pixel) zu erwarten: der Schrittabstand ist absichtlich ein anderer. Maßgeblich sind der Unterschied und das Rauschmaß (steps_4d_cmp.py).
export PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1
L=/root/steps_4d.log; : > $L; T=/root/podracer; B=/root/podracer_before; BEFORE=${1:-9535753}
echo "Nachher: $(cd $T && git rev-parse --short HEAD) Vorher: $BEFORE $(date -u +%H:%M:%S) UTC" >> $L
rm -rf $B && mkdir -p $B && (cd $T && git archive $BEFORE | tar -x -C $B) && ln -s $T/node_modules $B/node_modules
(cd $B && npm run harness:build >> $L 2>&1); (cd $T && npm run harness:build >> $L 2>&1)
cd /root/pw
for be in webgpu webgl; do
  # ohne Boden: alle Triebwerke, Dämmerung, Lauf und Boost, Montage und Verfolger, Cinder (25), 19, 20
  JETALL=1 DUSK=1 JET=1 STATES="run boost" VIEWS="mont chase" node probe_podjets.mjs $B s0 $be 25 19 20 >> $L 2>&1
  JETALL=1 DUSK=1 JET=1 STATES="run boost" VIEWS="mont chase" node probe_podjets.mjs $T s1 $be 25 19 20 >> $L 2>&1
  # mit Boden (Tiefenzweig des Shaders, `jetDepth` folgt `ground`): der Strahl endet an der Szenentiefe, dort sind die Stücke kurz
  GROUND=1 JETALL=1 DUSK=1 JET=1 STATES="run" VIEWS="chase" node probe_podjets.mjs $B g0 $be 25 19 >> $L 2>&1
  GROUND=1 JETALL=1 DUSK=1 JET=1 STATES="run" VIEWS="chase" node probe_podjets.mjs $T g1 $be 25 19 >> $L 2>&1
done
python3 /root/steps_4d_cmp.py > /root/out/steps_4d_cmp.txt 2>&1; echo "cmp exit $?" >> $L; cat /root/out/steps_4d_cmp.txt >> $L
echo "FERTIG $(date -u +%H:%M:%S) UTC" >> $L
