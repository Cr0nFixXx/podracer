// ===== 3D-2b-3-3a: the raymarched exhaust jets of ONE pod (one volume per engine), built for the player's pod, OFF in the game =====
// 3D-2b-2 and 3D-2b-3-2 built the volume (render/exhaust.ts) and let the harness place ONE jet by hand. This module owns that job for a whole pod: for every engine of a `PodVisual` it keeps one `JetVolume`, takes the exit point and
// the axis from the SAME function the particles and the nozzle light use (`exhaustWorld`, held by tools/ci/podsExhaust.ts), the style from `podLayout`, the pinch from the drive, the nominal nozzle radius from the old flame cone
// (it is widest at its source) and the distance from the cone body to the exit plane as the virtual source of the plume. Then it takes the old cones of that engine out of the picture.
//  - ORDER: `update` must run AFTER `pod.update`. `pod.update` sets every cone `visible = !engineOut[...]` anew each frame; this module hides the cones afterwards and reads `engineOut` itself (never the cones' `visible`, so the order of the calls
//    cannot change the answer for a flamed-out engine).
//  - OFF is the default and costs nothing: `update` returns at once, the volumes are hidden (a hidden mesh builds no shader and draws nothing), the cones are untouched: the picture of the old tree, bit for bit.
//  - The volumes hang on the scene ROOT (`attach(parent)`; the parent must carry no transform), not in the pod's group: their world frame comes from `exhaustWorld`.
//  - `depth`: the march ends at the depth of the opaque scene (3D-2b-3-2). All volumes of one pod share ONE depth node: every node instance copies the framebuffer once per render(), so one node means one copy for every engine of the pod.
//    (What that copy costs in the game is measured in 3D-2b-3-4, first in the cockpit camera.)
//  - A rival in the near stage has no cone meshes (its flames sit in merged buckets, `pod.flames` is empty): this module builds no jet for such an engine. That is 3D-2b-3-3b.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { makeJetVolume, type JetVolume } from './render/exhaust';
import { jetSpec, newJetSpec, type JetSpec } from './podJet';
import { podLayout } from './podLayouts';
import type { PodDef } from './data';
import type { PodVisual } from './podModel';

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
  private readonly tmp = new THREE.Vector3();
  private parent: THREE.Object3D | null = null;
  /** The shared scene-depth node (one framebuffer copy for all engines) or undefined without `depth`. */
  readonly depthNode: unknown;
  /** OFF by default. While off, `update` does nothing and the volumes are hidden. */
  enabled = false;

  constructor(private readonly pod: PodVisual, def: PodDef, opts: PodJetsOptions = {}) {
    const layout = podLayout(def);
    this.color = new THREE.Color(def.colors[2]);
    this.depthNode = opts.depth ? (opts.depthNode ?? TSL.viewportDepthTexture()) : undefined;
    for (const engine of opts.engines ?? pod.exhaustLocal.map((_, i) => i)) {
      const cones = pod.flames.filter(f => f.engine === engine);
      const outer = cones.find(f => !f.core);
      if (!outer) continue;
      const g = outer.m.geometry; g.computeBoundingBox(); const radius = Math.max(g.boundingBox!.max.x, g.boundingBox!.max.y); // the nominal nozzle radius: the cone is widest at its source
      const vol = makeJetVolume(undefined, { depth: !!opts.depth, depthNode: this.depthNode });
      vol.mesh.visible = false; // hidden until the first `update` of an enabled module has placed it
      this.jets.push({ engine, side: outer.side, vol, cones: cones.map(f => f.m), info: { exit: new THREE.Vector3(), axis: new THREE.Vector3(), spec: newJetSpec(), start: 0, radius, style: layout.engines[engine].spec.style } });
    }
  }

  /** The volumes in the order of `info`, one per engine that has a jet. */
  get volumes(): JetVolume[] { return this.jets.map(j => j.vol); }
  /** What `update` last computed for an engine (undefined: this engine has no jet). */
  infoOf(engine: number): PodJetInfo | undefined { return this.jets.find(j => j.engine === engine)?.info; }
  /** The old flame cones (outer and core) of an engine, the ones this module hides while it is on. */
  conesOf(engine: number): THREE.Mesh[] { return this.jets.find(j => j.engine === engine)?.cones ?? []; }

  /** Puts every volume under `parent` (the scene root: no transform). */
  attach(parent: THREE.Object3D) { this.parent = parent; for (const j of this.jets) parent.add(j.vol.mesh); }

  /** On: the jets replace the cones. Off: the volumes are hidden and the cones are shown again as far as their engine lives (`pod.update` keeps them right from then on). */
  setEnabled(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    if (on) return; // the first `update` places and shows the volumes
    for (const j of this.jets) { j.vol.mesh.visible = false; for (const m of j.cones) m.visible = !this.pod.engineOut[j.engine]; }
  }

  /** After `pod.update`, every frame. `clock` in seconds, `throttle` 0 ... 1, `boost` 0 ... 1. */
  update(clock: number, throttle: number, boost: number) {
    if (!this.enabled) return;
    const pod = this.pod;
    for (const j of this.jets) {
      for (const m of j.cones) m.visible = false; // the cones step aside, lost engine or not
      if (pod.engineOut[j.engine]) { j.vol.mesh.visible = false; continue; } // a flamed-out engine shows neither
      const i = j.info;
      pod.exhaustWorld(j.engine, clock, i.exit, i.axis, 0); // the same point and axis the particles and the nozzle light use (3D-2a)
      j.cones[0].getWorldPosition(this.tmp); i.start = this.tmp.distanceTo(i.exit); // cone body to exit plane: where the virtual source lies inside the nozzle
      jetSpec(i.style as Parameters<typeof jetSpec>[0], i.radius, throttle, boost, pod.drive.bank(j.side).pinch, i.spec);
      j.vol.set(i.exit, i.axis, i.spec, i.start, this.color, Math.min(1, 0.35 * throttle + 0.65 * boost), clock);
    }
  }

  dispose() {
    for (const j of this.jets) { this.parent?.remove(j.vol.mesh); j.vol.dispose(); for (const m of j.cones) m.visible = !this.pod.engineOut[j.engine]; }
    this.jets.length = 0; this.parent = null; this.enabled = false;
  }
}
