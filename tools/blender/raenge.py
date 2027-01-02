# Raenge neben den Startanlagen (Schritt 2SB, Issue #71, 02.01.2027). Alles eigene Entwuerfe.
#
# Elf Strecken hatten dieselbe Tribuene aus Kaesten, nur anders gefaerbt. Jetzt hat jede ihren eigenen Rang: eigene Silhouette, eigene Spanten, eigener Werkstoff. Die Weltdateien holen sich
# ihre Teile mit `raenge.teile('<welt>')` in ihren KIT. Gemeinsam ist nur, wo die Leute sitzen, das gibt `stand` in src/game/buildings/start.ts vor:
# x laeuft laengs der Bahn, z von ihr weg, Stufe r liegt bei z = 2,2 r und y = hoch (r + 1).
import math, random
import bmesh
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work

C, S = math.cos, math.sin
lerp = lambda a, b, t: a + (b - a) * t
QUER = Euler((0, -PI / 2, 0)).to_matrix().to_4x4()  # Umriss in (z, y) quer zur Laengsachse stellen


def weich(p, n=5):
    """Umriss aus (z, y) durch alle Punkte gerundet."""
    P = [V((a, b, 0)) for a, b in p]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; o += [((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5 for t in (k / n for k in range(n))]
    return [(q.x, q.y) for q in o] + [p[-1]]


def haut(w, p, x0, x1, teile, stoffe, dick, weg=0., fuge=.08, seite=1):
    """Einzelne Platten laengs eines Umrisses p, zwischen x0 und x1."""
    R = w.r; by = {}
    for (za, ya), (zb, yb) in zip(p, p[1:]):
        l = math.hypot(zb - za, yb - ya)
        if l < .3: continue
        nz, ny = -(yb - ya) / l * seite, (zb - za) / l * seite; f = min(.2, fuge / l)
        for i in range(teile):
            if R.random() < weg: continue
            a, b = lerp(x0, x1, i / teile) + fuge, lerp(x0, x1, (i + 1) / teile) - fuge; h = dick * R.uniform(.6, 1.3); m = R.choice(stoffe); bm = by.get(m) or by.setdefault(m, bmesh.new())
            e = [(a, f), (b, f), (b, 1 - f), (a, 1 - f)]; u = [bm.verts.new((x, lerp(ya, yb, t) + ny * h, lerp(za, zb, t) + nz * h)) for x, t in e]; v = [bm.verts.new((x, lerp(ya, yb, t) - ny * .05, lerp(za, zb, t) - nz * .05)) for x, t in e]
            bm.faces.new(u); bm.faces.new(v); [bm.faces.new((u[k], v[k], v[(k + 1) % 4], u[(k + 1) % 4])) for k in range(4)]
    for m, bm in by.items(): w.add(bm, m, .035)


def spant(w, x, innen, dicke, breit, stoff, stoff2=None):
    """Rahmen, der einem Umriss folgt: aussen um `dicke(t)` versetzt."""
    n = len(innen) - 1; aus = []
    for i, (z, y) in enumerate(innen):
        a, b = innen[max(0, i - 1)], innen[min(n, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; d = dicke(i / n); aus.append((z - (b[1] - a[1]) / l * d, y + (b[0] - a[0]) / l * d))
    bm = bmesh.new(); g = [[bm.verts.new((x + s * breit / 2, y, z)) for (z, y) in q] for s in (-1, 1) for q in (innen, aus)]
    for i in range(n): [bm.faces.new(f) for f in ((g[0][i], g[0][i + 1], g[1][i + 1], g[1][i]), (g[2][i], g[3][i], g[3][i + 1], g[2][i + 1]), (g[1][i], g[1][i + 1], g[3][i + 1], g[3][i]), (g[0][i], g[2][i], g[2][i + 1], g[0][i + 1]))]
    for i in (0, n): bm.faces.new((g[0][i], g[1][i], g[3][i], g[2][i]))
    w.add(bm, stoff, .07)
    if stoff2: [w.box(breit * 1.5, dicke(t) * 1.25, .7, x, aus[int(t * n)][1], aus[int(t * n)][0], stoff2, .1) for t in (.3, .62)]


def rang(seed, reihen, lang, hoch, s, ruecken, dach, felder=6, dicke=lambda t: 1.1 - .5 * t, weg=.03, extra=None, licht=True):
    """ruecken: Umriss der Rueckseite von unten nach oben, dach: weiter ueber die Leute, beides in (z, y). s: Stoffe stufe, stufe2, sitz, haut, spant, knoten, licht, boden."""
    w = Work(seed); R = w.r; L = lang / 2; n = felder; feld = lang / n
    for r in range(reihen):
        z, y = 2.2 * r, hoch * (r + 1)
        for i in range(n * 2):
            a = -L + feld / 2 * i; w.box(feld / 2 - .1, .3, 2.16, a + feld / 4, y - .15, z, s['stufe'] if (i + r) % 4 else s['stufe2'], .07); w.box(feld / 2 - .24, hoch - .36, .16, a + feld / 4, y - .3 - (hoch - .36) / 2, z - .92, s['stufe2'], .03)
            # Sitzschalen: gekantete Bank mit Lehne
            w.loft([[V((a + .22 + (feld / 2 - .44) * t, y + b, z + c)) for b, c in ((0, .08), (.34, .02), (.4, .08), (.4, .5), (.86, .74), (.86, .82), (.3, .62), (0, .56))] for t in (0, 1)], s['sitz'], 0, .03)
        if licht and r % 2 == 0: w.box(lang - 1.2, .07, .09, 0, y - .1, z - 1.1, s['licht'], .01)
    D = 2.2 * reihen; top = hoch * reihen
    # Unterbau: Bruestung vorn, Wangen, Kasten bis unter den Boden
    w.loft([[V((x, b, c)) for b, c in ((-6, -1.5), (.3, -1.9), (hoch * .95, -2.15), (hoch + .75, -1.75), (hoch + .75, -1.5), (hoch * .9, -1.25), (-6, -1.1))] for x in (-L - .3, L + .3)], s['boden'], 0, .08); haut(w, [(-1.95, .1), (-2.2, hoch * .95), (-1.8, hoch + .72)], -L, L, n * 2, s['haut'], .14, 0, .07, 1)
    for sd in (-1, 1):
        x = sd * (L + .35); pr = [(-1.9, -6), (-2.0, .6), (-1.6, hoch + .9)] + [(2.2 * r + 1.0, hoch * (r + 1) + 1.05) for r in range(reihen)] + [(D - .4, top + 1.2), (D + .2, -6)]; w.slab(pr, .7, s['boden'], .09, Matrix.Translation((x, 0, 0)) @ QUER)
        haut_s = [(2.2 * r + .1, .4) for r in range(reihen)]
        for r, (z0, _) in enumerate(haut_s): h = hoch * (r + 1) + .55; w.box(.2, h * .47, 1.96, x + sd * .42, h * .27, z0, R.choice(s['haut']), .05); w.box(.2, h * .4, 1.96, x + sd * .42, h * .74, z0, R.choice(s['haut']), .05)
    # Rueckwand und Dach
    b, d = weich(ruecken), weich(dach); ganz = b + d[1:]; w.loft([[V((x, y, z)) for z, y in ganz] + [V((x, y - .16 if i < len(d) else y, z - (.3 if i >= len(d) else 0))) for i, (z, y) in enumerate(reversed(ganz))] for x in (-L, L)], s['boden'], 0, 0); haut(w, ganz, -L, L, n * 2, s['haut'], .2, weg, .09, -1); haut(w, d, -L + .4, L - .4, n, [s['stufe2']], .07, 0, .2, 1)
    for i in range(n + 1): x = -L + feld * i; spant(w, x, [(z, y) for z, y in reversed(ganz)][::-1], lambda t: -dicke(t), .85, s['spant'], s['knoten'])
    for i in range(n): x = -L + feld * (i + .5); q = d[len(d) * 2 // 3]; w.box(feld * .5, .14, .5, x, q[1] - .34, q[0], s['licht'], .03)
    if extra: extra(w, L, D, top, s, ganz)
    return w


# ---------------------------------------------------------------- was jeden Rang eigen macht
def _rohre(w, L, D, top, s, g):
    for k, r in ((0, .5), (1, .36), (2, .28)): w.tube([(x, 2.2 + k * 1.5 + .25 * S(x * .2 + k), D + 1.5 + .35 * k) for x in (-L + i * L / 12 for i in range(25))], r, (s['spant'], s['knoten'], s['boden'])[k], 12)
    for x in (-L * .6, 0, L * .6): w.tube([(x, 2.4, D + 1.6), (x + .6, 5, D + 2.0), (x + .4, top + 1, D + 1.8)], .42, s['knoten'], 12); w.junk(x - 2.2, x + 2.2, -1.0, 1.0, 0, 0)


def _dornen(w, L, D, top, s, g):
    z, y = g[-1]
    for i in range(9): x = -L + i * L / 4; h = 3.2 + 2.2 * abs(S(i * 1.7)); w.tube([(x, y - .4, z + .6), (x, y + h * .5, z - .3), (x, y + h, z - 1.6)], [.34, .24, .05], s['knoten'], 9)


def _flossen(w, L, D, top, s, g):
    k = len(g) * 2 // 3; z, y = g[k]
    for i in range(7): x = -L + (i + .5) * 2 * L / 7; h = 3.0 + 2.4 * S((i + .5) / 7 * PI); w.slab([(z - 4.4, y - 1.0), (z + 2.4, y - .6), (z + 3.4, y + h), (z + 1.6, y + h * .92), (z - 2.2, y + h * .3)], .36, s['spant'], .06, Matrix.Translation((x, 0, 0)) @ QUER); w.box(.5, .12, 3.0, x, y + .34, z - .6, s['licht'], .02)


def _kapseln(w, L, D, top, s, g):
    for i, x in enumerate((-L * .66, 0, L * .66)):
        w.at(x, top + 4.4 + .5 * (i % 2), D + .8); w.lathe([(0, -2.1), (1.5, -1.8), (2.3, -.6), (2.3, .8), (1.5, 2.0), (0, 2.3)], s['haut'][0], 8, bevel=.06); w.lathe([(2.34, -.1), (2.44, 0), (2.44, .34), (2.34, .44)], s['licht'], 8); w.lathe([(2.2, -.9), (2.6, -.8), (2.6, -.5), (2.2, -.4)], s['knoten'], 8); w.pop(); w.tube([(x, top + 2.6, D + .8), (x, top - 2, D + 1.4)], [.6, .9], s['spant'], 10)


def _rippen(w, L, D, top, s, g):
    for i in range(25): x = -L + i * L / 12; w.tube([(x, y + .24, z + .1) for z, y in g[len(g) // 3::2]], .13, s['knoten'] if i % 3 else s['spant'], 6)
    for sd in (-1, 1): w.tube([(sd * (L + .8), -4, D - 1), (sd * (L + 2.6), 4, D * .7), (sd * (L + 1.9), top + 2, D * .5), (sd * (L + .6), g[-1][1], g[-1][0] + 1)], [1.0, .9, .7, .3], s['spant'], 12)


def _scheiben(w, L, D, top, s, g):
    z, y = g[-1]
    for i in range(6): x = -L + (i + .5) * L / 3; w.at(x, y + .6, z + 2.2, .5 + .1 * S(i * 2.1), 0, .12 * C(i * 1.9)); w.lathe([(0, .2), (1.6, .14), (2.3, 0), (1.7, -.12), (0, -.16)], s['haut'][i % len(s['haut'])], 6, bevel=.03); w.lathe([(1.2, .22), (1.3, .24), (1.3, .17), (1.2, .16)], s['licht'], 6); w.pop(); w.tube([(x, y - .5, z + 2.6), (x, y + .5, z + 2.3)], .2, s['knoten'], 8)


def _st(stufe, stufe2, sitz, haut, spant, knoten, licht, boden): return dict(stufe=stufe, stufe2=stufe2, sitz=sitz, haut=haut, spant=spant, knoten=knoten, licht=licht, boden=boden)


def _bau(name, *a, **k):
    f = lambda: rang(*a, **k); f.__name__ = name; return f


def teile(welt):
    """Die Raenge einer Welt, als Funktionen fuer ihren KIT."""
    return {
        # geduckte Panzerschale mit hohen Flossen
        'aquilaris': (_bau('rang_aquilaris', 8101, 7, 66, 1.2, _st('panzer2', 'tiefstahl', 'panzer3', ('panzer', 'panzer', 'panzer2', 'panzer3'), 'panzer2', 'bronze', 'tiefenlicht', 'tiefstahl'), [(17.6, -6), (18.4, 4), (17.2, 10.4), (14.0, 14.4)], [(14.0, 14.4), (8.0, 16.4), (1.6, 15.0)], 6, lambda t: 1.3 - .7 * t, .02, _flossen),
                      # halber Ring, oben abgerissen
                      _bau('rang_reef', 8103, 7, 66, 1.2, _st('ringhaut2', 'kachel', 'ringhaut', ('ringhaut2', 'ringhaut2', 'ringhaut2', 'kachel'), 'ringhaut2', 'korrosion', 'notlicht', 'tiefstahl'), [(16.4, -6), (19.4, 3), (19.6, 10), (16.2, 16)], [(16.2, 16), (10.4, 19.2), (4.6, 19.6)], 7, lambda t: 1.1 - .3 * t, .13, _rohre)),
        # Schieferkeil, ueber den Leuten nach vorn gezogen; Heulerschlucht: niedriger, mit Hoernern an der Kante
        'ando': (_bau('rang_frost', 8105, 7, 66, 1.3, _st('schiefer2', 'schiefer', 'horn2', ('schiefer', 'schiefer', 'schiefer', 'schiefer', 'schiefer2', 'schiefer2'), 'horn2', 'horn', 'warm', 'schiefer'), [(16.6, -6), (17.6, 6), (16.0, 12.6)], [(16.0, 12.6), (9.0, 17.0), (-.6, 15.2)], 6, lambda t: 1.5 - .8 * t, .02, _rippen),
                 _bau('rang_howler', 8107, 5, 50, 1.2, _st('schiefer', 'schiefer2', 'segel', ('schiefer2', 'schiefer2', 'schiefer2', 'schiefer'), 'horn', 'horn2', 'warm', 'schiefer2'), [(12.0, -6), (14.6, 3), (13.4, 9.0), (10.4, 12.4)], [(10.4, 12.4), (5.6, 13.2), (1.4, 11.2)], 5, lambda t: 1.0 - .4 * t, .03, _dornen)),
        # Spiegelklingen, kantig, mit Scheiben, die das Licht werfen
        'ilum': (_bau('rang_prism', 8109, 5, 52, 1.2, _st('halle', 'halle2', 'spiegel', ('klinge', 'klinge', 'klinge', 'klinge2'), 'fassung', 'rauchquarz', 'lampe', 'halle2'), [(11.8, -6), (12.4, 7), (15.4, 13.4)], [(15.4, 13.4), (9.0, 11.8), (2.0, 13.6)], 6, lambda t: .7 + .3 * t, .02, _scheiben),),
        # Huelle aus Harz ueber Kernholz, haengende Kapseln
        'canopy': (_bau('rang_canopy', 8111, 5, 50, 1.2, _st('kern', 'rinde2', 'splint', ('huelle', 'huelle', 'huelle2'), 'kern', 'splint', 'harz', 'rinde2'), [(11.4, -6), (14.4, 2), (15.6, 8), (13.0, 13.4)], [(13.0, 13.4), (7.4, 16.2), (1.0, 14.4), (-1.4, 11.6)], 5, lambda t: 1.0 - .3 * t, .0, _kapseln),),
        # Gusseiserne Glocke mit Druckrohren
        'malastare': (_bau('rang_methane', 8113, 5, 50, 1.2, _st('gusseisen', 'bitumen', 'blei', ('mennige2', 'mennige2', 'mennige2', 'mennige', 'gusseisen'), 'gusseisen', 'reifen', 'gaslicht', 'bitumen'), [(12.4, -6), (13.6, 5), (14.0, 11), (11.0, 15.4)], [(11.0, 15.4), (5.4, 15.8), (1.0, 12.4)], 5, lambda t: 1.2 - .4 * t, .03, _rohre),),
        # Ofenziegel, Dornen gegen den Aschefall
        'mustafar': (_bau('rang_ashfall', 8115, 5, 50, 1.2, _st('guss', 'zunder', 'kachel2', ('russkachel', 'russkachel', 'basalt', 'russkachel', 'zunder'), 'zunder', 'guss', 'glutrot', 'basalt2'), [(12.0, -6), (12.6, 6), (15.4, 11), (14.6, 16.0)], [(14.6, 16.0), (8.4, 15.2), (1.4, 11.4)], 5, lambda t: 1.3 - .5 * t, .02, _dornen),),
        # Aus Rumpfblechen eines Frachters, hoch und hinten offen gebaut
        'tatooine': (_bau('rang_wueste', 8117, 8, 70, 1.2, _st('hull2', 'iron', 'hull', ('hull', 'hull', 'hull', 'hull2', 'hull2', 'hull', 'rust'), 'iron', 'brass', 'warm', 'soot'), [(18.6, -6), (20.0, 5), (19.0, 12), (15.4, 17.6)], [(15.4, 17.6), (8.6, 19.4), (.4, 17.0)], 7, lambda t: 1.2 - .5 * t, .05, _flossen),),
    }[welt]
