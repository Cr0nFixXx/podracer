// ===== 3D-2b-3-3a / 3D-2b-3-3b-1: the raymarched exhaust jets of ONE pod (one volume per engine), player's pod and rival (near stage), OFF in the game =====
// 3D-2b-2 and 3D-2b-3-2 built the volume (render/exhaust.ts) and let the harness place ONE jet by hand. This module owns that job for a whole pod: for every engine of a `PodVisual` it keeps one `JetVolume`, takes the exit point and
// the axis from the SAME function the particles and the nozzle light use (`exhaustWorld`, held by tools/ci/podsExhaust.ts), the style from `podLayout`, the pinch from the drive, and the nominal nozzle radius and the distance
// from the old flame cone to the exit plane (= the virtual source of the plume inside the nozzle) from `pod.exhaustJet`, which the assembly measured when it built the engine (a rival's cones are merged into one net per bank and
// cannot be measured any more). Then it takes the old flames of that pod out of the picture.
//  - ORDER: `update` must run AFTER `pod.update`. `pod.update` sets every hero cone `visible = !engineOut[...]` anew each frame; this module hides the cones afterwards and reads `engineOut` itself (never the cones' `visible`, so the order of the calls
//    cannot change the answer for a flamed-out engine).
//  - OFF is the default and costs nothing: `update` returns at once, the volumes are hidden (a hidden mesh builds no shader and draws nothing), the cones and nets are untouched: the picture of the old tree, bit for bit.
//  - The volumes hang on the scene ROOT (`attach(parent)`; the parent must carry no transform), not in the pod's group: their world frame comes from `exhaustWorld`. So they do not inherit the visibility of a rival's near group:
//    they are shown only while `pod.nearStage()` is true (the mid and far stage use `distantExhaust`).
//  - A hero has one outer and one core cone per engine (`pod.flames`); a rival has one merged net per bank (`pod.plumes`, which also carries the flames of engines that are still alive): while on, the cones and the nets are hidden and every living engine
//    gets its own jet.
//  - `depth`: the march ends at the depth of the opaque scene (3D-2b-3-2). All volumes of one pod share ONE depth node: every node instance copies the framebuffer once per render(), so one node means one copy for every engine of the pod.
//    (What that copy costs in the game is measured in 3D-2b-3-4, first in the cockpit camera.)
//  - 3D-3-3a: the same `update` reports every live engine of the near stage to the heat haze field (`HEAT.put`, render/heat.ts; numbers from `hazeFeed`, podHaze.ts). Nothing reads the slots yet (`HEAT.mode` 0), so no picture changes.
//  - The damage look (3D-2b-3-3b-2): the old flames flicker and weaken below 15 % / 35 % health (the hero's cones with `sp`, a rival's nets with `power`, `reach`, `sputter`). `pod.update` writes the same factors per engine side
//    into `pod.jetDamage` (hero and rival one way); after `jetSpec` this module applies them with `jetDamaged` (the plume gets shorter, its core with it, and dimmer). Undamaged = 1 and 1 = the spec untouched, bit for bit.
//    Read AFTER `pod.update`, like the visibility of the cones. A rival writes them in the near stage only (the jets are shown there only).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { makeJetVolume, type JetVolume } from './render/exhaust';
import { jetDamaged, jetSpec, newJetSpec, type JetSpec } from './podJet';
import { podLayout } from './podLayouts';
import type { PodDef } from './data';
import type { PodVisual } from './podModel';
import { hazeFeed, newHazeFeed } from './podHaze';
import { HEAT, type HeatField } from './render/heat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;

/** What `update` last computed for one engine (live objects: the vectors are rewritten by every `update`). */
export interface PodJetInfo { exit: THREE.Vector3; axis: THREE.Vector3; spec: JetSpec; start: number; radius: number; style: string }

export interface PodJetsOptions {
  /** the march ends at the depth of the opaque scene, the plume meets the ground (3D-2b-3-2). Default off: the hull wall decides. */
  depth?: boolean;
  /** one depth node for every volume (default: a new one for this pod). Only read with `depth`. */
  depthNode?: unknown;
  /** the engines that get a jet (default: every engine of the pod). The harness passes `[0]` to show the new jet next to the old flame of the other engine. */
  engines?: number[];
}

interface Jet { engine: number; side: number; vol: JetVolume; cones: THREE.Mesh[]; info: PodJetInfo }

export class PodJets {
  private readonly jets: Jet[] = [];
  private readonly color: THREE.Color;
  private parent: THREE.Object3D | null = null;
  /** The shared scene-depth node (one framebuffer copy for all engines) or undefined without `depth`. */
  readonly depthNode: unknown;
  /** OFF by default. While off, `update` does nothing and the volumes are hidden. */
  enabled = false;
  /** 3D-3-3a: the field the engines report their heat haze to (the game: `HEAT`; a test passes a field of its own). Nothing reads the slots before 3D-3-3b. */
  heat: HeatField = HEAT;
  private readonly hzO = new THREE.Vector3();
  private readonly hzA = new THREE.Vector3();
  private readonly feed = newHazeFeed();

  constructor(private readonly pod: PodVisual, def: PodDef, opts: PodJetsOptions = {}) {
    const layout = podLayout(def);
    this.color = new THREE.Color(def.colors[2]);
    this.depthNode = opts.depth ? (opts.depthNode ?? TSL.viewportDepthTexture()) : undefined;
    for (const engine of opts.engines ?? pod.exhaustLocal.map((_, i) => i)) {
      const jet = pod.exhaustJet[engine];
      if (!jet) continue;
      const vol = makeJetVolume(undefined, { depth: !!opts.depth, depthNode: this.depthNode });
      vol.mesh.visible = false; // hidden until the first `update` of an enabled module has placed it
      this.jets.push({ engine, side: pod.exhaustLocal[engine].x < 0 ? -1 : 1, vol, cones: pod.flames.filter(f => f.engine === engine).map(f => f.m), info: { exit: new THREE.Vector3(), axis: new THREE.Vector3(), spec: newJetSpec(), start: jet.start, radius: jet.radius, style: layout.engines[engine].spec.style } });
    }
  }

  /** The volumes in the order of `info`, one per engine that has a jet. */
  get volumes(): JetVolume[] { return this.jets.map(j => j.vol); }
  /** What `update` last computed for an engine (undefined: this engine has no jet). */
  infoOf(engine: number): PodJetInfo | undefined { return this.jets.find(j => j.engine === engine)?.info; }
  /** The old flame cones (outer and core) of an engine, the ones this module hides while it is on (a rival has none: its nets are `pod.plumes`). */
  conesOf(engine: number): THREE.Mesh[] { return this.jets.find(j => j.engine === engine)?.cones ?? []; }

  /** Puts every volume under `parent` (the scene root: no transform). */
  attach(parent: THREE.Object3D) { this.parent = parent; for (const j of this.jets) parent.add(j.vol.mesh); }

  /** On: the jets replace the cones and nets. Off: the volumes are hidden and the cones and nets are shown again as far as their engine lives (`pod.update` keeps the hero's cones right from then on). */
  setEnabled(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    if (on) return; // the first `update` places and shows the volumes
    for (const m of this.pod.plumes) m.visible = true;
    for (const j of this.jets) { j.vol.mesh.visible = false; for (const m of j.cones) m.visible = !this.pod.engineOut[j.engine]; }
  }

  /** After `pod.update`, every frame. `clock` in seconds, `throttle` 0 ... 1, `boost` 0 ... 1. `shown` false (3D-2b-3-4a): the game hides this pod (dead, blinking, beyond 520 m), so the volumes go with it. */
  update(clock: number, throttle: number, boost: number, shown = true) {
    if (!this.enabled) return;
    if (!shown) { for (const j of this.jets) j.vol.mesh.visible = false; return; } // 3D-2b-3-4a: the pod's group is hidden (dead, blinking, far): the volumes hang on the scene root and do not follow it
    const pod = this.pod;
    const near = pod.nearStage();
    for (const m of pod.plumes) m.visible = false; // a rival's merged flame nets (one per bank) step aside
    for (const j of this.jets) {
      for (const m of j.cones) m.visible = false; // the hero's cones step aside, lost engine or not
      if (!near || pod.engineOut[j.engine]) { j.vol.mesh.visible = false; continue; } // out of the near stage, or flamed out: neither
      const i = j.info;
      pod.exhaustWorld(j.engine, clock, i.exit, i.axis, 0); // the same point and axis the particles and the nozzle light use (3D-2a)
      jetSpec(i.style as Parameters<typeof jetSpec>[0], i.radius, throttle, boost, pod.drive.bank(j.side).pinch, i.spec);
      jetDamaged(i.spec, pod.jetDamage.length[j.side < 0 ? 0 : 1], pod.jetDamage.glow[j.side < 0 ? 0 : 1]); // 3D-2b-3-3b-2: the damage look of this engine side (shorter and weaker, sputtering), written by pod.update
      j.vol.set(i.exit, i.axis, i.spec, i.start, this.color, Math.min(1, 0.35 * throttle + 0.65 * boost), clock);
      // 3D-3-3a: the heat haze of this engine: the point and weight of the old screen-space haze (Game.ts `emitPod`: exit 0.56 m behind the nozzle), the axis from the same call; a slot only for a live engine in the near stage with a weight above 0
      pod.exhaustWorld(j.engine, clock, this.hzO, this.hzA, 0.56);
      const dist = this.hzO.distanceTo(this.heat.camPos.value); // the camera of the frame before (`HEAT.update` writes it in 3D-3-3b): one frame late
      const f = hazeFeed(throttle, boost, pod.haze.heat, pod.haze.speed, pod.drive.bank(j.side).load, dist, pod.haze.hero, this.feed);
      if (f.w > 0) this.heat.put(clock, dist, this.hzO, this.hzA, f.len, f.radius, f.w);
    }
  }

  dispose() {
    for (const m of this.pod.plumes) m.visible = true;
    for (const j of this.jets) { this.parent?.remove(j.vol.mesh); j.vol.dispose(); for (const m of j.cones) m.visible = !this.pod.engineOut[j.engine]; }
    this.jets.length = 0; this.parent = null; this.enabled = false;
  }
}
