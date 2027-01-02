#!/usr/bin/env python3
# Mutationen fuer 3D-3-2 (Shader render/heat.ts gegen den CPU-Zwilling). Laeuft auf dem CPU-Rechner; 4 Schalen parallel, jede in einer eigenen Kopie des Baums.
# Jede Mutation: Datei aendern, Test laufen lassen, MUSS scheitern, Datei zurueck. Vorlage: 3D-3/mut3d31.py.
# Aufruf: SHARD=0/4 python3 /root/mut3d32.py   (0/4 ... 3/4; ONLYM=H05 fuer eine einzelne). Die Kopie /root/mt<i> entsteht beim Start aus /root/podracer (ohne node_modules, ohne .git).
import subprocess, sys, os, shutil
SRC = '/root/podracer'
shard, shards = (int(x) for x in os.environ.get('SHARD', '0/1').split('/'))
ROOT = SRC if shards == 1 else f'/root/mt{shard}'
HEAT = 'src/game/render/heat.ts'; LIST = 'src/game/podMaterialList.ts'
T = 'pods: 3D-3-2'
MUT = [
 # ---- die Schritte des Zwillings (hazeAt)
 ('H01 den ohne b*b', HEAT, 'const den = float(1).sub(b.mul(b));', 'const den = float(1).sub(b);', T),
 ('H02 Parallel-Schwelle 1e-9 -> 1e-6', HEAT, 'select(den.greaterThan(1e-9),', 'select(den.greaterThan(1e-6),', T),
 ('H03 Division ohne Schutz', HEAT, 'div(max(den, 1e-9))', 'div(den)', T),
 ('H04 Strecke nicht geklemmt (1. Mal)', HEAT, 'const z1 = clamp(z0, 0, len);', 'const z1 = z0;', T),
 ('H05 t ohne max 0', HEAT, 'const t = max(b.mul(z1).sub(dd), 0);', 'const t = b.mul(z1).sub(dd);', T),
 ('H06 Strecke nicht geklemmt (2. Mal)', HEAT, 'const z = clamp(e.add(b.mul(t)), 0, len);', 'const z = e.add(b.mul(t));', T),
 ('H07 Abstand ohne Achsenpunkt', HEAT, 'c.add(dW.mul(t)).sub(o.add(a.mul(z)))', 'c.add(dW.mul(t)).sub(o)', T),
 ('H08 u durch Radius', HEAT, 'const u = z.div(len);', 'const u = z.div(rad);', T),
 ('H09 widen als Literal', HEAT, 'u.mul(HAZE.widen)', 'u.mul(0.32)', T),
 ('H10 q durch Laenge', HEAT, 'u.mul(HAZE.widen))).div(rad);', 'u.mul(HAZE.widen))).div(len);', T),
 ('H11 Profil umgekehrt', HEAT, 'const profile = float(1).sub(smoothstep(HAZE.edgeFrom, HAZE.edgeTo, q.mul(q)));', 'const profile = smoothstep(HAZE.edgeFrom, HAZE.edgeTo, q.mul(q));', T),
 ('H12 Profil mit q statt q^2', HEAT, 'HAZE.edgeTo, q.mul(q)))', 'HAZE.edgeTo, q))', T),
 ('H13 Tor-Breite ohne Radius', HEAT, 'const g = rad.mul(HAZE.gate);', 'const g = HAZE.gate;', T),
 ('H14 Tor umgekehrt', HEAT, 'float(1).sub(smoothstep(sceneT.sub(g), sceneT.add(g), t))', 'smoothstep(sceneT.sub(g), sceneT.add(g), t)', T),
 ('H15 Himmel: Tor 0', HEAT, 'select(sky, float(1), float(1).sub(', 'select(sky, float(0), float(1).sub(', T),
 ('H16 ohne Abfall zum Ende', HEAT, '.mul(float(1).sub(u.mul(HAZE.fadeEnd)))', '', T),
 ('H17 ohne Gewicht', HEAT, 'const v = w.mul(profile)', 'const v = profile', T),
 ('H18 Summe nicht geklemmt', HEAT, 'const amt = min(sum, HAZE.maxSum).mul(H.strength);', 'const amt = sum.mul(H.strength);', T),
 ('H19 ohne Staerke', HEAT, 'min(sum, HAZE.maxSum).mul(H.strength)', 'min(sum, HAZE.maxSum)', T),
 ('H20 Slot ohne gueltiges gewicht', HEAT, '.and(wp.x.greaterThan(0))', '', T),
 ('H21 Slot ohne gueltigen Radius', HEAT, '.and(ar.w.greaterThan(0))', '', T),
 ('H22 UV nicht gespiegelt', HEAT, 'float(1).sub(uvv.y.mul(2))', 'uvv.y.mul(2).sub(1)', T),
 ('H23 Richtung mit w = 1', HEAT, 'H.camWorld.mul(vec4(dView, 0)).xyz', 'H.camWorld.mul(vec4(dView, 1)).xyz', T),
 ('H24 Himmelsschwelle 0,9', HEAT, 'const SKY_DEPTH = 0.99995;', 'const SKY_DEPTH = 0.9;', T),
 ('H25 Kontrolle: Start mit uvS statt Basis', HEAT, 'const out = vec2(base).toVar();', 'const out = vec2(uvS).toVar();', T),
 ('H26 Kontrolle: Basis ohne Klemme', HEAT, 'const base = clamp(vec2(uvS), vec2(0.001), vec2(0.999));', 'const base = vec2(uvS);', T),
 ('H27 Verschiebung 0,002', HEAT, 'const SHIFT = 0.0018;', 'const SHIFT = 0.002;', T),
 ('H28 ohne Seitenverhaeltnis', HEAT, 'dir.div(vec2(aspect, 1.0))', 'dir', T),
 ('H29 ohne Kantenschutz', HEAT, 'out.assign(mix(base, uvD, keep));', 'out.assign(uvD);', T),
 ('H30 Kantenschutz umgekehrt', HEAT, 'smoothstep(zFume.sub(bestG), zFume.add(bestG), zD)', 'float(1).sub(smoothstep(zFume.sub(bestG), zFume.add(bestG), zD))', T),
 ('H31 Tiefe der Fahne ohne Richtung', HEAT, 'bestT.mul(dView.z.negate())', 'bestT', T),
 ('H32 eigene Textur fuer die Tiefe', HEAT, 'const d0 = depthAt(uvv).toVar();', 'const d0 = texture(depthTex, uvv).r.toVar();', T),
 ('H33 Projektion mit z = 0', HEAT, 'H.projInv.mul(vec4(ndc, 1, 1))', 'H.projInv.mul(vec4(ndc, 0, 1))', T),
 # ---- HeatField
 ('H34 put normalisiert die Achse nicht', HEAT, 's.ax = a.x / l; s.ay = a.y / l; s.az = a.z / l;', 's.ax = a.x; s.ay = a.y; s.az = a.z;', T),
 ('H35 put nimmt die Nullachse', HEAT, 'if (!(l > 0) || l === Infinity) return false;', 'if (l === Infinity) return false;', T),
 ('H36 count ohne Bildstempel', HEAT, 'return stamp === this.frame ? this.set.n : 0;', 'return this.set.n;', T),
 ('H37 put merkt das Bild nicht', HEAT, 'this.frame = stamp;', '', T),
 ('H38 update loescht nicht (Gewicht)', HEAT, '        this.wPh[i].value.set(0, 0, 0, 0);\n      }\n    }', '      }\n    }', T),
 ('H39 update loescht nicht (Laenge)', HEAT, '        this.oLen[i].value.set(0, 0, 0, 0);\n        this.aRad[i].value.set(0, 0, -1, 0);\n        this.wPh[i].value.set(0, 0, 0, 0);', '        this.wPh[i].value.set(0, 0, 0, 0);', T),
 ('H40 Staerke ungeprueft', HEAT, 'this.strength.value = Number.isFinite(strength) && strength > 0 ? strength : 0;', 'this.strength.value = strength;', T),
 ('H41 near fest', HEAT, 'this.near.value = camera.near;', 'this.near.value = 0.1;', T),
 ('H42 Kameraposition Null', HEAT, 'this.camPos.value.setFromMatrixPosition(camera.matrixWorld);', 'this.camPos.value.set(0, 0, 0);', T),
 ('H43 Projektion statt Inverse', HEAT, 'this.projInv.value.copy(camera.projectionMatrixInverse);', 'this.projInv.value.copy(camera.projectionMatrix);', T),
 ('H44 Modus 1 als Vorgabe', HEAT, '  mode = 0;', '  mode = 1;', T),
 ('H45 acht statt zehn Slots', HEAT, 'readonly oLen: N[] = Array.from({ length: HAZE.slots },', 'readonly oLen: N[] = Array.from({ length: 8 },', T),
 ('H46 zweite Textur im Teststand', HEAT, 'texture(colour, uv).level(0).rgb, 1)', 'texture(colour, uv).level(0).rgb.add(texture(colour, uv).level(0).rgb.mul(0)), 1)', T),
 # ---- die Liste
 ('H47 Liste ohne Hitzeflimmern', LIST, "    add('Hitzeflimmern', heatTestMaterial());\n", '', 'pods: 3'),
]
def run(filt):
    r = subprocess.run(f'ONLY="{filt}" npm run check:unit', shell=True, cwd=ROOT, capture_output=True, text=True, timeout=300)
    return r.returncode, (r.stdout + r.stderr)
def setup():
    if shards == 1: return
    shutil.rmtree(ROOT, ignore_errors=True)
    subprocess.run(f'mkdir -p {ROOT} && rsync -a --exclude node_modules --exclude .git --exclude tools/ci/out --exclude tools/harness/out {SRC}/ {ROOT}/ && ln -s {SRC}/node_modules {ROOT}/node_modules', shell=True, check=True)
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
