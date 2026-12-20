import { AudioKit, ping } from './audioKit';
import { groundVoice, shotLevel, unit } from './soundDesign';

type Contact = 'wall' | 'obstacle' | 'pod' | 'break' | 'part' | 'land' | 'dust' | 'collapse' | 'ice' | 'slam';
type Signal = 'tick' | 'go' | 'lap' | 'last' | 'finish' | 'victory' | 'reset' | 'fall' | 'ready';
const NOTES: Record<Signal, number[]> = {
  tick: [440], go: [880, 1320], lap: [587, 880], last: [587, 880, 1175],
  finish: [523, 659, 784], victory: [523, 659, 784, 1046, 1568],
  reset: [494, 330], fall: [293, 220, 146], ready: [330, 494],
};

// Impact body frequency, second resonant mode, brittle noise band and decay.
const METAL: Record<Contact, [number, number, number, number]> = {
  wall: [135, 472, 1920, 0.33], obstacle: [112, 315, 940, 0.38],
  pod: [165, 726, 2820, 0.43], break: [251, 875, 3820, 0.32],
  part: [211, 1245, 3460, 0.58], land: [93, 201, 540, 0.48],
  dust: [96, 172, 375, 0.59], collapse: [70, 125, 650, 1.45],
  ice: [329, 1771, 4870, 0.83], slam: [121, 418, 1430, 1.08],
};

export class RaceCues {
  private next = new Map<string, number>();
  constructor(private kit: AudioKit, private out: AudioNode, private direct: AudioNode) {}

  // A scrape can span many physics steps. Nearby AI may never consume the
  // driver's contact slot, the damage warning or the race director's signal.
  private accept(channel: string, cooldown: number) {
    const t = this.kit.ctx.currentTime;
    if (t < (this.next.get(channel) ?? 0)) return false;
    this.next.set(channel, t + cooldown); return true;
  }

  signal(key: Signal) {
    const ctx = this.kit.ctx, notes = NOTES[key];
    const hot = key === 'go', tick = key === 'tick', ending = key === 'victory' || key === 'finish';
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * (hot ? 0.046 : ending ? 0.115 : 0.085);
      const len = tick ? 0.28 : i === notes.length - 1 ? (ending ? 1.28 : 0.72) : 0.43;
      const level = hot || tick ? 0.219 : 0.142;
      ping(ctx, this.direct, t, f, f, len, level, 0, 0.008, 'triangle');
      ping(ctx, this.direct, t, f * 2.009, f * 2, len * 0.52, level * 0.29);
    });
    if (hot) this.kit.burst(this.direct, ctx.currentTime, 1660, 250, 0.43, 0.23);
  }

  impact(kind: Contact, strength: number, pan: number, distance = 0, ground = 'road') {
    const k = this.kit, t = k.ctx.currentTime, out = this.out;
    const distant = distance > 0;
    const level = shotLevel(strength, distance) * (distant ? 0.49 : 1);
    const group = kind === 'wall' || kind === 'obstacle' || kind === 'pod' ? 'hull' : kind;
    if (level < 0.016 || !this.accept(distant ? 'external' : group, distant ? 0.117 : 0.048)) return;
    const [body, ring, edge, decay] = METAL[kind];
    const scale = 0.93 + 0.13 * k.random(), hard = kind !== 'land' && kind !== 'dust';
    ping(k.ctx, out, t, body * scale, 33, decay, 0.38 * level, pan, 0.006);
    k.burst(out, t, edge * scale, 122, decay, 0.67 * level, pan, 0.003);
    ping(k.ctx, out, t + 0.009, ring * scale, ring * 0.76, decay * 1.44, level * (hard ? 0.124 : 0.066), pan);
    if (kind === 'land') {
      const wash = groundVoice(ground);
      k.burst(out, t + 0.027, wash.hz * 1.62, wash.hz, 0.82, level * (0.206 + wash.gain * 2), pan, 0.066);
    } else if (kind === 'break' || kind === 'part' || kind === 'ice' || kind === 'collapse') {
      // Multiple pieces hitting the ground after the initial shear.
      for (let i = 0; i < 4; i++) {
        const delay = (0.082 + i * 0.148 + k.random() * 0.114) * decay;
        const x = pan * 0.6 + (k.random() - 0.5) * 0.74;
        const f = ring * (0.75 + k.random() * 1.5);
        k.burst(out, t + delay, edge, f, 0.28, level * 0.19, x);
        ping(k.ctx, out, t + delay, f, f * 0.91, 0.164, level * 0.041, x);
      }
    } else if (hard) {
      k.burst(out, t + 0.018, kind === 'slam' ? 620 : 3100, ring, decay * 1.39, 0.24 * level, pan, 0.042, 1.7);
      if (kind === 'slam') ping(k.ctx, out, t + 0.117, 253, 136, 0.94, level * 0.17, pan, 0.004, 'triangle');
    }
  }

  boom(pan = 0, distance = 0) {
    const k = this.kit, t = k.ctx.currentTime, a = unit(1 - distance / 250) * (distance > 0 ? 0.4 : 1);
    if (!a || !this.accept(distance > 0 ? 'far-blast' : 'blast', 0.19)) return;
    k.burst(this.out, t, 3670, 180, 0.46, 0.88 * a, pan, 0.004);
    ping(k.ctx, this.out, t, 152, 27, 1.08, 0.5 * a, pan, 0.013);
    for (const side of [-1, 1]) k.burst(this.out, t + 0.06, 680, 85, 2.45, a * 0.74, pan * 0.72 + side * 0.26, 0.12, 0.31);
  }

  thunder(vol: number) {
    const k = this.kit, t = k.ctx.currentTime, a = unit(vol);
    if (!a || !this.accept('thunder', 0.32)) return;
    const x = k.random() - 0.5;
    if (a > 0.44) k.burst(this.out, t, 1130 + a * 2200, 204, 0.55, 0.67 * a, x);
    ping(k.ctx, this.out, t, 67, 29, 2.77, 0.293 * a, x, 0.089);
    for (let i = 0; i < 5; i++) {
      const delay = i * (0.41 + k.random() * 0.19);
      k.burst(this.out, t + delay, 144 + 450 * a / (i + 1), 58, 2.21 + k.random(),
        a * 1.15 / (1 + 0.39 * i), x * 0.61 + 0.56 * Math.sin(i * 2.3), 0.071 + 0.12 * i, 0.33);
    }
  }

  fieldZap(strength: number, pan: number) {
    const k = this.kit, t = k.ctx.currentTime, level = unit(strength / 26);
    if (!level || !this.accept('field', 0.081)) return;
    k.burst(this.out, t, 6110, 480, 0.23, level * 0.31, pan, 0.002);
    for (let i = 0; i < 3; i++) ping(k.ctx, this.out, t + i * 0.029,
      750 + 260 * k.random(), 83 + 32 * i, 0.35, level * 0.093, pan, 0.004, 'triangle');
  }

  pass(strength: number, pan: number, roll = false) {
    const k = this.kit, t = k.ctx.currentTime, a = unit(strength);
    const start = roll ? -pan * 0.81 : pan * 0.73;
    k.burst(this.out, t, 380, 2300, 0.44, 0.3 * a, start, 0.154);
    k.burst(this.out, t + 0.094, 1750, 230, 0.75, 0.47 * a, pan, 0.073);
    if (!roll) ping(k.ctx, this.out, t, 452, 105, 0.72, 0.149 * a, pan, 0.153, 'triangle');
  }

  valve(mode: 'open' | 'release' | 'cut' | 'repair' | 'brake' | 'zeroG', t = this.kit.ctx.currentTime) {
    if (!this.accept(mode, 0.16)) return;
    const k = this.kit;
    if (mode === 'open') {
      ping(k.ctx, this.out, t, 64, 158, 0.54, 0.193, 0, 0.052);
      k.burst(this.out, t, 256, 2650, 0.53, 0.46, 0, 0.112);
    } else if (mode === 'cut' || mode === 'release') {
      const cut = mode === 'cut';
      k.burst(this.out, t, 3280, 398, cut ? 1.33 : 0.61, cut ? 0.54 : 0.32, 0, 0.018);
      ping(k.ctx, this.out, t, cut ? 352 : 167, 44, cut ? 0.9 : 0.38, 0.14, 0, 0.01, 'triangle');
    } else if (mode === 'zeroG') {
      ping(k.ctx, this.out, t, 156, 735, 1.04, 0.064, -0.45, 0.17);
      ping(k.ctx, this.out, t, 310, 74, 1.04, 0.12, 0.45, 0.17);
    } else {
      for (const s of [-1, 1]) {
        const at = t + (1 + s) * 0.027;
        k.burst(this.out, at, 2070, 430, 0.37, 0.22, s * 0.44);
        ping(k.ctx, this.out, at, mode === 'repair' ? 395 : 185, mode === 'repair' ? 790 : 94, 0.297, 0.068, s * 0.42);
      }
    }
  }
}