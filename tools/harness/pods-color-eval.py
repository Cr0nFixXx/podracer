import os, sys
import numpy as np
from PIL import Image
# 3B-6b / 3B-6d: Farbe der Gegner nah / mittel / fern in der gemeinsamen Maske der Silhouette.
# usage: python3 tools/harness/pods-color-eval.py <Tag> <webgpu|webgl> <idx...>      (Bilder aus pods-color-probe.mjs, Ordner $OUT, Standard /root/out)
# Exit 0 = BESTANDEN, 1 = VERFEHLT (Schwelle unten), 2 = keine Bilder.
# Schwelle (3B-6d, aus der Messung festgeschrieben): Mittelstufe und Fernstufe gegen die Nahstufe,
#   Mittel |dLum| hoechstens 10 %, groesste Helligkeitsabweichung hoechstens 30 %, groesster Kanalabstand hoechstens 40 von 255.
# Gemessen auf dem GPU-Rechner (Radeon Pro VII, 15 Racer WebGPU): mittel 7,9 % / 22,6 % / 31,9, fern 8,4 % / 25,7 % / 27,3 (3B-6b vorher: 47,9 % und 51,6 % heller).
LIMITS = {'mean': 10.0, 'max': 30.0, 'channel': 40.0}
OUT = os.environ.get('OUT', '/root/out')
tag, mode, idxs = sys.argv[1], sys.argv[2], sys.argv[3:]
if not idxs: print('keine Racer angegeben'); sys.exit(2)
def load(kind, lod, i): return np.asarray(Image.open(f'{OUT}/col_{tag}_{mode}_{kind}_{lod}_{i}.png').convert('RGB')).astype(np.float64)
def mask(i, lod):
    s = load('sil', lod, i); d = np.abs(s[..., 0] - 255) + np.abs(s[..., 1] - 0) + np.abs(s[..., 2] - 255)
    m = d > 120; m[:80, :] = False  # (die Schaltflaechen oben links gehoeren nicht zum Bild; die Silhouette hat dort ohnehin nichts)
    return m
def lum(c): return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]
rows = []
print(f"{'idx':>3} {'Stufe':5} {'Pixel':>7} | eigene Maske R G B | gemeinsame Maske  R G B   dLum%  | dR dG dB (gegen nah)")
for i in idxs:
    ms = {l: mask(i, l) for l in ('near', 'mid', 'far')}; cs = {l: load('col', l, i) for l in ms}
    both = ms['near'] & ms['mid'] & ms['far']
    base = cs['near'][both].mean(0)
    for l in ('near', 'mid', 'far'):
        own = cs[l][ms[l]].mean(0) if ms[l].any() else np.zeros(3)
        com = cs[l][both].mean(0) if both.any() else np.zeros(3)
        dl = 100 * (lum(com) - lum(base)) / max(lum(base), 1e-6)
        d = com - base
        print(f"{i:>3} {l:5} {int(ms[l].sum()):>7} | {own[0]:5.1f} {own[1]:5.1f} {own[2]:5.1f} | {com[0]:5.1f} {com[1]:5.1f} {com[2]:5.1f} {dl:+6.1f} | {d[0]:+5.1f} {d[1]:+5.1f} {d[2]:+5.1f}")
        if l != 'near': rows.append((i, l, int(both.sum()), dl, np.abs(d).max(), d))
print('--- gemeinsame Maske, gegen die Nahstufe: groesster Abstand je Kanal (0..255) und Helligkeit')
passed = True
for l in ('mid', 'far'):
    r = [x for x in rows if x[1] == l]
    mx = max(r, key=lambda x: x[4]); ml = max(r, key=lambda x: abs(x[3])); mean = float(np.mean([abs(x[3]) for x in r]))
    print(f"{l:4}: Racer {len(r)}, groesster Kanalabstand {mx[4]:.1f} (idx {mx[0]}), groesste Helligkeitsabweichung {ml[3]:+.1f} % (idx {ml[0]}), Mittel |dLum| {mean:.1f} %, kleinste gemeinsame Maske {min(x[2] for x in r)} Pixel")
    if mean > LIMITS['mean'] or abs(ml[3]) > LIMITS['max'] or mx[4] > LIMITS['channel']: passed = False
print(f"Schwelle: Mittel |dLum| <= {LIMITS['mean']:.0f} %, groesste Abweichung <= {LIMITS['max']:.0f} %, groesster Kanalabstand <= {LIMITS['channel']:.0f} -> {'BESTANDEN' if passed else 'VERFEHLT'}")
sys.exit(0 if passed else 1)
