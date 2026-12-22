// One human's view of a race (2026-12-12, splitscreen): everything that used to be „what the player sees" in `Game` – the pod, the
// camera, the post-processing chain, the canvas it is drawn into, the camera state, lens, messages, ram display, button edges, minimap,
// sound. `Game` keeps a list of these (`views`) and works on one at a time (`Game.cur`); its old fields (`player`, `camera`, `post`,
// `camMode` …) read and write the current view, so the per-view code kept its wording.
import * as THREE from 'three/webgpu';
import type { PostFX } from './post';
import type { AudioFX, PodAudioState } from './audio';
import type { PodState } from './physics';
import { normalizePad, type PadMap } from './keymap';
import type { Human, ViewRect } from './session';
import { DustFront } from './dustFront';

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

export class PlayerView {
  readonly index: number; readonly human: Human; padmap: PadMap;
  pod!: PodState; camera!: THREE.PerspectiveCamera; post!: PostFX; audio!: AudioFX;
  /** where the view is drawn: the renderer's own canvas (view 1) or a canvas of its own (`CanvasTarget`, view 2) */
  target!: THREE.CanvasTarget; canvas!: HTMLCanvasElement; rect: ViewRect = { x: 0, y: 0, w: 1, h: 1 }; shown = true;
  camMode: number; camYaw = 0; camY = 0; camInit = false; tvIdx = -1; flash = 0; csmFov = 0;
  /** Hold-to-look-back input (`lookBack` action) and previous effective rear-view state (for instant shadow/fog/HUD refresh). */
  lookBack = false; prevRear = false;
  message = ''; messageT = 0;
  /** the Gegner this human last hit and for how long the HUD still shows what the hit did to it */
  ramPod: PodState | null = null; ramT = 0;
  /** drops on the lens (0 … 1), what this frame's wakes throw at it; how far the viewer is under a roof */
  lensWet = 0; lensBirth = 0; lensFeed = 0; lensSplashIn = 0; cover = 0;
  /** smoothed camera-space tunnel/cave fog & volumetric portal-mouth state (2026-12-21) */
  tunAmt = 0; tunSpan = 0; tunMouth = 0; tunMine = 0; tunInit = false; tunCamPrev = new THREE.Vector3();
  prevCamBtn = false; prevResetBtn = false; prevStartBtn = false; stuckT = 0; stuckShown = false;
  minimap: HTMLCanvasElement | null = null; mapBg: HTMLCanvasElement | null = null; mapW = 0; mapH = 0;
  /** sound state: knife-edge whoosh, closing speed of the nearest rival, fly-by, edge-triggered pod cues */
  prevRoll = 0; prevNd = 1e9; closing = 0; flybyT = 0;
  prevBoost = false; prevSpool = 0; prevOverheat = false; prevBoostOut = false; prevBoostKey = false; prevAirbrake = false; prevGrounded = true;
  podAudio: PodAudioState = {
    hpL: 1, hpR: 1, steer: 0, heat: 0, overheat: false, airbrake: 0, repairing: false,
    grounded: true, zeroG: false, dead: false, cockpit: false, hood: false, surfId: 'road',
    slideCharge: 0, binderUnstable: false, methaneBoost: false, wet: 0,
  };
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
  showMsg(m: string, t = 2) { this.message = m; this.messageT = t; }
  /** follows the camera's velocity for the rain streaks of this view */
  trackCam(dt: number) {
    const c = this.camera.position;
    if (dt > 1e-4 && this.camSet) { const vx = (c.x - this.prevCam.x) / dt, vy = (c.y - this.prevCam.y) / dt, vz = (c.z - this.prevCam.z) / dt; if (vx * vx + vy * vy + vz * vz < 300 * 300) { const k = Math.min(1, dt * 8); this.ambVel.x += (vx - this.ambVel.x) * k; this.ambVel.y += (vy - this.ambVel.y) * k; this.ambVel.z += (vz - this.ambVel.z) * k; } }
    this.prevCam.copy(c); this.camSet = true;
  }
}
