#!/bin/bash
# 3D-2b-3-5d-1: Rauchprobe des Splitscreen-Einstiegs im Harness (split=1, layout, fakepad=1), GPU-Rechner, WebGPU und, als Gegenprobe, WebGL2.
#
# Je Fall: live.mjs start (Hintergrund) -> shot (baut das Spiel in window.track) -> eval (Zustand) -> 150 Schritte fahren (Mensch 1 Tastatur, Mensch 2 Pad-Taste 7
# ueber window.__fakePad) -> g.paused = true -> ein Bild -> log -> stop.
# Erwartung WebGPU : 2 Ansichten, g.split, podJets 2, je Mensch ein sichtbarer Strahl, beide fahren (Geschwindigkeit > 0), keine Konsolen- und Seitenfehler.
# Erwartung WebGL2 : der Bau wirft die Meldung "Splitscreen braucht WebGPU" (kein schwarzes Bild, kein stiller Absturz).
# Aufruf auf dem GPU-Rechner (leer; vorher ps und top ansehen):   bash /root/split_5d_smoke.sh      Ausgabe /root/split_5d_smoke.log, Bilder /root/out/split5d/
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
cd /root/podracer || exit 2
OUT=/root/out/split5d; mkdir -p $OUT; LOG=/root/split_5d_smoke.log; : > $LOG
LIVE="node tools/harness/live.mjs"
echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S)" >> $LOG
top -bn1 | head -4 >> $LOG
[ -f tools/harness/out/game.js ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)

cat > /root/p5d_state.js <<'EOF'
return JSON.stringify({
  views: g.views.length, split: g.split, layout: g.session.layout, state: g.state,
  podJets: g.profile.gfx.podJets, jets: g.jets.size,
  rects: g.views.map(v => [v.rect.x, v.rect.y, v.rect.w, v.rect.h]),
  speed: g.views.map(v => +Math.hypot(v.pod.vel.x, v.pod.vel.z).toFixed(1)),
  humans: g.views.map(v => v.human.name + ' kb=' + v.human.device.keyboard + ' pad=' + v.human.device.pad),
  jetsVisible: g.views.map(v => { const j = g.jets.get(v.pod.visual); return !!(j && j.jets && j.jets.some(x => x.vol.mesh.visible)); }),
  fakePad: !!window.__fakePad, pads: navigator.getGamepads().filter(Boolean).length,
});
EOF
cat > /root/p5d_drive.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
window.__fakePad.buttons[7].value = 1; window.__fakePad.buttons[7].pressed = true; // Mensch 2: Schub
for (let i = 0; i < 150; i++) g.update(1 / 60);
g.paused = true; // Game.loop rechnet bei paused=false in Echtzeit weiter (3D-2b-3-5a): der Zustand steht still
g.render(1 / 60); await new Promise(r => setTimeout(r, 400));
return 'gefahren';
EOF

one() { # $1 Name, $2 Anfrage, $3 Erwartung: gpu | webgl
  echo "##### $1  [$2]" >> $LOG
  ( { setsid nohup $LIVE start "$2" 1280x720; } > $OUT/$1.start.log 2>&1 < /dev/null & )
  for i in $(seq 1 90); do $LIVE log > /dev/null 2>&1 && break; sleep 2; done
  echo "Sitzung nach $((i*2)) s" >> $LOG
  echo "--- shot:" >> $LOG
  timeout 900 $LIVE shot boonta start $OUT/$1_shot.jpg >> $LOG 2>&1; echo "shot exit $?" >> $LOG
  if [ "$3" = gpu ]; then
    echo "--- Zustand vor der Fahrt:" >> $LOG; timeout 300 $LIVE eval "$(cat /root/p5d_state.js)" >> $LOG 2>&1
    echo "--- fahren:" >> $LOG; timeout 600 $LIVE eval "$(cat /root/p5d_drive.js)" >> $LOG 2>&1
    echo "--- Zustand nach der Fahrt:" >> $LOG; timeout 300 $LIVE eval "$(cat /root/p5d_state.js)" >> $LOG 2>&1
    timeout 300 $LIVE snap $OUT/$1.jpg >> $LOG 2>&1; echo "snap exit $?" >> $LOG
  fi
  echo "--- Meldungen der Seite:" >> $LOG; timeout 120 $LIVE log >> $LOG 2>&1
  timeout 120 $LIVE stop >> $LOG 2>&1; sleep 3
  echo "--- Prozesse danach:" >> $LOG; pgrep -fa '[l]ive.mjs' | cut -c1-80 >> $LOG; echo "(Ende $1)" >> $LOG
}
one gpu_high  "engine=next&preset=high&split=1&fakepad=1&jets=2" gpu
one webgl     "engine=next&preset=high&split=1&fakepad=1&jets=2&webgl" webgl
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
