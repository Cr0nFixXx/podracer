// Sieht man irgendwo durch eine Flaeche hindurch? (2NY, 01.01.2027, Issues #33 und #48: „halbe, durchsichtige Berge“)
// Land, Fels und Waende haben nur eine Vorderseite. Wer sie von hinten sieht, sieht durch sie hindurch: Der Berg ist dort „halb“. Diese Probe faehrt
// jede Bahn der Strecke ab, schaut voraus, nach links und nach rechts und zeichnet jede Ansicht zweimal ohne Farbe, nur mit Nummer und Abstand: einmal die
// Seiten, die das Spiel zeichnet, einmal die, die es weglaesst. Liegt eine weggelassene Seite VOR dem, was man sieht, blickt man durch sie hindurch. Im
// Tunnel ist das harmlos, dort steht gleich dahinter die Wand. Es zaehlt nur, wenn dahinter der Himmel kommt oder etwas, das weit weg ist.
// Davor steht die gewoehnliche Ansicht, damit genau das im Bild ist, was das Spiel dort zeichnet (Sektoren, Stufen, Verdeckung).
//   live.mjs start "engine=next&preset=ultra&sh=0&rs=0.3&vol=0&ao=0&contact=0&ssgi=0&aa=none&sd=0&tex=256&tod=day&wx=clear" 1280x720
//   live.mjs shot boonta start /tmp/a.jpg   dann   live.mjs eval "return await backsides(g, 50)"
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Game } from '../../src/game/Game';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { positionView, uniform, vec4 } = TSL as N;
const W = 640, H = 360, LOOKS = [0, 65, -65] as const, UP = 5;
/** weniger Bildpunkte als das sind Ritzen, kein halber Berg (0,03 % des Bildes) */
const LEAST = 60;
/** so viele Meter hinter der fehlenden Flaeche muss liegen, was man sieht */
const DEEP = 25;

interface Spot { path: number; idx: number; look: number; /** Bildpunkte: dahinter Himmel · dahinter weites Land */ sky: number; far: number; who: [string, number][]; at: string }

const ids = new WeakMap<object, number>(); const names: string[] = [''];
const probes = [new WeakMap<THREE.Material, THREE.Material | null>(), new WeakMap<THREE.Material, THREE.Material | null>()];
const nameOf = (o: THREE.Object3D): string => { const r: string[] = []; for (let p: THREE.Object3D | null = o; p && r.length < 3; p = p.parent) if (p.name) r.push(p.name); const m = (o as N).material; return `${r.reverse().join('/') || o.type}${o.name ? '' : ` [${(Array.isArray(m) ? m[0] : m)?.name || 'ohne Namen'}, ${(o as N).geometry?.attributes?.position?.count ?? 0} Ecken]`}`; };

/** ausgeschnitten: Oeffnungen in Tunnelwaenden, Laub. Zaehlt als Wand, hinter der nichts zu sehen ist, aber nie als fehlende Flaeche */
const cutOut = (m: N): boolean => m.alphaTest > 0 || !!m.alphaTestNode || !!m.maskNode || !!m.alphaHash;

/** dieselbe Form, aber ohne Farbe: Nummer des Netzes und Abstand. `back`: die Seite, die das Spiel weglaesst. null: durchsichtig oder ohne weggelassene Seite */
function probeOf(m: N, back: boolean): THREE.Material | null {
  const known = probes[+back]; if (known.has(m)) return known.get(m)!;
  let p: N = null;
  if (!m.transparent && m.depthWrite !== false && m.depthTest !== false && m.colorWrite !== false && m.blending !== THREE.AdditiveBlending && !(back && (m.side === THREE.DoubleSide || cutOut(m)))) {
    p = new THREE.MeshBasicNodeMaterial(); p.side = !back ? m.side : m.side === THREE.BackSide ? THREE.FrontSide : THREE.BackSide; p.fog = false; p.toneMapped = false; p.positionNode = m.positionNode ?? null; p.vertexNode = m.vertexNode ?? null; p.name = 'Rueckseite';
    const id = uniform(0).onObjectUpdate(({ object }: N) => ids.get(object) ?? 0); p.colorNode = vec4(id, positionView.length(), 0, 1);
  }
  known.set(m, p); return p;
}

const targets: THREE.RenderTarget[] = [];
/** zeichnet die Ansicht der Kamera mit Nummern statt Farben */
async function look(G: N, back: boolean): Promise<Float32Array> {
  const r = G.renderer as THREE.WebGPURenderer, scene = G.scene as THREE.Scene, was: [N, N][] = [], off: [N, number][] = [];
  const target = (targets[+back] ??= new THREE.RenderTarget(W, H, { depthBuffer: true, samples: 0, type: THREE.FloatType }));
  const skip = new Set<THREE.Object3D>([G.sky.mesh]); for (const q of G.pods) for (const v of Object.values(q.visual ?? {})) if ((v as N)?.isObject3D) skip.add(v as THREE.Object3D);
  const walk = (o: N) => {
    if (!o.visible || skip.has(o)) { if (o.visible) { o.visible = false; off.push([o, -1]); } return; }
    if (o.isMesh || o.isSprite || o.isPoints || o.isLine) {
      const list = Array.isArray(o.material) ? o.material : [o.material], p = o.isMesh ? list.map((m: N) => m && probeOf(m, back)) : [null];
      if (p.some((q: N) => !q)) { off.push([o, o.layers.mask]); o.layers.mask = 0; } else { if (!ids.has(o)) { ids.set(o, names.length); names.push(nameOf(o)); } was.push([o, o.material]); o.material = Array.isArray(o.material) ? p : p[0]; }
    }
    for (const c of o.children) walk(c);
  };
  walk(scene); const backdrop = scene.background, bn = (scene as N).backgroundNode, rt = r.getRenderTarget(), auto = r.autoClear, g = globalThis as N, long = g.__LONG_DRAW;
  scene.background = null; (scene as N).backgroundNode = null; r.autoClear = true; g.__LONG_DRAW = true; const clear = r.getClearColor(new THREE.Color() as N).clone(), alpha = r.getClearAlpha();
  try { r.setClearColor(0x000000, 0); r.setRenderTarget(target); r.render(scene, G.camera); } finally {
    r.setRenderTarget(rt); r.setClearColor(clear, alpha); r.autoClear = auto; g.__LONG_DRAW = long; scene.background = backdrop; (scene as N).backgroundNode = bn;
    for (const [o, m] of was) o.material = m; for (const [o, m] of off) if (m < 0) o.visible = true; else o.layers.mask = m;
  }
  return await r.readRenderTargetPixelsAsync(target, 0, 0, W, H) as unknown as Float32Array;
}

/** Kamera auf eine Bahn setzen, `turn` Grad aus der Fahrtrichtung gedreht */
function stand(G: N, path: number, idx: number, turn: number): string {
  const P = G.td.paths[path], S = P.samples, a = S[idx], b = S[P.closed ? (idx + 8) % S.length : Math.min(S.length - 1, idx + 8)], yaw = Math.atan2(b.x - a.x, b.z - a.z) + turn * Math.PI / 180;
  const c = G.camera as THREE.PerspectiveCamera, y = a.y + (a.ramp ?? 0) + Math.min(UP, a.roof ? a.roof * 0.5 : UP); c.position.set(a.x, y, a.z); const t = [a.x + Math.sin(yaw) * 40, y + 1.5, a.z + Math.cos(yaw) * 40] as const;
  c.fov = 62; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); c.updateMatrixWorld(true);
  return `at_${[a.x, y, a.z, ...t].map(v => v.toFixed(1)).join('_')}`;
}

async function backsides(G: Game, every = 50, paths?: number[]): Promise<object> {
  const g = G as N, spots: Spot[] = [], sum = new Map<string, { sky: number; far: number; views: number; best: Spot }>(); let views = 0; const t0 = performance.now(), fov = g.camera.fov;
  for (let p = 0; p < g.td.paths.length; p++) {
    if (paths && !paths.includes(p)) continue; const S = g.td.paths[p].samples, ds = Math.hypot(S[1].x - S[0].x, S[1].z - S[0].z) || 2, step = Math.max(1, Math.round(every / ds));
    for (let i = 0; i < S.length; i += step) for (const turn of LOOKS) {
      const at = stand(g, p, i, turn); if (turn === 0) g.world.update(g.clock + 5, g.camera.position); g.render(0.016); const seen = await look(g, false), gone = await look(g, true), count = new Map<number, [number, number]>(); let sky = 0, far = 0; views++;
      for (let k = 0; k < gone.length; k += 4) {
        const id = gone[k]; if (!id) continue; const open = !seen[k], deep = !open && seen[k + 1] - gone[k + 1] > DEEP; if (!open && !deep) continue;
        const e = count.get(id) ?? count.set(id, [0, 0]).get(id)!; if (open) { sky++; e[0]++; } else { far++; e[1]++; }
      }
      if (sky + far < LEAST) continue; const who = [...count].sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 4), spot: Spot = { path: p, idx: i, look: turn, sky, far, who: who.map(([id, c]) => [names[id] ?? '?', c[0] + c[1]]), at }; spots.push(spot);
      for (const [id, c] of who) { const w = names[id] ?? '?', e = sum.get(w), size = c[0] + c[1]; if (!e) sum.set(w, { sky: c[0], far: c[1], views: 1, best: spot }); else { e.sky += c[0]; e.far += c[1]; e.views++; if (size > (e.best.who.find(q => q[0] === w)?.[1] ?? 0)) e.best = spot; } }
    }
  }
  g.camera.fov = fov; g.camera.updateProjectionMatrix();
  return { strecke: g.td.def.id, ansichten: views, sekunden: Math.round((performance.now() - t0) / 1000), treffer: spots.length, netze: [...sum].sort((a, b) => b[1].sky + b[1].far - a[1].sky - a[1].far).slice(0, 20).map(([w, e]) => `${w} | Himmel ${e.sky} weit ${e.far} | ${e.views} Ansichten | groesste ${e.best.who.find(q => q[0] === w)![1]} path ${e.best.path} idx ${e.best.idx} blick ${e.best.look} ${e.best.at}`), stellen: spots.sort((a, b) => b.sky + b.far - a.sky - a.far).slice(0, 24).map(q => `path ${q.path} idx ${q.idx} blick ${q.look} | Himmel ${q.sky} weit ${q.far} | ${q.who.map(([w, c]) => `${w} ${c}`).join(', ')} | ${q.at}`) };
}
(window as N).backsides = backsides;
