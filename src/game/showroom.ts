import * as T from 'three/webgpu';
import { Chassis } from './softBody';
import { binderTint, PODS } from './data';
import { damageModel, partsDue } from './podDamage';
import { podEnvelope } from './podDesigns';
import { buildPodModel, type PodLook, type PodVisual } from './podModel';
import type { StyleSlot } from './styleChoices';
import { orbitStick } from '../ui/padNav';
import { TEST_SECONDS, testStand, type TestStandClock } from './soundDesign';
import { radianceMap } from './hdrAssets';
import { Headlights } from './lights';
import { BOOST_TRIP, SMOKE_START } from './failure';
import { Particles } from './particles';
import { showroomFloor } from './podHangar';
import { loadCasts } from './forge/castData';

export interface PreviewLook extends PodLook { podId: string; colors: [string, string, string] }
export type Inspection = StyleSlot | 'pilot' | 'spinner' | 'flaps';

// The horizon reflected in metal has a warm strip of sunlit ground below cool, directional skylight.
// A compact panorama avoids rendering a second world (and compiling its sky) in each preview.
function reflectionMap(outside: boolean) {
  const map = document.createElement('canvas'); map.width = 512; map.height = 256;
  const ctx = map.getContext('2d')!, ramp = ctx.createLinearGradient(0, 0, 0, 256);
  const stops = outside ? ['#8db4e4', '#c0d5ec', '#f7e8cf', '#ffd49d', '#624335', '#b37c50', '#62462e']
    : ['#798496', '#454f61', '#2d3744', '#95a3ae', '#221b13', '#38342e', '#141415'];
  [0, 0.26, 0.4, 0.454, 0.501, 0.62, 1].forEach((s, i) => ramp.addColorStop(s, stops[i]));
  ctx.fillStyle = ramp; ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 124; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#271e18' : '#42332b';
    ctx.fillRect(i * 4.2, 121 - 9 * Math.sin(i * 0.5) ** 4 - (i % 8), 8, 14 + i % 4);
  }
  ctx.fillStyle = '#fff';
  for (const x of [25, 168, 302, 417]) {
    ctx.fillRect(x, 72, 68, 10); ctx.fillRect(x + 3, 87, 61, 2); ctx.fillRect(x + 11, 99, 3, 20);
  }
  const environment = new T.CanvasTexture(map);
  environment.colorSpace = T.SRGBColorSpace; environment.mapping = T.EquirectangularReflectionMapping;
  return environment;
}

function contactShade() {
  const map = document.createElement('canvas'); map.width = map.height = 128;
  const ctx = map.getContext('2d')!, ramp = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  ramp.addColorStop(0, '#100906ef'); ramp.addColorStop(0.38, '#120a08c6');
  ramp.addColorStop(0.74, '#180d0739'); ramp.addColorStop(1, '#130b0600');
  ctx.fillStyle = ramp; ctx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(map); texture.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ transparent: true, map: texture, opacity: 0.84, depthWrite: false });
}

/** A light sample of the actual build, including fitted parts, for the auto-framing lens. */
function framePoints(pod: PodVisual) {
  const points: number[] = [], v = new T.Vector3();
  pod.group.updateMatrixWorld(true);
  pod.group.traverse(o => {
    if (!(o instanceof T.Mesh) || o.material.transparent || !o.visible) return;
    const a = o.geometry.attributes.position;
    for (let i = 0, step = 1 + Math.floor(a.count / 420); i < a.count; i += step) {
      v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
      points.push(v.x, v.y, v.z);
    }
  });
  return new Float32Array(points);
}

export function showroom(el: HTMLDivElement, outside: boolean, animated: boolean | 'capture', forceGL: boolean, testClock?: TestStandClock) {
  let disposed = false, dirty = true, software = false, raf = 0, prev = 0, tick = 0;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 0.2, 135);
  const renderer = new T.WebGPURenderer({ alpha: true, antialias: true, forceWebGL: forceGL });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = outside ? 0.87 : 0.96;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true'); canvas.style.width = canvas.style.height = '100%';
  // Match the grazing sunset on the launch apron. The hangar has cooler
  // overhead illumination, but uses the same exposure reference for metal.
  const key = new T.DirectionalLight(outside ? '#ffdfb5' : '#ffe4ca', outside ? 3.42 : 3.09);
  key.position.set(7, outside ? 7 : 11, -10); key.castShadow = true; key.shadow.mapSize.setScalar(1536);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 0.5, far: 39 });
  key.shadow.camera.updateProjectionMatrix(); key.shadow.bias = -0.00026; key.shadow.normalBias = 0.011; key.shadow.radius = 3.2;
  const fill = new T.DirectionalLight('#d3e6ff', outside ? 0.96 : 1.28); fill.position.set(-4, 6, 7);
  const rim = new T.DirectionalLight(outside ? '#ffb572' : '#87c3ff', outside ? 2.07 : 2.4); rim.position.set(-9, 2, -6);
  scene.add(key, fill, rim, new T.HemisphereLight('#dae7ff', outside ? '#f7a867' : '#ac9181', 0.32));
  let environment: T.Texture | undefined, floor: ReturnType<typeof showroomFloor> | undefined;
  const shade = contactShade(), plane = new T.PlaneGeometry(1, 1), shadows = new T.Group();
  const patches = Array.from({ length: 3 }, () => { const m = new T.Mesh(plane, shade); m.rotation.x = -Math.PI / 2; return m; });
  shadows.add(...patches); scene.add(shadows);
  const binder = new T.PointLight(0x7bc4ff, 7.4, 5, 1.64);
  const lights = new Headlights(1);
  scene.add(lights.mesh);
  let pod: PodVisual | undefined, id = '', health = 100, length = 17, pts: Float32Array = new Float32Array(0);
  let fumes: Particles | undefined, lastFume = 0;
  const outlet = new T.Vector3(), jet = new T.Vector3(), stationary = new T.Vector3();
  const clearFumes = () => {
    if (fumes) { scene.remove(fumes.group); fumes.dispose(); fumes = undefined; }
  };
  const driver = { steer: 0, roll: 0, shake: 0, structure: undefined as Chassis | undefined };
  const previewDamage = () => {
    driver.structure = undefined;
    if (!pod || health >= 100) return;
    const frame = new Chassis(PODS.find(def => def.id === id)!);
    frame.strike(-1, 'side', (100-health)*0.48, 0);
    frame.strike(1, 'front', 0, (100-health)*0.414);
    for (let i = 0; i < 12; i++) frame.advance(1/120, false);
    driver.structure = frame;
  };
  let activate: (() => void) | undefined;
  let pending: ReturnType<typeof setTimeout> | undefined;
  let gl: WebGL2RenderingContext | undefined, fence: WebGLSync | null = null;
  let width = 0, height = 0, dragging = false, lastX = 0, lastY = 0, lastInput = 0, zoom = 1;
  const startAngle = outside ? -0.685 : -0.783;
  let angle = startAngle, pitch = outside ? 0.221 : 0.254;
  let focus: [number, number] | undefined, pinned = false, closeUp: 'pilot' | 'spinner' | undefined;
  /** how far the flaps stand open: only while they are being chosen */ let show = 0;
  let rotor: T.Mesh | undefined, rotorDistance = 8;
  const subject = new T.Vector3();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let framedYaw = NaN, framedPitch = NaN, framedZoom = NaN;
  const resize = () => {
    framedYaw = NaN;
    width = Math.max(1, el.clientWidth); height = Math.max(1, el.clientHeight);
    const scale = el.getBoundingClientRect().width / width;
    const pixels = animated === 'capture' ? 1 : Math.min(software ? 0.98 : 2, Math.max(1, scale * devicePixelRatio));
    renderer.setPixelRatio(Math.min(pixels, Math.sqrt(2800000 / (width * height))));
    renderer.setSize(width, height, false); dirty = true;
  };
  const observer = new ResizeObserver(resize);
  // The framing samples are immutable for a given build. While the camera is
  // pinned we can animate the hardware without projecting them again.
  const frame = (yaw: number, bank: number, d: number) => {
    if (framedYaw === yaw && framedPitch === pitch && framedZoom === zoom) return;
    framedYaw = yaw; framedPitch = pitch; framedZoom = zoom;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(bank), sb = Math.sin(bank);
    let minX = 1, maxX = -1, minY = 1, maxY = -1;
    for (let i = 0; i < pts.length; i += 3) {
      const x = cb * pts[i] - sb * pts[i + 1], y = sb * pts[i] + cb * pts[i + 1], z = pts[i + 2];
      const pz = ca * z - sa * x, depth = d - cp * pz - y * sp;
      const u = (ca * x + sa * z) / depth, v = (cp * y - sp * pz) / depth;
      minX = Math.min(minX, u); maxX = Math.max(maxX, u); minY = Math.min(minY, v); maxY = Math.max(maxY, v);
    }
    const gate = Math.max((maxX - minX) * height / width / (outside ? 0.907 : 0.852), (maxY - minY) / (outside ? 0.655 : 0.656), 0.165) / zoom;
    camera.position.set(0, sp * d, cp * d); camera.lookAt(0, 0, 0);
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(gate / 2));
    camera.setViewOffset(width, height, height * (minX + maxX) / (2 * gate) - (outside ? 0 : width * 0.039), -height * (minY + maxY) / (2 * gate), width, height);
  };
  const pose = (t: number, testTime?: number) => {
    if (!pod) return;
    const yaw = angle + (outside && !dragging ? Math.sin(t * 0.23) * 0.039 : 0);
    const bank = outside ? -0.204 : -0.093, d = length * 1.79 + 6.4;
    if (testClock) testClock.axis = Math.cos(yaw) * Math.cos(bank);
    if (!closeUp) frame(yaw, bank, d);
    shadows.rotation.y = yaw; if (floor) floor.mesh.visible = !closeUp;
    pod.group.rotation.set(0, yaw, bank, 'YXZ');
    pod.group.position.y = Math.sin(t * 1.65) * 0.068;
    const sw = Math.sin(t * 1.2) * 0.092;
    const test = testTime !== undefined && testTime < TEST_SECONDS ? testStand(testTime) : null;
    const boost = health < BOOST_TRIP ? 0 : test?.pressure ?? 0;
    pod.setEngineMotion(sw, -sw, 0, 0, 0);
    const snap = Math.sin(31 * t) * 0.9 + Math.cos(79 * t + 1.1) * 0.65;
    binder.intensity = 8.6 + snap + boost * 4.2;
    driver.steer = test?.steer ?? 0.28 * Math.sin(t * 1.32);
    driver.roll = sw;
    pod.update(t, test?.throttle ?? 0.18, boost, test?.airbrake ?? show, health / 100, health / 100, 0.057 + 0.53 * boost, driver);
    lights.begin(); lights.write(pod, outside ? 0.13 : 0.65, health, health); lights.end();
    if (!outside && !reduce && !closeUp && health < SMOKE_START) {
      if (!fumes) {
        fumes = new Particles(0.42, 0, 1);
        fumes.setScale(height); fumes.setLight(key.position.clone().normalize(), 0.71);
        scene.add(fumes.group);
      }
      const dt = Math.min(0.1, Math.max(0, t - lastFume));
      for (let i=0; i<pod.smoke.length; i++) {
        const s = pod.smoke[i];
        s.step(health, pod.engineOut[i], dt);
        pod.exhaustWorld(i,t,outlet,jet);
        fumes.engineTrail(outlet, jet, stationary, s, s.count(dt, 0, 1.45), dt, test?.throttle ?? 0.2, true, 0.84);
      }
      fumes.update(dt,camera.position,t);
    } else clearFumes();
    lastFume = t;
    if (closeUp) {
      framedYaw = NaN;
      // Track the actual axle through the engine's suspension travel.
      const hub = closeUp === 'spinner' ? rotor : undefined;
      if (hub) hub.getWorldPosition(subject);
      else {
        pod.body.localToWorld(subject.copy(pod.eye));
        subject.y -= 0.139;
      }
      const distance = (hub ? rotorDistance : 2.59)/zoom;
      camera.clearViewOffset(); camera.aspect = width/height; camera.fov = hub ? 24 : 31;
      camera.position.copy(subject);
      camera.position.y += Math.sin(pitch)*distance; camera.position.z += Math.cos(pitch)*distance;
      camera.lookAt(subject); camera.updateProjectionMatrix();
    }
  };
  let padTime = 0;
  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    // Poll before the stock thumbnail and reduced-motion shortcuts. The pad
    // must be able to activate a model even when no draw is pending.
    const seconds = Math.min(0.08, (now - padTime) / 1000); padTime = now;
    if (!outside && !dragging && !document.hidden && !document.body.dataset.padCapture && navigator.getGamepads) {
      for (const pad of navigator.getGamepads()) {
        if (!pad || !pad.connected || pad.mapping !== 'standard') continue;
        const turn = orbitStick(pad.axes);
        if (!turn) continue;
        activate?.(); focus = undefined; lastInput = now;
        angle += turn.x * seconds * 2.42;
        pitch = T.MathUtils.clamp(pitch + turn.y * seconds * 1.28, 0.048, 1.253);
        dirty = true;
        break;
      }
    }
    // Keep stock software thumbnails inexpensive, but an activated 3D preview
    // must not freeze after dragging. Pace software draws instead of queuing them.
    const live = !reduce && animated === true;
    // A test can start while a stock thumbnail is waiting for its 3D model.
    if (live && testClock?.current && !document.hidden) activate?.();
    if (!pod || document.hidden || (!dirty && (!live || now - prev < (software ? 360 : 20)))) return;
    if (gl && fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence); fence = null;
    }
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (live) tick += software ? Math.min(0.1, dt * 2) : dt;
    if (focus) {
      const ease = live && !software ? 1 - Math.exp(-dt*9.5) : 1;
      angle += (focus[0] - angle)*ease;
      pitch += (focus[1] - pitch)*ease;
      if (Math.abs(focus[0]-angle) + Math.abs(focus[1]-pitch) < 0.001) focus = undefined;
    } else if (live && !software && !pinned && !outside && !dragging && now - lastInput > 3100) angle += dt * 0.192;
    pose(tick, live ? testClock?.current?.() : undefined); renderer.render(scene, camera);
    if (gl) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
    if (dirty) { el.dataset.rendered = id; dirty = false; }
  };
  const events = new AbortController(), { signal } = events;
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    dragging = true; focus = undefined; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId);
  }, { signal });
  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    activate?.();
    const k = Math.min(0.018, 6.1 / Math.max(el.getBoundingClientRect().width, 1));
    angle += (e.clientX - lastX) * k; pitch = T.MathUtils.clamp(pitch + (e.clientY - lastY) * k * 0.54, 0.048, 1.253);
    lastX = e.clientX; lastY = e.clientY; dirty = true;
  }, { signal });
  el.addEventListener('lostpointercapture', () => { dragging = false; lastInput = performance.now(); }, { signal });
  el.addEventListener('wheel', e => {
    activate?.();
    e.preventDefault(); zoom = T.MathUtils.clamp(zoom * Math.exp(-T.MathUtils.clamp(e.deltaY, -180, 180) * 0.0012), 0.69, outside ? 1.4 : 2.6);
    lastInput = performance.now(); dirty = true;
  }, { signal, passive: false });
  el.addEventListener('dblclick', () => {
    zoom = 1; focus = undefined; dirty = true;
    angle = closeUp === 'spinner' ? -0.19 : startAngle;
    pitch = closeUp === 'spinner' ? 0.11 : outside ? 0.221 : 0.254;
  }, { signal });

  return {
    async start(lost: () => void) {
      const [photo] = await Promise.all([radianceMap(outside ? 'dusk' : 'hangar'), renderer.init(), loadCasts()]);
      if (disposed) { photo?.dispose(); return; }
      environment = photo ?? reflectionMap(outside);
      environment.mapping = T.EquirectangularReflectionMapping;
      scene.environment = environment;
      scene.environmentIntensity = outside ? 0.74 : 0.66;
      renderer.onDeviceLost = () => { if (!disposed) lost(); };
      const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; device?: { adapterInfo?: { isFallbackAdapter?: boolean; architecture?: string } } };
      if (backend.isWebGPUBackend) {
        const adapter = backend.device?.adapterInfo;
        software = !!adapter?.isFallbackAdapter || adapter?.architecture === 'swiftshader';
      } else {
        const gl = renderer.getContext() as WebGL2RenderingContext, info = gl.getExtension('WEBGL_debug_renderer_info');
        software = !!info && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      }
      el.dataset.driver = software ? 'cpu' : 'gpu';
      if (software && animated !== 'capture') {
        key.castShadow = false;
        if (!backend.isWebGPUBackend) gl = renderer.getContext() as WebGL2RenderingContext;
      }
      if (!outside && !software) { floor = showroomFloor(); shadows.add(floor.mesh); }
      el.appendChild(canvas); resize();
      if (animated !== 'capture') { observer.observe(el); raf = requestAnimationFrame(loop); }
    },
    /** Deterministic full-detail frame, independent of host speed or display density. */
    capture() {
      if (animated !== 'capture' || !pod || !environment?.name.startsWith('radiance:')) throw new Error('Studio not ready');
      pose(0.115); renderer.render(scene, camera);
      return canvas.toDataURL('image/webp', 0.967);
    },
    show(look: PreviewLook, stock = false) {
      clearTimeout(pending);
      clearFumes();
      if (pod) { scene.remove(pod.group); pod.dispose(); pod = undefined; }
      activate = undefined; rotor = undefined;
      if (id !== look.podId) {
        zoom = 1; angle = startAngle; pitch = outside ? 0.221 : 0.254; focus = undefined;
        if (testClock) testClock.axis = Math.cos(angle);
      }
      id = look.podId;
      // Debounce quick browsing on software GL. An idle selection must still
      // become a live 3D model, with actual spinning hubs and moving pilot.
      if (software && stock && animated !== 'capture') {
        delete el.dataset.rendered;
        activate = () => this.show(look);
        if (!reduce && animated) pending = setTimeout(() => activate?.(), 1400);
        return;
      }
      const def = PODS.find(d => d.id === id)!;
      const env = podEnvelope(def); length = env.length;
      pod = buildPodModel(def, look.colors, 3, 1024, false, look);
      if (!outside) {
        rotor = pod.body.getObjectByName('Rotor-1') as T.Mesh | undefined;
        if (rotor) {
          const g = rotor.geometry;
          if (!g.boundingBox) g.computeBoundingBox();
          const b = g.boundingBox!;
          rotorDistance = Math.max(0.61, b.max.x, b.max.y) * 6.3 + Math.max(0, b.max.z);
        }
      }
      pts = framePoints(pod); framedYaw = NaN; previewDamage();
      const z = (env.engL.frontZ + env.engL.backZ) / 2;
      binder.color.set(binderTint(def, look.colors[2])); binder.position.set(0, 0.63, z + 1.4); pod.group.add(binder);
      scene.add(pod.group); pod.setParts(partsDue(damageModel(id), health, health));
      const y = Math.min(env.engL.minY, env.engR.minY) - 0.69;
      [env.engL, env.engR].forEach((e, i) => {
        patches[i].scale.set(Math.max(3.95, 4.16 * Math.abs(e.outerX - e.x)), (e.frontZ - e.backZ) * 1.69, 1);
        patches[i].position.set(e.x - 0.44, y, z + 0.57);
      });
      patches[2].scale.set(4.35, 6.91, 1); patches[2].position.set(-0.33, y - 0.817, env.cockpit.z + 0.6);
      // in the hangar the racer hovers over a real floor, and what the lamps cannot reach is dark right under it
      if (floor) { const low = Math.min(y, env.engL.minY - 0.76, env.engR.minY - 0.76); floor.mesh.position.y = low; patches.forEach((m, i) => { m.position.y = low + 0.012 + i * 0.004; }); }
      dirty = true;
    },
    inspect(slot?: Inspection) {
      if (outside) return;
      pinned = !!slot;
      const was = closeUp;
      closeUp = slot === 'pilot' || slot === 'spinner' ? slot : undefined;
      if (was !== closeUp) { zoom = 1; dirty = true; angle = startAngle; pitch = 0.254; }
      if (slot === 'spinner') {
        activate?.(); focus = undefined; angle = -0.19; pitch = 0.11; dirty = true;
        return;
      }
      if (slot === 'pilot') {
        activate?.(); focus = undefined; angle = -0.83; pitch = 0.364; dirty = true;
        return;
      }
      show = 0; if (!slot) { focus = undefined; return; }
      activate?.();
      const views: Record<StyleSlot, [number, number]> = {
        intake: [-0.471, 0.213], nozzle: [-2.462, 0.325], fins: [-1.091, 0.39], canopy: [-2.335, 0.458],
      };
      const [target, y] = views[slot === 'flaps' ? 'fins' : slot]; show = slot === 'flaps' ? 0.85 : 0; // (chosen flaps are shown open)
      const turn = Math.PI*2;
      focus = [target + Math.round((angle - target) / turn)*turn, y];
      lastInput = performance.now(); dirty = true;
    },
    damage(hp: number) {
      health = hp; if (hp !== 100) activate?.();
      if (pod && health >= SMOKE_START) for (const s of pod.smoke) s.reset();
      if (pod) { pod.setParts(partsDue(damageModel(id), hp, hp)); previewDamage(); }
      dirty = true;
    },
    dispose() {
      clearFumes(); floor?.dispose();
      lights.dispose();
      disposed = true; events.abort(); cancelAnimationFrame(raf); observer.disconnect();
      clearTimeout(pending);
      if (gl && fence) gl.deleteSync(fence);
      pod?.dispose(); plane.dispose(); shade.map?.dispose(); shade.dispose(); key.shadow.dispose(); environment?.dispose();
      canvas.remove(); delete el.dataset.rendered; delete el.dataset.driver;
      void renderer.dispose().catch(() => {});
    },
  };
}