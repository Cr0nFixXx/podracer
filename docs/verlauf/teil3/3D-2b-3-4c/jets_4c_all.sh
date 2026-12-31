#!/bin/bash
# 3D-2b-3-4c-0: Messreihe Hauptbild (GPU-Zeit je Durchgang, WebGPU, echte Karte), nur Cockpitkamera, 40 Bilder je Lauf. Rund 12 min.
# Vorher nach /root kopieren: drive.js (aus 3D-2b-3-4b) und dieses Skript. Auswertung: grep -E '^#####|Hauptbild|Dreiecke' /root/jets4c_all.log
#
# Wichtig (zwei Fallen, beide gemessen):
#  1. `g.paused = true` taugt NICHT: `kosten.mjs` meldet dann 0 Dreiecke und 0 Aufrufe (die Szene wird nicht gezeichnet), Hauptbild 18 bis 21 ms. Ungueltig.
#  2. Ohne Eingriff setzt die laufende Spielschleife (`update` -> `updateVisuals` -> `PodJets.update`) Sichtbarkeit, Ort und Skala jedes Bild neu.
#     Darum wird bei jeder Variante `update` der veraenderten Strahlen als Instanz-Eigenschaft durch eine leere Funktion ersetzt (FREEZE);
#     die nicht veraenderten Strahlen laufen normal weiter und bleiben an ihren Pods. Das Spiel selbst laeuft wie in 3D-2b-3-4b.
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/jets4c; mkdir -p $OUT; LOG=/root/jets4c_all.log; : > $LOG
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
base() { sed -e "s/__CAM__/2/" -e "s/__REAR__/false/" -e "s/__HELD__/false/" /root/drive.js; }
# `&` im Ersatztext von sed heisst "der gefundene Text": maskieren (die erste Fassung brach daran mit "Unexpected token 'const'" ab)
code() { local x="${1//&/\\&}"; base | sed "s|^const on = |$x const on = |"; }
SYNC='g.render(1 / 60); await new Promise(r => setTimeout(r, 150));'
TINY='m.scale.set(1e-5, 1e-5, 1e-5); m.updateMatrixWorld(true);'
HIDE='m.visible = false;'
# je Variante: Strahlen waehlen (alle / Held / Gegner), `update` einfrieren, dann `ACT` auf jedes Netz `m`
vary() { # $1 = alle|held|gegner, $2 = Aktion auf m
  echo "for (const [v, pj] of g.jets) { const hero = v === g.player.visual; const use = '$1' === 'alle' ? true : ('$1' === 'held' ? hero : !hero); if (!use) continue; pj.update = () => {}; for (const x of pj.jets) { const m = x.vol.mesh; $2 } }"
}
run() { # jets tag extra
  export LIVE_PORT=$((5500 + RANDOM % 300))
  echo "##### $2 jets=$1 $(date -u +%H:%M:%S)" >> $LOG
  WITH="$(code "$3 $SYNC")" JSON_OUT=$OUT/k_$2.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=high&jets=$1" boonta start 40 >> $LOG 2>&1
  sleep 2
}
run 0 j0_base ""
run 2 j2_base ""
run 2 j2_hidden "$(vary alle "$HIDE")"
run 2 j2_all0 "$(vary alle "$TINY")"
run 2 j2_hero0 "$(vary held "$TINY")"
run 2 j2_riv0 "$(vary gegner "$TINY")"
run 1 j1_base ""
run 1 j1_all0 "$(vary alle "$TINY")"
run 2 j2_base2 ""
run 0 j0_base2 ""
export TEILE=1; run 2 j2_teile ""; unset TEILE
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
