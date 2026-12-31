#!/usr/bin/env python3
# Mutationen fuer 3D-2b-3-4d (Schrittzahl nach Laenge des Strahlstuecks). Laeuft auf dem CPU-Rechner:
# je Mutation eine Kopie des Baums (node_modules per Symlink), die Tests der Gruppe "3D-2b" muessen fehlschlagen.
# Aufruf: python3 /root/mut4d.py [Name ...]   (ohne Namen: alle)
import subprocess, sys, os, shutil
from concurrent.futures import ThreadPoolExecutor

SRC = '/root/podracer'
J, E = 'src/game/podJet.ts', 'src/game/render/exhaust.ts'
M = [
    # ---- CPU-Zwilling jetSteps und Beiwerte (podJet.ts) ----
    ('radStep-coarse', J, 'radStep: 0.36,', 'radStep: 0.60,'),
    ('axStep-coarse', J, 'axStep: 0.17,', 'axStep: 0.40,'),
    ('stepsMin-1', J, 'stepsMin: 4,', 'stepsMin: 1,'),
    ('stepsMin-12', J, 'stepsMin: 4,', 'stepsMin: 12,'),
    ('need-min', J, 'const need = Math.max(', 'const need = Math.min('),
    ('no-cap', J, 'return Math.min(full, Math.max(Math.min(JET_SHAPE.stepsMin, full), Math.ceil(Math.max(0, len) * need)));', 'return Math.max(Math.min(JET_SHAPE.stepsMin, full), Math.ceil(Math.max(0, len) * need));'),
    ('no-floor', J, 'return Math.min(full, Math.max(Math.min(JET_SHAPE.stepsMin, full), Math.ceil(Math.max(0, len) * need)));', 'return Math.min(full, Math.ceil(Math.max(0, len) * need));'),
    ('garbage-short', J, 'hRad <= 0 || hAx <= 0) return full;', 'hRad <= 0 || hAx <= 0) return 1;'),
    ('sin-signed', J, 'Math.abs(sinT) / hRad', 'sinT / hRad'),
    ('cos-signed', J, 'Math.abs(cosT) / hAx', 'cosT / hAx'),
    ('floor-not-ceil', J, 'Math.ceil(Math.max(0, len) * need)', 'Math.floor(Math.max(0, len) * need)'),
    ('pitch-ignored', J, 'hAx = sp.pitch * JET_SHAPE.axStep', 'hAx = sp.r0 * JET_SHAPE.axStep'),
    ('len-not-checked', J, '![len, sinT, cosT, hRad, hAx].every(Number.isFinite)', '![sinT, cosT, hRad, hAx].every(Number.isFinite)'),
    ('cap-param-ignored', J, 'const full = Math.max(1, Math.floor(fin(steps)));', 'const full = 32;'),
    # ---- Shader (render/exhaust.ts) ----
    ('sh-radstep-literal', E, 'u.r0.mul(S.radStep)', 'u.r0.mul(0.36)'),
    ('sh-axstep-literal', E, 'u.pitch.mul(S.axStep)', 'u.pitch.mul(0.17)'),
    ('sh-stepsmin-literal', E, 'S.stepsMin, steps)', '4, steps)'),
    ('sh-old-dt', E, 'dt = len.div(nSteps)', 'dt = len.div(steps)'),
    ('sh-no-break', E, '        If(float(i).greaterThanEqual(nSteps), () => { Break(); });\n', ''),
    ('sh-break-gt', E, 'greaterThanEqual(nSteps)', 'greaterThan(nSteps)'),
    ('sh-no-sin', E, 'max(sqrt(a).div(', 'max(abs(zd).div('),
    ('sh-no-sqrt', E, 'max(sqrt(a).div(', 'max(a.div('),
    ('sh-name-clash', E, 'const nSteps = clamp(', 'const n = clamp('),
    ('sh-cap-24', E, 'S.stepsMin, steps)', 'S.stepsMin, 24)'),
    ('sh-floor', E, 'clamp(ceil(len.mul(need))', 'clamp(floor(len.mul(need))'),
    ('sh-len-wrong', E, 'const len = tExit.sub(tEnter)', 'const len = tExit'),
    ('sh-loop-24', E, 'Loop(steps, ({ i }', 'Loop(24, ({ i }'),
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
