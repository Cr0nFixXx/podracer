import { AudioKit, type makeBus, ping, safePan } from './audioKit';
import { doppler, groundVoice, shotLevel, unit, type DriveVoice } from './soundDesign';

type Contact = 'wall' | 'obstacle' | 'pod' | 'break' | 'part' | 'land' | 'dust' | 'collapse' | 'ice' | 'slam';
type Signal = 'tick' | 'go' | 'lap' | 'last' | 'finish' | 'victory' | 'reset' | 'fall' | 'ready';
const NOTES: Record<Signal, number[]> = {
  tick: [440], go: [880, 1320], lap: [587, 880], last: [587, 880, 1175],
  finish: [523, 659, 784], victory: [523, 659, 784, 1046, 1568],
  reset: [494, 330], fall: [293, 220, 146], ready: [330, 494],
};

// Impact body frequency, resonant metallic mode, brittle edge band and decay (s).
const METAL: Record<Contact, [number, number, number, number]> = {
  wall: [132, 465, 2150, 0.36], obstacle: [108, 305, 1080, 0.42],
  pod: [162, 740, 3100, 0.46], break: [248, 890, 4100, 0.35],
  part: [208, 1280, 3650, 0.62], land: [96, 192, 580, 0.52],
  dust: [92, 165, 390, 0.62], collapse: [66, 122, 680, 1.55],
  ice: [336, 1820, 5100, 0.88], slam: [118, 410, 1540, 1.15],
};

export class RaceCues {
  private next = new Map<string, number>();
  constructor(private kit: AudioKit, private bus: ReturnType<typeof makeBus>, private voice: DriveVoice) {}

  // A scrape can span many physics steps. Nearby AI may never consume the
  // driver's contact slot, the damage warning or the race director's signal.
  private accept(channel: string, cooldown: number) {
    const t = this.kit.ctx.currentTime;
    if (t < (this.next.get(channel) ?? 0)) return false;
    this.next.set(channel, t + cooldown); return true;
  }

  signal(key: Signal) {
    const k = this.kit, ctx = k.ctx, now = ctx.currentTime, notes = NOTES[key];
    const hot = key === 'go', tick = key === 'tick', ending = key === 'victory' || key === 'finish';
    const out = hot || tick ? this.bus.direct : this.bus.personal.direct;
    this.bus.announce(now, tick ? 0.084 : ending ? 0.43 : 0.19);
    // Countdown `tick` and `go` stay strictly centered (pan = 0) on `bus.direct` so splitscreen matches cleanly.
    const voiceWave = tick ? k.brass : ending || key === 'lap' || key === 'last' ? k.bell : k.brass;
    notes.forEach((f, i) => {
      const t = now + i * (hot ? 0.042 : ending ? 0.108 : 0.082);
      const isLast = i === notes.length - 1;
      const len = tick ? 0.26 : isLast ? (ending ? 1.38 : 0.72) : 0.44;
      const level = hot || tick ? 0.195 : 0.132;
      const spread = key === 'victory' && !isLast ? (i % 2 === 0 ? -0.18 : 0.18) : 0;
      ping(ctx, out, t, f, f, len, level, spread, 0.006, voiceWave);
      // Warm octave shimmer + crisp sub-anchor on key cues.
      ping(ctx, out, t, f * 2, f * 2, len * 0.48, level * (hot || ending ? 0.34 : 0.22), -spread, 0.008, 'sine');
      if (tick || (hot && i === 0) || (ending && i === 0)) {
        ping(ctx, out, t, f * 0.5, f * 0.5, len * 0.72, level * 0.32, 0, 0.006, 'sine');
      }
    });
    if (tick) {
      ping(ctx, out, now, 132, 58, 0.11, 0.085, 0, 0.003, 'sine');
    } else if (hot) {
      // Energetic green-flag launch punch + centered filtered ignition wash.
      ping(ctx, out, now + 0.042, 1760, 1760, 0.62, 0.075, 0, 0.01, 'sine');
      ping(ctx, out, now, 128, 42, 0.46, 0.19, 0, 0.005, 'sine');
      k.burst(out, now, 1950, 220, 0.48, 0.22, 0, 0.004, 0.65, 'pink', 0, 'bandpass', 0.5);
    } else if (key === 'fall') {
      k.burst(out, now, 980, 135, 1.05, 0.24, 0, 0.06, 0.55, 'brown');
    } else if (key === 'victory') {
      ping(ctx, out, now + 0.42, 1046, 1046, 1.45, 0.085, -0.22, 0.02, 'sine');
      ping(ctx, out, now + 0.42, 1568, 1568, 1.45, 0.085, 0.22, 0.02, 'sine');
      k.burst(out, now, 2800, 920, 0.75, 0.11, 0, 0.08, 0.5, 'pink');
    }
  }

  impact(kind: Contact, strength: number, pan: number, distance = 0, ground = 'road') {
    const k = this.kit, ctx = k.ctx;
    const distant = distance > 0;
    // Delay remote sound, never driver feedback. Higher frequencies lose more
    // energy in transit than the thump of a hull or a collapse.
    const t = ctx.currentTime + Math.min(0.38, Math.max(0, distance) / 343);
    const presence = 1 - 0.72 * unit(distance / 150);
    const scenery = kind === 'dust' || kind === 'collapse' || kind === 'ice' || kind === 'slam';
    const out = distant || scenery ? this.bus.effects : this.bus.personal.effects;
    const level = shotLevel(strength, distance) * (distant ? 0.49 : 1);
    const group = kind === 'wall' || kind === 'obstacle' || kind === 'pod' ? 'hull' : kind;
    if (level < 0.016 || !this.accept(distant ? 'external' : group, distant ? 0.117 : 0.048)) return;
    const [body, ring, edge, decay] = METAL[kind];
    const shell = distant || scenery ? 1 : 1 + 0.11 * this.voice.field - 0.14 * this.voice.pulse;
    const scale = shell * (0.92 + 0.14 * k.random()), hard = kind !== 'land' && kind !== 'dust';
    const p0 = safePan(pan);

    // 1. Heavy sub-body thump + crisp transient snap.
    ping(ctx, out, t, body * scale, 28, decay * 0.95, 0.36 * level, p0, 0.004, 'sine');
    k.burst(out, t, edge * scale * presence, 160, decay * 0.65, 0.56 * level * presence, p0, 0.002, 0.75, 'white');
    // 2. Low-end brown impact weight (feels solid on walls, slams, landings, collapses).
    k.burst(out, t, 280, 48, decay * 1.15, (hard ? 0.42 : 0.48) * level, p0, 0.005, 0.55, 'brown', p0, 'lowpass');
    // 3. Inharmonic multi-mode metallic / crystalline ring.
    const modes = kind === 'ice' ? [1.0, 1.84, 2.91] : [1.0, 1.58, 2.34];
    modes.forEach((m, i) => {
      ping(ctx, out, t + 0.006 * (i + 1), ring * scale * m, ring * scale * m * 0.82,
        decay * (1.35 - 0.25 * i), level * presence * (hard ? 0.095 : 0.045) / (1 + i * 0.9), p0, 0.003, 'sine');
    });

    if (kind === 'land') {
      const wash = groundVoice(ground);
      // Repulsor suspension cushion "whoomp" + surface-textured spray/dust burst.
      ping(ctx, out, t + 0.015, 118, 36, 0.36, 0.22 * level, p0, 0.01, 'triangle');
      k.burst(out, t + 0.024, wash.hz * 1.75, wash.hz * 0.75, 0.86, level * (0.21 + wash.gain * 1.9), p0, 0.048, wash.q * 0.7, wash.kind);
    } else if (kind === 'break' || kind === 'part' || kind === 'ice' || kind === 'collapse') {
      k.burst(out, t, edge * 1.35 * presence, ring * 0.7, decay * 0.55, 0.28 * level * presence, p0, 0.002, 1.1, 'crackle');
      // Multiple tumbling debris pieces hitting around the impact point.
      for (let i = 0; i < 5; i++) {
        const delay = (0.068 + i * 0.135 + k.random() * 0.095) * decay;
        const x = safePan(distant ? p0 * 0.88 + (k.random() - 0.5) * 0.22 : p0 * 0.58 + (k.random() - 0.5) * 0.78);
        const f = ring * (0.72 + k.random() * 1.55);
        k.burst(out, t + delay, edge, f, 0.26, level * 0.18, x, 0.004, 1.0, kind === 'collapse' ? 'brown' : 'pink');
        ping(ctx, out, t + delay, f, f * 0.88, 0.15, level * 0.038, x, 0.003);
      }
    } else if (hard) {
      // Gritty hull scrape + brief spark crackle.
      k.burst(out, t + 0.016, (kind === 'slam' ? 620 : 3400) * presence, ring, decay * 1.32, 0.24 * level * presence, p0, 0.028, 1.6, 'pink');
      if (kind === 'wall' || kind === 'pod') {
        k.burst(out, t + 0.012, 4600 * presence, 1400, decay * 0.9, 0.22 * level * presence, p0, 0.006, 1.3, 'crackle');
      }
      if (kind === 'slam') {
        ping(ctx, out, t + 0.10, 240, 92, 0.98, level * 0.19, p0, 0.005, k.brass);
      }
    }
  }

  boom(pan = 0, distance = 0) {
    const k = this.kit, ctx = k.ctx, t = ctx.currentTime + Math.max(0, distance) / 343;
    const presence = unit(1 - distance / 260), a = presence * (distance > 0 ? 0.42 : 1);
    if (!a || !this.accept(distance > 0 ? 'far-blast' : 'blast', 0.19)) return;
    const out = distance > 0 ? this.bus.effects : this.bus.personal.effects;
    const p0 = safePan(pan);
    // Sharp initial shockwave crack + plasma capacitor discharge snap.
    k.burst(out, t, 4600 * presence, 190, 0.42, 0.82 * a * presence, p0, 0.002, 0.65, 'white');
    k.burst(out, t + 0.01, 5200 * presence, 980, 0.58, 0.46 * a * presence, p0, 0.003, 1.1, 'crackle');
    // Massive sub-bass shock drop.
    ping(ctx, out, t, 165, 22, 1.32, 0.52 * a, p0, 0.008, 'sine');
    ping(ctx, out, t, 96, 26, 1.65, 0.34 * a, p0, 0.018, 'triangle');
    // Wide rolling stereo fireball rumble.
    for (const side of [-1, 1]) {
      const sp = safePan(p0 * 0.68 + side * 0.30);
      k.burst(out, t + 0.045, 580, 62, 2.75, a * 0.72, sp, 0.09, 0.34, 'brown', sp, 'lowpass');
      k.burst(out, t + 0.075, 1180, 120, 2.15, a * 0.42, sp, 0.12, 0.42, 'pink');
    }
    // Sizzling scattered debris tail.
    for (let i = 0; i < 4; i++) {
      const d = 0.22 + i * 0.24 + k.random() * 0.18;
      k.burst(out, t + d, 3200, 640, 0.45, a * 0.22, safePan(p0 * 0.5 + (k.random() - 0.5) * 0.85), 0.01, 1.2, 'crackle');
    }
  }

  thunder(vol: number) {
    const k = this.kit, ctx = k.ctx, t = ctx.currentTime, a = unit(vol);
    if (!a || !this.accept('thunder', 0.32)) return;
    const x = (k.random() - 0.5) * 0.85;
    if (a > 0.38) {
      // Crisp close-range lightning whip-crack.
      k.burst(this.bus.effects, t, 1450 + a * 2600, 220, 0.48, 0.64 * a, x, 0.003, 0.7, 'white');
      k.burst(this.bus.effects, t + 0.012, 3800, 720, 0.38, 0.42 * a, x, 0.002, 1.2, 'crackle');
    }
    ping(ctx, this.bus.effects, t, 72, 24, 3.05, 0.31 * a, x, 0.075, 'sine');
    for (let i = 0; i < 6; i++) {
      const delay = i * (0.38 + k.random() * 0.21);
      const pA = safePan(x * 0.58 + 0.58 * Math.sin(i * 2.1));
      const pB = safePan(pA + (k.random() - 0.5) * 0.42);
      k.burst(this.bus.effects, t + delay, 165 + 480 * a / (i + 1), 46, 2.35 + k.random(),
        a * 0.96 / (1 + 0.36 * i), pA, 0.068 + 0.11 * i, 0.35, i % 2 === 0 ? 'brown' : 'pink', pB);
    }
  }

  fieldZap(strength: number, pan: number) {
    const k = this.kit, ctx = k.ctx, t = ctx.currentTime, level = unit(strength / 26);
    if (!level || !this.accept('field', 0.081)) return;
    const out = this.bus.personal.effects, p0 = safePan(pan);
    // Magnetic repulsion thump + sharp high-voltage arc snap.
    ping(ctx, out, t, 102 + this.voice.idle, 46, 0.22, level * 0.20, p0, 0.003, 'sine');
    k.burst(out, t, 6400, 520, 0.22, level * 0.32, p0, 0.002, 0.85, 'white');
    k.burst(out, t + 0.004, 5200, 1200, 0.34, level * 0.40, p0, 0.002, 1.35, 'crackle');
    for (let i = 0; i < 4; i++) {
      ping(ctx, out, t + i * 0.024, 820 + 340 * k.random(), 78 + 38 * i, 0.30, level * 0.088, p0, 0.003, k.grit);
    }
  }

  pass(strength: number, pan: number, roll = false, other = this.voice, relativeSpeed = 38) {
    const k = this.kit, ctx = k.ctx, t = ctx.currentTime, a = unit(strength);
    const out = this.bus.personal.effects;
    // Fly-by stays biased strongly on the rival's side; knife-edge roll sweeps dramatically ear-to-ear.
    const pA = safePan(roll ? -pan * 0.86 : pan * 0.68);
    const pB = safePan(roll ? pan * 0.86 : pan);
    k.burst(out, t, 320, 2650, 0.38, 0.30 * a, pA, 0.12, 0.65, 'pink', pB);
    k.burst(out, t + 0.075, 1980, 190, 0.72, 0.46 * a, pB, 0.055, 0.62, 'pink', pB);
    k.burst(out, t + 0.05, 190, 48, 0.56, 0.34 * a, pB, 0.05, 0.55, 'brown', pB, 'lowpass');
    if (!roll) {
      const tone = (other.idle + other.range) * (2.24 + 0.87 * other.whistle);
      const from = tone * doppler(relativeSpeed), to = tone * doppler(-relativeSpeed);
      const duration = 0.81 - 0.39 * unit(relativeSpeed / 78);
      ping(ctx, out, t, from, to, duration, 0.127 * a, pA, 0.094, other.pulse > 0.65 ? k.grit : k.brass, pB);
      ping(ctx, out, t + 0.015, from * 2, to * 2, duration * 0.8, (0.03 + other.field * 0.035) * a, pA, 0.096, 'sine', pB);
    }
  }

  valve(mode: 'open' | 'release' | 'cut' | 'repair' | 'brake' | 'zeroG', t = this.kit.ctx.currentTime) {
    if (!this.accept(mode, 0.16)) return;
    const k = this.kit, ctx = k.ctx, out = this.bus.personal.effects;
    const { idle, range, blades, pulse, field, whistle, spool } = this.voice;
    const shaft = idle + range, vane = 420 + blades * 31 + whistle * 340;
    if (mode === 'open') {
      // Visceral afterburner ignition: deep "THOOM" sub-punch + metallic nozzle-iris snap + model-specific surge.
      ping(ctx, out, t, 126 + idle * 0.4, 34, 0.52, 0.24, 0, 0.006, 'sine');
      k.burst(out, t, 240, 52, 0.58 + spool, 0.38, 0, 0.012, 0.55, 'brown', 0, 'lowpass');
      k.burst(out, t, 210 + idle, 1380 + 1780 * whistle, 0.50 + spool, 0.36 + 0.12 * whistle, 0, spool * 0.95, 0.68, 'pink');
      k.burst(out, t + 0.014, 3200, 1400, 0.24, 0.14 + 0.08 * whistle, 0, 0.004, 1.3, 'crackle');
      for (const side of [-1, 1]) {
        const at = t + spool * (0.9 + side * 0.45);
        // Mechanical convergent-nozzle iris cinch clunk.
        ping(ctx, out, t + 0.008 * (1 + side), 310, 145, 0.11, 0.055, side * 0.42, 0.002, k.brass);
        // Staggered model-specific pump stroke & turbine compressor sweep.
        ping(ctx, out, at, shaft * 1.85, idle * 1.24, 0.26, 0.16 * pulse ** 2, side * 0.44, 0.007, 'triangle');
        ping(ctx, out, at, vane * 0.32, vane * (1.04 + side * 0.025), 0.62, 0.058 * whistle ** 2, side * 0.52, 0.08, k.bell);
      }
      ping(ctx, out, t + spool, shaft * 1.38, shaft * 4.25, 0.78, 0.11 * field ** 2, 0, 0.11, k.brass);
    } else if (mode === 'cut' || mode === 'release') {
      const cut = mode === 'cut';
      // Wastegate dump hiss + descending throat drop + metallic nozzle-iris relaxation clunk.
      k.burst(out, t, 2350 + 1520 * whistle, 195 + idle * 4, cut ? 1.38 : 0.52 + spool, cut ? 0.52 : 0.32, 0, 0.014, 0.72, 'white');
      k.burst(out, t + 0.012, 820, 120, cut ? 0.95 : 0.38, cut ? 0.36 : 0.22, 0, 0.018, 0.6, 'pink');
      ping(ctx, out, t, shaft * (cut ? 2.15 : 1.06), idle * 0.95, cut ? 0.94 : 0.40, 0.15, 0, 0.008, k.brass);
      ping(ctx, out, t + spool, vane, shaft * 1.62, 0.56, 0.062 * field + 0.036 * whistle, 0, 0.036, 'sine');
      for (const side of [-1, 1]) {
        ping(ctx, out, t + 0.018, 175, 290, 0.12, 0.042, side * 0.4, 0.003, 'triangle');
      }
      if (cut) {
        // Choking double misfire pop on overheat shutdown.
        for (const d of [0.02, 0.14]) {
          ping(ctx, out, t + d, 118, 36, 0.16, 0.18, (d > 0.05 ? -0.35 : 0.35), 0.002, 'sine');
          k.burst(out, t + d, 1600, 260, 0.20, 0.24, 0, 0.002, 1.1, 'crackle');
        }
      }
    } else if (mode === 'zeroG') {
      // Wide crossed-stereo gravity-well swell.
      ping(ctx, out, t, idle * 3.1, 680 + 140 * field, 1.12, 0.072, -0.58, 0.16, k.bell, 0.58);
      ping(ctx, out, t, 318, 68, 1.12, 0.135, 0.58, 0.16, k.brass, -0.58);
      k.burst(out, t, 180, 960, 0.95, 0.18, -0.4, 0.22, 1.1, 'pink', 0.4);
    } else if (mode === 'brake') {
      // Crisp stereo pneumatic hydraulic flap latch clunk + pressurized air-catch whoosh.
      for (const s of [-1, 1]) {
        const at = t + (1 + s) * 0.022;
        ping(ctx, out, at, 161 + idle * 1.36, 84, 0.089 + spool, 0.085, s * 0.46, 0.002, k.brass);
        k.burst(out, at, 2450, 420, 0.36, 0.24, s * 0.48, 0.008, 0.85, 'pink');
        k.burst(out, at + 0.005, 4200, 1600, 0.20, 0.11, s * 0.48, 0.003, 1.3, 'white');
      }
    } else {
      // Repair: magnetic weld crackle + ascending hydraulic ratchet lock.
      for (const s of [-1, 1]) {
        const at = t + (1 + s) * 0.032;
        k.burst(out, at, 2800, 920, 0.38, 0.20, s * 0.44, 0.01, 1.4, 'crackle');
        ping(ctx, out, at, 270 + idle * 1.91, 680 + 155 * field, 0.27 + spool, 0.078, s * 0.42, 0.008, k.bell);
      }
    }
  }
}
