# Natuerlicher Fels fuer Tatooine, in Blender modelliert (2KR, fuenfte Runde, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/fels.py -- src/assets/kits/fels.json [--only gang,nadel_1] [--bild /ordner] [--fein 1.0]
#
# Das Gestein entsteht als Volumen, nicht als Haut: Es ist aus Baenken (waagerecht, verschieden hart) und Kluefte (senkrecht) in Bloecke
# geteilt. Ein Hohlraum oder die Verwitterung nimmt ganze Bloecke weg, danach runden Wind und Sand die Kanten. Aus dem Volumen wird ein Netz,
# Blender duennt es aus, misst die Verdeckung und backt das Licht der Stollenlampen mit Schatten in die Ecken.
#
# Zwischenstand wie in tatooine.py: <json>.d/<name>.bin, dazu <name>.npz (Netz fuer die Einbauten des Stollens).
# Format je Stueck: gzip(Kopf, Ort, Normale, Licht/Verdeckung, Index), im JSON dichter gepackt (`squeeze`) und base64. Koordinaten wie im Spiel.
import base64, bpy, gzip, json, math, os, random, struct, sys, time
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

PI, V = math.pi, Vector
FINE = 1.0  # Teiler der Zellgroesse


# ---------------------------------------------------------------- Rauschen
def _h(i, j, k, s):
    n = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 974634777) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff).astype(np.float32) / 65535


def noise(x, y, z, s=0, pz=None):
    """Wertrauschen −1 … 1. `pz`: nach so vielen Zellen schliesst sich z zum Ring."""
    i, j, k = (np.floor(a).astype(np.int64) for a in (x, y, z)); f, g, h = (x - i).astype(np.float32), (y - j).astype(np.float32), (z - k).astype(np.float32)
    f, g, h = (t * t * (3 - 2 * t) for t in (f, g, h)); k0, k1 = (k % pz, (k + 1) % pz) if pz else (k, k + 1); out = 0
    for a in (0, 1):
        for b in (0, 1): out = out + (f if a else 1 - f) * (g if b else 1 - g) * (_h(i + a, j + b, k0, s) * (1 - h) + _h(i + a, j + b, k1, s) * h)
    return out * 2 - 1


def cell(i, s):  # fester Zufall je ganzer Zahl
    return _h(np.asarray(i, np.int64), np.int64(7), np.int64(3), s)


# ---------------------------------------------------------------- Volumen -> Netz (Surface Nets)
def nets(F, org, h):
    s = F > 0; n = F.shape; c = np.zeros((n[0] - 1, n[1] - 1, n[2] - 1), np.uint8)
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1): c += s[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d]
    mix = (c > 0) & (c < 8); cells = np.argwhere(mix); idx = np.full(mix.shape, -1, np.int64); idx[mix] = np.arange(len(cells)); acc = np.zeros((len(cells), 3), np.float32); cnt = np.zeros(len(cells), np.float32)
    for ax in range(3):
        o = [q for q in range(3) if q != ax]
        for a in (0, 1):
            for b in (0, 1):
                p = cells.copy(); p[:, o[0]] += a; p[:, o[1]] += b; q = p.copy(); q[:, ax] += 1; fa, fb = F[p[:, 0], p[:, 1], p[:, 2]], F[q[:, 0], q[:, 1], q[:, 2]]; t = (fa > 0) != (fb > 0); r = fa[t] / (fa[t] - fb[t]); w = np.zeros((t.sum(), 3), np.float32); w[:, ax] = r; w[:, o[0]] = a; w[:, o[1]] = b; acc[t] += w; cnt[t] += 1
    v = (cells + acc / cnt[:, None]) * h + np.asarray(org, np.float32); quads = []
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3; A = np.moveaxis(s, (ax, u, w), (0, 1, 2)); I = np.moveaxis(idx, (ax, u, w), (0, 1, 2)); d = A[:-1, 1:-1, 1:-1] != A[1:, 1:-1, 1:-1]; e = np.argwhere(d); up = A[:-1, 1:-1, 1:-1][d]
        a, b, k = e[:, 0], e[:, 1] + 1, e[:, 2] + 1; q = np.stack([I[a, b - 1, k - 1], I[a, b, k - 1], I[a, b, k], I[a, b - 1, k]], 1); q[~up] = q[~up][:, ::-1]; quads.append(q)
    return v, np.concatenate(quads)


def whole(q, n, least=.02):
    """Wirft schwebende Splitter weg: nur zusammenhaengende Stuecke mit mehr als `least` aller Ecken bleiben."""
    lab = np.arange(n)
    while True:
        m = lab[q].min(1); new = lab.copy(); np.minimum.at(new, q.ravel(), np.repeat(m, 4)); new = new[new]
        if (new == lab).all(): break
        lab = new
    c = np.bincount(lab, minlength=n); return q[c[lab[q[:, 0]]] > least * n]


def mesh(name, v, q, keep=1.0, smooth=1):
    used, q = np.unique(q, return_inverse=True); v, q = v[used], q.reshape(-1, 4); me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(len(q) * 4); me.loops.foreach_set('vertex_index', q.astype(np.int32).ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, len(q) * 4, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(q), bool)); me.update(calc_edges=True); me.validate()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if smooth: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth
    if keep < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep; m.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); r = e.to_mesh(); r.calc_loop_triangles(); n = len(r.vertices); P = np.empty(n * 3, np.float32); N = np.empty(n * 3, np.float32); T = np.empty(len(r.loop_triangles) * 3, np.int32); r.vertices.foreach_get('co', P); r.vertices.foreach_get('normal', N); r.loop_triangles.foreach_get('vertices', T)
    e.to_mesh_clear(); bpy.data.objects.remove(o); return P.reshape(-1, 3), N.reshape(-1, 3), T.reshape(-1, 3)


def shade(P, N, T, far, floor=None, lamps=(), ring=0.0, rays=28):
    """Verdeckung je Ecke und Licht der Lampen mit Schatten. `ring`: Laenge, nach der sich das Stueck in z wiederholt."""
    pts = [V(p) for p in P.tolist()]; tri = T.tolist(); g = len(pts)
    if floor is not None: S = 400; pts2 = pts + [V((-S, floor, -S)), V((S, floor, -S)), V((S, floor, S)), V((-S, floor, S))]; tri = tri + [[g, g + 1, g + 2], [g, g + 2, g + 3]]
    else: pts2 = pts
    tree = BVHTree.FromPolygons(pts2, tri); rnd = random.Random(1); dirs = []
    while len(dirs) < rays:
        d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if .05 < d.length < 1: dirs.append(d.normalized())
    lit = np.zeros(g, np.float32); occ = np.zeros(g, np.float32); L = [(V((x, y, z + k * ring)), V(a).normalized() if any(a) else None, i) for x, y, z, a, i in lamps for k in ((-1, 0, 1) if ring else (0,))]
    for i, (p, n) in enumerate(zip(pts, N.tolist())):
        n = V(n); o = p + n * .05; s = t = 0.0
        for d in dirs:
            c = d.dot(n); q = d if c > 0 else -d; c = abs(c); t += c; h = tree.ray_cast(o, q, far)
            if h[0] is not None: s += c * (1 - (h[3] / far) ** .7)
        occ[i] = s / max(t, 1e-6); e = 0.0
        for l, aim, power in L:
            d = l - o; r = d.length
            if r > 34: continue
            d /= r; c = d.dot(n)
            if c <= 0: continue
            k = power * c * (1 if aim is None else .12 + .88 * max(0, -d.dot(aim)) ** 1.6) / (r * r + 5)  # ohne Richtung: eine Birne, sie leuchtet rundum
            if k < .002: continue
            if tree.ray_cast(o, d, r - .4)[0] is None: e += k
        lit[i] = e
    return occ, lit


def pack(P, N, T, a, b):
    lo, hi = P.min(0), P.max(0); sp = np.maximum(hi - lo, 1e-6); q = lambda v: np.clip(np.round(v * 255), 0, 255).astype(np.uint8)
    raw = struct.pack('<2I6f', len(P), T.size, *lo.tolist(), *sp.tolist()) + np.round((P - lo) / sp * 65535).astype('<u2').tobytes() + np.clip(np.round(N * 127), -127, 127).astype('i1').tobytes() + np.stack([q(a), q(b)], 1).tobytes(); raw += b'\0' * (-len(raw) % 4) + T.astype('<u4').tobytes(); return gzip.compress(raw, 9)


def squeeze(z):
    """Dasselbe Netz, halb so gross: Dreiecke nach Nachbarschaft geordnet, Ecken in der Reihenfolge ihres ersten Auftretens, ueberall der Abstand
    zum Vorgaenger statt des Werts, hohe und niedrige Bytes getrennt. Gelesen in src/game/rockParts.ts."""
    raw = gzip.decompress(z); n, m = struct.unpack_from('<2I', raw); P = np.frombuffer(raw, '<u2', n * 3, 32).reshape(-1, 3); N = np.frombuffer(raw, 'i1', n * 3, 32 + n * 6).reshape(-1, 3); K = np.frombuffer(raw, 'u1', n * 2, 32 + n * 9).reshape(-1, 2); at = 32 + n * 11; T = np.frombuffer(raw, '<u4', m, at + (-at) % 4).reshape(-1, 3).astype(np.int64)
    c = (P[T].astype(np.int64).sum(1) // 3) >> 6; key = np.zeros(len(T), np.int64)
    for b in range(10):
        for a in range(3): key |= ((c[:, a] >> b) & 1) << (b * 3 + a)
    T = T[np.argsort(key, kind='stable')]; u, first = np.unique(T.ravel(), return_index=True); order = u[np.argsort(first)]; to = np.empty(n, np.int64); to[order] = np.arange(len(order)); T = to[T].ravel(); P, N, K = P[order], N[order], K[order]
    d = np.diff(T, prepend=0); d = ((d << 1) ^ (d >> 63)).astype('<u4'); out = [struct.pack('<2I', len(order), len(T)), raw[8:32]]
    for a in range(3): q = np.diff(P[:, a].astype(np.int32), prepend=0).astype('<u2').view('u1').reshape(-1, 2); out += [q[:, 0].tobytes(), q[:, 1].tobytes()]
    for col in (N[:, 0], N[:, 1], N[:, 2], K[:, 0], K[:, 1]): out.append(np.diff(col.astype(np.int16), prepend=0).astype(np.uint8).tobytes())
    q = d.view('u1').reshape(-1, 4); out += [q[:, a].tobytes() for a in range(4)]; return gzip.compress(b''.join(out), 9)


# ---------------------------------------------------------------- Gestein
class Stone:
    """Baenke und Kluefte. `beds` = Grenzen von unten nach oben, jede Bank hat eine Haerte und eigene Klueftung."""
    def __init__(s, seed, low, high, thick, gap, pz=None):
        r = random.Random(seed); s.seed = seed; b = [low]
        while b[-1] < high: b.append(b[-1] + r.uniform(*thick) * (1.7 if r.random() < .16 else 1))
        s.b = np.array(b, np.float32); s.gap = gap; s.pz = pz; s.hard = np.array([r.random() for _ in b], np.float32)

    def blocks(s, u, h, w, wu, wh, ww):
        """Lage eines Punkts im Blockgefuege: Bank, Block-Nummer, Abstand zur naechsten Fuge, Mitte des Blocks. wu … = gestoerte Lage."""
        i = np.clip(np.searchsorted(s.b, wh) - 1, 0, len(s.b) - 2); lo, hi = s.b[i], s.b[i + 1]; de = np.minimum(wh - lo, hi - wh); hc = (lo + hi) / 2 - wh
        def joint(q, salt, ring):
            g = s.gap[0] + (s.gap[1] - s.gap[0]) * cell(i, s.seed + salt)
            if ring: g = ring / np.maximum(1, np.round(ring / g))
            t = q / g + cell(i, s.seed + salt + 1) * 7; n = np.floor(t).astype(np.int64); f = (t - n) * g; m = (n % np.maximum(1, np.round(ring / g)).astype(np.int64)) if ring else n; return m, np.minimum(f, g - f), g / 2 - f
        a, da, ca = joint(ww, 11, s.pz); c, dc, cc = joint(wu, 23, None); return i, (a, c), de, np.minimum(da, dc), (cc, hc, ca)


# ================================================================ Der Felsgang: 72 m Hoehle, halbe Breite 20,4 m, 27 m hoch
W0, H0, LONG = 20.4, 27.0, 72.0
LAMPS = [(sx * 15.6, 13.2, z, (-sx * .8, -.62, .16 if k % 2 else -.16), 62 if k != 4 else 30) for k, (z, sx) in enumerate(((6, 1), (18, -1), (30, 1), (42, -1), (54, 1), (66, -1)))]


def gang():
    h = .21 / FINE; nz = round(LONG / h); h = LONG / nz; x = np.arange(-23.4, 23.4 + h, h, dtype=np.float32); y = np.arange(-1.3, 30.2, h, dtype=np.float32); z = (np.arange(nz + 4) * h).astype(np.float32); X, Y = np.meshgrid(x, y, indexing='ij'); st = Stone(41, -3, 34, (.7, 2.3), (2.2, 6.2), LONG)
    e = ((np.abs(X) / (W0 - .85)) ** 3 + (np.maximum(Y, 0) / (H0 - .7)) ** 3) ** (1 / 3); D = (e - 1) * 19.5; F = np.empty((len(x), len(y), len(z)), np.float32); P = lambda c: round(LONG / c)
    for k in range(0, len(z), 40):  # scheibenweise, sonst reicht der Speicher nicht
        zz = z[k:k + 40]; x3, y3, z3 = np.broadcast_arrays(X[..., None], Y[..., None], zz); d = np.broadcast_to(D[..., None], x3.shape); f = np.where(d > 0, 4, -4).astype(np.float32); m = np.abs(d) < 3.4; a, b, c, d = x3[m], y3[m], z3[m], d[m]; q = c / 6
        slow = noise(a / 9, b / 7, c / 9, 5, P(9)); bend = noise(a / 5.5, b / 5.5, c / 6, 9, P(6)); wu, wh, ww = a + .5 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b + .55 * bend + .05 * a + .12 * noise(a / 1.6, b / 1.6, c / 2, 14, P(2)), c + .45 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))
        i, (ja, jc), de, dj, (cu, ch, cw) = st.blocks(a, b, c, wu, wh, ww); rnd = _h(i * 57 + 5, ja, jc + 900, 77); hard = st.hard[i]
        # Tiefe des Blocks: zur Haelfte die der Blockmitte, dadurch brechen Flaechen an Fugen und nicht irgendwo
        near = np.abs(a) / np.maximum(1e-3, np.hypot(a, b * .62)); up = np.sqrt(np.maximum(0, 1 - near ** 2)); mid = d + (cu * np.sign(a) * near + ch * up) * .62
        g = mid + .85 * slow + (rnd - .5) * 1.5 + (hard - .55) * 1.25 + np.where(rnd > .93, -1.1, 0) + np.where(rnd < .06, .75, 0)
        g -= .42 * np.exp(-(de / .13) ** 2) + .34 * np.exp(-(dj / .15) ** 2) * (.4 + cell(ja * 13 + i, 91))  # Fugen
        g += .2 * noise(a / .9, b / .8, c / .9, 21, P(.9)) + .1 * noise(a / .42, b / .36, c / .4, 22, P(.4)) + .05 * noise(a / .21, b / .2, c / .2, 23, P(.2))
        # der Fuss: Schutt und Sand lehnen an der Wand, nie weiter als bis zur Pistenkante
        w = np.abs(a); foot = 1.75 * np.clip((w - 17.7) / 2.3, 0, 1) ** 1.25 * (.62 + .5 * noise(a / 4, b * 0, c / 4.5, 31, P(4.5))) - b + .42 * np.abs(noise(a / .9, b / .9, c / .9, 33, P(.9))) * (noise(a / 3, b * 0, c / 4, 35, P(4)) > -.2) + .16 * noise(a / .36, b / .36, c / .4, 34, P(.4)); g = np.maximum(g, np.minimum(foot * .9, 1.6))
        # Lichtraum der Piste und der Racer
        g = np.minimum(g, np.where(b < 9, (w - 17.9 - .03 * b) * 1.4, 4) + np.where(b < .4, 3, 0)); g = np.where((w < 17.4) & (b < 9), -1, g); f[m] = np.clip(g, -4, 4); F[:, :, k:k + 40] = f
    F[:, :, nz:] = F[:, :, :4]; v, q = nets(F, (x[0], y[0], 0), h); q = whole(q, len(v), .004); P2, N, T = mesh('gang', v, q, .34, 1); occ, lit = shade(P2, N, T, 5.5, None, LAMPS, LONG); return P2, N, T, lit, occ


# ================================================================ Die Auswaschung unter dem Boonta-Kessel: 72 m, halbe Breite 34,5 m, 27 m hoch
W1, H1 = 34.5, 27.0
ROPES = [(5, -1), (23, 1), (41, -1), (59, 1)]  # Lichterketten quer durch die Hoehle: z, welche Seite hoeher haengt
def hang(x, k): z, sg = ROPES[k]; t = (x + 31) / 62; return V((x, 19.6 + sg * 2.2 * (t - .5) - 11.5 * t * (1 - t), z + 3.5 * (t - .5) * sg))
LAMPS1 = [(*hang(x, k), (0, 0, 0), 30) for k in range(4) for x in (-25, -9, 8, 25)]


def klamm():
    """Kein gebrochener Fels: Wasser hat den Sandstein ausgeschliffen. Lange Mulden mit scharfen Graten dazwischen, feine Schichtlinien laufen quer hindurch."""
    h = .27 / FINE; nz = round(LONG / h); h = LONG / nz; x = np.arange(-38.2, 38.2 + h, h, dtype=np.float32); y = np.arange(-1.4, 30.6, h, dtype=np.float32); z = (np.arange(nz + 4) * h).astype(np.float32); X, Y = np.meshgrid(x, y, indexing='ij'); st = Stone(97, -3, 36, (.16, .75), (3, 7), LONG); P = lambda c: round(LONG / c)
    q = (np.abs(X) / (W1 - 1.1)) ** 3; w = (np.maximum(Y, 0) / (H1 - 1.0)) ** 3; e = (q + w) ** (1 / 3); D = (e - 1) * (H1 + (W1 - H1) * q / np.maximum(q + w, 1e-6)); F = np.empty((len(x), len(y), len(z)), np.float32)
    for k in range(0, len(z), 32):
        zz = z[k:k + 32]; x3, y3, z3 = np.broadcast_arrays(X[..., None], Y[..., None], zz); d = np.broadcast_to(D[..., None], x3.shape); f = np.where(d > 0, 4, -4).astype(np.float32); m = np.abs(d) < 4.2; a, b, c, d = x3[m], y3[m], z3[m], d[m]; tz = 2 * PI / LONG
        u, v, s2 = noise(a / 11, b / 9, c / 12, 3, P(12)), noise(a / 8, b / 8, c / 9, 4, P(9)), noise(a / 4.5, b / 4, c / 6, 6, P(6)); slope = np.abs(a) / W1  # am Scheitel laufen die Mulden laengs, an der Wand steigen sie schraeg an
        p1 = b * .46 * slope + a * .3 * (1 - slope) + c * tz * 3 + 2.6 * u + 1.1 * v; p2 = b * 1.15 * slope + a * .75 * (1 - slope) - c * tz * 5 + 2.2 * v + 1.3 * s2 + 1.7; p3 = b * 2.5 * slope + a * 1.7 * (1 - slope) + c * tz * 9 + 3 * s2
        g = d + 1.25 * u + 1.35 * (.64 - np.abs(np.sin(p1))) + .5 * (.64 - np.abs(np.sin(p2))) * (1 + .7 * v) + .15 * (.64 - np.abs(np.sin(p3))) * np.clip(1 + 1.6 * s2, 0, 2)
        i, _, de, _, _ = st.blocks(a, b, c, a, b + .8 * v + .03 * a + .12 * s2, c); g += (st.hard[i] - .5) * .2 - .07 * np.exp(-(de / .06) ** 2) + .06 * noise(a / .7, b / .3, c / .8, 11, P(.8)) + .035 * noise(a / .3, b / .24, c / .32, 12, P(.32))
        t = np.abs(a); foot = 2.1 * np.clip((t - 31.7) / 2.4, 0, 1) ** 1.3 * (.65 + .5 * noise(a / 5, b * 0, c / 6, 31, P(6))) - b + .07 * np.sin(c * 2 * PI / .75 + 3 * v) * np.clip((t - 31.8), 0, 1) + .5 * np.maximum(0, noise(a / 1.1, b / 1.1, c / 1.125, 33, P(1.125)) - .25); g = np.maximum(g, np.minimum(foot * .9, 1.6))
        g = np.minimum(g, np.where(b < 9, (t - 32 - .03 * b) * 1.4, 4) + np.where(b < .4, 3, 0)); g = np.where((t < 31.4) & (b < 9), -1, g); f[m] = np.clip(g, -4, 4); F[:, :, k:k + 32] = f
    F[:, :, nz:] = F[:, :, :4]; v, q = nets(F, (x[0], y[0], 0), h); q = q[(v[q][:, :, 2].min(1) >= -1e-4)]; q = whole(q, len(v), .004); P2, N, T = mesh('klamm', v, q, .36, 1); occ, lit = shade(P2, N, T, 6.5, None, [tuple(l) for l in LAMPS1], LONG); return P2, N, T, lit, occ


# ================================================================ Felsnadeln: Grundflaeche rund 1 (Radius), Fuss bei y = 0
def nadel(seed, tall, wide=.62, cap=.3, lean=(0.0, 0.0), twin=None, fin=1.0):
    """Ein Turm aus stehen gebliebenen Bloecken: harte Baenke kragen aus, weiche sind ausgeblasen, senkrechte Kluefte spalten ihn. Kein Drehkoerper."""
    def make():
        r = random.Random(seed); h = .034 / FINE; R = 1.75; x = np.arange(-R, R + h, h, dtype=np.float32); y = np.arange(-.55, tall + .45, h, dtype=np.float32); st = Stone(seed * 3 + 1, -1.5, tall + 2, (.16, .6), (.26, .62)); F = np.empty((len(x), len(y), len(x)), np.float32); Y, Z = np.meshgrid(y, x, indexing='ij'); turn = r.uniform(0, PI); joints = [(math.cos(t), math.sin(t)) for t in (turn + (q + r.uniform(-.28, .28)) * PI / 4 for q in range(4))]; stems = [(0, 0, wide, tall)] + ([twin] if twin else [])
        for k in range(0, len(x), 12):
            a, b, c = np.broadcast_arrays(x[k:k + 12][:, None, None], Y[None], Z[None]); a, b, c = a.ravel(), b.ravel(), c.ravel(); wx, wz = a + .1 * noise(a * 2.2, b * 1.7, c * 2.2, seed + 1) + .035 * noise(a * 6, b * 6, c * 6, seed + 2), c + .1 * noise(a * 2.2 + 9, b * 1.7, c * 2.2, seed + 3) + .035 * noise(a * 6 + 5, b * 6, c * 6, seed + 4); wh = b + .07 * noise(a * 1.5, b * 1.2, c * 1.5, seed + 5) + .05 * a - .03 * c; g = np.full(a.shape, -9, np.float32)
            i, (ja, jc), de, dj, (cu, ch, cw) = st.blocks(a, b, c, wx, wh, wz); rnd = _h(i * 31 + 7, ja, jc + 500, seed); hard = st.hard[i]; mb = b + ch * .8
            for n, (sx, sz, wd, top) in enumerate(stems):
                t = np.clip(mb / top, 0, 1.2); px, pz = wx + cu * .45 - sx - lean[0] * mb, wz + cw * .45 - sz - lean[1] * mb; body = wd * (1.1 - .46 * t + .5 * np.exp(-(np.maximum(mb, 0) / .5)) + cap * .5 * np.exp(-((t - .93) / .06) ** 2) - .2 * np.exp(-((t - .8) / .06) ** 2) * (cap > .3)); d = 1e9
                for q, (jx, jz) in enumerate(joints):  # der Querschnitt ist ein Vieleck aus Kluftflaechen
                    s = px * jx + pz * jz * (fin if q % 2 else 1); w = body * (.86 + .2 * _h(np.int64(q), np.int64(n), np.int64(1), seed)); d = np.minimum(d, w - np.abs(s + .1 * wd * math.sin(q * 2.1 + seed)))
                d = np.minimum(d, (top * (1 + .05 * noise(a * 1.4, b * 0, c * 1.4, seed + 9)) - b) * .9); g = np.maximum(g, d)
            g += (hard - .5) * .085 - np.where(hard < .13, .045, 0) + (rnd - .5) * .15 + np.where(rnd > .92, -.12, 0); g -= .03 * np.exp(-(de / .02) ** 2) + .085 * np.exp(-(dj / .03) ** 2)
            g += .055 * noise(a * 3.4, b * .8, c * 3.4, seed + 11) + .036 * noise(a * 8.1, b * 1.5, c * 8.1, seed + 12) + .02 * noise(a * 13, b * 11, c * 13, seed + 13) + .01 * noise(a * 25, b * 22, c * 25, seed + 17)
            # Schuttfuss: gestuerzte Bloecke und Grus
            q = np.hypot(a, c) * (1 + .13 * noise(a * 1.3, b * 0, c * 1.3, seed + 14)); foot = .42 - q * .34 - b + .1 * np.abs(noise(a * 4.6, b * 4.6, c * 4.6, seed + 15)) + .05 * noise(a * 11, b * 11, c * 11, seed + 16); g = np.maximum(g, foot * .8); g = np.minimum(g, R - .06 - np.maximum(np.abs(a), np.abs(c))); F[k:k + 12] = np.clip(g, -.6, .6).reshape(-1, len(y), len(x))
        F[:, 0] = -.1; v, q = nets(F, (-R, y[0], -R), h); q = whole(q, len(v)); out = []
        for keep in (.5, .13, .03, .0075): P, N, T = mesh('n', v, q, keep, 1 if keep < .2 else 0); occ, _ = shade(P, N, T, 1.1, 0.0, rays=22); out.append((P, N, T, np.zeros(len(P)), occ))
        return out
    return make


# ================================================================ Felsrippen: gestufte Baenke, die aus einem Hang treten. Einheit rund 10 m, x bergauf, z am Hang entlang
RISE = .8  # Steigung des Hangs, an dem sie modelliert sind


def rippe(seed, long=2.1, high=1.25, beds=(.09, .3), gap=(.3, .85)):
    def make():
        h = .034 / FINE; x = np.arange(-high / RISE - .75, high / RISE + .7, h, dtype=np.float32); y = np.arange(-high - .35, high + .35, h, dtype=np.float32); z = np.arange(-long - .15, long + .15, h, dtype=np.float32); st = Stone(seed, -high - 1, high + 1, beds, gap); F = np.empty((len(x), len(y), len(z)), np.float32); Y, Z = np.meshgrid(y, z, indexing='ij'); cut = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
        for k in range(0, len(x), 12):
            a, b, c = np.broadcast_arrays(x[k:k + 12][:, None, None], Y[None], Z[None]); a, b, c = a.ravel(), b.ravel(), c.ravel(); wh = b + .07 * noise(a * 1.3, b * 1.1, c * 1.3, seed + 5) + .045 * c + .03 * noise(a * 4, b * 4, c * 4, seed + 6); wz = c + .09 * noise(a * 2, b * 2, c * 2, seed + 7) + .03 * noise(a * 6, b * 6, c * 6, seed + 8); wx = a + .09 * noise(a * 2 + 5, b * 2, c * 2, seed + 9)
            i, (ja, jc), de, dj, (cu, ch, cw) = st.blocks(wx, b, c, wx, wh, wz); rnd = _h(i * 31 + 7, ja, jc + 500, seed); hard = st.hard[i]; mc = c + cw * .8; mb = b + ch
            # wie weit die Bank aus dem Hang tritt: in der Mitte der Rippe kraeftig, zu den Enden hin taucht sie unter
            edge = cut((long - np.abs(mc) - .22 * noise(mb * 2, mb * 0, mc * 1.1, seed + 11)) / .75) * cut((high - np.abs(mb)) / .4); out = -.22 + edge * (.42 + .3 * noise(mc * .8, mb * .9, mc * 0, seed + 12) + .26 * (hard - .5) + .3 * (rnd - .5)) - np.where(rnd > .93, .2, 0)
            g = (a - (mb / RISE - out)) * .8 + .25 * np.minimum(0, cu) ; g = np.minimum(g, (b - (y[0] + .06)) * 2); g -= .028 * np.exp(-(de / .018) ** 2) + .06 * np.exp(-(dj / .024) ** 2)
            g += .045 * noise(a * 3.4, b * 2.4, c * 3.4, seed + 13) + .028 * noise(a * 8, b * 5, c * 8, seed + 14) + .014 * noise(a * 17, b * 14, c * 17, seed + 15)
            # gestuerzte Bloecke auf den Simsen und am Fuss
            q = b - a * RISE; g = np.maximum(g, (.1 * edge + .16 * np.maximum(0, noise(a * 3.1, b * 3.1, c * 3.1, seed + 16) - .2) - .03 - q) * .8 * (edge > .15) - .6 * (edge <= .15)); F[k:k + 12] = np.clip(g, -.5, .5).reshape(-1, len(y), len(z))
        F[:, :, 0] = F[:, :, -1] = F[:, 0] = -.1; F[0] = -.1; v, q = nets(F, (x[0], y[0], z[0]), h); m = v[q].mean(1); q = q[(m[:, 1] - m[:, 0] * RISE > -.42) & (m[:, 0] < x[-1] - .1)]; q = whole(q, len(v), .02); out = []  # was tief im Hang steckt, sieht niemand
        for keep in (.42, .1, .026): P, N, T = mesh('r', v, q, keep, 1 if keep < .2 else 0); occ, _ = shade(P, N, T, .7, rays=22); out.append((P, N, T, np.zeros(len(P)), occ))
        return out
    return make


def technik(store):
    """Einbauten des Felsgangs: Die Arena holt ihre Kuehlluft aus dem Berg. Eine geflickte Gewebeleitung im Scheitel, Kabelbahn, Felsanker mit Stahlbaendern, Schwenklampen, Verteiler mit Druckflaschen. Alles haengt am echten Fels: Jeder Punkt wird mit einem Strahl gesucht."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import tatooine as T
    d = np.load(f'{store}/gang.npz'); tree = BVHTree.FromPolygons([V(p) for p in d['P'].tolist()], d['T'].tolist()); w = T.Work(5); R = w.r
    def rock(o, a):
        h = tree.ray_cast(V(o), V(a).normalized(), 40); return (h[0], h[1] if h[1].dot(V(a)) < 0 else -h[1]) if h[0] is not None else (V(o) + V(a).normalized() * 18, -V(a).normalized())
    def plate(p, n, k=.55):  # Ankerplatte mit Kugelscheibe und Mutter
        q = n.to_track_quat('Y', 'Z').to_matrix().to_4x4(); m = q.copy(); m.translation = p + n * .05; w.m.append(m); w.box(k, .07, k, mat='steel', bevel=.02, ry=R.uniform(-.4, .4)); w.lathe([(0, .2), (.05, .2), (.055, .1), (.14, .07), (.16, .03)], 'iron', 7); w.pop()
    # Anker und Baender, alle 4 m ein Bogen
    for i in range(18):
        z = 2 + i * 4 + R.uniform(-.5, .5); hits = []
        for t in (24, 42, 60, 77, 94, 112, 130, 154): a = math.radians(t + R.uniform(-4, 4)); hits.append(rock((0, 9, z), (math.cos(a), math.sin(a), R.uniform(-.05, .05))))
        for p, n in hits:
            if R.random() < .93: plate(p, n, R.choice((.5, .6, .72)))
        if i % 3 != 1:
            for (p, n), (q, m) in zip(hits, hits[1:]):
                if R.random() < .82: w.beam(p + n * .11, q + m * .11, .34, .035, 'rust' if R.random() < .3 else 'steel', .008)
    # Kuehlluftleitung: Gewebe auf Ringen, dazwischen Durchhang, Flicken, Schellen, Aufhaengung am Fels
    X, Yl = -5.2, 19.4; n = 144; pts = [(X + .35 * math.sin(k / n * 4 * PI), Yl - .16 * abs(math.sin(k / n * 24 * PI)) + .2 * math.sin(k / n * 2 * PI), k / n * 72) for k in range(n + 1)]; w.tube(pts, [1.42 + .1 * math.cos(k * PI) * .5 + .05 * math.sin(k * 1.7 + (k % n) * 0) * (0 < k < n) for k in range(n + 1)], 'cloth2', 22, False)
    for k in range(0, n, 6):
        p = V(pts[k]); m = T.Matrix.Translation(p) @ T.Matrix.Rotation(PI / 2, 4, 'X'); w.lathe([(1.5, -.09), (1.6, -.07), (1.6, .07), (1.5, .09)], 'iron', 22).matrix_world = m
        for sx in (-1, 1): q, _ = rock(p + V((sx * 1.2, 1, 0)), (sx * .35, 1, 0)); w.beam(p + V((sx * 1.3, .9, 0)), q, .05, .05, 'steel', 0)
    for _ in range(13): k = R.randrange(2, n - 6); p = V(pts[k]); a = R.uniform(-.6, PI + .6); m = T.Matrix.Translation(p) @ T.Matrix.Rotation(-a, 4, 'Z') @ T.Matrix.Translation((1.47, 0, 0)); w.box(.05, R.uniform(.7, 1.3), R.uniform(.8, 1.9), mat=R.choice(('cloth', 'hull2', 'ochre')), bevel=.01).matrix_world = m
    for k in (30, 101):  # Abzweig mit Klappe, blaest auf die Piste
        p = V(pts[k]); w.tube([p + V((.6, -.9, 0)), p + V((1.7, -2.1, .2)), p + V((2.6, -2.9, .3))], [.62, .6, .78], 'hull2', 14, False); w.lathe([(.74, -.1), (.86, -.06), (.86, .16), (.74, .2)], 'steel', 16).matrix_world = T.Matrix.Translation(p + V((2.6, -2.9, .3))) @ T.Matrix.Rotation(.8, 4, 'Z')
        for q in range(5): w.box(1.3, .04, .2, mat='iron', bevel=.01, rx=.5).matrix_world = T.Matrix.Translation(p + V((2.65, -2.95, -.2 + q * .25))) @ T.Matrix.Rotation(.8, 4, 'Z') @ T.Matrix.Rotation(.5, 4, 'X')
    # Kabelbahn rechts, Rohre links
    for i in range(24):
        z = 1.5 + i * 3; p, m = rock((0, 9.2, z), (1, .02, 0)); w.beam((16.9, 9, z), p + V((.2, 0, 0)), .12, .16, 'iron'); w.beam((17.3, 9, z), p + V((.1, -1.3, 0)), .09, .09, 'iron'); plate(p + V((0, .1, 0)), m, .42)
    for dx in (0, .9): w.box(.06, .22, 72, 17.05 + dx, 9.2, 36, 'steel', .01)
    w.box(.9, .03, 72, 17.5, 9.1, 36, 'dark', 0)
    for k, (dx, rr, m) in enumerate(((.12, .07, 'rubber'), (.27, .05, 'rubber'), (.42, .09, 'red'), (.6, .06, 'rubber'), (.76, .08, 'teal'))): w.tube([(17.05 + dx + .05 * math.sin(i * 1.3 + k) * (0 < i < 48), 9.2 + .03 * math.sin(i * .9 + k) * (0 < i < 48), i * 1.5) for i in range(49)], rr, m, 6, False)
    for k, (yy, rr, m) in enumerate(((3.1, .24, 'steel'), (3.75, .17, 'brass'))):
        w.tube([(-18.3, yy, 0), (-18.3, yy, 72)], rr, m, 12, False)
        for z in range(3, 72, 6): w.lathe([(rr * 1.05, -.12), (rr * 1.5, -.1), (rr * 1.5, .1), (rr * 1.05, .12)], 'iron', 12).matrix_world = T.Matrix.Translation((-18.3, yy, z + k)) @ T.Matrix.Rotation(PI / 2, 4, 'X')
    for z in range(1, 72, 6): p, m = rock((-10, 3.4, z), (-1, 0, 0)); w.beam((-18.1, 2.75, z), p, .1, .14, 'iron'); w.beam((-18.05, 2.7, z), (-18.05, 4.1, z), .1, .08, 'iron')
    # Verteiler mit Druckflaschen in den Nischen
    for z0, sx in ((22, -1), (57, 1)):
        for q in range(4): x = sx * (18.55 + .1 * (q % 2)); w.at(x, .35, z0 + q * 1.05); w.lathe([(0, 2.75), (.12, 2.74), (.16, 2.5), (.38, 2.25), (.44, 2.0), (.44, .1), (.4, 0), (0, 0)], R.choice(('ochre', 'hull', 'teal', 'red')), 18, bevel=.01); w.lathe([(.46, 1.5), (.48, 1.46), (.48, 1.3), (.46, 1.26)], 'iron', 18); w.tube([(0, 2.7, 0), (0, 3, 0), (-sx * .1, 3.1, .4)], .045, 'brass', 6); w.pop()
        w.box(.5, 1.5, 1.1, sx * 18.5, 1.6, z0 - 1.5, 'hull2', .06); w.box(.06, .5, .7, sx * 18.22, 1.8, z0 - 1.5, 'cool', .01); w.box(.7, .3, 5.6, sx * 18.6, .28, z0 + 1, 'iron', .05); w.beam((sx * 18.3, 2.35, z0 - 2.4), (sx * 18.3, 2.35, z0 + 4.2), .07, .07, 'steel')
    # Schwenklampen am Fels, Leuchtflaeche zeigt dorthin, wohin das gebackene Licht faellt
    for x, y, z, a, power in LAMPS:
        sx = 1 if x > 0 else -1; p, n = rock((0, y + 1.6, z), (sx, .06, 0)); l, t = V((x, y, z)), V(a).normalized(); plate(p, n, 1.0); w.beam(p, l + V((sx * .5, .35, 0)), .16, .2, 'iron'); w.beam(p + V((0, -1.5, 0)), l + V((sx * .9, .2, 0)), .1, .1, 'iron')
        q = (-t).to_track_quat('Y', 'Z').to_matrix().to_4x4(); q.translation = l; w.m.append(q); w.box(1.9, .34, 1.05, 0, .26, 0, 'hull2', .06); w.box(1.7, .06, .86, 0, .02, 0, 'warm' if power > 40 else 'soot', .02)
        for i in range(7): w.box(.05, .26, .95, -.75 + i * .25, .54, 0, 'dark', .01)
        for i in (-1, 1): w.box(.05, .3, 1.15, i * .98, -.02, 0, 'steel', .02); w.box(1.95, .05, .3, 0, -.06, i * .62, 'steel', .01, rx=i * .5)
        w.pop(); w.rope(l + V((sx * .3, .5, .2)), (17.2, 9.3, z + 2) if sx > 0 else p + V((0, 1.5, 1)), .5, .035)
    return w


def lager(store):
    """Einbauten der Auswaschung: Wer den Frachter ausschlachtet, lagert hier. Lichterketten, halb verwehte Erzbehaelter, Planen, eine Seilbahn fuer Schrott."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import tatooine as T
    d = np.load(f'{store}/klamm.npz'); tree = BVHTree.FromPolygons([V(p) for p in d['P'].tolist()], d['T'].tolist()); w = T.Work(9); R = w.r
    def rock(o, a): h = tree.ray_cast(V(o), V(a).normalized(), 60); return h[0] if h[0] is not None else V(o) + V(a).normalized() * 30
    for k in range(4):
        pts = [hang(-30 + i * 3, k) for i in range(21)]; l, r2 = rock(pts[0], (-1, .12, 0)), rock(pts[-1], (1, .12, 0)); w.tube([l] + pts + [r2], .045, 'rubber', 6)
        for i, p in enumerate(pts):
            if i % 2: w.at(p.x, p.y - .5, p.z); w.lathe([(0, .5), (.05, .48), (.07, .3), (.3, .24), (.34, .08), (.3, .06)], 'iron', 12); w.lathe([(0, -.18), (.13, -.12), (.17, .02), (.1, .16), (0, .17)], 'warm', 12); w.pop()
    def container(x, y, z, turn, tip, m, open_=False):  # Erzbehaelter: Sicken, Eckpfosten, Riegel, Kranoesen
        w.at(x, y, z, tip, turn, tip * .6); w.box(2.1, 1.9, 3.3, 0, .95, 0, m, .08)
        for i in range(7): w.box(2.2, 1.5, .16, 0, .95, -1.35 + i * .45, m, .04)
        for a in (-1, 1):
            for b in (-1, 1): w.box(.24, 2.04, .24, a * 1.02, .98, b * 1.62, 'iron', .04); w.box(.3, .16, .3, a * 1.02, 2.02, b * 1.62, 'steel', .03)
            w.box(.1, .12, 3.1, a * 1.1, .3, 0, 'iron', .02)
        for i in (-.5, .5): w.tube([(i, .3, 1.74), (i, 1.7, 1.74)], .045, 'steel', 7); w.box(.3, .1, .1, i, 1, 1.78, 'brass', .02)
        w.box(.9, .4, .03, -.35, 1.35, 1.7, 'cloth2', .01)
        if open_: w.box(1.9, .08, 1.5, 0, 2.3, -1.2, m, .03, rx=-1.05)
        w.pop()
    for z, sx, n in ((13, 1, 3), (33, -1, 2), (50, 1, 2), (66, -1, 3)):
        for q in range(n): container(sx * (33.1 + .25 * (q % 2)), .15 - .3 * R.random(), z + q * 3.7, PI / 2 * 0 + R.uniform(-.14, .14), R.uniform(-.07, .07), R.choice(('ochre', 'red', 'hull2', 'teal')), q == n - 1)
        if n > 2: container(sx * 33.3, 1.95, z + 1.9, R.uniform(-.1, .1), .02, 'hull')
    # Planen an der Wand, mit Stangen und Abspannung
    for z, sx in ((4, 1), (24, -1), (43, -1), (60, 1)):
        a, b = (V((sx * max(33.7, abs(q.x)), q.y, q.z)) for q in (rock((sx * 20, 7.2, z), (sx, .03, 0)), rock((sx * 20, 6.8, z + 6), (sx, .03, 0)))); n = 9  # (nie ueber die Pistenkante bei 32 m)
        for i in range(n):
            t = (i + .5) / n; p = a.lerp(b, t); dx = -sx * 1.5; sag = .3 * math.sin(PI * t); w.box(1.75 + R.uniform(-.2, .05), .04, 6 / n * .98, p.x + dx * .5, p.y - .5 - sag, p.z, 'cloth' if i % 4 else 'ochre', .01, rz=sx * .42)
        for p in (a, b): w.tube([(p.x - sx * 1.5, .1, p.z), (p.x - sx * 1.55, p.y - .8, p.z)], .07, 'iron', 7); w.rope((p.x - sx * 1.55, p.y - .8, p.z), p + V((0, 1.6, 0)), .15, .03)
    # Seilbahn im Scheitel: Laufschiene am Fels, alle 9 m ein Haken, zwei Netze mit Schrott
    pts = [(9 + .5 * math.sin(i / 24 * 2 * PI), 20.2, i * 3) for i in range(25)]
    for a, b in zip(pts, pts[1:]): w.beam(a, b, .22, .42, 'iron', .02); w.beam(V(a) + V((0, -.24, 0)), V(b) + V((0, -.24, 0)), .5, .07, 'rust', .01)
    for i in range(0, 24, 2): q = rock(V(pts[i]), (.05, 1, 0)); w.beam(pts[i], q, .1, .1, 'steel', 0); w.beam(pts[i], rock(V(pts[i]), (.5, 1, .1)), .07, .07, 'steel', 0)
    for i in (5, 17):
        p = V(pts[i]); w.box(.7, .5, .9, p.x, p.y - .55, p.z, 'ochre', .06); w.tube([p + V((0, -.8, 0)), p + V((0, -2.6, 0))], .05, 'steel', 6); c = p + V((0, -3.9, 0))
        for _ in range(12): m = R.choice(('hull', 'hull2', 'rust', 'steel', 'red')); w.box(R.uniform(.4, 1.5), R.uniform(.08, .5), R.uniform(.4, 1.4), c.x + R.uniform(-.7, .7), c.y + R.uniform(-.6, .7), c.z + R.uniform(-.7, .7), m, .04, R.uniform(-1, 1), R.uniform(0, 3), R.uniform(-1, 1))
        for a in range(10): t = a / 10 * 2 * PI; w.rope(p + V((0, -2.6, 0)), c + V((math.cos(t) * 1.25, -.2, math.sin(t) * 1.25)), .0, .03, 'webbing' if 'webbing' in T.MI else 'cloth2', 4); w.rope(c + V((math.cos(t) * 1.25, -.2, math.sin(t) * 1.25)), c + V((0, -1.3, 0)), .12, .03, 'cloth2', 4)
    return w


FELS = {'gang': gang, 'klamm': klamm, 'rippe_0': rippe(61), 'rippe_1': rippe(68, 1.7, 1.45, (.14, .42), (.4, 1.1)), 'rippe_2': rippe(75, 2.4, .95, (.07, .22), (.25, .7)), 'nadel_0': nadel(3, 4.6, .52, .28, (.03, -.02)), 'nadel_1': nadel(8, 3.1, .74, .16, (0, .02), (.5, -.35, .4, 1.9)), 'nadel_2': nadel(14, 5.4, .46, .2, (-.02, .03)), 'nadel_3': nadel(21, 3.6, .5, .26, (.05, 0)), 'nadel_4': nadel(27, 2.6, .92, .08, (0, 0), (-.55, .3, .5, 2.2), .62), 'nadel_5': nadel(33, 4.1, .58, .26, (-.04, -.03), (.45, .5, .34, 2.7)), 'nadel_6': nadel(40, 3.3, .66, .12, (.02, .05), None, .5), 'nadel_7': nadel(47, 5.0, .54, .18, (.015, .02), (-.5, -.42, .36, 3.4))}


def picture(path, P, T, inside=False, lamps=()):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 1100, 640; me = bpy.data.meshes.new('p'); me.from_pydata([(p[0], -p[2], p[1]) for p in P.tolist()], [], T.tolist()); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50)); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.42, .25, .14, 1); b.inputs['Roughness'].default_value = .95; me.materials.append(m)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.clip_end = 900; wd = bpy.data.worlds.new('w'); wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; sc.world = wd
    if inside:
        cam.location = (3, -2, 4.2); cam.rotation_euler = (V((-1, -40, 6.5)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 22; bg.inputs[1].default_value = .12
        for x, y, z, a, i in lamps: l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SPOT')); l.data.energy = i * 420; l.data.spot_size = 2.5; l.data.spot_blend = .9; l.data.color = (1, .8, .58); l.location = (x, -z, y); l.rotation_euler = V((a[0], -a[2], a[1] or -1)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(l)
    elif P[:, 1].min() < -.8:  # Felsrippe: von der Talseite
        cam.location = (-5.2, -2.6, .9); cam.rotation_euler = (V((0, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 40; bg.inputs[0].default_value = (.5, .62, .8, 1); bg.inputs[1].default_value = .6; sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 4.5; sun.data.angle = .01; sun.rotation_euler = (.7, -.55, .2); bpy.context.collection.objects.link(sun)
    else:
        hi = float(P[:, 1].max()); cam.location = (hi * .95, -hi * 1.35, hi * .42); cam.rotation_euler = (V((0, 0, hi * .46)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 38; bg.inputs[0].default_value = (.5, .62, .8, 1); bg.inputs[1].default_value = .6; sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 4.5; sun.data.angle = .01; sun.rotation_euler = (.95, .1, -.5); bpy.context.collection.objects.link(sun)
    sc.render.filepath = path; sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(FELS); pics = a[a.index('--bild') + 1] if '--bild' in a else None; FINE = float(a[a.index('--fein') + 1]) if '--fein' in a else 1.0; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); r = FELS[name](); levels = r if isinstance(r, list) else [r]; size = 0
        for k, (P, N, T, lit, occ) in enumerate(levels): z = pack(P, N, T, np.clip(lit, 0, 1), occ); size += len(z); open(f'{store}/{name}{f".{k}" if len(levels) > 1 else ""}.bin', 'wb').write(z)
        P, N, T, lit, occ = levels[0]; np.savez(f'{store}/{name}.npz', P=P, T=T, N=N); print(f'{name:10} {len(P):7} Ecken {len(T):7} Dreiecke {size // 1024:5} kB, Licht bis {float(np.max(lit)):.2f}, {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); picture(f'{pics}/{name}.jpg', P, T, name in ('gang', 'klamm'), LAMPS if name == 'gang' else LAMPS1)
    done = {f[:-4]: base64.b64encode(squeeze(open(f'{store}/{f}', 'rb').read())).decode() for f in sorted(os.listdir(store)) if f.endswith('.bin')}; json.dump({'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} Netze, {os.path.getsize(out) // 1024} kB', flush=True)
