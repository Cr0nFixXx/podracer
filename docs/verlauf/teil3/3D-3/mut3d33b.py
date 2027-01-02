#!/usr/bin/env python3
# Mutationen fuer 3D-3-3b (der Schalter des Hitzeflimmerns: render/heat.ts `bind`/`tick`/Haken auf camPos, der Block heat in render/grade.ts, die Parameter heat= und hz= in tools/harness/game.ts) gegen tools/ci/podsSwitch.ts, podsHeat.ts, podsFeed.ts.
# Jede Mutation: Datei aendern, Test laufen lassen, MUSS scheitern, Datei zurueck. Laeufer und Schale wie 3D-3/mut3d33a.py. Keine Zugangsdaten.
# Aufruf im Projektwurzelordner: SHARD=0/2 python3 docs/verlauf/teil3/3D-3/mut3d33b.py   (0/2 und 1/2; ONLYM=G05 fuer eine einzelne).
# Die Kopie je Schale entsteht beim Start unter /tmp/mt33b_<i> (ohne node_modules und .git; node_modules wird verlinkt).
import subprocess, sys, os, shutil
SRC = os.getcwd()
shard, shards = (int(x) for x in os.environ.get('SHARD', '0/1').split('/'))
ROOT = SRC if shards == 1 else f'/tmp/mt33b_{shard}'
HT = 'src/game/render/heat.ts'; GR = 'src/game/render/grade.ts'; GM = 'tools/harness/game.ts'; GA = 'src/game/Game.ts'
T = 'pods: 3D-3'
MUT = [
 # ---- render/heat.ts: bind, tick und der Haken auf camPos
 ('H01 Haken schreibt nichts', HT, 'this.camPos.onRenderUpdate(() => { this.tick(); });', 'this.camPos.onRenderUpdate(() => { });', T),
 ('H02 Haken gibt den Wert zurueck (ersetzt das Uniform)', HT, 'this.camPos.onRenderUpdate(() => { this.tick(); });', 'this.camPos.onRenderUpdate(() => this.tick());', T),
 ('H03 Haken je Bild statt je Durchgang', HT, 'this.camPos.onRenderUpdate(', 'this.camPos.onFrameUpdate(', T),
 ('H04 bind: Uhr und Staerke vertauscht', HT, 'this.stampOf = stampOf; this.strengthOf = strengthOf;', 'this.stampOf = strengthOf; this.strengthOf = stampOf;', T),
 ('H05 bind: Kamera nicht gemerkt', HT, 'this.cam = camera; this.stampOf', 'this.cam = this.cam; this.stampOf', T),
 ('H06 tick ohne Schutz fuer ungebunden', HT, 'if (!this.cam || !this.stampOf || !this.strengthOf) return 0;', '', T),
 ('H07 tick: Stempel und Staerke vertauscht', HT, 'return this.update(this.cam, this.stampOf(), this.strengthOf());', 'return this.update(this.cam, this.strengthOf(), this.stampOf());', T),
 ('H08 tick: Stempel um 1 verschoben', HT, 'return this.update(this.cam, this.stampOf(), this.strengthOf());', 'return this.update(this.cam, this.stampOf() + 1, this.strengthOf());', T),
 ('H09 tick meldet immer 0', HT, 'return this.update(this.cam, this.stampOf(), this.strengthOf());', 'this.update(this.cam, this.stampOf(), this.strengthOf()); return 0;', T),
 ('H10 tick: Staerke immer 1', HT, 'return this.update(this.cam, this.stampOf(), this.strengthOf());', 'return this.update(this.cam, this.stampOf(), 1);', T),
 ('H11 Vorgabe-Modus 1', HT, '  mode = 0;\n', '  mode = 1;\n', T),
 # ---- render/grade.ts: Konstruktor (bind) und der Schalter im Block heat
 ('G01 bind auch ohne Linse', GR, 'if (this.lensOn) HEAT.bind(', 'HEAT.bind(', T),
 ('G02 bind mit falscher Uhr', GR, 'HEAT.bind(camera, () => this.cine.uniforms.time.value,', 'HEAT.bind(camera, () => this.cine.uniforms.speed.value,', T),
 ('G03 bind mit Staerke 1', GR, '() => this.heat?.strength.value ?? 0);', '() => 1);', T),
 ('G04 bind mit fremder Kamera', GR, 'HEAT.bind(camera,', 'HEAT.bind(new THREE.PerspectiveCamera(),', T),
 ('G05 Schalter ohne Modus', GR, 'if (lensOn && HEAT.mode && depthTex) {', 'if (lensOn && depthTex) {', T),
 ('G06 Schalter ohne Tiefe', GR, 'if (lensOn && HEAT.mode && depthTex) {', 'if (lensOn && HEAT.mode) {', T),
 ('G07 Schalter umgekehrt', GR, 'if (lensOn && HEAT.mode && depthTex) {', 'if (lensOn && !HEAT.mode && depthTex) {', T),
 ('G08 Schalter ohne Linse', GR, 'if (lensOn && HEAT.mode && depthTex) {', 'if (HEAT.mode && depthTex) {', T),
 ('G09 Shader mit falscher Zeit', GR, 'heatRefract(uvv, uvS, depthTex, u.time, aspectU)', 'heatRefract(uvv, uvS, depthTex, u.speed, aspectU)', T),
 ('G10 Shader: uv und Bild vertauscht', GR, 'heatRefract(uvv, uvS, depthTex, u.time, aspectU)', 'heatRefract(uvS, uvv, depthTex, u.time, aspectU)', T),
 ('G11 Shader ohne Seitenverhaeltnis', GR, 'heatRefract(uvv, uvS, depthTex, u.time, aspectU)', 'heatRefract(uvv, uvS, depthTex, u.time, 1)', T),
 ('G12 alter Block abgeschaltet', GR, '} else if (lensOn) {', '} else if (lensOn && false) {', T),
 ('G13 alter Block veraendert (Staerke)', GR, 'const amt = clamp(weight, 0, 1.18).mul(heatS);', 'const amt = clamp(weight, 0, 1.2).mul(heatS);', T),
 ('G14 HEAT.mode ein zweites Mal gelesen', GR, 'const asp2 = vec2(aspectU, 1.0);', 'const asp2 = vec2(aspectU, HEAT.mode ? 1.0 : 1.0);', T),
 # ---- tools/harness/game.ts: die Parameter heat= und hz=
 ('W01 heat= ignoriert', GM, "if (qs.get('heat')) HEAT.mode = qs.get('heat') === '1' ? 1 : 0;", "if (qs.get('heat')) HEAT.mode = 0;", T),
 ('W02 heat=0 gilt als 1', GM, "HEAT.mode = qs.get('heat') === '1' ? 1 : 0;", "HEAT.mode = qs.get('heat') === '1' ? 1 : 1;", T),
 ('W03 hz= ignoriert', GM, "heatHaze = +qs.get('hz')!;", 'heatHaze = 1;', T),
 ('W04 Feld nicht herausgegeben', GM, '(globalThis as { __HEAT?: unknown }).__HEAT = HEAT; ', '', T),
 # ---- das Spiel selbst darf den Modus nicht setzen und HEAT nicht kennen
 ('S01 Game.ts setzt den Modus', GA, 'export class Game {', "import { HEAT as HEAT_X } from './render/heat'; HEAT_X.mode = 1;\nexport class Game {", T),
 ('S02 Game.ts kennt HEAT', GA, 'export class Game {', "import { HEAT as HEAT_Y } from './render/heat'; void HEAT_Y;\nexport class Game {", T),
]
def run(filt):
    r = subprocess.run(f'ONLY="{filt}" npm run check:unit', shell=True, cwd=ROOT, capture_output=True, text=True, timeout=300)
    return r.returncode, (r.stdout + r.stderr)
def setup():
    if shards == 1: return
    shutil.rmtree(ROOT, ignore_errors=True)
    subprocess.run(f'mkdir -p {ROOT} && rsync -a --exclude node_modules --exclude .git --exclude dist --exclude tools/ci/out --exclude tools/harness/out {SRC}/ {ROOT}/ && ln -s {SRC}/node_modules {ROOT}/node_modules', shell=True, check=True)
setup()
res = []
mine = [m for i, m in enumerate(MUT) if i % shards == shard]
code, out = run(T); print(f'[{shard}] Basis: exit', code, '|', out.strip().splitlines()[-1][:90]); sys.stdout.flush()
if code != 0: sys.exit('Basis ist nicht gruen')
for name, f, a, b, filt in mine:
    if os.environ.get('ONLYM') and not name.startswith(os.environ['ONLYM']): continue
    P = f'{ROOT}/{f}'; bak = open(P, encoding='utf-8').read()
    if bak.count(a) != 1: print(f'[{shard}] FEHLER Anker', name, bak.count(a)); res.append((name, 'ANKER')); continue
    open(P, 'w', encoding='utf-8').write(bak.replace(a, b))
    try: code, out = run(filt)
    finally: open(P, 'w', encoding='utf-8').write(bak)
    lines = [l for l in out.strip().splitlines() if l.strip()]
    last = next((l for l in reversed(lines) if 'FAIL' in l or 'Error' in l or 'error' in l or 'passed' in l), lines[-1] if lines else '')[:110]
    st = 'ERKANNT' if code != 0 else 'UEBERLEBT'
    print(f'[{shard}] {st:9} {name} | {last}'); sys.stdout.flush(); res.append((name, st))
bad = [n for n, s in res if s != 'ERKANNT']
print(f'[{shard}] FERTIG: {sum(1 for _, s in res if s == "ERKANNT")} von {len(res)} erkannt; nicht erkannt: {bad}')
