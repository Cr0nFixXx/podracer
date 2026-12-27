// Shared animated exhausts, hinged brakes and attachment points in engine space.
import * as THREE from 'three';
import { PartBuilder, M4, cyl, cylCount, flameGeo, foil, lathe, prof, radial, rbox, sphere, torus, tube, tubeCounts, type MatKey } from './podKit';
import { MAT, MB, fillet, v3, type Mat, type P2, type ProfPt } from './forge';


const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;


// ------------------------------------------------------------------ flange rings (3A-5e)
/** Radial depth of a flange ring (the open lip below the outer cylinder). */
export const RING_DEPTH = 0.065;
/** The old flange ring of the foundry engines (`cryofan`, `triad`, `gyre`): an open U-shaped strip, two flat faces and the outer cylinder, 6 n triangles.
 *  It stays the part below stage 24, bit for bit. */
export const oldRing = (r: number, z: number, w: number, n: number, mode = 0) => lathe(prof([
  [r - RING_DEPTH, z - w / 2], [r, z - w / 2, 1], [r, z + w / 2, 1], [r - RING_DEPTH, z + w / 2],
]), n, mode);
/** Profile rows of the forge ring along its axis a = -z, listed from the +z face to the -z face (the old list reversed: the forge turns the faces to the other
 *  side than `podKit.lathe` for the same direction). Both outer edges get one chamfer (`c` = 0.3 w, at most 12 mm) with edge marks.
 *  `hi` (24 to 39) stays lean: 6 rows, 10 n triangles against the old 6 n. Budget: Nautil carries 40 of these rings and stood at 71.470 of 70.000 on Hoch with the
 *  richer first draft, the later steps (hulls, lines, fins) need the reserve. `ultra` (from 40) adds short guard rows (4 mm) that keep the flat face and the cylinder flat,
 *  because the forge takes its normals from the neighbouring rows, and turns the chamfer into a quarter circle: up to 12 rows, 22 n triangles.
 *  Outer size as the old ring: radius r, faces at z +- w/2, lip down to r - 0.065. */
export function flangeProfile(r: number, z: number, w: number, ultra: boolean): ProfPt[] {
  const D = RING_DEPTH, c = Math.min(0.012, w * 0.3), g = 0.004;
  // one corner: the face plane at a = af, the cylinder at radius r; s = +1 walks from the +z face into the ring, -1 from the -z face
  const corner = (af: number, s: 1 | -1): ProfPt[] => {
    const o: ProfPt[] = [];
    if (ultra && D - c > 0.02) o.push({ a: af, r: r - c - g });
    o.push({ a: af, r: r - c, e: 0.6 });
    if (ultra) o.push({ a: af + s * 0.2929 * c, r: r - 0.2929 * c, e: 0.6 });
    o.push({ a: af + s * c, r, e: 0.6 });
    if (ultra && w - 2 * c > 0.03) o.push({ a: af + s * (c + g), r });
    return o;
  };
  const top = -(z + w / 2), bot = -(z - w / 2);
  return [{ a: top, r: r - D }, ...corner(top, 1), ...corner(bot, -1).reverse(), { a: bot, r: r - D }];
}
const RING_MAT: Partial<Record<MatKey, Mat>> = { hull: MAT.ivory, steel: MAT.steel, chrome: MAT.chrome, copper: MAT.copper, glow: MAT.heat, dark: MAT.iron };
/** Flange rings of one engine, staged by the racer's `seg` like `couplers` (`hi` = 24, `ultra` = 40). Below 24 every `add` is the old `pb.add(key, ring(...))` at the
 *  same place in the same order, bit for bit. From 24 the rings of one material go into one forge part (one bucket, one `addForge`), written by `done()`:
 *  call it once before the engine's `pb.build()`. `n` is the circumferential count of the ring (the racer's `seg`, or the fixed 12 / 16 / 20 of `gyre`),
 *  `stage` only picks the stage. */
export function flanges(pb: PartBuilder, stage: number) {
  const hi = stage >= 24, ultra = stage >= 40, acc = new Map<MatKey, MB>();
  return {
    add(key: MatKey, r: number, z: number, w: number, n: number) {
      if (!hi) { pb.add(key, oldRing(r, z, w, n)); return; }
      let mb = acc.get(key);
      if (!mb) acc.set(key, mb = new MB(1, 1024).use(RING_MAT[key] ?? MAT.iron));
      mb.lathe(flangeProfile(r, z, w, ultra), n);
    },
    done() { for (const [key, mb] of acc) pb.addForge(key, mb.build()); acc.clear(); },
  };
}

// ------------------------------------------------------------------ revolved hulls (3A-5f)
/** Rounding of the forge hull turns: `hi` (24 to 39) 10 mm with 2 arc steps, `ultra` (from 40) 8 mm with 4. `fillet` keeps every arc inside the old corner (a convex corner
 *  moves in by at most a quarter of the radius times the turn, a concave one fills by about the same, so the hull stays within 3 mm of the old outline) and marks
 *  convex edges for wear (`e` 0.9) and concave ones for dirt (`c` 0.8). */
export const HULL_FILLET = { hi: { r: 0.010, n: 2 }, ultra: { r: 0.008, n: 4 } } as const;
/** Forge profile of a revolved hull: `rows` are listed exactly as the old `lathe(rows, n, mode)` took them (`{ z, r }`, running towards +z, the old call lists them
 *  `.reverse()`d). The forge turns about a = -z and turns its faces to the other side for the same direction, so the list is reversed and mapped to `[-z, r]`;
 *  the outside then lies left of the direction of travel, which is what `fillet` assumes when it tells convex from concave. */
export function hullProfile(rows: { z: number; r: number }[], stage: number, lean = false): ProfPt[] {
  const pts = [...rows].reverse().map((q): P2 => [-q.z, q.r]);
  // 3A-5j: the lean mode (Hoch only, 24 to 39) is one chamfer step per corner without guard rows, 2 rows per corner instead of 5; from 40 it changes nothing
  if (lean && stage < 40) return fillet(pts, HULL_LEAN.r, HULL_LEAN.n, false);
  const f = stage >= 40 ? HULL_FILLET.ultra : HULL_FILLET.hi;
  return fillet(pts, f.r, f.n);
}
/** The lean rounding of 3A-5j for long thin parts that would not fit the Hoch budget with the full one (the four vanes of `gyre`): 10 mm, one arc step (a chamfer), no guard rows. */
export const HULL_LEAN = { r: 0.010, n: 1 } as const;
/** A profile row as the old `lathe` took it; `hard` (3A-5h) is a crease: the old call doubled the row with two normals (see `prof(..., 1)`). */
export type HullRow = { z: number; r: number; hard?: boolean };
/** Forge pieces of a revolved hull (3A-5h): the profile is cut at every `hard` row (not at the two ends) and each piece is rounded on its own, so the crease stays a crease
 *  (the forge takes the normal of a row from its neighbours, an end row has one side only) while every other corner becomes an arc. Without `hard` rows this is
 *  exactly `[hullProfile(rows, stage)]`. The pieces share the crease row, so the surface stays closed. */
export function hullPieces(rows: HullRow[], stage: number, lean = false): ProfPt[][] {
  const cuts: HullRow[][] = []; let cur: HullRow[] = [];
  rows.forEach((q, i) => { cur.push(q); if (q.hard && i > 0 && i < rows.length - 1) { cuts.push(cur); cur = [q]; } });
  cuts.push(cur);
  return cuts.map(c => hullProfile(c, stage, lean));
}
/** Revolved hull parts of one engine, staged by the racer's `seg` like `flanges` (`hi` = 24, `ultra` = 40). Below 24 every `add` is the old
 *  `pb.add(key, lathe(rows, n, mode))` at the same place in the same order, bit for bit. From 24 the parts of one material and one paint mode go into one forge part
 *  (cast iron with a little cavity for `dark`, the bucket's material otherwise), written by `done()`: call it once before the engine's `pb.build()`.
 *  The old call smoothed every row (no `hard` points), so its corners were blurred; the forge builds real arcs there. Outer size and ends as the old part. */
export function hullTurns(pb: PartBuilder, stage: number) {
  const hi = stage >= 24, acc = new Map<string, { key: MatKey; mode: number; mb: MB }>();
  return {
    /** `phi0` / `len` (3A-5g): a part of the circle, as the old `lathe(rows, n, mode, phiStart, phiLen)` took it (`phi` from +y towards +x). Without them a full turn.
     *  The forge turns about a = -z from +x towards +y, so the same arc is `th` = pi/2 - phi: `t0` = pi/2 - phi0 - len, `t1` = pi/2 - phi0. `n` columns exactly (`minSeg` 2). */
    add(key: MatKey, rows: HullRow[], n: number, mode = 0, phi0?: number, len?: number, lean = false) {
      if (!hi) { pb.add(key, lathe(rows.map(q => ({ ...q, hard: !!q.hard })), n, mode, phi0, len)); return; }
      const id = `${key}:${mode}`;
      let e = acc.get(id);
      if (!e) acc.set(id, e = { key, mode, mb: new MB(1, 2048).use(RING_MAT[key] ?? MAT.iron, 0, key === 'dark' ? 0.25 : 0) });
      // 3A-5h: `hard` rows cut the profile into pieces (a crease stays sharp); without them one piece, as in 3A-5f / 3A-5g
      for (const piece of hullPieces(rows, stage, lean)) {
        if (phi0 === undefined) e.mb.lathe(piece, n);
        else e.mb.lathe(piece, n, { t0: HALF - phi0 - (len ?? 0), t1: HALF - phi0, minSeg: 2 });
      }
    },
    done() { for (const e of acc.values()) pb.addForge(e.key, e.mb.build(), undefined, e.mode); acc.clear(); },
  };
}

// ------------------------------------------------------------------ shared pieces
/** Animated nozzle petals (petalMaterial): every vertex carries its petal's outward direction (aPet.xy) and how far it moves when
 *  the nozzle is wide open (aPet.z: 0 at the hinge, `swing` at the tip). */
export function petalsFrom(pos: number[], pet: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPet', new THREE.Float32BufferAttribute(pet, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = g.toNonIndexed(); g.dispose(); return out;
}
/** Round exhaust nozzle base: dark throat, glowing core, steel rim, flames (bespoke petals built in `podNozzles.ts`).
 *  Staged by `seg` like `bellyStrip`, `couplers` and `cablePylon` (`hi` = 24). Below 24 the old primitives stay, bit for bit.
 *  From 24 the forge builds the throat (`dark`), the glow ring (`glow`), the rim (`steel`) and, with `hi`, the copper ring (3A-5d) with **exactly the old triangle count**:
 *  Gasvaro carries six nozzles and has 664 triangles left on Ultra with every kit (about 110 per nozzle on Hoch), Aurora 416 on Hoch, so nothing may grow.
 *  The throat is three lathes (flat disc, smooth cone with the soft junction at 0.81, flat step) instead of one with two duplicated crease rows: the same four strips,
 *  the creases stay creases. The glow disc and the injector ring stay the old plain parts (the forge cylinder is filleted, about four times the triangles).
 *  Outer sizes and the return values are those of the old part in every stage. */
export function roundNozzle(pb: PartBuilder, rN: number, z0: number, L: number, seg: number, hi: boolean) {
  const zi = z0 + 0.07 * L; // throat plane
  if (seg < 24) {
    pb.add('dark', lathe(prof([[0, zi], [rN * 0.78, zi, 1], [rN * 0.81, zi - 0.01 * L], [rN * 0.89, z0, 1], [rN, z0]]), seg, 0));
    pb.add('glow', new THREE.CircleGeometry(rN * 0.68, seg).rotateY(Math.PI).translate(0, 0, zi - 0.01));
    pb.add('glow', torus(rN * 0.81, rN * 0.024, 6, seg), M4.t(0, 0, z0 + 0.035 * L));
    pb.add('steel', torus(rN * 1.01, rN * 0.04, 6, seg), M4.t(0, 0, z0 + 0.005 * L));
    if (hi) pb.add('copper', torus(rN * 1.04, rN * 0.03, 6, seg), M4.t(0, 0, z0 + 0.055 * L));
  } else {
    // lathe axis a = -z (see `couplers`); a ring in the xy plane at height z has `a` = -z
    const throat = new MB(1, 1024).use(MAT.burnt, 0, 0.25), glow = new MB(1, 512).use(MAT.heat), rim = new MB(1, 512).use(MAT.steel), cu = new MB(1, 512).use(MAT.copper);
    const a0 = -zi, a1 = -(zi - 0.01 * L), a2 = -z0;
    // listed from the rim inwards: the forge turns the faces to the other side than `podKit.lathe` for the same direction (measured: signed volume and mean normal flip otherwise)
    throat.lathe([{ a: a0, r: rN * 0.78, e: 0.6 }, { a: a0, r: 0 }], seg);
    throat.lathe([{ a: a2, r: rN * 0.89, e: 0.6 }, { a: a1, r: rN * 0.81 }, { a: a0, r: rN * 0.78, e: 0.6 }], seg);
    throat.lathe([{ a: a2, r: rN, e: 0.6 }, { a: a2, r: rN * 0.89 }], seg);
    glow.torus(rN * 0.81, rN * 0.024, -(z0 + 0.035 * L), seg, 6);
    rim.torus(rN * 1.01, rN * 0.04, -(z0 + 0.005 * L), seg, 6);
    pb.addForge('dark', throat.build());
    pb.add('glow', new THREE.CircleGeometry(rN * 0.68, seg).rotateY(Math.PI).translate(0, 0, zi - 0.01));
    pb.addForge('glow', glow.build());
    pb.addForge('steel', rim.build());
    if (hi) { cu.torus(rN * 1.04, rN * 0.03, -(z0 + 0.055 * L), seg, 6); pb.addForge('copper', cu.build()); }
  }
  if (hi) pb.add('copper', radial(() => cyl(rN * 0.02, rN * 0.03, rN * 0.1, 6).rotateX(HALF).translate(0, rN * 0.95, z0 + 0.085 * L), 12)); // injector ring
  const rn = rN * 0.68;
  return {
    petals: new THREE.BufferGeometry(),
    flameOuter: flameGeo(rn, L * 0.75, Math.max(12, Math.round(seg * 0.5))), flameCore: flameGeo(rn * 0.42, L * 0.38, 12), flameZ: zi - 0.02, exhaustZ: z0 - 0.12 * L,
  };
}
/** Recessed tow socket with a load-spreading saddle, tapered gland and compression collar.
 *  Staged by `seg` like `bellyStrip` and `couplers` (`hi` = 24, `ultra` = 40). Below 24 the old primitives stay, bit for bit.
 *  From 24 the forge builds the socket (`dark`), the gland (`steel`), the compression collar (`chrome`) and the tail (`dark`) with chamfers (3A-5c); the two cheeks
 *  (12 triangles each) and the two pins stay the old plain boxes and hexagon cylinders in every stage. From 40 the round parts have twice the sides.
 *  Why so lean: the budgets (`Hoch` = 1.2 x the models before part 3, `Ultra` 250.000 with every kit) leave Gasvaro, which carries six of these, about 190
 *  triangles per pylon on `Hoch` and about 400 on `Ultra` with kit 8. The forge cheeks (108 each), eight-sided pins and four bolts did not fit and were dropped.
 *  Outer sizes and the return values (`py`, `pylon`) are those of the old part in every stage. `seg` defaults to the finest stage. */
export function cablePylon(pb: PartBuilder, topR: number, z: number, seg = 40) {
  const y = topR + 0.176;
  const ret = { py: y + 0.157, pylon: V(0, y, z - 0.264) };
  const cheeks = () => {
    for (const s of [-1, 1]) {
      pb.add('steel', rbox(0.107, 0.184, 0.655, 0.01), M4.trs(0.164*s, topR + 0.12, z + 0.049, -0.085, 0, 0.24*s));
      pb.add('chrome', cyl(0.045, 0.045, 0.061, 6), M4.t(0.186*s, topR + 0.193, z + 0.202));
    }
  };
  if (seg < 24) {
    pb.add('dark', rbox(0.53, 0.162, 0.798, 0.025), M4.t(0, topR + 0.026, z + 0.06));
    cheeks();
    pb.add('steel', cyl(0.156, 0.124, 0.46, 10).rotateX(HALF), M4.t(0, y, z));
    pb.add('chrome', torus(0.128, 0.026, 5, 10), M4.t(0, y, z - 0.179));
    pb.add('dark', cyl(0.109, 0.079, 0.214, 9).rotateX(HALF), M4.t(0, y, z - 0.283));
    return ret;
  }
  const ultra = seg >= 40, c = ultra ? 0.008 : 0.012;
  const cast = new MB(1, 512).use(MAT.iron, 0, 0.25), steel = new MB(1, 512).use(MAT.steel), chrome = new MB(1, 512).use(MAT.chrome);
  // socket: the old rounded box (0.53 x 0.162 x 0.798) with one chamfer segment
  cast.at(0, topR + 0.026, z + 0.06); cast.box(0.53, 0.162, 0.798, ultra ? 0.014 : 0.025, 1); cast.pop();
  cheeks();
  // gland (tapered, 0.156 at +z to 0.124 at -z, 0.46 long) and tail (0.109 to 0.079, 0.214 long): lathe axis a = -z measured from the part origin,
  // the first corner on -y like the old cylinders. The gland is chamfered at the front end only (the back end sits behind the collar), the tail has no cap at the
  // end inside the gland.
  const g0 = -0.23, g1 = 0.23, ra = 0.156, rb = 0.124, kg = (rb - ra) / (g1 - g0);
  const gland: ProfPt[] = [{ a: g0, r: 0 }, { a: g0, r: ra - c }, { a: g0 + c, r: ra + kg * c, e: 0.6 }, { a: g1, r: rb }, { a: g1, r: 0 }];
  const t0 = 0.176, t1 = 0.39, r0 = 0.109, r1 = 0.079, kt = (r1 - r0) / (t1 - t0);
  const tail: ProfPt[] = [{ a: t0, r: r0 }, { a: t1 - c, r: r1 - kt * c }, { a: t1, r: r1 - c, e: 0.6 }, { a: t1, r: 0 }];
  steel.at(0, y, z, 0, 0, -HALF); steel.lathe(gland, ultra ? 20 : 10); steel.pop();
  cast.at(0, y, z, 0, 0, -HALF); cast.lathe(tail, ultra ? 18 : 9); cast.pop();
  // compression collar behind the gland (ring in the xy plane, centre 0.179 behind the part plane); `MB.torus` has at least 6 tube segments
  chrome.at(0, y, z); chrome.torus(0.128, 0.026, 0.179, ultra ? 16 : 10, 6); chrome.pop();
  pb.addForge('dark', cast.build());
  pb.addForge('steel', steel.build());
  pb.addForge('chrome', chrome.build());
  return ret;
}
/** Induction couplers of the energy binder on both flanks (the bolt anchors at the one that faces the partner engine).
 *  Staged by `seg` like `bellyStrip` (`hi` = 24, `ultra` = 40). Below 24 the old primitives stay, bit for bit.
 *  From 24 the forge builds all three parts of a flank (3A-5b): a chamfered cast housing, the copper ring and a glow dome, about as many triangles as before.
 *  From 40 with a stepped housing (flange, chamfers, a flat step face with six bolts) and finer ring and dome. Every stage stays inside the old
 *  outer shape (the cone `r(a) = 0.19 s - 0.4 (a + 0.03 s)` along the flank axis `a`, ring to `a` = 0.084 s, dome apex at 0.15 s), so the hull stays.
 *  The forge axis points outward on both flanks (a pure turn by -sd * 90 degrees about Y, no mirror). `seg` defaults to the finest stage. */
export function couplers(pb: PartBuilder, x: number, y: number, z: number, s: number, seg = 40) {
  if (seg < 24) {
    for (const sd of [-1, 1]) {
      pb.add('dark', cyl(0.15 * s, 0.19 * s, 0.1 * s, 10), M4.trs(sd * (x + 0.02 * s), y, z, 0, 0, sd * -HALF));
      pb.add('copper', torus(0.13 * s, 0.024 * s, 5, 12), M4.trs(sd * (x + 0.06 * s), y, z, 0, HALF, 0));
      pb.add('glow', sphere(0.075 * s, 8, 6), M4.t(sd * (x + 0.075 * s), y, z));
    }
    return;
  }
  const ultra = seg >= 40, k = (v: number) => v * s, ch = k(0.012);
  const house = new MB(1, ultra ? 4096 : 512).use(MAT.iron, 0, 0.25);
  const ring = new MB(1, ultra ? 1024 : 256).use(MAT.copper);
  const lens = new MB(1, ultra ? 1024 : 256).use(MAT.lampTeal);
  // housing profile along the flank axis a (outward), radius r: the same ten-sided frustum, 0.19 s at the hull down to 0.15 s at a = 0.07 s
  const body: ProfPt[] = ultra
    ? [{ a: k(-0.03), r: 0 }, { a: k(-0.03), r: k(0.19) }, { a: k(-0.008), r: k(0.1812) }, { a: 0, r: k(0.172), e: 0.6 }, { a: 0, r: k(0.153) }, { a: k(0.062), r: k(0.1505) }, { a: k(0.07), r: k(0.1425), e: 0.6 }, { a: k(0.07), r: 0 }]
    : [{ a: k(-0.03), r: 0 }, { a: k(-0.03), r: k(0.19) }, { a: k(0.07) - ch, r: k(0.15) + 0.4 * ch, e: 0.6 }, { a: k(0.07), r: k(0.15) - ch, e: 0.6 }, { a: k(0.07), r: 0 }];
  // glow dome: the part of the old sphere (centre a = 0.075 s, radius 0.075 s) that stands out of the housing top at a = 0.07 s
  const f0 = Math.asin(-0.005 / 0.075), steps = ultra ? 8 : 4, dome: ProfPt[] = [{ a: k(0.07), r: 0 }];
  for (let i = 0; i <= steps; i++) { const f = f0 + ((Math.PI / 2 - f0) * i) / steps; dome.push({ a: k(0.075 + 0.075 * Math.sin(f)), r: i === steps ? 0 : k(0.075 * Math.cos(f)) }); }
  for (const sd of [-1, 1]) {
    for (const m of [house, ring, lens]) m.at(sd * x, y, z, 0, -sd * HALF, 0);
    house.lathe(body, ultra ? 20 : 10);
    ring.torus(k(0.13), k(0.024), k(0.06), ultra ? 28 : 12, ultra ? 8 : 5);
    lens.lathe(dome, ultra ? 16 : 8);
    if (ultra) {
      // six bolt heads on the flat step face (a = 0, between the neck at 0.153 s and the chamfer at 0.172 s), heads pointing outward
      house.use(MAT.steel);
      for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.26; house.bolt(v3(Math.cos(t) * k(0.1625), Math.sin(t) * k(0.1625), 0), v3(0, 0, -1), k(0.0055)); }
      house.use(MAT.iron, 0, 0.25);
    }
    for (const m of [house, ring, lens]) m.pop();
  }
  pb.addForge('dark', house.build());
  pb.addForge('copper', ring.build());
  pb.addForge('glow', lens.build());
}

/** Belly repulsor: dark plate with a glow strip. Stage by `seg`, as in the engine builders (`hi` = 24, `ultra` = 40). Below 24 the old `rbox` pair stays, bit for bit.
 *  From 24 the forge builds it (3A-5a, the first engine part moved over): a chamfered cast plate and a chamfered repulsor lens, nearly as many triangles as before.
 *  From 40 with a finer bevel and two bolt rows in the margins beside the strip. The outer sizes are those of the old pair in every stage, so the hull stays
 *  (the bolt heads reach 1 cm below the underside, the hull tolerance is 2 cm). `seg` defaults to the finest stage. */
export function bellyStrip(pb: PartBuilder, w: number, len: number, y: number, z: number, seg = 40) {
  if (seg < 24) {
    pb.add('dark', rbox(w, 0.1, len, 0.03), M4.t(0, y - 0.03, z));
    pb.add('glow', rbox(w * 0.6, 0.035, len * 0.88, 0.01), M4.t(0, y - 0.09, z));
    return;
  }
  const ultra = seg >= 40, nb = ultra ? 2 : 1;
  const plate = new MB(1, ultra ? 2048 : 256).use(MAT.iron, 0, 0.25).box(w, 0.1, len, 0.012, nb);
  if (ultra) {
    // the strip is 0.6 w wide, so each margin is 0.2 w: the bolts sit in its middle, heads down (the plate's underside is y = -0.05 in part space)
    const r = Math.min(0.011, Math.max(0.006, w * 0.044)), n = Math.min(7, Math.max(2, Math.round(len / 0.22)));
    plate.use(MAT.steel);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) plate.bolt(v3(s * w * 0.4, -0.05, ((i + 0.5) / n - 0.5) * len * 0.92), v3(0, -1, 0), r);
  }
  pb.addForge('dark', plate.build(), M4.t(0, y - 0.03, z));
  const lens = new MB(1, 512).use(MAT.repulsor).box(w * 0.6, 0.035, len * 0.88, 0.008, nb);
  pb.addForge('glow', lens.build(), M4.t(0, y - 0.09, z));
}

// ------------------------------------------------------------------ open lines (3A-5k)
/** The hoses and pipes of the foundry engines (`cryofan`, `triad`, `gyre`): a smooth `CatmullRomCurve3` through a few points, open at both ends (the ends sit
 *  inside sockets or couplers). Below `seg` 24 it is the old `tube` call, bit for bit. From 24 the same path goes through the forge (`MB.tube`, no caps):
 *  the path steps `n` and ring segments `nr` come from `tubeCounts`, the samples are the very points `TubeGeometry` takes (`getPointAt(i / n)`), so
 *  the triangle count is the old one on every stage, the surface area differs by less than 0.2 % and the hose carries the vertex contract (edge, cavity,
 *  heat, material) for 3B. Caps would cost 64 to 120 triangles a line (measured in session 14) and are not wanted: nobody sees the ends.
 *  The texture runs around the hose in `u` now (the old tube ran it along), a change of pattern only. */
export function lineTube(pb: PartBuilder, key: 'copper' | 'rubber' | 'steel' | 'chrome', pts: THREE.Vector3[], r: number, segs: number, radial: number, seg: number, m?: THREE.Matrix4) {
  if (seg < 24) { pb.add(key, tube(pts, r, segs, radial), m); return; }
  const { n, nr } = tubeCounts(r, segs, radial);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const path: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) path.push(curve.getPointAt(i / n));
  pb.addForge(key, new MB(1, (n + 1) * (nr + 1)).use(MAT[key]).tube(path, r, nr, { cap: false }).build(), m);
}

// ------------------------------------------------------------------ boxes and fins (3A-5k-2b)
/** What the old `rbox` makes of a box `w x h x d` with corner radius `r`: below 8.5 cm in the smallest side or with a radius under 1.4 cm a plain `BoxGeometry` (12 triangles),
 *  otherwise a rounded box with ONE segment (a single chamfer, 108 triangles; the foundry engines never pass `seg`). `b` is that chamfer. One decision for `lineBox` and the test. */
export const boxPlan = (w: number, h: number, d: number, r = 0.04): { plain: boolean; b: number } => {
  const minDim = Math.min(w, h, d);
  return minDim < 0.085 || r < 0.014 ? { plain: true, b: 0 } : { plain: false, b: Math.max(0.004, Math.min(r, minDim * 0.45)) };
};

/** A box of the foundry engines (`cryofan`, `triad`, `gyre`): the old `rbox` call. Below `seg` 24 it is that call bit for bit (`rx` = the old `.rotateX(rx)` on the geometry).
 *  From 24 the same box goes through the forge (`MB.box`, `n` = 1 chamfer or the plain `n` = 0 box from 3A-5k-2a): **the same triangles on every stage** (108 or 12, measured in
 *  session 15), the same size and volume, and the vertex contract (edge, cavity, heat, material) for 3B. `r` is the old corner radius (default of `rbox`, 0.04). */
export function lineBox(pb: PartBuilder, key: MatKey, dim: [number, number, number], seg: number, m?: THREE.Matrix4, o: { r?: number; rx?: number } = {}) {
  const [w, h, d] = dim, r = o.r ?? 0.04, rx = o.rx ?? 0;
  if (seg < 24) { const g = rbox(w, h, d, r); if (rx) g.rotateX(rx); pb.add(key, g, m); return; }
  const { plain, b } = boxPlan(w, h, d, r);
  const geo = new MB(1, plain ? 32 : 128).use(RING_MAT[key] ?? MAT.iron).box(w, h, d, b, plain ? 0 : 1).build();
  pb.addForge(key, geo, rx ? (m ? m.clone() : new THREE.Matrix4()).multiply(new THREE.Matrix4().makeRotationX(rx)) : m);
}

/** The bevel of the old fin (`foil(…, 0.012)`): `ExtrudeGeometry` pushes the walls 1.2 cm out from the outline and keeps the outline itself on the two faces. */
export const FIN_BEVEL = 0.012;

/** The outline `pts` pushed outwards by `d` (mitre at every corner, the mitre length capped at `limit * d` so a sharp tip does not grow a spike; `ExtrudeGeometry` caps its
 *  bevel at the square root of two, and so does the default here: a right-angle corner keeps its full mitre, a tip under 90 degrees is cut back to that length). Either winding. */
export function growPolygon(pts: [number, number][], d: number, limit = Math.SQRT2): [number, number][] {
  const N = pts.length;
  let ar = 0;
  for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N]; ar += p[0] * q[1] - q[0] * p[1]; }
  const s = ar >= 0 ? 1 : -1;
  const nrm = (p: [number, number], q: [number, number]): [number, number] => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [s * dy / l, -s * dx / l]; };
  return pts.map((q, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], n1 = nrm(a, q), n2 = nrm(q, b);
    const k = Math.max(1e-6, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    let vx = (n1[0] + n2[0]) / k, vy = (n1[1] + n2[1]) / k;
    const len = Math.hypot(vx, vy);
    if (len > limit) { vx *= limit / len; vy *= limit / len; }
    return [q[0] + vx * d, q[1] + vy * d];
  });
}

/** A thick fin of the foundry engines: the old `foil(points, depth, 0.012).rotateY(-pi / 2)`. Below `seg` 24 that call bit for bit (`mode` = the old fourth argument of `pb.add`, 3 for the
 *  secondary paint channel). From 24, **only where the old foil is a plain extrusion** (`depth` over 0.32, or under 0.018: the thin tapered foil stays old), the forge extrusion
 *  (`MB.extrude`): the outline pushed out by the old bevel (`growPolygon`) so walls and faces land where the old ones were, corners rounded, a chamfer of the same 1.2 cm on both faces,
 *  and the vertex contract for 3B. It costs more than the old part (176 to 326 triangles against 28 to 52, measured in session 15). */
export function lineFin(pb: PartBuilder, key: MatKey, pts: [number, number][], depth: number, seg: number, m?: THREE.Matrix4, mode = 0) {
  if (seg < 24 || !(depth > 0.32 || depth < 0.018)) { pb.add(key, foil(pts, depth, FIN_BEVEL).rotateY(-HALF), m, mode ? [0, 0, mode] : undefined); return; }
  const geo = new MB(1, 512).use(RING_MAT[key] ?? MAT.iron).extrude(growPolygon(pts, FIN_BEVEL), -depth / 2 - FIN_BEVEL, depth / 2 + FIN_BEVEL, FIN_BEVEL, FIN_BEVEL).build();
  const rot = new THREE.Matrix4().makeRotationY(-HALF);
  pb.addForge(key, geo, m ? m.clone().multiply(rot) : rot, mode);
}

/** The share of its thickness the old `foil` takes away at the free edge of a thin fin (`1 - 0.46 t` along the span). */
export const FOIL_TAPER = 0.46;

/** What the old `foil` (podKit.ts) builds for a depth between 0.018 and 0.32: a slab `thin` thick (0.4 of `depth` above 0.16, else 0.54) with a bevel of `bevel` (at most 1.2 cm and
 *  0.13 of `thin`) on both faces. Beyond those depths `foil` is a plain extrusion, which `lineFin` covers. */
export function foilPlan(depth: number) {
  const thin = depth * (depth > 0.16 ? 0.4 : 0.54);
  return { thin, bevel: Math.min(FIN_BEVEL, thin * 0.13) };
}

/** The span the thickness taper runs over: the outline widened by the bevel on both sides, so that every point of the forge foil lies inside it (the old foil measures the plain
 *  outline and clamps, `lineFoil` must not: see `MB.extrude`). The thickness then differs from the old law by at most a millimetre or two at the edges (measured). */
export function foilSpan(pts: [number, number][], bevel: number) {
  const ys = pts.map((q) => q[1]), y0 = Math.min(...ys) - bevel;
  return { y0, len: Math.max(0.01, Math.max(...ys) + bevel - y0) };
}

/** Whether the outline is convex (counter-clockwise or clockwise): the forge foil rounds every corner with an arc, which is only right for convex corners. */
export function isConvex(pts: [number, number][]) {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], c = pts[(i + 2) % pts.length], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cr) < 1e-12) continue;
    if (sign === 0) sign = Math.sign(cr); else if (Math.sign(cr) !== sign) return false;
  }
  return true;
}

/** A thin, tapered fin of the foundry engines: the old `foil(points, depth, 0.012).rotateY(-pi / 2)` for a `depth` between 0.018 and 0.32 (`cryofan`, GPT-01). Below `seg` 24, for
 *  every `depth` outside that range (`lineFin` owns those) and for a concave outline, that call bit for bit (`mode` as in `lineFin`). From 24 the forge extrusion (`MB.extrude`) with the thickness taper of the old
 *  foil (`FOIL_TAPER` along +Y over `foilSpan`, the outline widened by the bevel): the outline pushed out by the old bevel (`growPolygon`), corners rounded, a chamfer of that bevel on both
 *  faces, the vertex contract for 3B. It costs more than the old part (measured in session 15: 184 to 280 triangles against 28 to 44). */
export function lineFoil(pb: PartBuilder, key: MatKey, pts: [number, number][], depth: number, seg: number, m?: THREE.Matrix4, mode = 0) {
  if (seg < 24 || depth > 0.32 || depth < 0.018 || !isConvex(pts)) { pb.add(key, foil(pts, depth, FIN_BEVEL).rotateY(-HALF), m, mode ? [0, 0, mode] : undefined); return; }
  const { thin, bevel } = foilPlan(depth), span = foilSpan(pts, bevel);
  const ccw = pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) > 0;
  const geo = new MB(1, 512).use(RING_MAT[key] ?? MAT.iron).extrude(ccw ? pts : [...pts].reverse(), -thin / 2 - bevel, thin / 2 + bevel, bevel, 0, { ...span, k: FOIL_TAPER }).build();
  const rot = new THREE.Matrix4().makeRotationY(-HALF);
  pb.addForge(key, geo, m ? m.clone().multiply(rot) : rot, mode);
}

/** A plain cylinder of the foundry engines: the old `cyl(rTop, rBot, h, n)` (axis +Y, `along` = 'y') or the old `cyl(...).rotateX(pi / 2)` (axis +Z, the top towards +Z, `along` = 'z'). Below `seg` 24 that
 *  call bit for bit. From 24 the forge cylinder `MB.rod` on the **same polygon** (`cylCount` = the side count `cyl` uses under `withTess`, the phase of the first corner as in `cyl`), smooth side normals,
 *  hard cap edges with the wear mark, the vertex contract for 3B. It costs 4 triangles more than the old one (`4 n` against `4 n - 4`). */
export function lineCyl(pb: PartBuilder, key: MatKey, rTop: number, rBot: number, h: number, n: number, seg: number, m?: THREE.Matrix4, along: 'y' | 'z' = 'z') {
  if (seg < 24) { const g = cyl(rTop, rBot, h, n); if (along === 'z') g.rotateX(HALF); pb.add(key, g, m); return; }
  const geo = new MB(1, 8 * cylCount(n, Math.max(rTop, rBot)) + 2).use(RING_MAT[key] ?? MAT.iron).rod(rTop, rBot, h, cylCount(n, Math.max(rTop, rBot)), -HALF).build();
  const rot = along === 'y' ? new THREE.Matrix4().makeRotationX(-HALF) : null;
  pb.addForge(key, geo, rot ? (m ? m.clone().multiply(rot) : rot) : m);
}
