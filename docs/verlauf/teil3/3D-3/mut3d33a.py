#!/usr/bin/env python3
# Mutationen fuer 3D-3-3a (Speisung des Hitzeflimmerns: hazeFeed in podHaze.ts, der Meldeblock in podJets.ts, `haze` in podModel.ts) gegen tools/ci/podsFeed.ts.
# Jede Mutation: Datei aendern, Test laufen lassen, MUSS scheitern, Datei zurueck. Vorlage: 3D-3/mut3d32.py. Keine Zugangsdaten.
# Aufruf im Projektwurzelordner: SHARD=0/2 python3 docs/verlauf/teil3/3D-3/mut3d33a.py   (0/2 und 1/2; ONLYM=F05 fuer eine einzelne).
# Die Kopie je Schale entsteht beim Start unter /tmp/mt33a_<i> (ohne node_modules und .git; node_modules wird verlinkt).
import subprocess, sys, os, shutil
SRC = os.getcwd()
shard, shards = (int(x) for x in os.environ.get('SHARD', '0/1').split('/'))
ROOT = SRC if shards == 1 else f'/tmp/mt33a_{shard}'
HZ = 'src/game/podHaze.ts'; JT = 'src/game/podJets.ts'; PM = 'src/game/podModel.ts'
T = 'pods: 3D-3'
RIV = 'driver?: Driver) => {\n      haze.heat = heat; haze.speed = driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z)'   # Rivalen-update (6 Leerzeichen)
HER = 'driver?: Driver) => {\n    haze.heat = heat; haze.speed = driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z)'    # Spieler-update (4 Leerzeichen)
MUT = [
 # ---- hazeFeed (podHaze.ts)
 ('F01 Spieler und Gegner vertauscht (Faktor)', HZ, 'const scale = hero ? 1 :', 'const scale = !hero ? 1 :', T),
 ('F02 Gegnerfaktor nur 0,92', HZ, '(HAZE.scaleRival1 + HAZE.scaleRival2) / 2', 'HAZE.scaleRival1', T),
 ('F03 Gegnerfaktor nur 0,85', HZ, '(HAZE.scaleRival1 + HAZE.scaleRival2) / 2', 'HAZE.scaleRival2', T),
 ('F04 Spielerfaktor 0,92', HZ, 'const scale = hero ? 1 :', 'const scale = hero ? 0.92 :', T),
 ('F05 Reichweiten vertauscht', HZ, 'hero ? HAZE.reachHero : HAZE.reachRival', 'hero ? HAZE.reachRival : HAZE.reachHero', T),
 ('F06 Gegner mit Spielerreichweite', HZ, ': HAZE.reachRival;\n  out.len', ': HAZE.reachHero;\n  out.len', T),
 ('F07 Laenge ohne Last', HZ, 'out.len = hazeLen(throttle, boost, load);', 'out.len = hazeLen(throttle, boost, 1);', T),
 ('F08 Laenge: Schub und Boost vertauscht', HZ, 'out.len = hazeLen(throttle, boost, load);', 'out.len = hazeLen(boost, throttle, load);', T),
 ('F09 Radius aus dem Schub', HZ, 'out.radius = hazeRadius(boost);', 'out.radius = hazeRadius(throttle);', T),
 ('F10 Gewicht: Hitze und Fahrt vertauscht', HZ, 'hazeGain(throttle, boost, heat, speed, scale)', 'hazeGain(throttle, boost, speed, heat, scale)', T),
 ('F11 Gewicht: Schub und Boost vertauscht', HZ, 'hazeGain(throttle, boost, heat, speed, scale)', 'hazeGain(boost, throttle, heat, speed, scale)', T),
 ('F12 Gewicht ohne Last', HZ, '), load, dist >= 0', '), 1, dist >= 0', T),
 ('F13 ohne Schutz fuer schlechten Abstand', HZ, 'dist >= 0 && dist < Infinity ? hazeFade(dist, reach) : 0', 'hazeFade(dist, reach)', T),
 ('F14 Abstand 0 gilt als schlecht', HZ, 'dist >= 0 && dist < Infinity', 'dist > 0 && dist < Infinity', T),
 ('F15 Unendlich gilt als gut', HZ, 'dist >= 0 && dist < Infinity', 'dist >= 0 && dist <= Infinity', T),
 ('F16 ohne Entfernungsfaktor', HZ, 'hazeFade(dist, reach) : 0);', '1 : 0);', T),
 ('F17 Laenge nicht geschrieben', HZ, '  out.len = hazeLen(throttle, boost, load);\n', '', T),
 ('F18 Radius nicht geschrieben', HZ, '  out.radius = hazeRadius(boost);\n', '', T),
 # ---- der Meldeblock (podJets.ts)
 ('J01 Austritt bei 0 m statt 0,56', JT, 'this.hzO, this.hzA, 0.56);', 'this.hzO, this.hzA, 0);', T),
 ('J02 Austritt bei 0,5 m', JT, 'this.hzO, this.hzA, 0.56);', 'this.hzO, this.hzA, 0.5);', T),
 ('J03 Abstand zur Achse statt zur Kamera', JT, 'this.hzO.distanceTo(this.heat.camPos.value)', 'this.hzO.distanceTo(this.hzA)', T),
 ('J04 Abstand zum Strahlaustritt', JT, 'this.hzO.distanceTo(this.heat.camPos.value)', 'this.hzO.distanceTo(i.exit)', T),
 ('J05 Hitze und Fahrt vertauscht', JT, 'pod.haze.heat, pod.haze.speed,', 'pod.haze.speed, pod.haze.heat,', T),
 ('J06 Schub und Boost vertauscht', JT, 'hazeFeed(throttle, boost,', 'hazeFeed(boost, throttle,', T),
 ('J07 Schub 0', JT, 'hazeFeed(throttle, boost,', 'hazeFeed(0, boost,', T),
 ('J08 Last aus dem Schub der Bank', JT, 'pod.drive.bank(j.side).load, dist', 'pod.drive.bank(j.side).pinch, dist', T),
 ('J09 falsche Bank', JT, 'pod.drive.bank(j.side).load', 'pod.drive.bank(-j.side).load', T),
 ('J10 Spieler und Gegner vertauscht', JT, 'dist, pod.haze.hero, this.feed', 'dist, !pod.haze.hero, this.feed', T),
 ('J11 immer Spieler', JT, 'dist, pod.haze.hero, this.feed', 'dist, true, this.feed', T),
 ('J12 Gewicht 0 meldet auch', JT, 'if (f.w > 0) this.heat.put(', 'if (f.w >= 0) this.heat.put(', T),
 ('J13 ohne Gewichtspruefung', JT, 'if (f.w > 0) this.heat.put(', 'this.heat.put(', T),
 ('J14 Laenge und Radius vertauscht', JT, 'f.len, f.radius, f.w);', 'f.radius, f.len, f.w);', T),
 ('J15 Gewicht 1 gemeldet', JT, 'f.len, f.radius, f.w);', 'f.len, f.radius, 1);', T),
 ('J16 Achse = Austritt', JT, 'this.hzO, this.hzA, f.len', 'this.hzO, this.hzO, f.len', T),
 ('J17 Austritt des Strahls statt des Flimmerpunkts', JT, 'this.heat.put(clock, dist, this.hzO,', 'this.heat.put(clock, dist, i.exit,', T),
 ('J18 falscher Zeitstempel', JT, 'this.heat.put(clock, dist,', 'this.heat.put(clock + 1, dist,', T),
 ('J19 das Spielfeld statt des eigenen', JT, 'this.heat.put(', 'HEAT.put(', T),
 ('J20 ausgeschaltet meldet trotzdem', JT, '    if (!this.enabled) return;\n    if (!shown)', '    if (!shown)', T),
 ('J21 versteckter Pod meldet trotzdem', JT, '    if (!shown) {', '    if (false) {', T),
 ('J22 Mittel- und Fernstufe melden trotzdem', JT, 'if (!near || pod.engineOut[j.engine])', 'if (pod.engineOut[j.engine])', T),
 ('J23 ausgefallenes Triebwerk meldet trotzdem', JT, 'if (!near || pod.engineOut[j.engine])', 'if (!near)', T),
 # ---- podModel.ts
 ('P01 Spieler ohne hero', PM, 'const haze = { hero: true, heat: 0, speed: 0 };', 'const haze = { hero: false, heat: 0, speed: 0 };', T),
 ('P02 Gegner mit hero', PM, 'const haze = { hero: false, heat: 0, speed: 0 };', 'const haze = { hero: true, heat: 0, speed: 0 };', T),
 ('P03 Gegner schreibt keine Hitze', PM, 'heat = 0, driver?: Driver) => {\n      haze.heat = heat;', 'heat = 0, driver?: Driver) => {\n      haze.heat = 0;', T),
 ('P04 Spieler schreibt keine Hitze', PM, 'heat: number, driver?: Driver) => {\n    haze.heat = heat;', 'heat: number, driver?: Driver) => {\n    haze.heat = 0;', T),
 ('P05 Gegner: Fahrt mit Hoehe', PM, RIV, RIV.replace('driver.vel.x, driver.vel.z', 'driver.vel.x, driver.vel.y, driver.vel.z'), T),
 ('P06 Spieler: Fahrt mit Hoehe', PM, HER, HER.replace('driver.vel.x, driver.vel.z', 'driver.vel.x, driver.vel.y, driver.vel.z'), T),
 ('P07 Gegner gibt haze nicht zurueck', PM, 'jetDamage, haze, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, flames: [],', 'jetDamage, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, flames: [],', T),
 ('P08 Spieler gibt haze nicht zurueck', PM, 'jetDamage, haze, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, flames, exhaustJet', 'jetDamage, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, flames, exhaustJet', T),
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
