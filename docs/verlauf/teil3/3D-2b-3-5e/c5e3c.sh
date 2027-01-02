#!/bin/bash
# 3D-2b-3-5e-3 (c): Bildzeit der Boost-Lanze im VERFOLGER (Kamera 0), WebGPU, echte Karte (Radeon Pro VII). Vorlage: 3D-2b-3-5/steps_5b_time.sh.
# Zustand: Schub und Boost gehalten (hot >= 0,97, lanceGain > 0, geprueft), Spiel angehalten (paused), Kamera Verfolger, gleicher Zustand in allen Laeufen.
#   mode=on : die Lanze wie das Spiel sie setzt (lanceGain 1, lanceLen ~20,6 m, Huelle verlaengert),
#   mode=off: derselbe Strahl OHNE Lanze = Zustand vor 3D-2b-3-5e: lanceGain 0 UND lanceLen 0 (die Huelle ist nicht verlaengert). set wird mit denselben
#             Argumenten erneut gerufen (abgefangene Kopien), kein Update dazwischen. Kein Spielcode geaendert.
# Vier Laeufe je Stufe in der Reihenfolge ABBA: on_a, off_a, off_b, on_b; ein Lauf ohne Zeitstempel des Hauptbilds (oder mit Schutzabbruch) wird bis zu zweimal wiederholt.
# Schutz: stimmt der Zustand nicht (Boost nicht voll, kein Strahl sichtbar), wird g.render gesperrt: der Lauf liefert dann kein Hauptbild und gilt als UNGUELTIG.
# Keine Bildprobe und kein gates.sh gleichzeitig (die Karte gehoert der Messung).
# Aufruf auf dem GPU-Rechner: LEVELS="high ultra" bash /root/c5e3c.sh     Log /root/c5e3c.log, Rohwerte /root/out/c5e3c/k_<Stufe>_<Lauf>.json
# Auswertung (lokal): python3 docs/verlauf/teil3/3D-2b-3-5e/zeit_5e3c.py <Ordner mit den json>   (Ziel: on gegen off hoechstens +0,3 ms im Hauptbild; Rauschband 0,13 ms)
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/c5e3c; rm -rf $OUT; mkdir -p $OUT; LOG=/root/c5e3c.log; : > $LOG
LEVELS=${LEVELS:-"high ultra"}
ROUNDS=${ROUNDS:-8}
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S) Stufen=$LEVELS Runden=$ROUNDS" >> $LOG
[ -f tools/harness/out/game.js ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)

cat > /root/p5e3c_with.js <<'EOF'
for (const pj of g.jets.values()) for (const x of pj.jets) {
  const v = x.vol;
  if (!v.__orig) {
    v.__orig = v.set.bind(v); v.__off = false; v.__last = null;
    v.set = (o, a, sp, st, c, h, k) => {
      v.__last = { o: o.clone(), a: a.clone(), sp: Object.assign({}, sp), st, c: (c && c.clone) ? c.clone() : c, h, k };
      return v.__orig(o, a, v.__off ? Object.assign({}, sp, { lanceGain: 0, lanceLen: 0 }) : sp, st, c, h, k);
    };
  }
}
const __all = () => [...g.jets.values()].flatMap(pj => pj.jets.map(x => x.vol.__last).filter(Boolean));
g.paused = false; g.keys = new Set([g.keymap.thrust[0], g.keymap.boost[0]]); g.state = 'race'; g.countdown = 0;
let hot = 0, gain = 0;
for (let r = 0; r < __ROUNDS__; r++) {
  for (let i = 0; i < 90; i++) g.update(1 / 60);
  const L = __all(); hot = Math.max(0, ...L.map(l => l.h)); gain = Math.max(0, ...L.map(l => l.sp.lanceGain));
  if (hot >= 0.97 && gain > 0) break;
}
g.camMode = 0; g.update(1 / 60); g.paused = true; // angehalten: der Zustand steht waehrend der Messung still
const MODE = '__MODE__';
for (const pj of g.jets.values()) for (const x of pj.jets) {
  const v = x.vol; v.__off = MODE === 'off'; const l = v.__last;
  if (MODE === 'off' && l) v.__orig(l.o, l.a, Object.assign({}, l.sp, { lanceGain: 0, lanceLen: 0 }), l.st, l.c, l.h, l.k); // derselbe Strahl, nur ohne Lanze und ohne verlaengerte Huelle
}
g.render(1 / 60); await new Promise(r => setTimeout(r, 300));
const L = __all(), vis = [...g.jets.values()].filter(j => j.jets && j.jets.some(x => x.vol.mesh.visible)).length;
hot = Math.max(0, ...L.map(l => l.h)); gain = Math.max(0, ...L.map(l => l.sp.lanceGain));
const bad = hot < 0.97 || gain <= 0 || vis === 0;
if (bad) { g.render = () => { throw new Error('C5E3C Schutz: hot=' + hot + ' gain=' + gain + ' sichtbar=' + vis); }; }
return 'modus=' + MODE + ' hotMax=' + hot.toFixed(3) + ' lanceGainMax=' + gain.toFixed(3) + ' strahlen=' + L.length + ' mitLanze=' + L.filter(l => l.sp.lanceGain > 0).length + ' sichtbar=' + vis + ' v=' + g.player.vel.length().toFixed(1) + (bad ? ' UNGUELTIG' : ' ok');
EOF
code() { sed -e "s/__MODE__/$1/" -e "s/__ROUNDS__/$ROUNDS/" /root/p5e3c_with.js; }

run() { # $1 = Stufe, $2 = Modus (on, off), $3 = Name des Laufs
  for try in 1 2 3; do
    export LIVE_PORT=$((5500 + RANDOM % 300))
    echo "##### $1 $3 mode=$2 (Versuch $try) $(date -u +%H:%M:%S)" >> $LOG
    WITH="$(code $2)" JSON_OUT=$OUT/k_$1_$3.json OUT=/tmp node tools/harness/kosten.mjs "engine=next&preset=$1" boonta start 40 > $OUT/k_$1_$3.log 2>&1
    cat $OUT/k_$1_$3.log >> $LOG
    grep -q Hauptbild $OUT/k_$1_$3.log && break
    echo "UNGUELTIG: keine Hauptbild-Zeitstempel in $1 $3" >> $LOG
    rm -f $OUT/k_$1_$3.json; sleep 3
  done
  sleep 2
}
for L in $LEVELS; do
  run $L on on_a
  run $L off off_a
  run $L off off_b
  run $L on on_b
done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
