#!/bin/bash
# 3D-2b-3-5c: Bildzeit des Strahls unter WebGL2 (die GPU-Zeit ist dort nicht messbar, siehe 3D-2b-3-4b) und, als GEGENPROBE DER METHODE,
# dieselbe Messung unter WebGPU (dort kennen wir den Zusatz aus Zeitstempeln: high, Verfolger +0,745 ms, 3D-2b-3-5b).
#
# Methode (alles in einem Spielstart, der Zustand steht still: g.paused = true):
#   - Zustand AN : alle PodJets.setEnabled(true) und je ein PodJets.update(g.clock, 1, 0) (setzt die Volumen; KEIN g.update, der Zustand driftet nicht)
#   - Zustand AUS: alle PodJets.setEnabled(false) (die alten Flammen und Netze erscheinen wieder), kein update
#   - ABBA-Wechsel in BLOCKS Bloecken (gerade Bloecke: AN dann AUS, ungerade: AUS dann AN), je SKIP Einschwingbilder (nicht gezaehlt) und PER Messbilder
#   - Ende der Arbeit auf der Karte: WebGL2 `fenceSync(SYNC_GPU_COMMANDS_COMPLETE)` + `clientWaitSync` ohne Blockieren (kein readPixels, kein Eingriff in die
#     Framebuffer-Bindung des Renderers, kein gl.finish(): das meldete in 3D-2b-3-4b rund 1 ms), WebGPU `queue.onSubmittedWorkDone()`
#   - A: Wandzeit je Bild (g.render + Ende der Arbeit), Median je Zustand, gepaarte Blockdifferenz (Median AN minus Median AUS im selben k)
#   - C: reine CPU-Zeit von g.render (JS, Befehle aufzeichnen, OHNE auf die Karte zu warten), Median je Block, gepaarte Differenz (trennt CPU- von GPU-Anteil)
#   - B: Durchsatz je Block: PER Bilder hintereinander (je ein Ereignisschleifen-Zug), EIN Ende der Arbeit am Schluss, ms je Bild, gepaarte Differenz
#   - belastbar heisst: |mittlere gepaarte Differenz| > 3 * Standardfehler (sd / sqrt(Bloecke)); sonst "nicht belastbar"
# Aufruf auf dem GPU-Rechner (leer, vorher ps und top ansehen; nichts anderes darf die Karte benutzen):
#   BACKENDS="webgl gpu" LEVELS="high" bash /root/webgl_5c.sh        Ausgabe /root/webgl_5c.log, Rohwerte /root/out/webgl5c/<backend>_<stufe>_cam<0|2>.json
#   Rauchprobe: BLOCKS=2 PER=8 BACKENDS=webgl bash /root/webgl_5c.sh
# Ansichten: Kamera 0 = Verfolger (Kriterium), Kamera 2 = Cockpit (teuerster Fall). Auswertung lokal: python3 webgl_5c_auswerten.py <Ordner mit json>
export LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw
OUT=/root/out/webgl5c; rm -rf $OUT; mkdir -p $OUT; LOG=/root/webgl_5c.log; : > $LOG
LEVELS=${LEVELS:-"high"}; BACKENDS=${BACKENDS:-"webgl gpu"}
BLOCKS=${BLOCKS:-16}; PER=${PER:-40}; SKIP=${SKIP:-4}; CAMS=${CAMS:-"0 2"}
cd /root/podracer; echo "HEAD $(git rev-parse --short HEAD) $(date -u +%H:%M:%S) BLOCKS=$BLOCKS PER=$PER SKIP=$SKIP" >> $LOG
top -bn1 | head -4 >> $LOG
[ -f tools/harness/out/game.js ] || (node tools/harness/build.mjs game >> $LOG 2>&1; echo "build exit $?" >> $LOG)

cat > /root/p5c_drive.js <<'EOF'
g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
for (let i = 0; i < 150; i++) g.update(1 / 60);
g.paused = true; // Game.loop rechnet bei paused=false in Echtzeit weiter (3D-2b-3-5a): der Zustand steht still
return 'gefahren v=' + g.player.vel.length().toFixed(1) + ' jets=' + g.jets.size + ' podJets=' + g.profile.gfx.podJets;
EOF

cat > /root/p5c_measure.js <<'EOF'
const CAM = __CAM__, BLOCKS = __BLOCKS__, PER = __PER__, SKIP = __SKIP__;
const r = g.renderer, b = r.backend, gl = b.gl ?? null, dev = b.device ?? null;
const backend = gl ? 'webgl2' : dev ? 'webgpu' : '?';
const mc = new MessageChannel(); let wake = null; mc.port1.onmessage = () => { const w = wake; wake = null; if (w) w(); };
const tick = () => new Promise(res => { wake = res; mc.port2.postMessage(0); });
const done = async () => { // Ende der Arbeit auf der Karte
  if (gl) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (;;) { const st = gl.clientWaitSync(s, 0, 0); if (st !== gl.TIMEOUT_EXPIRED) break; await tick(); } gl.deleteSync(s); }
  else if (dev) await dev.queue.onSubmittedWorkDone();
};
const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const jets = [...g.jets.values()];
if (!jets.length) return JSON.stringify({ fehler: 'keine PodJets (podJets=' + g.profile.gfx.podJets + ')', backend });
const setState = on => { for (const j of jets) j.setEnabled(on); if (on) for (const j of jets) j.update(g.clock, 1, 0); };
g.keys.delete(g.keymap.rear[0]); g.camMode = CAM; g.paused = false; g.update(1 / 60); g.paused = true; // Kamera setzen (einmal), danach steht alles still
let cpuLast = 0;
const frame = async () => { const t0 = performance.now(); g.render(1 / 60); cpuLast = performance.now() - t0; await done(); return performance.now() - t0; };
const many = async n => { const t0 = performance.now(); for (let i = 0; i < n; i++) { g.render(1 / 60); await tick(); } await done(); return (performance.now() - t0) / n; };
// Anlauf: beide Zustaende einmal kompilieren und warm rendern
for (const on of [true, false, true, false]) { setState(on); for (let i = 0; i < 12; i++) await frame(); }
const res = { on: [], off: [], onBlk: [], offBlk: [], onThr: [], offThr: [], onCpu: [], offCpu: [] }, order = [];
for (let k = 0; k < BLOCKS; k++) {
  for (const on of (k % 2 ? [false, true] : [true, false])) {
    setState(on); order.push(on ? 'A' : 'B');
    for (let i = 0; i < SKIP; i++) await frame();
    const t = [], cp = []; for (let i = 0; i < PER; i++) { t.push(await frame()); cp.push(cpuLast); await tick(); }
    (on ? res.on : res.off).push(...t); (on ? res.onBlk : res.offBlk).push(med(t)); (on ? res.onCpu : res.offCpu).push(med(cp));
    await many(2); (on ? res.onThr : res.offThr).push(await many(PER));
  }
}
const pair = (x, y) => { const d = x.map((v, i) => v - y[i]), m = mean(d), s = sd(d), se = s / Math.sqrt(d.length); return { diffs: d.map(v => +v.toFixed(3)), mittel: +m.toFixed(3), sd: +s.toFixed(3), se: +se.toFixed(3), z: +(m / (se || 1e-9)).toFixed(2), belastbar: Math.abs(m) > 3 * se }; };
const info = o => ({ median: +med(o).toFixed(3), mittel: +mean(o).toFixed(3), p10: +q(o, 0.1).toFixed(3), p90: +q(o, 0.9).toFixed(3), n: o.length });
const out = {
  backend, cam: CAM, cam_mode: g.camMode, blocks: BLOCKS, per: PER, skip: SKIP, preset: g.profile.gfx.preset, podJets: g.profile.gfx.podJets, pods: jets.length, reihenfolge: order.join(''),
  A_einzelbild: { an: info(res.on), aus: info(res.off), diff_der_mediane: +(med(res.on) - med(res.off)).toFixed(3), gepaart_blockmedian: pair(res.onBlk, res.offBlk), blockmediane_an: res.onBlk.map(v => +v.toFixed(2)), blockmediane_aus: res.offBlk.map(v => +v.toFixed(2)) },
  B_durchsatz: { an: info(res.onThr), aus: info(res.offThr), gepaart: pair(res.onThr, res.offThr) },
  C_cpu_render: { an: info(res.onCpu), aus: info(res.offCpu), gepaart: pair(res.onCpu, res.offCpu) },
  roh: { an: res.on.map(v => +v.toFixed(2)), aus: res.off.map(v => +v.toFixed(2)) },
};
return JSON.stringify(out);
EOF

code() { sed -e "s/__CAM__/$1/" -e "s/__BLOCKS__/$BLOCKS/" -e "s/__PER__/$PER/" -e "s/__SKIP__/$SKIP/" /root/p5c_measure.js; }

run() { # $1 Stufe, $2 Backend (webgl | gpu)
  L=$1; B=$2; Q="engine=next&preset=$L"; [ "$B" = webgl ] && Q="$Q&webgl"
  export LIVE_PORT=$((5900 + RANDOM % 90))
  (nohup node tools/harness/live.mjs start "$Q" 1280x720 > /root/live_5c.out 2>&1 < /dev/null &)
  for i in $(seq 1 150); do grep -q bereit /root/live_5c.out && break; sleep 2; done
  echo "##### $L $B ($Q) $(date -u +%H:%M:%S)" >> $LOG
  node tools/harness/live.mjs shot boonta start $OUT/${B}_${L}_start.jpg >> $LOG 2>&1   # laedt Strecke und Spiel
  node tools/harness/live.mjs eval "return 'EBENE backend=' + (g.renderer.backend.gl ? 'webgl2' : 'webgpu') + ' podJets=' + g.profile.gfx.podJets + ' preset=' + g.profile.gfx.preset + ' aa=' + g.profile.gfx.aa + ' Pod=' + g.player.def.id + ' PodJets-Objekte=' + (g.jets ? g.jets.size : 'kein Feld')" >> $LOG 2>&1
  node tools/harness/live.mjs eval "$(cat /root/p5c_drive.js)" >> $LOG 2>&1
  for C in $CAMS; do
    echo "## $L $B cam=$C $(date -u +%H:%M:%S)" >> $LOG
    node tools/harness/live.mjs eval "$(code $C)" > $OUT/${B}_${L}_cam$C.json 2>> $LOG
    if grep -q '"fehler\|fehler' $OUT/${B}_${L}_cam$C.json; then echo "UNGUELTIG: $(head -c 200 $OUT/${B}_${L}_cam$C.json)" >> $LOG; else echo "ERGEBNIS $B $L cam=$C gespeichert ($(wc -c < $OUT/${B}_${L}_cam$C.json) Byte)" >> $LOG; fi
  done
  node tools/harness/live.mjs log >> $LOG 2>&1
  node tools/harness/live.mjs stop >> $LOG 2>&1; sleep 3
}
for L in $LEVELS; do for B in $BACKENDS; do run $L $B; done; done
echo "FERTIG $(date -u +%H:%M:%S)" >> $LOG
