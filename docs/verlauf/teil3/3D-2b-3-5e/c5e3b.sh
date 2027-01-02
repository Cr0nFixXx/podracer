#!/bin/bash
# 3D-2b-3-5e-3 (b): Ausbrennen in der Cockpitkamera (und im Verfolger als Kontrolle) mit Boost 1, als ECHTES Paar im Spiel.
# FASSUNG 2. Lauf 1 war nicht belastbar (c5e3b_lauf1_nicht_belastbar.txt): 'an' und 'aus' hatten eine verschiedene Bildgeschichte (an = Update + 40 Bilder,
#   aus = weitere 40 Bilder), im Cockpit war 'an' unscharf und 'aus' scharf (zeitabhaengiger Effekt), die geaenderten 10 bis 13 % waren Unschaerfe, nicht die Lanze.
#   Neu: nach dem Update 160 Bilder Einschwingen und 1,5 s Wartezeit, dann erst Aufnahme; dazu KONTROLLBILDER im selben Zustand, 40 Bilder spaeter:
#   on2 (noch einmal 'an') und off2 (noch einmal 'aus'). Sie zeigen den Rauschboden und ob der Zustand wirklich eingeschwungen ist.
# Gleicher Spielzustand (paused), nur die Boost-Lanze ein gegen aus. Kein Spielcode geaendert (Messweg im Harness):
#   - vor dem Update wird JetVolume.set jedes Strahls abgefangen (Argumente gemerkt, Kopien),
#   - AN : ein Update (die Lanze wird gesetzt), 160 Bilder (Einschwingen), Aufnahme (on), 40 Bilder, Aufnahme (on2),
#   - AUS: set wird mit denselben Argumenten und lanceGain 0 erneut gerufen (lanceLen bleibt, die Huelle bleibt gleich), KEIN Update dazwischen,
#          40 Bilder, Aufnahme (off), 40 Bilder, Aufnahme (off2). Jeder spaetere set-Aufruf (etwa aus render) wird im AUS-Zustand ebenfalls auf lanceGain 0 gesetzt.
# Boost gehalten: g.keys = Schub und Boost; gefahren wird in Runden zu 90 Schritten, bis hot (= min(1, 0,35 Schub + 0,65 Boost)) mindestens 0,97 ist
# (das entspricht Boost mindestens 0,95) und lanceGain > 0; hoechstens ROUNDS Runden. hot und lanceGain stehen im Log.
# Aufruf auf dem GPU-Rechner: bash /root/c5e3b.sh    Log /root/c5e3b.log, Bilder /root/out/c5e3b/
# Auswertung (lokal): python3 docs/verlauf/teil3/3D-2b-3-5e/ausbrennen_paar3.py <Bilderordner> <Kartenordner>   (Grenze +0,5 Prozentpunkte ganz und unten, dazu Kontrollen)
# Stufen: LEVELS="medium high ultra extreme" (Standard); Ansichten: VIEWS="chase cockpit" (Standard)
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/c5e3b; rm -rf $OUT; mkdir -p $OUT; LOG=/root/c5e3b.log; : > $LOG
LEVELS=${LEVELS:-"medium high ultra extreme"}
VIEWS=${VIEWS:-"chase cockpit"}
ROUNDS=${ROUNDS:-8}
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S) Stufen=$LEVELS Ansichten=$VIEWS Runden=$ROUNDS" >> $LOG
[ -f tools/harness/out/game.js ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)

# --- Abfangen von JetVolume.set (idempotent; gilt fuer jeden PodJets der Map g.jets) ---
cat > /root/p5e3_wrap.js <<'EOF'
for (const pj of g.jets.values()) for (const x of pj.jets) {
  const v = x.vol;
  if (!v.__orig) {
    v.__orig = v.set.bind(v); v.__off = false; v.__last = null;
    v.set = (o, a, sp, st, c, h, k) => {
      v.__last = { o: o.clone(), a: a.clone(), sp: Object.assign({}, sp), st, c: (c && c.clone) ? c.clone() : c, h, k };
      return v.__orig(o, a, v.__off ? Object.assign({}, sp, { lanceGain: 0 }) : sp, st, c, h, k);
    };
  }
}
const __all = () => [...g.jets.values()].flatMap(pj => pj.jets.map(x => x.vol.__last).filter(Boolean));
EOF

# --- Vollgas und Boost gehalten, in Runden, bis hot >= 0,97 ---
cat > /root/p5e3_drive.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0], g.keymap.boost[0]]); g.state = 'race'; g.countdown = 0;
let steps = 0, hot = 0, gain = 0;
for (let r = 0; r < __ROUNDS__; r++) {
  for (let i = 0; i < 90; i++) { g.update(1 / 60); steps++; }
  const L = __all();
  hot = Math.max(0, ...L.map(l => l.h)); gain = Math.max(0, ...L.map(l => l.sp.lanceGain));
  if (hot >= 0.97 && gain > 0) break;
}
g.paused = true; // Game.loop rechnet bei paused=false in Echtzeit weiter: sonst laeuft der Zustand zwischen AN und AUS davon
return 'gefahren schritte=' + steps + ' v=' + g.player.vel.length().toFixed(1) + ' hotMax=' + hot.toFixed(3) + ' lanceGainMax=' + gain.toFixed(3) + ' jets=' + g.jets.size + ' strahlen=' + __all().length + ' Pod=' + g.player.def.id;
EOF

cat > /root/p5e3_on.js <<'EOF'
for (const pj of g.jets.values()) { pj.setEnabled(true); for (const x of pj.jets) x.vol.__off = false; }
g.keys = new Set([g.keymap.thrust[0], g.keymap.boost[0]]);
g.camMode = __CAM__; g.paused = false; g.update(1 / 60); g.paused = true; // (synchron: die rAF-Schleife kann dazwischen nicht laufen)
for (let k = 0; k < 160; k++) g.render(1 / 60); // Einschwingen: zeitgeglaettete Effekte laufen ein
await new Promise(r => setTimeout(r, 1500));
for (let k = 0; k < 10; k++) g.render(1 / 60);
const L = __all(), vis = [...g.jets.values()].filter(j => j.jets && j.jets.some(x => x.vol.mesh.visible)).length;
return 'AN cam=' + g.camMode + ' sichtbar=' + vis + ' strahlen=' + L.length + ' mitLanze=' + L.filter(l => l.sp.lanceGain > 0).length + ' hotMax=' + Math.max(0, ...L.map(l => l.h)).toFixed(3) + ' lanceGainMax=' + Math.max(0, ...L.map(l => l.sp.lanceGain)).toFixed(3) + ' lanceLenMax=' + Math.max(0, ...L.map(l => l.sp.lanceLen)).toFixed(2) + ' v=' + g.player.vel.length().toFixed(2);
EOF

cat > /root/p5e3_off.js <<'EOF'
for (const pj of g.jets.values()) for (const x of pj.jets) {
  const v = x.vol; v.__off = true; const l = v.__last;
  if (l) v.__orig(l.o, l.a, Object.assign({}, l.sp, { lanceGain: 0 }), l.st, l.c, l.h, l.k); // dieselben Argumente, nur lanceGain 0
}
for (let k = 0; k < 40; k++) g.render(1 / 60);
await new Promise(r => setTimeout(r, 300));
const L = __all(), vis = [...g.jets.values()].filter(j => j.jets && j.jets.some(x => x.vol.mesh.visible)).length;
return 'AUS cam=' + g.camMode + ' sichtbar=' + vis + ' strahlen=' + L.length + ' lanceLenMax=' + Math.max(0, ...L.map(l => l.sp.lanceLen)).toFixed(2) + ' v=' + g.player.vel.length().toFixed(2);
EOF

# --- Kontrolle: derselbe Zustand, 40 Bilder spaeter (kein Update, kein Schalter) ---
cat > /root/p5e3_more.js <<'EOF'
for (let k = 0; k < 40; k++) g.render(1 / 60);
await new Promise(r => setTimeout(r, 300));
const L = __all();
return 'NOCHMAL cam=' + g.camMode + ' strahlen=' + L.length + ' aus=' + [...g.jets.values()].flatMap(pj => pj.jets).filter(x => x.vol.__off).length + ' v=' + g.player.vel.length().toFixed(2);
EOF
code() { { cat /root/p5e3_wrap.js; sed -e "s/__CAM__/$1/" -e "s/__ROUNDS__/$ROUNDS/" "$2"; }; }

run() { # Stufe
  L=$1; Q="engine=next&preset=$L"
  export LIVE_PORT=$((5900 + RANDOM % 90))
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_c5e3b.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_c5e3b.out && break; sleep 2; done
  echo "##### $L ($Q) $(date -u +%H:%M:%S)" >> $LOG
  node tools/harness/live.mjs shot boonta start $OUT/${L}_start.jpg >> $LOG 2>&1   # laedt Strecke und Spiel
  node tools/harness/live.mjs eval "return 'EBENE podJets=' + g.profile.gfx.podJets + ' preset=' + g.profile.gfx.preset + ' aa=' + g.profile.gfx.aa + ' Pod=' + g.player.def.id + ' PodJets-Objekte=' + (g.jets ? g.jets.size : 'kein Feld')" >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(code 0 /root/p5e3_drive.js)" >> $LOG 2>&1
  for V in $VIEWS; do
    case $V in chase) C=0;; cockpit) C=2;; *) C=0;; esac
    echo "## $L $V" >> $LOG
    node tools/harness/live.mjs eval "$(code $C /root/p5e3_on.js)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_${V}_on.jpg >> $LOG 2>&1
    node tools/harness/live.mjs eval "$(code $C /root/p5e3_more.js)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_${V}_on2.jpg >> $LOG 2>&1
    node tools/harness/live.mjs eval "$(code $C /root/p5e3_off.js)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_${V}_off.jpg >> $LOG 2>&1
    node tools/harness/live.mjs eval "$(code $C /root/p5e3_more.js)" >> $LOG 2>&1
    node tools/harness/live.mjs snap $OUT/${L}_${V}_off2.jpg >> $LOG 2>&1
  done
  node tools/harness/live.mjs log >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
for L in $LEVELS; do run $L; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
