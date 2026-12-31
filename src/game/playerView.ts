// One human's view of a race (2026-12-12, splitscreen): everything that used to be „what the player sees" in `Game` – the pod, the
// camera, the post-processing chain, the canvas it is drawn into, the camera state, lens, messages, ram display, button edges, minimap,
// sound. `Game` keeps a list of these (`views`) and works on one at a time (`Game.cur`); its old fields (`player`, `camera`, `post`,
// `camMode` …) read and write the current view, so the per-view code kept its wording.
import { CameraFeel } from './cameraFeel';
import * as THREE from 'three/webgpu';
import type { PostChain } from './render/chain';
import type { AudioFX } from './audio';
import type { PodState } from './physics';
import { normalizePad, type PadMap } from './keymap';
import type { Human, ViewRect } from './session';
import { DustFront } from './dustFront';
import type { PodEnvelope } from './podDesigns';
import type { Path } from './trackBuilder';
import { clampChase } from './portalLight';

/** Seat, dashboard and sockets share one rigid frame. The view enlargement is
 * about the eye, so use the parent frame, not its scaled cockpit meshes. */
export function seatCamera(cam: THREE.PerspectiveCamera, frame: THREE.Object3D, eye: THREE.Vector3) {
  frame.localToWorld(cam.position.copy(eye));
  frame.getWorldQuaternion(cam.quaternion);
  cam.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
  // Racers face +Z, Three cameras face -Z. Keep the existing dashboard angle.
  cam.rotateY(Math.PI);
  cam.rotateX(-Math.atan2(3.2, 60 - eye.z));
}

/** Look aft over the inlets. Follow the nose, not velocity: drifting or
 * reversing must never flip the view. The horizon stays level in a roll. */
export function rearCamera(cam: THREE.PerspectiveCamera,
  pod: Pick<PodState, 'pos' | 'yaw' | 'pitch' | 'idx' | 'upper'> & { zeroG?: boolean },
  envelope: PodEnvelope, path: Path, heightAt: (x: number, z: number) => number) {
  const { pos, yaw, pitch } = pod, { engL, engR } = envelope;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const nose = Math.max(engL.frontZ, engR.frontZ);
  const spread = Math.max(-engL.outerX, engR.outerX);
  // A stacked split has a much smaller vertical field. A side split needs
  // horizontal room for the wider pods. Frame both without a second render.
  const half = Math.tan(cam.fov * Math.PI / 360);
  const reach = nose + THREE.MathUtils.clamp(Math.max(4.9, 1.35 * spread / cam.aspect) / half, 9.3, 18);
  const tilt = THREE.MathUtils.clamp(-Math.sin(pitch) * nose, -1.4, 2.8);
  const eye = cam.position.set(pos.x + fx * reach, pos.y + 4.6 + tilt, pos.z + fz * reach);
  if (!pod.zeroG) eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + 2.2);
  clampChase(path, pod.idx, eye, !!pod.upper);
  cam.up.set(0, 1, 0);
  cam.lookAt(pos.x - fx * 11, pos.y + 0.25 - tilt * 0.45, pos.z - fz * 11);
}

export class PlayerView {
  readonly index: number; readonly human: Human; padmap: PadMap;
  pod!: PodState; camera!: THREE.PerspectiveCamera; post!: PostChain; audio!: AudioFX;
  /** where the view is drawn: the renderer's own canvas (view 1) or a canvas of its own (`CanvasTarget`, view 2) */
  target!: THREE.CanvasTarget; canvas!: HTMLCanvasElement; rect: ViewRect = { x: 0, y: 0, w: 1, h: 1 }; shown = true;
  camMode: number; camYaw = 0; camY = 0; camInit = false; tvIdx = -1; flash = 0; csmFov = 0;
  rearView = false; cameraCut = false;
  /** shaking, head and spring of this camera */ readonly feel = new CameraFeel();
  message = ''; messageT = 0;
  /** the Gegner this human last hit and for how long the HUD still shows what the hit did to it */
  ramPod: PodState | null = null; ramT = 0;
  /** drops on the lens (0 … 1), what this frame's wakes throw at it; how far the viewer is under a roof */
  lensWet = 0; lensSplashIn = 0; cover = 0;
  shelter = 0;
  prevCamBtn = false; prevResetBtn = false; prevStartBtn = false; stuckT = 0; stuckShown = false;
  minimap: HTMLCanvasElement | null = null; mapBg: HTMLCanvasElement | null = null; mapW = 0; mapH = 0;
  /** The camera's right vector is shared by motor, fly-by and contact panning. */
  soundRight = new THREE.Vector3(-1, 0, 0);
  prevRoll = 0; flybyT = 0;
  headLamp: THREE.SpotLight | null = null;
  /** where this view wants the sun's shadow box (x, y, z, fx, fz – Game.placeShadow); splitscreen moves it there before drawing */
  shadowAt = [0, 0, 0, 0, 1];
  /** laps already announced („Runde 2", „LETZTE RUNDE!") */ lapsShown = 0;
  /** the camera's smoothed velocity (direction and length of the rain streaks, Particles.setView) */
  ambVel = new THREE.Vector3(); prevCam = new THREE.Vector3(); camSet = false;
  readonly dust: DustFront;
  constructor(index: number, human: Human, camMode: number) {
    this.index = index; this.human = human; this.padmap = normalizePad(human.pad); this.camMode = camMode;
    this.dust = new DustFront(8421 + index);
  }
  /** The next race on the same course: what this human saw and held in the last one is over. The camera, the chain and the canvas stay. */
  again() {
    this.camInit = this.camSet = this.stuckShown = this.rearView = false; this.cameraCut = true; this.camYaw = this.camY = this.flash = this.messageT = this.ramT = this.lensWet = this.lensSplashIn = this.cover = this.shelter = this.stuckT = this.prevRoll = this.flybyT = this.lapsShown = 0;
    this.tvIdx = -1; this.message = ''; this.ramPod = null; this.prevCamBtn = this.prevResetBtn = this.prevStartBtn = true; /* (the button that asked for the race is still held) */ this.feel.reset(); this.ambVel.set(0, 0, 0);
  }
  showMsg(m: string, t = 2) { this.message = m; this.messageT = t; }
  get inCockpit() { return !this.rearView && this.camMode === 2; }

  /** Temporary override, never another persistent camera index. */
  setRearView(held: boolean) {
    if (held === this.rearView) return;
    this.rearView = held;
    this.cameraCut = true;
    this.camSet = false;
    this.ambVel.set(0, 0, 0);
  }
  /** follows the camera's velocity for the rain streaks of this view */
  trackCam(dt: number) {
    const c = this.camera.position;
    if (dt > 1e-4 && this.camSet) { const vx = (c.x - this.prevCam.x) / dt, vy = (c.y - this.prevCam.y) / dt, vz = (c.z - this.prevCam.z) / dt; if (vx * vx + vy * vy + vz * vz < 300 * 300) { const k = Math.min(1, dt * 8); this.ambVel.x += (vx - this.ambVel.x) * k; this.ambVel.y += (vy - this.ambVel.y) * k; this.ambVel.z += (vz - this.ambVel.z) * k; } }
    this.prevCam.copy(c); this.camSet = true;
  }
}
