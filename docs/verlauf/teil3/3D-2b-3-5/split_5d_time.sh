#!/bin/bash
# 3D-2b-3-5d-2: Bildzeit im Splitscreen gegen Solo, Strahl an (jets=2) gegen aus (jets=0), WebGPU, Stufe high, 1280 x 720, GPU-Rechner.
# Anlass: die unterbrochene Sitzung (Skript split_5d_prev.mjs, Logs split5d_*.log) sah im Splitscreen mit engine=next einen Takt der Spielschleife von 2,15 bis 2,5 s
# je Bild, AUCH MIT jets=0 (Solo 33 bis 50 ms, classic-Split 50 ms). Das hier prueft es mit dem Harness-Einstieg (split=1, fakepad=1) und trennt
#   cpu  = Zeit von g.render(...) (JS, Befehle aufzeichnen, OHNE auf die Karte zu warten)
#   wall = g.render + queue.onSubmittedWorkDone() (alles, was die Karte bis zum Ende braucht)
# Zustand steht still (g.paused = true nach 150 Schritten), ein Start je Fall. Kein GPU-Zeitstempel (kosten.mjs gehoert Teil 2 und kennt zwei CanvasTargets nicht): Wandzeit mit Vorbehalt.
# Aufruf auf dem GPU-Rechner (leer; vorher ps und top ansehen):  bash /root/split_5d_time.sh     Ausgabe /root/split_5d_time.log, Rohwerte /root/out/split5d/time_<fall>.json
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
cd /root/podracer || exit 2
OUT=/root/out/split5d; mkdir -p $OUT; LOG=/root/split_5d_time.log; : > $LOG
N=${N:-10}
LIVE="node tools/harness/live.mjs"
echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S) N=$N" >> $LOG; top -bn1 | head -4 >> $LOG

cat > /root/p5dt_drive.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
if (window.__fakePad) { window.__fakePad.buttons[7].value = 1; window.__fakePad.buttons[7].pressed = true; }
for (let i = 0; i < 150; i++) g.update(1 / 60);
g.paused = true; // Game.loop rechnet bei paused=false in Echtzeit weiter (3D-2b-3-5a): der Zustand steht still
return 'gefahren ansichten=' + g.views.length + ' podJets=' + g.profile.gfx.podJets + ' jets=' + g.jets.size;
EOF
cat > /root/p5dt_measure.js <<'EOF'
const N = __N__, r = g.renderer, dev = r.backend.device ?? null;
if (!dev) return JSON.stringify({ fehler: 'kein WebGPU-Geraet' });
const done = () => dev.queue.onSubmittedWorkDone();
const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
for (let i = 0; i < 3; i++) { g.render(1 / 60); await done(); } // Anlauf (Pipelines, Schatten)
const cpu = [], wall = [];
for (let i = 0; i < N; i++) { const t0 = performance.now(); g.render(1 / 60); const t1 = performance.now(); await done(); const t2 = performance.now(); cpu.push(t1 - t0); wall.push(t2 - t0); }
const pr = Object.assign({}, r.info.render);
return JSON.stringify({ ansichten: g.views.length, split: g.split, podJets: g.profile.gfx.podJets, jets: g.jets.size, N,
  cpu_med: +med(cpu).toFixed(2), cpu_min: +Math.min(...cpu).toFixed(2), cpu_max: +Math.max(...cpu).toFixed(2),
  wall_med: +med(wall).toFixed(2), wall_min: +Math.min(...wall).toFixed(2), wall_max: +Math.max(...wall).toFixed(2),
  cpu: cpu.map(v => +v.toFixed(1)), wall: wall.map(v => +v.toFixed(1)),
  dreiecke: pr.triangles, aufrufe: pr.drawCalls ?? pr.calls, pixelratio: r.getPixelRatio() });
EOF

one() { # $1 Fall, $2 Anfrage
  echo "##### $1  [$2]" >> $LOG
  ( { setsid nohup $LIVE start "$2" 1280x720; } > $OUT/time_$1.start.log 2>&1 < /dev/null & )
  for i in $(seq 1 90); do $LIVE log > /dev/null 2>&1 && break; sleep 2; done
  timeout 900 $LIVE shot boonta start $OUT/time_$1_shot.jpg > /dev/null 2>&1; echo "shot exit $?" >> $LOG
  timeout 600 $LIVE eval "$(cat /root/p5dt_drive.js)" >> $LOG 2>&1
  sed "s/__N__/$N/" /root/p5dt_measure.js > /root/p5dt_measure_run.js
  timeout 1200 $LIVE eval "$(cat /root/p5dt_measure_run.js)" > $OUT/time_$1.json 2>&1; echo "messen exit $?" >> $LOG
  python3 - "$OUT/time_$1.json" >> $LOG <<'PY'
import json,sys
t=open(sys.argv[1]).read(); i=t.find('"{'); 
try:
    d=json.loads(json.loads(t[i:t.rfind('"')+1]))
    print({k:d[k] for k in d if k not in('cpu','wall')})
except Exception as e: print('Auswertung fehlgeschlagen',e, t[:300])
PY
  echo "--- Meldungen der Seite:" >> $LOG; timeout 120 $LIVE log >> $LOG 2>&1
  timeout 120 $LIVE stop >> $LOG 2>&1; sleep 3
  echo "--- Prozesse danach:" >> $LOG; pgrep -fa '[l]ive.mjs' | cut -c1-80 >> $LOG; echo "(Ende $1)" >> $LOG
}
Q="engine=next&preset=high&fakepad=1"
one split_j2 "$Q&split=1&jets=2"
one split_j0 "$Q&split=1&jets=0"
one solo_j0  "$Q&jets=0"
one solo_j2  "$Q&jets=2"
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
