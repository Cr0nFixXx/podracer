#!/usr/bin/env python3
# Mutationen fuer 3D-2b-3-3c-1 (podJets je Stufe einschalten). Laeuft auf dem CPU-Rechner:
# je Mutation eine Kopie des Baums (node_modules per Symlink), der passende Test muss fehlschlagen.
# Aufruf: python3 /root/mut3c1.py [Name ...]   (ohne Namen: alle; mit FLT=... nur ein Test). Der Arbeitsbaum /root/podracer muss die geaenderten Dateien tragen.
import subprocess, sys, os, shutil
from concurrent.futures import ThreadPoolExecutor

SRC = '/root/podracer'
S, L = 'src/game/settings.ts', 'src/game/podMaterialList.ts'
SW, LS = '3D-2b-3', '3B-6a podMaterialList'  # Filter der Tests (Teilzeichenkette des Testnamens)
SAN = "(PRESETS as Record<string, { podJets?: number } | undefined>)[String(o.preset)]?.podJets ?? d.podJets ?? 0"
M = [
    # ---- eine Zahl je Stufe ----
    ('low-1', S, 'low: { podGeoExtra: 0, podJets: 0,', 'low: { podGeoExtra: 0, podJets: 1,', SW),
    ('medium-2', S, 'medium: { podGeoExtra: 0, podJets: 1,', 'medium: { podGeoExtra: 0, podJets: 2,', SW),
    ('medium-0', S, 'medium: { podGeoExtra: 0, podJets: 1,', 'medium: { podGeoExtra: 0, podJets: 0,', SW),
    ('high-1', S, 'high: { podGeoExtra: 0, podJets: 2,', 'high: { podGeoExtra: 0, podJets: 1,', SW),
    ('ultra-1', S, 'ultra: { podGeoExtra: 1, podJets: 2,', 'ultra: { podGeoExtra: 1, podJets: 1,', SW),
    ('extreme-0', S, 'extreme: { podGeoExtra: 1, podJets: 2,', 'extreme: { podGeoExtra: 1, podJets: 0,', SW),
    ('extreme-missing', S, 'extreme: { podGeoExtra: 1, podJets: 2,', 'extreme: { podGeoExtra: 1,', SW),
    # ---- Bereinigung ----
    ('san-ignore-level', S, SAN, 'd.podJets ?? 0', SW),
    ('san-no-default', S, SAN, "(PRESETS as Record<string, { podJets?: number } | undefined>)[String(o.preset)]?.podJets ?? 0", SW),
    ('san-fallback-0', S, SAN, '0', SW),
    ('san-range-1', S, 'clampInt(o.podJets, 0, 2,', 'clampInt(o.podJets, 0, 1,', SW),
    ('san-range-lo', S, 'clampInt(o.podJets, 0, 2,', 'clampInt(o.podJets, 1, 2,', SW),
    ('san-conditional', S, '    podJets: clampInt(o.podJets, 0, 2, ' + SAN + '),', '    ...(o.podJets === undefined ? {} : { podJets: clampInt(o.podJets, 0, 2, 0) }),', SW),
    ('gfxrev-7', S, 'export const GFX_REV = 6;', 'export const GFX_REV = 7;', SW),
    # ---- Materialliste (16-Texturen-Pruefung) ----
    ('list-depth-false', L, "['Strahl Tiefe', true]", "['Strahl Tiefe', false]", LS),
    ('list-opts-dropped', L, 'makeJetVolume(undefined, { depth })', 'makeJetVolume(undefined, {})', LS),
    ('list-one-only', L, "[['Strahl', false], ['Strahl Tiefe', true]] as const", "[['Strahl', false]] as const", LS),
    ('list-name-twice', L, "['Strahl Tiefe', true]", "['Strahl', true]", LS),
]
only = sys.argv[1:]


def run(m):
    name, f, old, new, flt = m
    flt = os.environ.get('FLT', flt)  # z. B. FLT='podJets over the levels': nur der Verhaltenstest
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
    r = subprocess.run('ONLY="%s" npm run check:unit 2>&1 | tail -30' % flt, shell=True, cwd=d, capture_output=True, text=True)
    out = r.stdout
    killed = ('FAIL' in out) or ('error' in out.lower() and 'passed' not in out)
    first = [l.strip() for l in out.splitlines() if 'FAIL' in l][:1]
    shutil.rmtree(d, ignore_errors=True)
    return (name, ('ERSCHLAGEN ' + (first[0][:110] if first else '')) if killed else 'UEBERLEBT !!!')


sel = [m for m in M if not only or m[0] in only]
with ThreadPoolExecutor(3) as ex:
    res = list(ex.map(run, sel))
bad = 0
for name, st in res:
    print('%-20s %s' % (name, st))
    if not st.startswith('ERSCHLAGEN'):
        bad += 1
print('\n%d von %d Mutationen erschlagen' % (len(res) - bad, len(res)))
sys.exit(1 if bad else 0)
