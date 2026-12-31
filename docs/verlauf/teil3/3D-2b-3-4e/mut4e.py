#!/usr/bin/env python3
# Mutationen fuer 3D-2b-3-4e (Schritte ausserhalb von skipK Plume-Radien ueberspringen). Laeuft auf dem CPU-Rechner:
# je Mutation eine Kopie des Baums (node_modules per Symlink), die Tests der Gruppe "3D-2b" muessen fehlschlagen.
# Aufruf: python3 /root/mut4e.py [Name ...]   (ohne Namen: alle). Der Arbeitsbaum /root/podracer muss die geaenderten Dateien tragen.
import subprocess, sys, os, shutil
from concurrent.futures import ThreadPoolExecutor

SRC = '/root/podracer'
J, E = 'src/game/podJet.ts', 'src/game/render/exhaust.ts'
M = [
    # ---- Beiwert und CPU-Zwillinge (podJet.ts) ----
    ('skipK-low', J, 'skipK: 2.4,', 'skipK: 1.6,'),
    ('skipK-high', J, 'skipK: 2.4,', 'skipK: 3.0,'),
    ('noise-widens-sign', J, 'q = k / (1 + 0.22 * tb * n);', 'q = k / (1 - 0.22 * tb * n);'),
    ('noise-factor-sign', J, '(1 + 0.9 * tb * n),', '(1 - 0.9 * tb * n),'),
    ('no-fade', J, 'Math.pow(1 - s, JET_SHAPE.mantleFade) * (1 + 0.9 * tb * n)', '(1 + 0.9 * tb * n)'),
    ('core-q-linear', J, 'Math.exp(-JET_SHAPE.coreQ * k * k)', 'Math.exp(-JET_SHAPE.coreQ * k)'),
    ('cells-amp-ignored', J, 'Math.exp(-JET_SHAPE.cellQ * k * k) * sp.cellAmp,', 'Math.exp(-JET_SHAPE.cellQ * k * k),'),
    ('turb-exponent', J, 'sp.turb * Math.pow(s, 0.7), k = JET_SHAPE.skipK', 'sp.turb * Math.pow(s, 0.5), k = JET_SHAPE.skipK'),
    ('noise-forced-0', J, 'n = clamp(Math.abs(fin(noise)), 0, 1);', 'n = clamp(Math.abs(fin(noise)), 0, 0);'),
    ('skipped-gt', J, 'r >= JET_SHAPE.skipK * rz;', 'r > JET_SHAPE.skipK * rz;'),
    ('skipped-garbage', J, 'return Number.isFinite(r) && Number.isFinite(rz) && r >= JET_SHAPE.skipK * rz;', 'return r >= JET_SHAPE.skipK * rz;'),
    ('skipped-r0', J, 'r >= JET_SHAPE.skipK * rz;', 'r >= JET_SHAPE.skipK * sp.r0;'),
    ('skipped-axis', J, 'r >= JET_SHAPE.skipK * rz;', 'r >= 0 * rz;'),
    # ---- Shader (render/exhaust.ts) ----
    ('sh-literal', E, 'rz.mul(S.skipK)', 'rz.mul(2.4)'),
    ('sh-no-skip', E, 'rz.mul(S.skipK)', 'rz.mul(100)'),
    ('sh-inverted', E, 'If(r.lessThan(rz.mul(S.skipK))', 'If(r.greaterThan(rz.mul(S.skipK))'),
    ('sh-r0', E, 'rz.mul(S.skipK)', 'u.r0.mul(S.skipK)'),
    ('sh-through-outside', E, '          through.mulAssign(exp(mantle.mul(1.4).add(core).mul(dt).mul(-0.9)));\n        });', '        });\n          through.mulAssign(exp(mantle.mul(1.4).add(core).mul(dt).mul(-0.9)));'),
    ('sh-second-compare', E, 'const s = min(zv.div(u.length), 1), rz = radius(zv);', 'const s = min(zv.div(u.length), 1), rz = radius(zv); const skipTwice = r.lessThan(rz.mul(S.skipK));'),
    ('sh-no-break', E, '        If(float(i).greaterThanEqual(nSteps), () => { Break(); });\n', ''),
]
only = sys.argv[1:]


def run(m):
    name, f, old, new = m
    d = f'/root/mut_{name}'
    shutil.rmtree(d, ignore_errors=True)
    subprocess.run(['rsync', '-a', '--exclude', 'node_modules', '--exclude', '.git', '--exclude', 'tools/ci/out', '--exclude', 'tools/harness/out', '--exclude', 'dist', SRC + '/', d + '/'], check=True)
    os.symlink(SRC + '/node_modules', d + '/node_modules')
    p = os.path.join(d, f)
    s = open(p, encoding='utf-8').read()
    if s.count(old) != 1:
        shutil.rmtree(d, ignore_errors=True)
        return (name, 'NICHT ANGEWENDET (Treffer %d)' % s.count(old))
    open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
    r = subprocess.run('ONLY="3D-2b" npm run check:unit 2>&1 | tail -30', shell=True, cwd=d, capture_output=True, text=True)
    out = r.stdout
    killed = ('FAIL' in out) or ('error' in out.lower() and 'passed' not in out)
    first = [l.strip() for l in out.splitlines() if 'FAIL' in l][:1]
    shutil.rmtree(d, ignore_errors=True)
    return (name, ('ERSCHLAGEN ' + (first[0][:110] if first else '')) if killed else 'UEBERLEBT !!!')


sel = [m for m in M if not only or m[0] in only]
with ThreadPoolExecutor(4) as ex:
    res = list(ex.map(run, sel))
bad = 0
for n, r in res:
    print(f'{n:20s} {r}')
    bad += (not r.startswith('ERSCHLAGEN'))
print('MUTATIONEN:', len(res), 'ERSCHLAGEN:', len(res) - bad, 'UEBERLEBT/FEHLER:', bad)
