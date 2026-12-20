// Shared building blocks for real-time playback and OfflineAudioContext probes.
export function gain(ctx: BaseAudioContext, out: AudioNode | AudioParam, value = 0) {
  const g = ctx.createGain(); g.gain.value = value;
  // Both Web Audio overloads accept one destination. TypeScript doesn't combine the overloads.
  g.connect(out as AudioNode);
  return g;
}

export function filter(ctx: BaseAudioContext, out: AudioNode, type: BiquadFilterType, hz: number, q = 0.65) {
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(out); return f;
}

export function stereo(ctx: BaseAudioContext, out: AudioNode, x = 0) {
  const node = ctx.createStereoPanner(); node.pan.value = x; node.connect(out); return node;
}

export function harmonics(ctx: BaseAudioContext, ...partials: number[]) {
  return ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]));
}

const last = new WeakMap<AudioParam, number>();
export function glide(p: AudioParam, target: number, t: number, decay = 0.06) {
  if (last.get(p) === target) return;
  p.setTargetAtTime(target, t, decay); last.set(p, target);
}

/** Only the short transients create sources at event time. Never start or stop at signal level. */
function envelope(ctx: BaseAudioContext, out: AudioNode, t: number, len: number, level: number, rise: number, pan: number) {
  const amp = gain(ctx, pan ? stereo(ctx, out, pan) : out);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + Math.min(rise, len * 0.45));
  amp.gain.exponentialRampToValueAtTime(0.00001, t + len);
  amp.gain.linearRampToValueAtTime(0, t + len + 0.005);
  return amp;
}

export function ping(ctx: BaseAudioContext, out: AudioNode, t: number, from: number, to: number,
  len: number, level: number, pan = 0, rise = 0.006, kind: OscillatorType = 'sine') {
  if (level <= 0.0001) return;
  const src = ctx.createOscillator(); src.type = kind;
  src.frequency.setValueAtTime(from, t); src.frequency.exponentialRampToValueAtTime(to, t + len * 0.74);
  src.connect(envelope(ctx, out, t, len, level, rise, pan));
  src.start(t); src.stop(t + len + 0.01);
}

type Shape = OscillatorType | PeriodicWave;
export class AudioKit {
  private noise: AudioBuffer;
  private phase = 0;
  private seed = 72187;
  constructor(readonly ctx: BaseAudioContext, secondSeat = false) {
    // Separate the two intakes even with identical pods and synchronised starts.
    if (secondSeat) this.seed = 185821;
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = this.random() * 2 - 1;
  }

  random() {
    this.seed = Math.imul(this.seed, 1664525) + 1013904223 | 0;
    return (this.seed >>> 0) / 4294967296;
  }

  motor(out: AudioNode | AudioParam, wave: Shape, hz = 50, level = 0) {
    const ctx = this.ctx, src = ctx.createOscillator(), amp = gain(ctx, out, level);
    if (typeof wave === 'string') src.type = wave as OscillatorType;
    else src.setPeriodicWave(wave);
    src.frequency.value = hz; src.connect(amp); src.start();
    return { hz: src.frequency, level: amp.gain };
  }

  wash(out: AudioNode, hz: number, q: number, pan = 0) {
    const ctx = this.ctx, amp = gain(ctx, pan ? stereo(ctx, out, pan) : out);
    const band = filter(ctx, amp, 'bandpass', hz, q), src = ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true; src.connect(band);
    // Decorrelate the two ears, and prevent all layers looping in phase.
    this.phase = (this.phase + 0.711) % this.noise.duration;
    src.playbackRate.value = 0.89 + 0.22 * this.random(); src.start(0, this.phase);
    return { hz: band.frequency, q: band.Q, level: amp.gain };
  }

  burst(out: AudioNode, t: number, from: number, to: number, len: number, level: number,
    pan = 0, rise = 0.006, q = 0.7) {
    if (level <= 0.0001) return;
    const ctx = this.ctx, src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const band = filter(ctx, envelope(ctx, out, t, len, level, rise, pan), 'bandpass', from, q);
    band.frequency.setValueAtTime(from, t); band.frequency.exponentialRampToValueAtTime(to, t + len * 0.76);
    src.connect(band); src.start(t, this.random() * this.noise.duration); src.stop(t + len + 0.01);
  }
}

/** The dry mix is always audible. Two staggered wall returns, not a fixed
 * reverb sample, give a moving vehicle a different echo in a tube and in open air. */
export function makeBus(ctx: BaseAudioContext, volume: number, seat: -1 | 0 | 1 = 0) {
  const master = gain(ctx, ctx.destination, volume);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -15; comp.knee.value = 13; comp.ratio.value = 4.5;
  comp.attack.value = 0.004; comp.release.value = 0.17;
  const ceiling = ctx.createWaveShaper(), curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 512 - 1;
    curve[i] = (seat ? 0.47 : 0.91) * Math.tanh(x * 1.18);
  }
  ceiling.curve = curve; comp.connect(ceiling); ceiling.connect(master);
  const dry = filter(ctx, comp, 'highpass', 26, 0.55);
  const cabin = filter(ctx, dry, 'lowpass', Math.min(15400, ctx.sampleRate * 0.47));
  const bed = gain(ctx, cabin, 0.73), effects = gain(ctx, cabin, 0.91), send = ctx.createGain();
  send.gain.value = 0; bed.connect(send); effects.connect(send);
  for (const side of [-1, 1]) {
    const delay = ctx.createDelay(0.25); delay.delayTime.value = side < 0 ? 0.063 : 0.127;
    const lp = filter(ctx, stereo(ctx, cabin, side * 0.66), 'lowpass', side < 0 ? 2830 : 1720);
    const feedback = gain(ctx, delay, 0.25);
    send.connect(delay); delay.connect(lp); lp.connect(feedback);
  }
  // Separate local feedback before the return. The start signal and the world
  // keep their own stereo image, even though only view one plays them.
  const focus = (target: AudioNode, width: number) => seat ? stereo(ctx, target, seat * width) : target;
  const personal = { bed: focus(bed, 0.39), effects: focus(effects, 0.41), direct: focus(dry, 0.48) };
  return { master, bed, effects, direct: dry, personal, send: send.gain, cabin: cabin.frequency };
}