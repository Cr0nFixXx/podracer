import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import type { TexSet } from "./assets";
import { U, type N } from "./materials";
import type { Settings } from "./settings";
import { ORG, PLATEAU, SIZE, Track } from "./track";
import { TAU, clamp, fbm2, noise2, ridged2, rng, smooth } from "./util";

const {
  attribute, texture, uniform, vec2, vec3, vec4, float, mix, smoothstep, clamp: cl, normalize, positionWorld, positionLocal, positionPrevious, normalWorldGeometry, cameraPosition,
  cameraViewMatrix, Fn, Loop, If, Break, max, abs, dot, dFdx, dFdy, length, fract, floor, sin, pow, log2, mx_noise_float, hash, instanceIndex, varying, saturate, int,
} = TSL as N;

const toView = (n: N) => normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);

export class World {
  group = new THREE.Group();
  track = new Track();
  uRacer = uniform(new THREE.Vector3()) as N;
  uWash = uniform(0) as N;
  private uC = uniform(new THREE.Vector2()) as N;
  private lod: { c: THREE.Vector3; hi: THREE.Object3D; lo: THREE.Object3D }[] = [];
  terrain!: THREE.Mesh;
  private pom = uniform(16) as N;

  async build(tex: TexSet, s: Settings, step: (l: string) => Promise<void>) {
    this.pom.value = s.parallax;
    await step("Gelände formen");
    this.group.add((this.terrain = this.makeTerrain(tex, s)));
    this.group.add(this.mountains(tex));
    await step("Basaltsäulen setzen");
    this.columns(tex, s);
    this.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.layers.enable(1); });
  }
  setParallax(n: number) { this.pom.value = n; }

  /* ================= Gelände ================= */
  private makeTerrain(tex: TexSet, s: Settings) {
    // Ein einziges Datenbild hält die Texturzahl unter dem WebGPU-Limit: Höhe (grob + Rest), Streckenabstand, Senken
    const T = this.track, half = new Uint16Array(SIZE * SIZE * 4), f = THREE.DataUtils.toHalfFloat;
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
      const k = z * SIZE + x, h = T.h[k], a = Math.round(h * 4) / 4;
      const nb = (T.h[z * SIZE + Math.max(0, x - 3)] + T.h[z * SIZE + Math.min(SIZE - 1, x + 3)] + T.h[Math.max(0, z - 3) * SIZE + x] + T.h[Math.min(SIZE - 1, z + 3) * SIZE + x]) / 4 - h;
      half[k * 4] = f(a); half[k * 4 + 1] = f(h - a); half[k * 4 + 2] = f(Math.min(T.dist[k], 90)); half[k * 4 + 3] = f(clamp(nb, -2, 2));
    }
    const ht = new THREE.DataTexture(half, SIZE, SIZE, THREE.RGBAFormat, THREE.HalfFloatType);
    ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;

    // Konzentrische LOD-Ringe um die Kamera
    const N0 = 64, LV = 6, c0 = 0.5, pos: number[] = [], off: number[] = [], idx: number[] = [];
    for (let l = 0; l < LV; l++) {
      const c = c0 * 2 ** l, id = new Map<number, number>();
      const v = (i: number, j: number) => {
        const key = (i + N0) * 1000 + j + N0; let r = id.get(key);
        if (r === undefined) {
          r = pos.length / 3; id.set(key, r); pos.push(i * c, 0, j * c);
          const ex = Math.abs(i) === N0 && j & 1 && l < LV - 1, ez = Math.abs(j) === N0 && i & 1 && l < LV - 1;
          off.push(ez ? c : 0, ex ? c : 0);
        }
        return r;
      };
      for (let j = -N0; j < N0; j++) for (let i = -N0; i < N0; i++) {
        if (l && i >= -N0 / 2 && i < N0 / 2 && j >= -N0 / 2 && j < N0 / 2) continue;
        const a = v(i, j), b = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1);
        if ((i + j) & 1) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aOff", new THREE.Float32BufferAttribute(off, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);

    const m = new THREE.MeshStandardNodeMaterial();
    m.name = "Terrain";
    const uvh = (p: N) => p.sub(vec2(ORG.x, ORG.z)).div(SIZE);
    const p0 = positionLocal.xz.add(this.uC), ao = attribute("aOff", "vec2");
    const ha = texture(ht, uvh(p0.add(ao))).level(0), hb = texture(ht, uvh(p0.sub(ao))).level(0);
    // Gelände ist weltfest: vorherige Position = aktuelle, sonst entstehen falsche Bewegungsvektoren
    m.positionNode = Fn(() => { const p = vec3(p0.x, ha.x.add(ha.y).add(hb.x).add(hb.y).mul(0.5), p0.y).toVar(); positionPrevious.assign(p); return p; })();

    const P = positionWorld.xz, hs = texture(ht, uvh(P)).level(0), at = (x: number, z: number) => { const t = texture(ht, uvh(P.add(vec2(x, z)))).level(0); return t.x.add(t.y); };
    const gN = normalize(vec3(at(-1, 0).sub(at(1, 0)), 2, at(0, -1).sub(at(0, 1))));
    const slope = smoothstep(0.42, 0.72, gN.y.oneMinus().mul(2.2));
    const D = length(positionWorld.sub(cameraPosition));
    const q0 = vec2(P.x, P.y.negate());
    const n0 = mx_noise_float(P.mul(0.021)), n1 = mx_noise_float(P.mul(0.085).add(7)), n2 = mx_noise_float(P.mul(0.47).add(3));
    const track = hs.z, pebW = smoothstep(-0.12, 0.34, n1.mul(0.8).add(n0.mul(0.5)).add(smoothstep(9, 24, track).mul(0.34)).sub(0.12));
    const sA = 1 / 2.7, sB = 1 / 2.3;

    // Parallax Occlusion Mapping auf gemischtem Höhenfeld
    const dx = dFdx(q0), dy = dFdy(q0), lod = (k: number) => max(log2(max(length(dx), length(dy)).mul(k * s.textureSize)), 0);
    const lA = lod(sA), lB = lod(sB);
    const H = (q: N) => mix(texture(tex.sand_n, q.mul(sA)).level(lA).z.mul(0.62), texture(tex.peb_n, q.mul(sB)).level(lB).z, pebW);
    const q = Fn(() => {
      const r = q0.toVar();
      const fade = smoothstep(26, 12, D).mul(slope.oneMinus());
      If(this.pom.greaterThan(1).and(fade.greaterThan(0.01)), () => {
        const V = normalize(cameraPosition.sub(positionWorld)), n = this.pom.mul(mix(float(1), float(0.5), cl(V.y, 0, 1))).toVar();
        const st = vec2(V.x, V.z.negate()).div(max(V.y, 0.2)).mul(0.052).mul(fade).div(n), lay = float(1).div(n);
        const d = float(1).toVar(), h = H(r).toVar(), hp = h.toVar();
        Loop({ start: int(0), end: int(32), type: "int", condition: "<" }, () => {
          If(h.greaterThanEqual(d), () => { Break(); });
          hp.assign(h.sub(d)); d.subAssign(lay); r.subAssign(st); h.assign(H(r));
        });
        const a = h.sub(d), w = saturate(a.div(max(a.sub(hp), 1e-4)));
        r.addAssign(st.mul(w));
      });
      return r;
    })().toVar("pomUV");
    const grad = (t: THREE.Texture, u: N, k: number) => texture(t, u.mul(k)).grad(dx.mul(k), dy.mul(k));
    const rot = (u: N) => vec2(u.x.mul(0.8).sub(u.y.mul(0.6)), u.x.mul(0.6).add(u.y.mul(0.8)));
    const cA = grad(tex.sand_c, q, sA).rgb, nA = grad(tex.sand_n, q, sA).rgb;
    const cA2 = texture(tex.sand_c, rot(q0).mul(sA * 0.29)).rgb, nA2 = texture(tex.sand_n, rot(q0).mul(sA * 0.29)).rgb;
    const farB = smoothstep(9, 34, D).mul(0.72), qB2 = rot(q0.add(11.3)).mul(sB * 0.37);
    const cB = mix(grad(tex.peb_c, q, sB).rgb, texture(tex.peb_c, qB2).rgb, farB), nB = mix(grad(tex.peb_n, q, sB).rgb, texture(tex.peb_n, qB2).rgb, farB);
    const cR = texture(tex.cliff_c, q0.mul(0.31).add(vec2(positionWorld.y.mul(0.22), 0))).rgb, nR = texture(tex.sand_n, q0.mul(0.075).add(vec2(positionWorld.y.mul(0.05), 0))).rgb;

    const lum = (c: N) => dot(c, vec3(0.32, 0.5, 0.18));
    const far = smoothstep(10, 60, D);
    const sandL = mix(lum(cA), lum(cA2), far.mul(0.55).add(0.22));
    const sand = sandL.mul(vec3(0.4, 0.365, 0.33)).add(cA.mul(0.05));
    const peb = mix(vec3(lum(cB)), cB, 0.35).mul(vec3(0.42, 0.4, 0.385));
    const hA = nA.z.mul(0.62), hB = nB.z;
    const bl = smoothstep(-0.13, 0.13, pebW.sub(0.5).mul(1.25).add(hB.sub(hA).mul(0.75)));
    let alb: N = mix(sand, peb, bl);
    // Helle Aschewehen in Windrichtung, dunklere verdichtete Fahrspur
    const wv = vec2(P.x.mul(0.86).add(P.y.mul(0.5)), P.y.mul(0.86).sub(P.x.mul(0.5)));
    const ash = smoothstep(0.08, 0.5, mx_noise_float(vec2(wv.x.mul(0.05), wv.y.mul(0.26))).add(n2.mul(0.16)).add(hB.sub(0.5).mul(-0.3))).mul(U.wet.oneMinus());
    alb = mix(alb, vec3(0.19, 0.165, 0.138).mul(sandL.mul(1.1).add(0.42)), ash.mul(0.5));
    const lane = smoothstep(9.5, 3, track.add(n1.mul(3.4)));
    alb = alb.mul(lane.mul(0.24).oneMinus());
    const rock = mix(vec3(lum(cR)), cR, 0.3).mul(vec3(0.36, 0.345, 0.33));
    alb = mix(alb, rock, slope).mul(n0.mul(0.16).add(1));

    // Nässe und Pfützen in Senken
    const sink = hs.w.mul(1.76).add(n1.mul(0.3)).add(n0.mul(0.16)).sub(mix(hA, hB, bl).sub(0.4).mul(0.2)).sub(slope).sub(0.045);
    const pud = smoothstep(0.03, 0.1, sink.add(U.wet.sub(1).mul(0.5))).mul(smoothstep(0.35, 0.8, U.wet));
    const deep = smoothstep(0.05, 0.3, sink).mul(pud);
    const damp = U.wet.mul(n2.mul(0.18).add(0.86));
    alb = alb.mul(mix(float(1), float(0.46), damp));
    alb = mix(alb, vec3(0.011, 0.012, 0.0125), pud.mul(deep.mul(0.5).add(0.42)));

    // Normalen: Scan-Details, Regenringe, Windkräuselung, Abstrahl der Repulsoren
    const det = mix(mix(nA.xy, nA2.xy, 0.3), nB.xy, bl), dt = mix(det, nR.xy, slope).mul(2).sub(1).mul(mix(float(1.05), float(0.5), smoothstep(30, 160, D)));
    const ring = (k: number, sp: number, sd: number) => {
      const c = P.mul(k).add(sd), id = floor(c), r = hash(id.x.mul(17.3).add(id.y.mul(91.7)).add(sd * 31)), f = fract(c).sub(0.5).sub(vec2(r, fract(r.mul(7.7))).sub(0.5).mul(0.5));
      const d = length(f), t = fract(U.time.mul(sp).add(r)), e = d.sub(t.mul(0.42));
      return f.div(max(d, 1e-3)).mul(sin(e.mul(62)).mul(smoothstep(0.075, 0, abs(e))).mul(t.oneMinus()).mul(smoothstep(0.5, 0.42, d)));
    };
    const rd = P.sub(this.uRacer.xz), rl = length(rd);
    const rip = ring(3.1, 1.25, 1).add(ring(4.7, 1.6, 2)).mul(0.24).mul(U.rain).mul(smoothstep(42, 10, D))
      .add(vec2(mx_noise_float(vec3(P.mul(2.6), U.time.mul(0.9))), mx_noise_float(vec3(P.mul(2.6).add(31), U.time.mul(0.9)))).mul(0.013))
      .add(rd.div(max(rl, 0.1)).mul(sin(rl.mul(7).sub(U.time.mul(26)))).mul(smoothstep(8, 1.5, rl)).mul(this.uWash).mul(0.06));
    const nx = mix(vec2(dt.x, dt.y.negate()), rip, pud);
    const flat = mix(gN, vec3(0, 1, 0), pud);
    m.normalNode = toView(normalize(vec3(flat.x.add(nx.x), flat.y, flat.z.add(nx.y))));
    m.colorNode = cl(alb, 0, 1);
    const dry = mix(float(0.95).sub(hA.mul(0.12)), float(0.8).sub(hB.mul(0.16)), bl);
    m.roughnessNode = mix(mix(dry, dry.mul(0.42), damp), float(0.035), pud);
    m.metalnessNode = float(0);
    m.aoNode = cl(max(hs.w, 0).mul(0.35).oneMinus(), 0.4, 1).mul(mix(mix(hA.add(0.42), hB.add(0.34), bl).clamp(0.45, 1), float(1), max(pud, far)));

    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false; o.receiveShadow = true; o.castShadow = true;
    return o;
  }

  private mountains(tex: TexSet) {
    const NA = 260, NR = 62, pos: number[] = [], idx: number[] = [], cx = ORG.x + SIZE / 2, cz = ORG.z + SIZE / 2;
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
      const t = j / NR, r = 455 * Math.pow(11.5, t), a = (i / NA) * TAU, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const amp = smooth(470, 1500, r) * 0.55 + smooth(1500, 4200, r) * 0.9;
      const h = PLATEAU - 3.5 * (1 - smooth(455, 640, r)) + ridged2(x * 0.0011 + 3, z * 0.0011 - 8, 6) * 330 * amp + fbm2(x * 0.004, z * 0.004, 4) * 34 * smooth(500, 1100, r) - amp * 78;
      pos.push(x, h, z);
      if (i < NA && j < NR) { const k = j * (NA + 1) + i; idx.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardNodeMaterial();
    m.name = "Mountains";
    const p = positionWorld, c = texture(tex.cliff_c, vec2(p.x.add(p.z), p.y.mul(1.7)).mul(0.012)).rgb, c2 = texture(tex.cliff_c, p.xz.mul(0.0031)).rgb;
    const l = dot(mix(c, c2, 0.5), vec3(0.33));
    const n = normalWorldGeometry;
    m.colorNode = mix(vec3(0.17, 0.155, 0.14), vec3(0.1, 0.096, 0.094), smoothstep(0.92, 0.7, n.y)).mul(l.mul(2.2).add(0.32)).mul(mix(float(1), float(0.6), U.wet));
    m.roughnessNode = mix(float(0.95), float(0.6), U.wet);
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = false; o.castShadow = false;
    return o;
  }

  /* ================= Basaltsäulen, Blöcke, Geröll ================= */
  private rockMaterial(tex: TexSet) {
    const m = new THREE.MeshStandardNodeMaterial();
    m.name = "Basalt";
    const edge = attribute("edge", "float"), id = varying(hash(instanceIndex.add(11)));
    const p = positionWorld, n = normalWorldGeometry, k = 0.46;
    const w3 = pow(abs(n), vec3(5)), w = w3.div(w3.x.add(w3.y).add(w3.z));
    const o = id.mul(3.7);
    const ux = vec2(p.z, p.y).mul(k).add(o), uy = p.xz.mul(k).add(o), uz = vec2(p.x, p.y).mul(k).add(o);
    const col = texture(tex.rock_c, ux).rgb.mul(w.x).add(texture(tex.rock_c, uy).rgb.mul(w.y)).add(texture(tex.rock_c, uz).rgb.mul(w.z));
    const tx = texture(tex.rock_n, ux).rgb, ty = texture(tex.rock_n, uy).rgb, tz = texture(tex.rock_n, uz).rgb;
    const h = tx.z.mul(w.x).add(ty.z.mul(w.y)).add(tz.z.mul(w.z));
    const d = (t: N) => t.xy.mul(2).sub(1);
    const a = d(tx), b = d(ty), c = d(tz), K = 1.15;
    const N1 = normalize(n.add(vec3(0, a.y, a.x).mul(w.x).add(vec3(b.x, 0, b.y).mul(w.y)).add(vec3(c.x, c.y, 0).mul(w.z)).mul(K)));
    const g = mx_noise_float(p.mul(0.42)), g2 = mx_noise_float(p.mul(vec3(2.4, 0.5, 2.4)));
    const l = dot(col, vec3(0.33));
    // Verwittertes Grau, Eisenoxidfahnen, heller Abrieb an Kanten, Asche auf Oberseiten
    let alb: N = mix(vec3(l), col, 0.45).mul(1.72).mul(id.mul(0.42).add(0.76));
    alb = alb.mul(mix(vec3(1), vec3(1.42, 0.98, 0.66), smoothstep(0.12, 0.5, g.add(g2.mul(0.4))).mul(0.62)));
    alb = mix(alb, vec3(0.155, 0.148, 0.138), edge.mul(smoothstep(-0.3, 0.4, g2.add(h.sub(0.5)))).mul(0.55));
    const top = smoothstep(0.6, 0.92, N1.y);
    alb = mix(alb, vec3(0.175, 0.152, 0.128).mul(h.mul(0.6).add(0.6)), top.mul(U.wet.mul(-0.75).add(0.72)));
    const lich = smoothstep(0.34, 0.5, mx_noise_float(p.mul(1.7).add(9)).add(g.mul(0.35))).mul(smoothstep(-0.2, 0.5, n.y.add(0.15)));
    alb = mix(alb, vec3(0.2, 0.19, 0.125), lich.mul(0.34));
    const damp = U.wet.mul(smoothstep(-0.55, 0.25, g2.add(n.y.mul(0.6))).mul(0.6).add(0.4));
    m.colorNode = cl(alb.mul(mix(float(1), float(0.5), damp)), 0, 1);
    m.roughnessNode = mix(float(0.94).sub(h.mul(0.22)), h.mul(0.22).add(0.2), damp.mul(0.9));
    m.metalnessNode = float(0);
    m.normalNode = toView(N1);
    m.aoNode = smoothstep(0.1, 0.75, h).mul(0.45).add(0.55);
    return m;
  }

  private columns(tex: TexSet, s: Settings) {
    const T = this.track, mat = this.rockMaterial(tex), r = rng(4242), hi = columnGeo(true), lo = columnGeo(false), CH = 31, n = Math.ceil(T.L / CH);
    const dummy = new THREE.Object3D(), rows = 6;
    const add = (list: THREE.Matrix4[], a: THREE.BufferGeometry, b: THREE.BufferGeometry | null, cast = true) => {
      if (!list.length) return;
      const A = new THREE.InstancedMesh(a, mat, list.length);
      list.forEach((q, i) => A.setMatrixAt(i, q)); A.castShadow = cast; A.receiveShadow = true; A.computeBoundingSphere(); this.group.add(A);
      if (b) {
        const B = new THREE.InstancedMesh(b, mat, list.length); B.instanceMatrix = A.instanceMatrix; B.boundingSphere = A.boundingSphere; B.castShadow = cast; B.receiveShadow = true; this.group.add(B);
        this.lod.push({ c: A.boundingSphere!.center.clone(), hi: A, lo: B }); A.visible = false;
      }
    };
    const rockHi = [0, 1, 2].map((i) => boulderGeo(i, s.geometry >= 1 ? 9 : 6)), stone = boulderGeo(7, 1);
    for (let c = 0; c < n; c++) for (const side of [1, -1]) {
      const list: THREE.Matrix4[] = [], bl: THREE.Matrix4[][] = [[], [], []], st: THREE.Matrix4[] = [];
      for (let row = 0; row < rows; row++) for (let d = 0; d < CH; d += 1.09) {
        const S = c * CH + d + (row & 1 ? 0.545 : 0);
        if (S >= T.L) continue;
        const op = T.open(S, side), H = T.wall(S, side);
        if (op > 0.55 + noise2(S * 0.3, row) * 0.3) continue;
        const q = T.at(S), w = T.half(S, side) + 0.2 + row * 0.95 + T.loop(S, 0.045, 31 + side) * 1.5 + (r() - 0.5) * 0.12, x = q.x + q.tz * side * w, z = q.z - q.tx * side * w;
        const tn = noise2(S * 0.11 + side * 9, row * 0.55) * 0.55 + noise2(S * 0.42, row * 1.3 + 5) * 0.32;
        const k = [0.06, 0.24, 0.5, 0.8, 1, 1.03][row], hh = Math.max(row ? 0.5 : 0.12, H * clamp(k + tn * 0.42 * (1 - Math.abs(k - 0.5)), 0.015, 1.12) * (1 - op * 0.6) + (r() - 0.5) * 0.7);
        const base = T.height(x, z), f = T.floor(q.i), y0 = Math.min(base, f + 1) - 1.6, top = f + Math.round(hh * 2.4) / 2.4 + r() * 0.12, tall = Math.max(top - y0, 0.8), R = 0.625 * (0.96 + r() * 0.1);
        dummy.position.set(x, y0, z);
        dummy.rotation.set((r() - 0.5) * 0.02 + q.tx * side * 0.012, Math.atan2(q.tx, q.tz) + Math.round(r() * 6) * (Math.PI / 3) + (r() - 0.5) * 0.06, (r() - 0.5) * 0.02);
        dummy.scale.set(R, tall, R); dummy.updateMatrix(); list.push(dummy.matrix.clone());
      }
      // Abgebrochene Säulenstücke und Blöcke am Wandfuß
      const cnt = 7 + Math.round(T.open(c * CH + 15, side) * 6);
      for (let i = 0; i < cnt; i++) {
        const S = c * CH + r() * CH, q = T.at(S), w = T.half(S, side) - 0.4 - Math.pow(r(), 2.2) * 6, x = q.x + q.tz * side * w, z = q.z - q.tx * side * w, y = T.height(x, z), big = 0.3 + Math.pow(r(), 2.4) * 1.25;
        if (Math.abs(((S - T.s0 + T.L * 1.5) % T.L) - T.L / 2) < 34 && w < T.half(S, side) - 3) continue;
        if (r() < 0.42) { const len = 0.7 + r() * 2.3, R = 0.42 + r() * 0.2; dummy.position.set(x, y + R * 0.62, z); dummy.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.3, r() * TAU, 0, "YXZ"); dummy.scale.set(R, len, R); dummy.updateMatrix(); list.push(dummy.matrix.clone()); }
        else { dummy.position.set(x, y + big * 0.22, z); dummy.rotation.set(r() * 6, r() * 6, r() * 6); dummy.scale.set(big * (0.8 + r() * 0.5), big * (0.65 + r() * 0.4), big * (0.8 + r() * 0.5)); dummy.updateMatrix(); bl[(r() * 3) | 0].push(dummy.matrix.clone()); }
      }
      for (let i = 0; i < 52; i++) {
        const S = c * CH + r() * CH, q = T.at(S), W = T.half(S, side), w = W - 0.3 - Math.pow(r(), 1.7) * (W - 5), x = q.x + q.tz * side * w, z = q.z - q.tx * side * w, k = 0.045 + Math.pow(r(), 3) * 0.24;
        dummy.position.set(x, T.height(x, z) + k * 0.2, z); dummy.rotation.set(r() * 6, r() * 6, r() * 6); dummy.scale.set(k * (0.8 + r() * 0.6), k * (0.55 + r() * 0.4), k); dummy.updateMatrix(); st.push(dummy.matrix.clone());
      }
      add(list, hi, lo); bl.forEach((l, i) => add(l, rockHi[i], null)); add(st, stone, null, false);
    }
  }

  update(cam: THREE.Vector3, racer: THREE.Vector3, wash: number) {
    this.uC.value.set(Math.round(cam.x / 16) * 16, Math.round(cam.z / 16) * 16);
    this.uRacer.value.copy(racer); this.uWash.value = wash;
    for (const l of this.lod) { const d = Math.min(l.c.distanceToSquared(cam), 1e9), near = d < 58 * 58; if (l.hi.visible !== near) { l.hi.visible = near; l.lo.visible = !near; } }
  }
}

/** Sechskantsäule mit Querfugen, gerundeten Kanten und verwittertem Kopf (Radius 1, Höhe 1). */
function columnGeo(high: boolean) {
  const sec: [number, number, number][] = [], rr = rng(5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, R = 1 + (rr() - 0.5) * 0.09;
    if (!high) { sec.push([Math.cos(a) * R, Math.sin(a) * R, 1]); continue; }
    for (const k of [-1, 1]) { const b = a + k * 0.062; sec.push([Math.cos(b) * R * 0.99, Math.sin(b) * R * 0.99, 1]); }
  }
  const rings: [number, number, number][] = [];
  if (high) { let y = 0; const j = 6; for (let i = 0; i < j; i++) { const y1 = i === j - 1 ? 0.988 : (i + 1) / j + (rr() - 0.5) * 0.08, s = 1 + (rr() - 0.5) * 0.05; rings.push([y + 0.004, s * 0.968, 0.8], [y + 0.014, s, 0.3], [y1 - 0.004, s * 0.985, 0.6]); y = y1; } rings.push([0.9965, 0.95, 1], [1, 0.87, 0.6], [0.9985, 0.45, 0], [0.997, 0.001, 0]); }
  else rings.push([0, 1, 0], [0.33, 1.01, 0], [0.66, 0.985, 0], [0.99, 1, 0.6], [1, 0.93, 0.8], [0.998, 0.001, 0]);
  const S = sec.length, pos: number[] = [], e: number[] = [], idx: number[] = [];
  rings.forEach(([y, k, ed], j) => { for (let i = 0; i <= S; i++) { const [x, z, c] = sec[i % S], n = high ? noise2(i * 0.9 + j * 0.37, j * 1.1) * 0.02 : 0; pos.push(x * (k + n * (k > 0.4 ? 1 : 0)), y + (j > rings.length - 4 && high ? noise2(x * 1.7 + 3, z * 1.7) * 0.0022 : 0), z * (k + n * (k > 0.4 ? 1 : 0))); e.push(Math.max(c * 0.8, ed)); } });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("edge", new THREE.Float32BufferAttribute(e, 1)); g.setIndex(idx);
  if (!high) { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }
  g.computeVertexNormals();
  // Naht schließen
  const n = g.getAttribute("normal") as THREE.BufferAttribute;
  for (let j = 0; j < rings.length; j++) { const a = j * (S + 1), b = a + S, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) n.setXYZ(k, x / l, y / l, z / l); }
  return g;
}

/** Felsblock: Ikosphäre mit Bruchflächen und Rauschen. */
function boulderGeo(seed: number, detail: number) {
  const src = new THREE.IcosahedronGeometry(1, detail), r = rng(seed * 97 + 13), cuts = Array.from({ length: 9 }, () => { const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); return { v, d: 0.62 + r() * 0.24 }; });
  const p = src.getAttribute("position") as THREE.BufferAttribute, v = new THREE.Vector3(), e = new Float32Array(p.count), nor = new Float32Array(p.count * 3);
  const f = (q: THREE.Vector3) => {
    let k = 0;
    for (const c of cuts) { const d = q.dot(c.v) - c.d; if (d > 0) { q.addScaledVector(c.v, -d * 0.94); k++; } }
    q.multiplyScalar(1 + fbm2(q.x * 1.6 + seed * 5 + q.y * 0.7, q.z * 1.6 - q.y * 1.3, 4) * 0.16 + fbm2(q.x * 6 + q.y * 3, q.z * 6 - q.y * 4, 2) * 0.03);
    return k;
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); const o = v.clone(); t.set(o.y, o.z, -o.x).cross(o).normalize(); const u = t.clone().cross(o);
    a.copy(o).addScaledVector(t, 0.02).normalize(); b.copy(o).addScaledVector(u, 0.02).normalize();
    const k = f(v); f(a); f(b); a.sub(v); b.sub(v); a.cross(b).normalize(); if (a.dot(o) < 0) a.negate();
    p.setXYZ(i, v.x, v.y, v.z); nor.set([a.x, a.y, a.z], i * 3); e[i] = k > 1 ? 0.9 : k ? 0.15 : 0.3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", p); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("edge", new THREE.BufferAttribute(e, 1));
  return g;
}
