#!/bin/bash
# 3D-3-0: Was kostet das HEUTIGE Hitzeflimmern (PostFX.heat, render/grade.ts) im VERFOLGER? WebGPU, echte Karte (Radeon Pro VII).
# Vorlage: 3D-2b-3-5e/c5e3c.sh. Kein Spielcode geaendert (nur lesen und messen).
# Zustand in allen Laeufen gleich: Schub und Boost gehalten, Spiel angehalten (paused), Kamera Verfolger, Boonta, Spielerpod.
#   mode=on  : Flimmern aktiv   (gfx.heatHaze = 1; Schutz: Block da, Staerke >= 0,9, mindestens 2 belegte Slots)
#   mode=off : Block da, Staerke 0 (gfx.heatHaze = 0; die Schleife ueber die 10 Slots laeuft weiter, Schutz: Staerke <= 0,02)
#   mode=none: Block gar nicht gebaut (lensFx=false per SET; im Rennen bei klarem Himmel ohne Regen ist das die einzige Linsenwirkung, Schutz: post.heat == null)
# Reihenfolge je Stufe (Palindrom gegen Drift): on_a, off_a, none_a, none_b, off_b, on_b. Ein Lauf ohne Zeitstempel oder mit Schutzabbruch wird bis zu zweimal wiederholt.
# Keine Bildprobe und kein gates.sh gleichzeitig (die Karte gehoert der Messung).
# Aufruf auf dem GPU-Rechner: LEVELS="high" bash /root/h3d0.sh     Log /root/h3d0.log, Rohwerte /root/out/h3d0/k_<Stufe>_<Modus>_<a|b>.json
# Auswertung (lokal): python3 docs/verlauf/teil3/3D-3/zeit_3d3.py <Ordner mit den json>
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/h3d0; rm -rf $OUT; mkdir -p $OUT; LOG=/root/h3d0.log; : > $LOG
LEVELS=${LEVELS:-"high"}
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S) Stufen=$LEVELS" >> $LOG
[ -f tools/harness/out/game.js ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)

cat > /root/p3d0_with.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0], g.keymap.boost[0]]); g.state = 'race'; g.countdown = 0;
for (let i = 0; i < 300; i++) g.update(1 / 60);
g.camMode = 0; g.update(1 / 60); g.paused = true; // angehalten: der Zustand steht waehrend der Messung still
const MODE = '__MODE__';
g.profile.gfx.heatHaze = MODE === 'off' ? 0 : 1;
for (let i = 0; i < 90; i++) g.render(1 / 60); // die Staerke naehert sich je Aufruf um 10 %: 90 Aufrufe sind eingeschwungen
await new Promise(r => setTimeout(r, 300));
const hz = g.post ? g.post.heat : null;
const act = hz ? hz.plumes.filter(p => p.value.w > 0).length : 0;
const st = hz ? hz.strength.value : -1;
const boosting = !!(g.player && g.player.boosting);
let bad = false, why = '';
if (MODE === 'none' && hz) { bad = true; why = 'post.heat vorhanden'; }
if (MODE !== 'none' && !hz) { bad = true; why = 'post.heat fehlt'; }
if (MODE === 'on' && hz && (act < 2 || st < 0.9)) { bad = true; why = 'aktiveSlots=' + act + ' staerke=' + st.toFixed(3); }
if (MODE === 'off' && hz && st > 0.02) { bad = true; why = 'staerke=' + st.toFixed(3); }
if (bad) { g.render = () => { throw new Error('H3D0 Schutz: ' + why); }; }
return 'modus=' + MODE + ' heat=' + (hz ? 'da' : 'null') + ' staerke=' + st.toFixed(3) + ' aktiveSlots=' + act + ' boost=' + boosting + (bad ? ' UNGUELTIG ' + why : '');
EOF
code() { sed -e "s/__MODE__/$1/" /root/p3d0_with.js; }

run() { # $1 = Stufe, $2 = Modus (on, off, none), $3 = a|b
  for try in 1 2 3; do
    export LIVE_PORT=$((5500 + RANDOM % 300))
    echo "##### $1 $2_$3 (Versuch $try) $(date -u +%H:%M:%S)" >> $LOG
    SETV=""; [ "$2" = "none" ] && SETV="lensFx=false"
    SET="$SETV" WITH="$(code $2)" JSON_OUT=$OUT/k_$1_$2_$3.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=$1" boonta start 40 > $OUT/k_$1_$2_$3.log 2>&1
    cat $OUT/k_$1_$2_$3.log >> $LOG
    grep -q Hauptbild $OUT/k_$1_$2_$3.log && break
    echo "UNGUELTIG: keine Hauptbild-Zeitstempel in $1 $2_$3" >> $LOG
    rm -f $OUT/k_$1_$2_$3.json; sleep 3
  done
  sleep 2
}
for L in $LEVELS; do
  run $L on a
  run $L off a
  run $L none a
  run $L none b
  run $L off b
  run $L on b
done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
