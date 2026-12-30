# Gebackene Stuecke von der Werkbank in die Bausaetze uebernehmen (Sitzung 51, 29.12.2026).
#
#   blender -b -P tools/blender/packen.py -- <werkbank> <kits> --fels firn,klemm --teile firnlicht,klemmlicht
#
# Fels liegt auf der Werkbank als <werkbank>/fels.json.d/<name>.bin und wird beim Einpacken verkleinert (`squeeze`), Einbauten liegen als
# <werkbank>/<name>.json. Die Bausaetze werden erst neben die alte Datei geschrieben und dann umbenannt: Ein Abbruch kann nichts zerstoeren.
# Die Tabelle der Werkstoffe muss dieselbe sein, sonst haette ein Stueck fremde Farben: dann bricht das Werkzeug ab.
import base64
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fels import squeeze  # noqa: E402


def write(path, data):
    with open(path + '.neu', 'w') as f: json.dump(data, f, separators=(',', ':'))
    os.replace(path + '.neu', path); print(f'{os.path.basename(path)}: {len(data["parts"])} Stuecke, {os.path.getsize(path) // 1024} kB')


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; bench, kits = a[0], a[1]; pick = lambda k: [n for n in a[a.index(k) + 1].split(',') if n] if k in a else []
    if pick('--fels'):
        path = os.path.join(kits, 'fels.json'); kit = json.load(open(path)); store = os.path.join(bench, 'fels.json.d')
        for want in pick('--fels'):
            found = sorted(f for f in os.listdir(store) if f.endswith('.bin') and (f[:-4] == want or f.startswith(want + '.')))
            if not found: sys.exit(f'{want}: nicht gebacken')
            for f in found: z = base64.b64encode(squeeze(open(os.path.join(store, f), 'rb').read())).decode(); print(f'{f[:-4]:12} {"ersetzt" if f[:-4] in kit["parts"] else "neu":8} {len(z) // 1024} kB'); kit['parts'][f[:-4]] = z
        write(path, kit)
    if pick('--teile'):
        path = os.path.join(kits, 'tatooine.json'); kit = json.load(open(path))
        for want in pick('--teile'):
            one = json.load(open(os.path.join(bench, want + '.json')))
            if one['mats'][:len(kit['mats'])] != kit['mats'][:len(one['mats'])]: sys.exit(f'{want}: andere Werkstofftabelle als der Bausatz')
            if len(one['mats']) > len(kit['mats']): kit['mats'] = one['mats']
            for n in [k for k in one['parts'] if k == want or k.startswith(want + '.')]: print(f'{n:12} {"ersetzt" if n in kit["parts"] else "neu":8} {len(one["parts"][n]) // 1024} kB'); kit['parts'][n] = one['parts'][n]
        write(path, kit)
