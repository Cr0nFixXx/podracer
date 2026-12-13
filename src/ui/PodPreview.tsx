import { useEffect, useRef } from 'react';
import * as THREE from 'three/webgpu';
import { PODS, STAT_KEYS, THEMES } from '../game/data';
import { buildPodModel, type PodLook, type PodVisual } from '../game/podModel';
import { podEnvelope } from '../game/podDesigns';
import { damageModel, partsDue } from '../game/podDamage';
import { makeSky } from '../game/sky';
import { tuneTiers } from '../game/podKitParts';
import { PART_COLOR } from '../game/settings';
import sirocco from '../assets/vey-sirocco.webp';

interface Props { podId: string; colors: [string, string, string]; pattern?: number; finish?: number; /** Style-Teile and the paint of the add-on parts */ kit?: PodLook['kit']; /** tuning steps (their parts show on the pod) */ tune?: PodLook['tune']; /** the own colour of the add-on parts */ partColor?: string;
  /** Schadens-Vorschau: engine health in percent (both sides); Bruchteile below their step are gone. Default 100 */ health?: number; className?: string; autoRotate?: boolean; showcase?: boolean; }
interface St {
  scene: THREE.Scene; pod: PodVisual | null; drag: boolean; rot: number; pitch: number; lastX: number; lastY: number;
  zoom: number; health: number; points: THREE.Vector3[]; dirty: boolean; orbit: boolean; length: number;
}

// Use the visible hardware, not the much longer exhaust plumes, to frame each racer.
function silhouette(pod: PodVisual) {
  const points: THREE.Vector3[] = [], p = new THREE.Vector3();
  pod.group.updateMatrixWorld(true);
  pod.group.traverse(obj => {
    if (!(obj instanceof THREE.Mesh) || obj.renderOrder >= 2) return;
    const a = obj.geometry.attributes.position;
    for (let i = 0; i < a.count; i += 13) points.push(p.fromBufferAttribute(a, i).applyMatrix4(obj.matrixWorld).clone());
  });
  return points;
}

function compose(cam: THREE.PerspectiveCamera, st: St, w: number, h: number, showcase: boolean) {
  const orientation = new THREE.Euler(st.pitch, st.rot, 0);
  const transform = new THREE.Matrix4().makeRotationFromEuler(orientation);
  const p = new THREE.Vector3();
  const f = h * 0.5 / Math.tan(cam.fov * Math.PI / 360);
  let distance = st.length * 1.75;
  let cx = 0, cy = 0;
  // Three quick iterations account for perspective on long pods and tall sails.
  for (let pass = 0; pass < 4; pass++) {
    let l = Infinity, r = -Infinity, t = -Infinity, b = Infinity;
    for (const q of st.points) {
      p.copy(q).applyMatrix4(transform);
      const k = f / Math.max(1, distance - p.z);
      l = Math.min(l, p.x * k); r = Math.max(r, p.x * k);
      t = Math.max(t, p.y * k); b = Math.min(b, p.y * k);
    }
    if (pass < 3) {
      const factor = Math.max((r - l) / (w * (showcase ? 0.91 : 0.82)), (t - b) / (h * (showcase ? 0.77 : 0.65)));
      distance *= 1 + (factor - 1) * 0.75;
    } else { cx = (l + r) * 0.5; cy = (b + t) * 0.5; }
  }
  cam.position.set(0, 0, distance * st.zoom);
  cam.setViewOffset(w, h, cx / st.zoom - (showcase ? 0 : w * 0.069), -cy / st.zoom - h * (showcase ? 0.036 : 0.008), w, h);
}

/** Rotating hangar preview – WebGPURenderer (WebGPU, automatic WebGL2 fallback). */
export default function PodPreview({ podId, colors, pattern, finish, kit, tune, partColor, health = 100, className, autoRotate = true, showcase = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const stateRef = useRef<St | null>(null);
  // Asynchronous shader startup: use a capture of this exact factory model
  // only. Never show a factory image over somebody's custom paint or hardware.
  const stock = PODS.find(p => p.arena);
  const initial = showcase && podId === stock?.id && stock.colors.every((color, i) => colors[i] === color)
    && pattern === undefined && !finish && !Object.values(kit ?? {}).some(Boolean)
    && !Object.values(tune ?? {}).some(Boolean);

  useEffect(() => {
    const el = ref.current!;
    let disposed = false;
    const r = new THREE.WebGPURenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.925; r.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(r.domElement); r.domElement.style.width = '100%'; r.domElement.style.height = '100%';
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(29, 1, 0.1, 320);
    const key = new THREE.DirectionalLight('#ffe1b5', 4.21); key.position.set(9, 13, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    const sc = key.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14;
    key.shadow.normalBias = 0.023; key.shadow.bias = -0.0003; key.shadow.intensity = 0.82;
    const rim = new THREE.DirectionalLight('#ffab4f', 4.3); rim.position.set(5, 4, -9);
    const fill = new THREE.DirectionalLight('#b3d9ff', 2.23); fill.position.set(-8, 3, 6);
    scene.add(key, rim, fill, new THREE.HemisphereLight('#fef6eb', '#b0784d', 0.46));
    const st: St = { scene, pod: null, drag: false, rot: -0.815, pitch: 0.327, lastX: 0, lastY: 0, zoom: 1, health: 100, dirty: true, orbit: autoRotate, points: [], length: 12 };
    stateRef.current = st;
    const resize = () => { r.setSize(el.clientWidth, el.clientHeight, false); st.dirty = true; };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    let slow = false, frame = 0, last = 0, t = 0, initialized = false, presented = false;
    let env: THREE.RenderTarget | undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loop = () => {
      if (disposed) return;
      frame = requestAnimationFrame(loop);
      const now = performance.now(), dt = Math.min(0.1, (now - last) * 0.001);
      if (document.hidden || !st.points.length || !el.clientHeight || !el.clientWidth || (!st.dirty && (reduce || slow || now - last < 16))) return;
      if (!reduce) t += dt;
      if (!st.drag && st.orbit && !showcase && !reduce && t > 1.6) { st.rot += dt * 0.17; st.dirty = true; }
      if (st.dirty) compose(cam, st, el.clientWidth, el.clientHeight, showcase);
      if (st.pod) {
        const sw = Math.sin(t * 1.4) * 0.097;
        const yaw = st.orbit && showcase ? 0.059 * Math.sin(t * 0.52) : 0;
        st.pod.group.rotation.set(st.pitch, st.rot + yaw, 0);
        st.pod.group.position.y = Math.sin(t * 1.57) * 0.076;
        st.pod.setEngineMotion(sw, -sw, 0, 0, 0);
        st.pod.update(t, 0.22, 0, 0, st.health / 100, st.health / 100, 0);
      }
      st.dirty = false; last = now;
      r.render(scene, cam);
      if (!presented) {
        presented = true;
        requestAnimationFrame(() => { if (!disposed) el.dataset.rendered = '1'; });
      }
    };
    queueMicrotask(async () => {
      if (disposed) return;
      try {
        await r.init(); initialized = true;
        if (disposed) { r.dispose(); return; }
        if (!('isWebGPUBackend' in r.backend)) {
          const gl = r.getContext() as WebGL2RenderingContext;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          slow = !!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
        }
        // Avoid a queue of emulated GPU frames. On software adapters the idle
        // motion is composited by CSS; edits and drags still draw the live mesh.
        if (slow) el.dataset.software = '1';
        r.shadowMap.enabled = !slow; r.shadowMap.type = THREE.PCFShadowMap;
        const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene();
        const sky = makeSky(THEMES.desert, true).mesh; es.add(sky);
        env = pm.fromScene(es, 0.02, 1, 20000, { size: slow ? 64 : 256 });
        scene.environment = env.texture; scene.environmentIntensity = 0.52;
        pm.dispose(); sky.geometry.dispose(); sky.material.dispose();
        loop();
      } catch (err) {
        if (!disposed) {
          el.dataset.unavailable = '1';
          console.warn('3D-Vorschau nicht verfügbar', err);
        }
      }
    });
    const down = (e: PointerEvent) => { st.drag = true; st.lastX = e.clientX; st.lastY = e.clientY; };
    const move = (e: PointerEvent) => {
      if (!st.drag) return;
      st.orbit = false; st.dirty = true;
      st.rot += (e.clientX - st.lastX) * 0.009;
      st.pitch = THREE.MathUtils.clamp(st.pitch - (e.clientY - st.lastY) * 0.006, -1.12, 1.37);
      st.lastX = e.clientX; st.lastY = e.clientY;
    };
    const up = () => { st.drag = false; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); st.dirty = true; st.zoom = Math.min(1.6, Math.max(0.48, st.zoom * (e.deltaY > 0 ? 1.1 : 0.9))); };
    const reset = () => { st.rot = -0.815; st.pitch = 0.327; st.zoom = 1; st.orbit = autoRotate; st.dirty = true; t = 0; };
    el.addEventListener('dblclick', reset); window.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => {
      disposed = true; cancelAnimationFrame(frame); ro.disconnect(); st.pod?.dispose(); env?.dispose(); key.shadow.dispose();
      if (initialized) r.dispose(); r.domElement.remove();
      el.removeEventListener('dblclick', reset); window.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel); el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const st = stateRef.current; if (!st) return;
    const frame = requestAnimationFrame(() => {
      if (st.pod) { st.scene.remove(st.pod.group); st.pod.dispose(); }
      const def = PODS.find(p => p.id === podId)!;
      const pod = buildPodModel(def, colors, 3, 1024, false, { pattern, finish, kit, tune, partColor });
      st.scene.add(pod.group); st.pod = pod; st.points = silhouette(pod); st.length = podEnvelope(def).length; st.dirty = true;
      // The UI audit compares the selected equipment across the two previews.
      const levels = tuneTiers(tune);
      const paint = kit?.paint ? `|paint ${kit.paint}${kit.paint === 3 ? ' ' + (partColor ?? PART_COLOR) : ''}` : '';
      const deck = kit?.deck ? `|deck ${kit.deck}` : '';
      if (ref.current) ref.current.dataset.podLook = `${podId}|${kit?.fins ?? 0}${kit?.intake ?? 0}${kit?.nozzle ?? 0}|${STAT_KEYS.map(k => levels[k]).join('')}|${kit?.canopy ?? 0}${paint}${deck}`;
      pod.setParts(partsDue(damageModel(podId), st.health, st.health));
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [podId, colors, pattern, finish, JSON.stringify(kit), JSON.stringify(tuneTiers(tune)), partColor]); // (the model shows tuning as part tiers: a step that changes no tier needs no rebuild)

  useEffect(() => { // Schadens-Vorschau: no rebuild, the model only drops or gets back its Bruchteile
    const st = stateRef.current; if (!st) return;
    st.health = health; st.dirty = true; st.pod?.setParts(partsDue(damageModel(podId), health, health));
  }, [health, podId]);

  return <div ref={ref} className={`${className ?? ''} ${showcase ? '' : 'hangar-preview'}`} style={{ cursor: 'grab', touchAction: 'none' }}>
    {initial && <img src={sirocco} className="pit-still" alt="" draggable={false} />}
    <span className="preview-unavailable">3D-Vorschau benötigt WebGPU oder WebGL 2</span>
  </div>;
}
