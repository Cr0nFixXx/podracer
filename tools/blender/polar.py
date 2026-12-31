# Bauten von Ando Prime ohne Holz (Issue #48, 31.12.2026: "Holzhaeuser passen nicht ins Sci-Fi Setting"). Eigene Entwuerfe, eine Bauweise:
# Druckkoerper aus gedaemmten Schalen auf Stelzen, Ringspanten, Kuehlrippen, dicke Rohre in den Berg. Gebraucht, geflickt, eingeschneit.
#   tempel       Waermewerk: ersetzt das Heizkloster an denselben Stellen      vorratshaus  Vorratsmodul      holzmiete  Zellenregal      wohnmodul  neu
# Die uebrigen Eisteile behalten ihre Form. Ihr Holz wird zu lackiertem Verbundstoff: `python3 polar.py <tatooine.json>` tauscht nur die Werkstoffnummern.
# Wird von tatooine.py geladen (`bind`), Aufruf und Format wie dort. Der Name eines Teils bleibt, wo es nur anders aussieht: Plaetze und Tests kennen ihn.
import math

PI = math.pi
#: Eisteile, deren Holz getauscht wird. Der Dschungel im selben Bausatz behaelt seines
EIS = ('kufenlager', 'schneezaun', 'leitfeuer', 'schmelzturm', 'bruecke_frost', 'eissegler', 'seilwinde', 'eisstapel', 'pfeiler_frost', 'eisernte', 'tor_frost', 'mast_frost', 'plattenkran', 'joch_frost', 'klangtor', 'windofen',
       'weiser_frost', 'kurve_frost', 'schrein', 'rand_frost_a', 'rand_frost_b', 'kernbohrer', 'portal_frost', 'leinen', 'schlitten', 'bruecke_howler', 'pfeiler_howler', 'tor_howler', 'mast_howler', 'joch_howler', 'weiser_howler', 'kurve_howler', 'rand_howler_a', 'rand_howler_b', 'portal_howler', 'warte', 'kreisel', 'spiegelkessel')


def bind(g):
    for k in ('Work', 'ngon', 'V'): globals()[k] = g[k]
    import hochland; globals().update(wehe=hochland.wehe, zapfen=hochland.zapfen)


# ---------------------------------------------------------------- Bausteine
def kapsel(w, L, B, H, y, z=0.0, felder=6, power=4.6, tints=('polar', 'polar', 'polar2', 'ochre'), x=0.0):
    """Druckkoerper aus Daemmschalen laengs z: weich gerundeter Querschnitt, an den Enden eingezogen, sichtbare Fugen."""
    q = lambda k: [(px * k + x, y + H / 2 + py * k) for px, py in ngon(B / 2, H / 2, 24, power, PI / 24)]; secs = []
    for i in range(felder + 1): t = i / felder; secs.append([(px, py, z - L / 2 + L * t) for px, py in q(1)])
    secs = [[(px, py, z - L / 2 - .42) for px, py in q(.86)]] + secs + [[(px, py, z + L / 2 + .42) for px, py in q(.86)]]
    w.loft(secs, 'polar', 1, .04, (True, True), tints, .07, .05)
    for i in range(0, felder + 1, 2): p = q(1.018); Z = z - L / 2 + L * i / felder; w.tube([(a, b, Z) for a, b in p + p[:1]], .12, 'iron', 7, False)


def bullauge(w, x, y, z, seite, r=.46, licht='warm'):
    """Rundes Fenster in dickem Stahlring. seite: 0 = +z, 1 = -z, 2 = +x, 3 = -x"""
    w.at(x, y, z, PI / 2, (0, PI, PI / 2, -PI / 2)[seite], 0); w.lathe([(r * 1.36, -.14), (r * 1.42, .06), (r * 1.2, .17), (r * .98, .1), (r * .96, 0)], 'steel', 22, bevel=.015); w.lathe([(r, .02), (0, .05)], licht, 18); w.pop()
    w.box(r * 2.5, .1, .34, x, y + r * 1.55, z, 'polar2', .03, ry=(0, 0, PI / 2, PI / 2)[seite])


def bein(w, x, z, y, spreiz=.5):
    """Teleskopbein mit Tellerfuss."""
    sx, sz = (1 if x > 0 else -1) * spreiz, (1 if z > 0 else -1) * spreiz * .5; a, b = V((x, y, z)), V((x + sx, -.7, z + sz)); m = a.lerp(b, .55)
    w.tube([a, m], .27, 'polar2', 12); w.tube([a.lerp(b, .5), a.lerp(b, .58)], .33, 'iron', 12); w.tube([m, b], .15, 'steel', 10); w.at(b.x, 0, b.z); w.lathe([(0, -1.0), (.82, -1.0), (.86, -.2), (.5, .02), (.2, .16), (0, .16)], 'iron', 18, bevel=.03); w.pop()
    w.beam((x, y - .1, z), (x * .35, y + .1, z * .72), .16, .22, 'iron', .02)


def schleuse(w, x, y, z, b=2.2, h=2.9):
    """Tor in +z: Rahmen, zwei Fluegel mit Sicken, Lichtleisten, Vordach mit Schnee."""
    w.box(b + .8, h + .6, .5, x, y + h / 2, z, 'iron', .08); [w.box(b / 2 - .06, h - .1, .22, x + e * b / 4, y + h / 2 - .05, z + .26, 'polar2', .05) for e in (-1, 1)]
    [w.box(b / 2 - .4, .09, .1, x + e * b / 4, y + h * k, z + .39, 'steel', .02) for e in (-1, 1) for k in (.2, .4, .6, .8)]; [w.box(.1, h * .86, .12, x + e * (b / 2 + .22), y + h / 2, z + .3, 'warm', .02) for e in (-1, 1)]
    w.box(b + 1.5, .16, 1.5, x, y + h + .52, z + .6, 'polar2', .05, rx=.12); w.box(b + 1.3, .2, 1.3, x, y + h + .7, z + .55, 'snow', .08, rx=.12); w.box(.5, .24, .16, x + b / 2 + .55, y + h * .55, z + .3, 'cool', .02)


def treppe(w, x, y0, z0, n=6, b=1.9):
    """Gitterstufen von y0 abwaerts nach +z, zwei Wangen, Handlauf."""
    dy, dz = y0 / n, .36
    for k in range(n): w.box(b, .07, .34, x, y0 - dy * (k + .6), z0 + dz * (k + .5), 'steel', .01); [w.box(b, .035, .02, x, y0 - dy * (k + .6) + .05, z0 + dz * (k + .5) + q, 'iron', 0) for q in (-.1, 0, .1)]
    for e in (-1, 1): w.beam((x + e * b / 2, y0 - .1, z0), (x + e * b / 2, -.35, z0 + dz * n + .15), .07, .26, 'iron', .02); w.tube([(x + e * b / 2, y0 + 1.0, z0 - .1), (x + e * b / 2, .75, z0 + dz * n), (x + e * b / 2, -.3, z0 + dz * n + .1)], .045, 'steel', 7); w.tube([(x + e * b / 2, y0 - .1, z0), (x + e * b / 2, y0 + 1.0, z0 - .1)], .04, 'steel', 6)


def rippen(w, x, z, y, n, b, h, abst=.34, mat='polar2'):
    """Kuehlrippen quer zu z auf einem Kasten."""
    w.box(b * .86, .2, n * abst + .2, x, y + .1, z, 'iron', .04)
    for k in range(n): w.box(b, h, .06, x, y + .2 + h / 2, z + (k - (n - 1) / 2) * abst, mat, .015)


def funkmast(w, x, y, z, h):
    w.tube([(x, y, z), (x, y + h * .6, z), (x, y + h, z)], [.11, .08, .035], 'steel', 8); [w.beam((x, y + h * k, z - .7 * (1 - k * .4)), (x, y + h * k, z + .7 * (1 - k * .4)), .05, .05, 'iron', .01) for k in (.45, .62, .78)]
    w.at(x + .1, y + h * .34, z, .5, .7, 0); w.lathe([(0, 0), (.45, .08), (.82, .3), (.86, .28), (.5, .02), (0, -.07)], 'polar', 20); w.tube([(0, 0, 0), (0, .55, 0)], .03, 'steel', 6); w.pop(); w.box(.17, .17, .17, x, y + h, z, 'alarm', .03)


def kisten(w, plaetze):
    for x, z, k, m in plaetze: w.box(1.25 * k, .95 * k, .95 * k, x, .28 * k, z, m, .07, ry=w.r.uniform(0, 1.5)); w.box(1.2 * k, .16, .9 * k, x, .28 * k + .52 * k, z, 'snow', .07, ry=w.r.uniform(0, .3))


# ---------------------------------------------------------------- Bauten
def waermewerk():
    """Waermewerk: holt Hitze aus dem Berg und haelt den Pass frei. Gerippter Kessel in einem Kranz schraeger Stuetzen, drei Abluefter, Rohre so dick wie ein Haus."""
    w = Work(1201); R = w.r; pol = lambda r, a, y: V((r * math.cos(a), y, r * math.sin(a)))
    w.lathe([(0, -8), (24, -8), (22.4, -1.5), (21.6, .9), (20.8, 1.3), (0, 1.3)], 'slate', 52, bevel=.12, mod=lambda a, i: 1 + (.02 * math.sin(a * 5 + 1) + .014 * math.sin(a * 11 + 2)) * (i < 4)); w.lathe([(20.3, 1.3), (20.3, 1.62), (13, 1.66)], 'polar2', 52, bevel=.04)
    for k in range(20): a = k * PI / 10 + .06; w.at(0, 0, 0, 0, -a, 0); w.box(6.4, .05, .12, 16.6, 1.68, 0, 'iron', .01); w.pop()
    # Kessel
    w.lathe([(0, 1.3), (11.7, 1.3), (11.7, 2.3), (11.2, 2.6), (11.2, 15.0), (11.7, 15.3), (11.7, 15.9), (10.5, 17.4), (9.0, 18.9), (9.0, 20.0), (7.5, 20.9), (7.5, 27.0), (7.9, 27.3), (7.9, 27.9), (6.6, 29.3), (4.7, 30.4), (4.7, 32.6), (5.0, 32.8), (5.0, 33.3), (0, 33.7)], 'polar', 56, bevel=.05)
    for k in range(28):
        a = k * PI / 14 + PI / 28
        if abs(math.atan2(math.sin(a - PI / 2), math.cos(a - PI / 2))) < .36: continue
        w.at(0, 2.7, 0, 0, -a, 0); w.slab([(11.1, 0), (13.3, 0), (13.3, 8.6), (12.6, 11.2), (11.1, 12.0)], .24, 'polar2' if k % 7 else 'ochre', .04); w.pop()
    for r, y, n in ((9.86, 17.9, 40), (7.56, 23.0, 32), (7.56, 25.2, 32)):
        w.lathe([(r, y - .42), (r + .14, y - .36), (r + .14, y + .36), (r, y + .42)], 'warm', 56); [w.box(.3, 1.1, .2, (r + .1) * math.cos(q), y, (r + .1) * math.sin(q), 'iron', .03, ry=-q) for q in (i * 2 * PI / n for i in range(n))]
    # Kranz: schraege Stuetzen, Umgang mit Gelaender
    for k in range(14): a = k * PI / 7 + .22; b = a + .1; w.beam(pol(19.6, a, 1.2), pol(14.7, b, 14.6), .62, .8, 'iron', .06); w.at(*pol(19.8, a, 1.4), 0, -a, 0); w.box(1.5, .7, 1.5, 0, .2, 0, 'polar2', .08); w.pop()
    w.lathe([(11.4, 14.6), (16.3, 14.6), (16.6, 14.9), (16.6, 15.3), (11.4, 15.3)], 'polar2', 52, bevel=.05); w.lathe([(11.8, 15.3), (15.6, 15.3), (15.0, 15.62), (12.4, 15.66)], 'snow', 52, mod=lambda a, i: 1 + .012 * math.sin(a * 9 + i))
    for y, r in ((16.45, .06), (15.95, .04)): w.tube([pol(16.4, i * PI / 26, y) for i in range(53)], r, 'steel', 6, False)
    [w.tube([pol(16.4, i * PI / 15, 15.2), pol(16.4, i * PI / 15, 16.5)], .055, 'steel', 6) for i in range(30)]; [zapfen(w, *pol(16.55, R.uniform(0, 6.28), 14.7), R.uniform(.4, 2.2), R.uniform(.05, .13)) for _ in range(54)]
    # Abluefter
    for a, h in ((.62, 21.0), (2.5, 24.5), (5.2, 18.0)):
        p = pol(17.6, a, 1.3); w.at(p.x, p.y, p.z); w.lathe([(0, 0), (2.9, 0), (2.9, 1.0), (2.1, 1.6), (1.86, h * .5), (1.86, h - 2), (2.5, h - 1.4), (2.5, h), (2.0, h + .1), (1.7, h - 1.6), (0, h - 1.8)], 'polar', 30, bevel=.05, mats=('polar2',) * 3 + ('polar',) * 2 + ('polar2',) * 2 + ('iron', 'soot', 'warm'))
        for y in (h * .3, h * .52, h * .74): w.lathe([(1.95, y), (2.2, y + .06), (2.2, y + .44), (1.95, y + .5)], 'ochre' if y < h * .4 else 'iron', 30)
        w.tube([(2.05, .8, .5), (2.05, h - 2.2, .5)], .05, 'steel', 6); w.tube([(2.05, .8, -.5), (2.05, h - 2.2, -.5)], .05, 'steel', 6); [w.beam((2.05, 1.1 + i * .62, -.5), (2.05, 1.1 + i * .62, .5), .05, .05, 'steel', 0) for i in range(int((h - 3.4) / .62))]; w.lathe([(2.0, h + .1), (2.45, h + .08), (2.3, h + .36), (2.05, h + .3)], 'snow', 26); w.pop()
    # Rohre in den Berg
    for a in (1.55 + 2.2, 3.05, 5.95, .1):
        if abs(math.cos(a - PI / 2)) > .93: continue
        P = [pol(r, a, y) for r, y in ((10.8, 8.4), (15.2, 8.6), (18.6, 7.2), (20.8, 3.4), (22.6, -4.5))]; w.tube([P[0], P[1], P[1].lerp(P[2], .55) + V((0, .32, 0)), P[2], P[2].lerp(P[3], .5) + V((0, .5, 0)), P[3], P[4]], 1.35, 'polar', 20)
        for A, B in ((P[0], P[1]), (P[1], P[2]), (P[3], P[4])): m = A.lerp(B, .42); d = (B - A).normalized() * .28; w.tube([m - d, m + d], 1.56, 'iron', 20); w.tube([m + d * 1.6, m + d * 2.4], 1.5, 'ochre', 20)
    # Schleuse mit Rampe nach vorn
    kapsel(w, 10, 6.6, 5.4, 1.4, 15.6, 5); schleuse(w, 0, 1.7, 21.0, 3.4, 3.7); [bullauge(w, e * 3.36, 4.6, z, 2 if e > 0 else 3) for e in (-1, 1) for z in (13.2, 15.6, 18.0)]
    w.box(5.4, .5, 13.5, 0, -.36, 27.6, 'polar2', .06, rx=.235); [w.box(5.0, .06, .16, 0, 1.55 - .1 - i * .3, 21.6 + i * 1.26, 'ochre' if i % 2 else 'iron', .01, rx=.235) for i in range(10)]
    for e in (-1, 1): w.tube([(e * 2.6, 2.6, 21.6), (e * 2.6, -.6, 34.0)], .08, 'steel', 7); [w.tube([(e * 2.6, 1.5 - i * .52, 21.8 + i * 2.05), (e * 2.6, 2.5 - i * .52, 21.8 + i * 2.05)], .06, 'steel', 6) for i in range(7)]; [w.box(.24, .24, .24, e * 2.6, 2.75 - i * 1.03, 21.8 + i * 4.1, 'warm', .04) for i in range(4)]
    # Tanks, Funk, Schnee
    for x, z in ((-15.6, 8.4), (-15.2, 11.6)): w.at(x, 3.0, z, 0, 0, PI / 2); w.lathe([(0, -3.0), (.9, -2.8), (1.34, -2.2), (1.4, -1.6), (1.4, 1.6), (1.34, 2.2), (.9, 2.8), (0, 3.0)], 'ochre', 26, bevel=.02); [w.lathe([(1.42, y), (1.52, y + .05), (1.52, y + .25), (1.42, y + .3)], 'iron', 26) for y in (-1.5, 0, 1.2)]; w.pop(); [w.box(.5, 1.5, 2.3, x + q, 1.9, z, 'iron', .05) for q in (-1.4, 1.4)]
    funkmast(w, 0, 33.4, 0, 8.5); w.junk(-5, 5, -5, 5, 33.2, 9, ('polar2', 'iron', 'steel'), 1.3); w.lathe([(5.1, 32.9), (3.4, 33.9), (0, 34.2)], 'snow', 32, mod=lambda a, i: 1 + .04 * math.sin(a * 4 + i)); w.lathe([(11.6, 15.92), (10.6, 17.5), (9.7, 18.3), (9.9, 17.0)], 'snow', 48); w.lathe([(7.85, 27.95), (6.8, 29.4), (5.0, 30.5), (5.2, 29.6)], 'snow', 40)
    for k in range(16):
        a = k * PI / 8 + .2
        if abs(math.atan2(math.sin(a - PI / 2), math.cos(a - PI / 2))) > .3: w.at(*pol(R.uniform(19.5, 21.6), a, .9), 0, -a, 0); wehe(w, 0, 0, -3.6, 3.6, R.uniform(2.6, 4.2), R.uniform(.7, 1.6), .3); w.pop()
    return w


def vorratsmodul():
    """Vorratsmodul: Druckkoerper auf vier Teleskopbeinen, damit der Schnee darunter durchzieht."""
    w = Work(1211); R = w.r; y = 1.75; kapsel(w, 7.6, 6.2, 4.3, y, 0, 6)
    [bein(w, sx * 2.3, sz * 2.9, y + .5) for sx in (-1, 1) for sz in (-1, 1)]; schleuse(w, 0, y + .35, 4.0); w.box(3.4, .14, 1.5, 0, y + .22, 4.9, 'steel', .02); treppe(w, 0, y + .2, 5.6, 5, 2.0)
    [bullauge(w, e * 3.14, y + 2.5, z, 2 if e > 0 else 3) for e in (-1, 1) for z in (-2.2, 0, 2.2)]; rippen(w, -1.0, -1.3, y + 4.24, 11, 2.7, .62); funkmast(w, 2.0, y + 4.1, -2.6, 4.6); w.box(1.5, .8, 1.3, 1.5, y + 4.6, 1.4, 'polar2', .1); w.at(1.5, y + 5.0, 1.4); w.lathe([(.5, 0), (.5, .22), (.4, .26), (0, .2)], 'iron', 18); w.pop()
    for z in (-2.4, -1.5): w.at(-3.7, y + .7, z, PI / 2, 0, 0); w.lathe([(0, -.95), (.32, -.85), (.38, -.6), (.38, .6), (.32, .85), (0, .95)], 'ochre' if z < -2 else 'teal', 18); w.pop() if True else None
    w.tube([(-2.9, y + .3, 1.6), (-3.5, y - .3, 1.8), (-3.6, -.4, 2.2), (-4.4, -.6, 3.4)], .16, 'rubber', 9); w.tube([(2.9, y + .6, -2.0), (3.5, y + .2, -2.2), (3.7, -.5, -2.5)], .2, 'iron', 10)
    wehe(w, .9, y + 4.16, -3.5, 3.4, 4.4, .5, .1); wehe(w, -1.9, y + 4.0, .8, 3.5, 2.4, .36, -.1); [zapfen(w, R.choice((-1, 1)) * R.uniform(2.5, 3.0), y + .45, R.uniform(-3.6, 3.6), R.uniform(.2, .8), .05) for _ in range(16)]; kisten(w, ((4.6, 2.2, 1, 'ochre'), (5.4, 1.2, .8, 'polar2'), (4.7, .9, .7, 'teal'))); return w


def zellenregal():
    """Zellenregal: Energiezellen liegen in drei Lagen und laden, das Dach haelt sie frei, eine Saeule zeigt den Stand."""
    w = Work(1221); R = w.r; L = 4.4
    for x in (-3.5, 0, 3.5):
        for z in (-1.7, 1.7): w.beam((x, -1.2, z), (x, 4.7 + (.35 if z < 0 else 0), z), .24, .3, 'iron', .03); w.box(.7, .16, .7, x, .02, z, 'steel', .03)
        w.beam((x, 4.95, -2.3), (x, 4.5, 2.3), .2, .26, 'iron', .03); [w.beam((x, .55 + k * 1.36, -1.9), (x, .55 + k * 1.36, 1.9), .16, .2, 'polar2', .02) for k in range(3)]
    n = 0
    for k in range(3):
        for i in range(5):
            x = -2.88 + i * 1.44; n += 1
            if n in (5, 14): continue
            w.at(x, 1.24 + k * 1.36, R.uniform(-.12, .12), PI / 2, 0, 0); w.lathe([(0, -L / 2), (.42, -L / 2), (.6, -L / 2 + .2), (.6, L / 2 - .2), (.42, L / 2), (0, L / 2)], 'polar' if n % 4 else 'polar2', 6, bevel=.04); [w.lathe([(.61, a), (.67, a + .04), (.67, a + .28), (.61, a + .32)], m, 6) for a, m in ((-1.5, 'iron'), (-.2, ('ochre', 'teal', 'ochre')[n % 3]), (1.2, 'iron'))]
            w.lathe([(.3, L / 2 + .01), (.34, L / 2 + .1), (.24, L / 2 + .1), (.2, L / 2 + .02)], 'cool' if n % 5 else 'alarm', 14); w.pop()
    w.box(8.2, .16, 5.2, 0, 4.95, 0, 'polar2', .04, rx=.09); w.box(7.7, .3, 4.7, 0, 5.18, 0, 'snow', .12, rx=.09); [w.box(8.2, .1, .12, 0, 4.86, z, 'iron', .02, rx=.09) for z in (-1.5, 0, 1.5)]
    w.box(1.0, 2.7, .9, 4.9, .9, .7, 'polar', .1); w.box(.74, .6, .1, 4.9, 1.7, 1.18, 'cool', .02); [w.box(.6, .07, .06, 4.9, 1.1 - q * .16, 1.17, 'warm' if q == 1 else 'iron', .01) for q in range(4)]; w.box(1.2, .18, 1.1, 4.9, 2.34, .7, 'snow', .07)
    for k in range(3): w.tube([(4.6, .5 + k * .4, .4), (4.1, .7 + k * .9, .2), (3.6, 1.2 + k * 1.36, 0)], .07, 'rubber', 7)
    [zapfen(w, R.uniform(-3.8, 3.8), 4.65, 2.5, R.uniform(.2, .8), .05) for _ in range(12)]; wehe(w, -2.4, -.3, -2.6, 2.4, 2.2, .5); wehe(w, 2.6, -.3, -2.8, .6, 2.6, .7, .2); kisten(w, ((-5.0, .6, .9, 'polar2'), (-5.2, -.9, .7, 'ochre'))); return w


def wohnmodul():
    """Wohnmodul: zwei Druckkoerper ueber Kreuz, Kanzel mit schraegen Scheiben, Garage fuer den Schlitten."""
    w = Work(1231); R = w.r; y = 1.9; kapsel(w, 11.0, 6.8, 4.7, y, -.6, 8); w.at(-1.2, 0, -2.4, 0, PI / 2, 0); kapsel(w, 11.6, 5.2, 3.9, y + .15, 0, 8, 4.6, ('polar2', 'polar2', 'polar')); w.pop()
    [bein(w, sx * 2.5, sz * 3.9 - .6, y + .5) for sx in (-1, 1) for sz in (-1, 1)]; [bein(w, sx * 5.4 - 1.2, -2.4 + sz * 1.5, y + .5, .3) for sx in (-1, 1) for sz in (-1, 1)]
    # Kanzel
    secs = [[(px, y + 2.55 + py, 5.0 + dz + (py + 1.6) * lean) for px, py in ngon(2.7 * k, 1.75 * k, 16, 3.4, PI / 16)] for k, dz, lean in ((1, 0, 0), (1.02, .9, -.1), (.93, 1.75, -.34), (.82, 1.95, -.4))]; w.loft(secs, 'polar2', 0, .04); [w.box(1.36, 1.25, .1, x, y + 2.95, 6.55 - abs(x) * .04, 'warm', .03, rx=-.36) for x in (-1.5, 0, 1.5)]; [w.box(.14, 1.6, .24, x, y + 2.95, 6.62, 'iron', .02, rx=-.36) for x in (-2.26, -.75, .75, 2.26)]; w.box(5.4, .2, 1.1, 0, y + 4.05, 6.1, 'snow', .08, rx=.1)
    [bullauge(w, e * 3.44, y + 2.7, z, 2 if e > 0 else 3) for e in (1,) for z in (1.2, 3.2)]; [bullauge(w, -3.44, y + 2.7, z, 3) for z in (1.4, 3.4)]; [bullauge(w, x - 1.2, y + 2.3, .28, 0, .4) for x in (-4.6, 4.7)]
    w.at(3.42, 0, -.2, 0, PI / 2, 0); w.pop(); w.at(4.6, 0, -2.4, 0, PI / 2, 0); schleuse(w, 0, y + .45, .28, 1.9, 2.6); w.box(2.8, .12, 1.3, 0, y + .3, 1.1, 'steel', .02); treppe(w, 0, y + .28, 1.75, 5, 1.8); w.pop()
    rippen(w, 1.2, 1.4, y + 4.64, 13, 2.6, .66); rippen(w, -4.6, -2.4, y + 3.98, 8, 2.0, .5); funkmast(w, -2.0, y + 4.5, 1.8, 6.4); w.at(-1.4, y + 4.6, -2.4); w.lathe([(1.2, 0), (1.3, .2), (1.3, .7), (1.0, .95), (0, 1.0)], 'polar2', 26, bevel=.03); w.lathe([(1.04, .97), (.5, 1.16), (0, 1.2)], 'snow', 22); w.pop()
    for x, z, m in ((-6.7, .9, 'ochre'), (-6.7, 1.9, 'teal')): w.at(x, .9, z, 0, 0, PI / 2); w.lathe([(0, -1.5), (.36, -1.35), (.46, -1.0), (.46, 1.0), (.36, 1.35), (0, 1.5)], m, 20); w.pop(); [w.box(.2, .9, .8, x + q, .3, z, 'iron', .03) for q in (-.8, .8)]
    w.tube([(-3.3, y + .5, 2.6), (-4.2, y, 2.8), (-5.6, 1.0, 1.6)], .13, 'rubber', 8); w.tube([(2.6, y + .3, -5.6), (2.9, y - .5, -6.6), (3.2, -.7, -7.4)], .34, 'polar', 14); w.tube([(2.75, y - .1, -6.05), (2.86, y - .4, -6.4)], .42, 'iron', 14)
    wehe(w, -1.4, y + 4.52, -5.6, 4.4, 2.6, .5, -.1); wehe(w, 2.6, y + 4.2, -5.4, -.4, 2.0, .4, .2); w.at(-1.2, y + 3.95, -2.4, 0, PI / 2, 0); wehe(w, 0, 0, 2.2, 5.4, 4.0, .44); wehe(w, 0, 0, -5.4, -3.8, 4.0, .4); w.pop()
    [zapfen(w, R.choice((-1, 1)) * R.uniform(2.7, 3.3), y + .5, R.uniform(-5.6, 4.6), R.uniform(.2, .9), .05) for _ in range(22)]; kisten(w, ((5.2, 3.2, 1, 'ochre'), (6.2, 2.4, .8, 'polar2'), (5.3, 4.5, .75, 'teal'), (-5.4, 4.4, .9, 'polar2'))); return w


ALLES = {'tempel': waermewerk, 'vorratshaus': vorratsmodul, 'holzmiete': zellenregal, 'wohnmodul': wohnmodul}


# ---------------------------------------------------------------- Holz der uebrigen Eisteile tauschen: ohne Blender, nur die Werkstoffnummern
if __name__ == '__main__':
    import base64, gzip, json, re, struct, sys
    pfad = sys.argv[1]; kit = json.load(open(pfad)); quelle = open(__file__.replace('polar.py', 'tatooine.py'), encoding='utf-8').read(); zeilen = re.findall(r"\('(\w+)', 0x([0-9a-f]{6}), ([\d.]+), (\d), (\d)\)", quelle[quelle.index('MATS = ['):quelle.index('MI = {')])
    namen = [z[0] for z in zeilen]; kit['mats'] = [[z[1], float(z[2]) if '.' in z[2] else int(z[2]), int(z[3]), int(z[4])] for z in zeilen]; tausch = {namen.index('timber'): namen.index('polar2'), namen.index('timber2'): namen.index('polar')}; n = 0
    for t in EIS:
        if t not in kit['parts']: print('fehlt:', t); continue
        roh = bytearray(gzip.decompress(base64.b64decode(kit['parts'][t]))); nv = struct.unpack('<I', roh[:4])[0]; o = 32 + 9 * nv; c = 0
        for i in range(o, o + 3 * nv, 3):
            if roh[i] in tausch: roh[i] = tausch[roh[i]]; c += 1
        if c: kit['parts'][t] = base64.b64encode(gzip.compress(bytes(roh), 9, mtime=0)).decode(); n += 1
    json.dump(kit, open(pfad, 'w'), separators=(',', ':')); print(n, 'Teile ohne Holz,', len(kit['parts']), 'Teile,', len(kit['mats']), 'Werkstoffe')
