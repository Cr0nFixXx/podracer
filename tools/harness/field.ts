import { StandardDrawingPipeline } from 'three/webgpu';
import type { Game } from '../../src/game/Game';
import { PRESETS } from '../../src/game/settings';

/** A reproducible busy grid for the test page, independent of world generation. */
export function prepareField(game: Game) {
  game.profile.race.opponents = 10;
  game.profile.gfx.geometry = PRESETS.ultra.geometry;
  game.profile.gfx.podDetail = PRESETS.ultra.podDetail;
  const create = game.createPods.bind(game);
  game.createPods = () => {
    const rand = Math.random;
    let seed = 187;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    try { create(); } finally { Math.random = rand; }
  };
}

/** Draw the same frozen frame twice. Only the terrain submission filter changes.
 * Compare actual pixels in the same task before the browser presents them. */
export function fieldFrame(g: Game, index: number) {
  const { camera, renderer, td } = g, samples = td.main.samples;
  const road = (i: number) => samples[(i+samples.length)%samples.length];
  const start = road(index), end = road(index+28);
  const rivals = g.pods.filter(p => !p.isPlayer);
  if (rivals.length !== 10 || !g.paused) throw new Error('Load game.html?field with track(0, "a") first.');
  g.state = 'countdown'; g.clock = 2.4;
  let main = 0, shadow = 0;
  const undo: (()=>void)[] = [];
  for (const [i, pod] of [g.player, ...rivals].entries()) {
    const s = road(index + 11 + Math.floor(i/3)*12), offset = (i%3 - 1)*9;
    pod.pos.set(s.x + s.rx*offset, s.y+3.2-offset*s.bank, s.z + s.rz*offset);
    pod.yaw = Math.atan2(s.tx,s.tz); pod.idx = samples.indexOf(s); pod.invuln = 0;
    if (!i) continue;
    pod.visual!.group.traverse(o => {
      const before = o.onBeforeRender;
      o.onBeforeRender = function(...args) {
        if (args[2] === camera) main++;
        else if (g.scene.overrideMaterial) shadow++;
        before.apply(this,args);
      };
      undo.push(() => { o.onBeforeRender = before; });
    });
  }
  camera.position.set(start.x,start.y+6,start.z); camera.up.set(0,1,0);
  camera.lookAt(end.x,end.y+2.7,end.z); camera.fov = 78; camera.updateProjectionMatrix();
  camera.updateMatrixWorld(); g.sky.mesh.position.copy(camera.position);
  g.world.view(camera.position); g.updateVisuals(); g.updateLights();
  g.placeShadow(start.x,start.y,start.z,start.tx,start.tz);
  const fast = renderer.drawingPipeline, reference = new StandardDrawingPipeline();
  const canvas = document.createElement('canvas'), target = renderer.domElement;
  canvas.width = target.width; canvas.height = target.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const draw = (pipeline: StandardDrawingPipeline) => {
    renderer.drawingPipeline = pipeline;
    // PassNode updates once per NodeFrame. Advance its id without advancing
    // shader time; otherwise the second draw only copies the previous image.
    const { nodeFrame } = (renderer as unknown as { _nodes: { nodeFrame: { frameId: number } } })._nodes;
    nodeFrame.frameId++;
    renderer.info.reset(); main = shadow = 0; g.render(0);
    context.drawImage(target,0,0);
    const { drawCalls, triangles } = renderer.info.render;
    return { main, shadow, drawCalls, triangles, pixels: context.getImageData(0,0,canvas.width,canvas.height).data };
  };
  try {
    const { pixels: a, ...full } = draw(reference);
    const { pixels: b, ...filtered } = draw(fast);
    if (!full.main || filtered.main !== full.main || filtered.shadow !== full.shadow) {
      throw new Error('Field comparison did not render both camera and shadow sets');
    }
    let changed = 0, max = 0;
    for (let i=0; i<a.length; i++) {
      const delta = Math.abs(a[i]-b[i]);
      if (delta) { changed++; max = Math.max(max,delta); }
    }
    const coverage = 'stats' in fast && typeof fast.stats === 'object' ? { ...fast.stats } : null;
    return { index, full, filtered, changed, max, coverage };
  } finally {
    renderer.drawingPipeline = fast;
    reference.dispose();
    for (const restore of undo) restore();
  }
}