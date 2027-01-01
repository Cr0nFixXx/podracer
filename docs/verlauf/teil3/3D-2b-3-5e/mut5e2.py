#!/usr/bin/env python3
# 3D-2b-3-5e-2: Mutationen an jetHull und am Lanzen-Term im Shader. Jede muss von `ONLY='pods: 3D-2b-3-5e' npm run check:unit` erkannt werden (Exit != 0).
import subprocess, sys
J, X = 'src/game/podJet.ts', 'src/game/render/exhaust.ts'
M = [
 ('M1 jetHull ignoriert die Lanze', J, "const z1 = Math.max(sp.length, sp.lanceLen > 0 ? sp.lanceLen : 0);", "const z1 = sp.length;"),
 ('M2 jetHull nimmt die kuerzere', J, "const z1 = Math.max(sp.length, sp.lanceLen > 0 ? sp.lanceLen : 0);", "const z1 = Math.min(sp.length, sp.lanceLen > 0 ? sp.lanceLen : 0);"),
 ('M3 visible ignoriert die Lanze', J, "visible: z1 - z0 > 0.05", "visible: sp.length - z0 > 0.05"),
 ('M4 NaN-Lanze nicht abgefangen', J, "sp.lanceLen > 0 ? sp.lanceLen : 0", "sp.lanceLen"),
 ('M5 Tor ohne lanceGain', X, "If(u.lanceGain.greaterThan(0).and(u.lanceLen.greaterThan(0)), () => {", "If(u.lanceLen.greaterThan(0), () => {"),
 ('M6 emit als Zahl kopiert', X, ".mul(L.emit)).mul(through)", ".mul(6.5)).mul(through)"),
 ('M7 q als Zahl kopiert', X, "mul(-L.q))", "mul(-12))"),
 ('M8 inFrom durch inTo ersetzt', X, "u.coreLen.mul(L.inFrom)", "u.coreLen.mul(L.inTo)"),
 ('M9 Ausblenden nach der Fahne statt der Lanze', X, "smoothstep(u.lanceLen.mul(L.outFrom), u.lanceLen, zv)", "smoothstep(u.length.mul(L.outFrom), u.length, zv)"),
 ('M10 ohne Transmission', X, ".mul(L.emit)).mul(through).mul(dt)", ".mul(L.emit)).mul(dt)"),
 ('M11 falsche Farbe', X, "acc.addAssign(coreCol.mul(lance", "acc.addAssign(mantleCol.mul(lance"),
 ('M12 Querprofil gegen rMax statt r0', X, "ql = r.div(u.r0)", "ql = r.div(u.rMax)"),
]
surv = 0
for name, f, old, new in M:
    s = open(f, encoding='utf-8').read()
    if s.count(old) != 1: print('FEHLER Anker', name, s.count(old)); sys.exit(2)
    open(f, 'w', encoding='utf-8').write(s.replace(old, new))
    try:
        r = subprocess.run("ONLY='pods: 3D-2b-3-5e' npm run check:unit", shell=True, capture_output=True, text=True, timeout=300)
    finally:
        open(f, 'w', encoding='utf-8').write(s)
    caught = r.returncode != 0
    surv += (not caught)
    print(('erkannt   ' if caught else 'UEBERLEBT ') + name, flush=True)
print(f'{len(M) - surv} von {len(M)} erkannt')
sys.exit(1 if surv else 0)
