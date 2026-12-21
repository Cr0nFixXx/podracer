// Shared building blocks for real-time playback and OfflineAudioContext probes.
export type NoiseKind = 'white' | 'pink' | 'brown' | 'crackle';
export type Shape = OscillatorType | PeriodicWave;

/** Clamp any frequency strictly below Nyquist (safe at 24 / 44.1 / 48 kHz) and positive for exponential ramps. */
export function nyq(ctx: BaseAudioContext, hz: number, min = 18) {
  return Math.max(min, Math.min(ctx.sampleRate * 0.455, hz));
}

export const safePan = (x: number) => Math.max(-0.98, Math.min(0.98, x));

export function gain(ctx: BaseAudioContext, out: AudioNode | AudioParam, value = 0) {
  const g = ctx.createGain(); g.gain.value = value;
  // Both Web Audio overloads accept one destination. TypeScript doesn't combine the overloads.
  g.connect(out as AudioNode);
  return g;
}

export function filter(ctx: BaseAudioContext, out: AudioNode, type: BiquadFilterType, hz: number, q = 0.65, gainDb = 0) {
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = nyq(ctx, hz); f.Q.value = q;
  if (gainDb) f.gain.value = gainDb;
  f.connect(out); return f;
}

export function stereo(ctx: BaseAudioContext, out: AudioNode, x = 0) {
  const node = ctx.createStereoPanner(); node.pan.value = safePan(x); node.connect(out); return node;
}

export function harmonics(ctx: BaseAudioContext, ...partials: number[]) {
  return ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]));
}

const curveCache = new Map<number, Float32Array<ArrayBuffer>>();
/** Warm soft-clipping saturator giving turbine shafts and exhaust grit without harsh digital aliasing. */
export function saturator(ctx: BaseAudioContext, out: AudioNode, drive = 1.8) {
  const key = Math.round(drive * 20);
  let curve = curveCache.get(key);
  if (!curve) {
    const n = 513, d = Math.max(0.2, key / 20), norm = Math.tanh(d);
    curve = new Float32Array(new ArrayBuffer(n * 4));
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      // Slight asymmetry adds warm even harmonics (combustion rumble) alongside odd compression.
      curve[i] = Math.tanh((x + 0.08 * x * x) * d) / norm;
    }
    curveCache.set(key, curve);
  }
  const ws = ctx.createWaveShaper();
  ws.curve = curve; ws.oversample = 'none';
  ws.connect(out);
  return ws;
}

const last = new WeakMap<AudioParam, number>();
export function glide(p: AudioParam, target: number, t: number, decay = 0.06) {
  if (!Number.isFinite(target) || last.get(p) === target) return;
  p.setTargetAtTime(target, t, decay); last.set(p, target);
}

/** Only the short transients create sources at event time. Never start or stop at signal level. */
function envelope(ctx: BaseAudioContext, out: AudioNode, t: number, len: number, level: number, rise: number, pan: number, panTo?: number) {
  let dest = out;
  const p0 = safePan(pan), p1 = panTo !== undefined ? safePan(panTo) : p0;
  if (p0 || p1) {
    const sp = stereo(ctx, out, p0);
    if (p1 !== p0) {
      sp.pan.setValueAtTime(p0, t);
      sp.pan.linearRampToValueAtTime(p1, t + len);
    }
    dest = sp;
  }
  const amp = gain(ctx, dest);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + Math.min(rise, len * 0.45));
  amp.gain.exponentialRampToValueAtTime(0.00001, t + len);
  amp.gain.linearRampToValueAtTime(0, t + len + 0.005);
  return amp;
}

export function ping(ctx: BaseAudioContext, out: AudioNode, t: number, from: number, to: number,
  len: number, level: number, pan = 0, rise = 0.006, kind: Shape = 'sine', panTo?: number) {
  if (level <= 0.0001) return;
  const src = ctx.createOscillator();
  if (typeof kind === 'string') src.type = kind as OscillatorType;
  else src.setPeriodicWave(kind);
  const f0 = nyq(ctx, from), f1 = nyq(ctx, to);
  src.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) src.frequency.exponentialRampToValueAtTime(f1, t + len * 0.78);
  src.connect(envelope(ctx, out, t, len, level, rise, pan, panTo));
  src.start(t); src.stop(t + len + 0.012);
}

function normalize(d: Float32Array) {
  let peak = 0.001;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
  const inv = 0.92 / peak;
  for (let i = 0; i < d.length; i++) d[i] *= inv;
}

export class AudioKit {
  private buffers: Record<NoiseKind, AudioBuffer>;
  private phase = 0;
  private seed = 72187;
  readonly brass: PeriodicWave;
  readonly bell: PeriodicWave;
  readonly grit: PeriodicWave;

  constructor(readonly ctx: BaseAudioContext, secondSeat = false) {
    // Separate the two intakes even with identical pods and synchronised starts.
    if (secondSeat) this.seed = 185821;
    const len = Math.floor(ctx.sampleRate * 3);
    const white = ctx.createBuffer(1, len, ctx.sampleRate);
    const pink = ctx.createBuffer(1, len, ctx.sampleRate);
    const brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const crackle = ctx.createBuffer(1, len, ctx.sampleRate);
    const dw = white.getChannelData(0), dp = pink.getChannelData(0), db = brown.getChannelData(0), dc = crackle.getChannelData(0);

    // Paul Kellet pink filter + leaky brown integrator + sparse electric crackle impulses.
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let br = 0, brHp = 0, spark = 0;
    for (let i = 0; i < len; i++) {
      const w = this.random() * 2 - 1;
      dw[i] = w;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      dp[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;

      br = (br + 0.032 * w) * 0.985;
      brHp = brHp * 0.994 + br;
      db[i] = br - brHp * 0.006;

      const r = this.random();
      if (r > 0.9935) spark = (this.random() < 0.5 ? -1 : 1) * (0.45 + 0.55 * this.random());
      else spark *= 0.82;
      dc[i] = spark + w * 0.06;
    }
    normalize(dp); normalize(db); normalize(dc);
    this.buffers = { white, pink, brown, crackle };
    this.brass = harmonics(ctx, 1, 0.42, 0.20, 0.09, 0.04, 0.018);
    this.bell = harmonics(ctx, 1, 0.24, 0.06, 0.12, 0.02, 0.05);
    this.grit = harmonics(ctx, 1, 0.62, 0.38, 0.22, 0.11, 0.06);
  }

  random() {
    this.seed = Math.imul(this.seed, 1664525) + 1013904223 | 0;
    return (this.seed >>> 0) / 4294967296;
  }

  motor(out: AudioNode | AudioParam, wave: Shape, hz = 50, level = 0) {
    const ctx = this.ctx, src = ctx.createOscillator(), amp = gain(ctx, out, level);
    if (typeof wave === 'string') src.type = wave as OscillatorType;
    else src.setPeriodicWave(wave);
    src.frequency.value = nyq(ctx, hz, 0.1); src.connect(amp); src.start();
    return { hz: src.frequency, level: amp.gain };
  }

  wash(out: AudioNode, hz: number, q: number, pan = 0, kind: NoiseKind = 'pink', fType: BiquadFilterType = 'bandpass') {
    const ctx = this.ctx, buf = this.buffers[kind], amp = gain(ctx, pan ? stereo(ctx, out, pan) : out);
    const band = filter(ctx, amp, fType, hz, q), src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true; src.connect(band);
    // Decorrelate the two ears, and prevent all layers looping in phase.
    this.phase = (this.phase + 0.711) % buf.duration;
    src.playbackRate.value = 0.90 + 0.20 * this.random(); src.start(0, this.phase);
    return { hz: band.frequency, q: band.Q, level: amp.gain };
  }

  burst(out: AudioNode, t: number, from: number, to: number, len: number, level: number,
    pan = 0, rise = 0.006, q = 0.7, kind: NoiseKind = 'pink', panTo?: number, fType: BiquadFilterType = 'bandpass', offset?: number) {
    if (level <= 0.0001) return;
    const ctx = this.ctx, buf = this.buffers[kind], src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const f0 = nyq(ctx, from), f1 = nyq(ctx, to);
    const band = filter(ctx, envelope(ctx, out, t, len, level, rise, pan, panTo), fType, f0, q);
    band.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) band.frequency.exponentialRampToValueAtTime(f1, t + len * 0.78);
    src.connect(band);
    src.start(t, offset !== undefined ? offset % buf.duration : this.random() * buf.duration);
    src.stop(t + len + 0.012);
  }
}

/** The dry mix is always audible. Three staggered diffused wall returns give a moving
 *  vehicle rich metallic-tunnel and rocky-canyon acoustics without muddying dry signals. */
export function makeBus(ctx: BaseAudioContext, volume: number, seat: -1 | 0 | 1 = 0) {
  const master = gain(ctx, ctx.destination, volume);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4.2;
  comp.attack.value = 0.003; comp.release.value = 0.16;
  const ceiling = ctx.createWaveShaper(), curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 512 - 1;
    // Strict peak ceiling guarantees combined splitscreen sum stays well below 0.92.
    curve[i] = (seat ? 0.47 : 0.91) * Math.tanh(x * 1.18);
  }
  ceiling.curve = curve; comp.connect(ceiling); ceiling.connect(master);
  const subTight = filter(ctx, comp, 'highpass', 24, 0.55);
  const lowWarm = filter(ctx, subTight, 'lowshelf', 92, 0.7, 2.0);
  const dry = filter(ctx, lowWarm, 'peaking', 2650, 0.9, 1.4);
  // Cut a narrow space in the engines and reflected sound at the moving
  // warning frequency. Never filter the warning or race signals themselves.
  const mask = filter(ctx, dry, 'peaking', 620, 1.65);
  const priority = gain(ctx, mask, 1);
  const cabin = filter(ctx, priority, 'lowpass', nyq(ctx, 15400), 0.72);
  const bed = gain(ctx, cabin, 0.73), effects = gain(ctx, cabin, 0.92), send = ctx.createGain();
  send.gain.value = 0; bed.connect(send); effects.connect(send);
  const taps: [number, number, number, number][] = [
    [0.043, -0.72, 3400, 0.24],
    [0.089,  0.68, 2350, 0.26],
    [0.149, -0.24, 1520, 0.22],
  ];
  for (const [dt, pan, cut, fb] of taps) {
    const delay = ctx.createDelay(0.25); delay.delayTime.value = dt;
    const lp = filter(ctx, stereo(ctx, cabin, pan), 'lowpass', cut, 0.6);
    const feedback = gain(ctx, delay, fb);
    send.connect(delay); delay.connect(lp); lp.connect(feedback);
  }
  // Separate local feedback before the return. The start signal and the world
  // keep their own stereo image, even though only view one plays them.
  const focus = (target: AudioNode, width: number) => seat ? stereo(ctx, target, seat * width) : target;
  const personal = { bed: focus(bed, 0.39), effects: focus(effects, 0.41), direct: focus(dry, 0.48) };
  const announce = (t: number, duration: number) => {
    priority.gain.cancelScheduledValues(t);
    priority.gain.setTargetAtTime(0.64, t, 0.014);
    priority.gain.setTargetAtTime(1, t + duration, 0.107);
  };
  return { master, bed, effects, direct: dry, personal, send: send.gain, cabin: cabin.frequency, mask, announce };
}
