/**
 * Procedural Web Audio synthesis (2026-12-20 overhaul):
 *  - Per-EngineStyle stereo twin-turbine synthesis (all 23 styles, incl. warden / helix / mandible):
 *    independent L/R nacelles with steering differential RPM, combustion-pulse AM ("chug"),
 *    asymmetric waveshaper saturation, resonant formant filter, per-side damage sputter/sag,
 *    sub-bass chest thump, dual-harmonic compressor whine, and two-band jet exhaust roar.
 *  - Energy binder plasma hum + crackle (scales with binder count, steering tension & instability).
 *  - Afterburner boost (continuous torch + ignition punch + wastegate blow-off + overheat blowout/ready),
 *    airbrake drag/buffet + hydraulic snap, repair servo + welding arc, zero-G magnetic tube hum,
 *    and cockpit/zero-G acoustic filtering.
 *  - Surface-aware hover wake & slide (all 25 track surfaces: sand, water, ice, lava, regolith, deck, crystal …).
 *  - Stereo spatial bus: synthetic damped stereo convolution reverb + ping-pong canyon/tunnel echo,
 *    DC-blocking high-pass, master dynamics compressor, and soft-clip ceiling limiter (peak < 1).
 *  - Stereo Doppler rivals (style-tinted + pack rumble) & sweeping fly-by, layered weather (rain,
 *    methane-rain sizzle, dual-band wind howl, stereo rolling thunder), biome ambience for all 9 worlds
 *    (incl. Oovo IV prison-station reactor drone & distant detention klaxon), hazards, wildlife,
 *    and layered one-shots (impacts by material, land, jump, part-break, multi-stage explosion, fall,
 *    field zap, gate slam, rockfall/ice-break, countdown horns, lap, finish fanfare, reset, respawn, camera).
 *
 * Pure tables & helpers at the top have no DOM/three imports so `tools/ci/unit.ts` can test them in Node.
 * Pass an `OfflineAudioContext` to `new AudioFX(vol, ctx)` to render and measure every voice without speakers.
 */
import type { EngineStyle } from './data';

export interface WorldAudioState {
  themeId: string;
  geyser: number;     // 0..1 proximity to erupting geyser / waterfall / lavafall
  rotor: number;      // 0..1 proximity to spinning rotor / swinging bridge
  rotorHz: number;    // blade-pass rate (Hz)
  crawler: number;    // 0..1 proximity to sandcrawler
  bird: number;       // 0..1 proximity to bird flock
  herd: number;       // 0..1 proximity to bantha herd / long-necked giant
  detention?: number; // 0..1 inside/near Oovo IV prison detention block
  methane?: boolean;  // true when rain on Malastare is burning methane
}

/** Optional per-frame telemetry of the viewer's own pod (screen-left/right health 0..1). */
export interface PodAudioState {
  hpL: number;           // 0..1 screen-LEFT engine health (Game swaps internal x<0)
  hpR: number;           // 0..1 screen-RIGHT engine health
  steer: number;         // -1..1 steering input
  heat: number;          // 0..1 engine heat
  overheat: boolean;     // thermal cut-out active
  airbrake: number;      // 0..1 airbrake deployment
  repairing: boolean;    // repair active
  grounded: boolean;     // hovering close over road/surface
  zeroG: boolean;        // inside zero-G tube
  dead: boolean;         // wrecked / waiting for respawn
  cockpit: boolean;      // cockpit camera (muffles exterior highs, adds hull body)
  hood?: boolean;        // hood/nose camera (slightly wider, punchier turbines)
  surfId: string;        // SurfaceDef.id under the pod
  slideCharge?: number;  // 0..1 drift/slide intensity
  binderUnstable?: boolean; // weakened energy coupling
  methaneBoost?: boolean;   // boosting in open methane rain
  wet?: number;          // 0..1 wet-road spray tint
}

export type HitKind = 'rock' | 'wall' | 'pod' | 'break' | 'metal';

// ===================== Pure acoustic tables & helpers =====================

export interface EngineVoiceSpec {
  baseHz: number;      // idle fundamental (Hz)
  speedHz: number;     // Hz added per m/s
  ratio: number;       // 2nd spool harmonic ratio
  wave: OscillatorType;
  wave2: OscillatorType;
  sub: number;         // sub-bass weight (0.4..1.4)
  chugHz: number;      // idle combustion/blade pulse rate (Hz)
  chugDepth: number;   // AM pulse depth (0..0.6)
  whineHz: number;     // compressor whine base (Hz)
  whineGain: number;   // whine multiplier (0.4..1.5)
  drive: number;       // saturation drive (0.2..0.95)
  cutoff: number;      // base LP cutoff (Hz)
  q: number;           // formant resonance
  roar: number;        // jet exhaust noise weight (0.6..1.4)
  binderHz: number;    // energy binder fundamental (Hz)
  detune: number;      // L/R nacelle beat detune (cents)
}

const ev = (
  baseHz: number, speedHz: number, ratio: number, wave: OscillatorType, wave2: OscillatorType,
  sub: number, chugHz: number, chugDepth: number, whineHz: number, whineGain: number,
  drive: number, cutoff: number, q: number, roar: number, binderHz: number, detune: number,
): EngineVoiceSpec => ({
  baseHz, speedHz, ratio, wave, wave2, sub, chugHz, chugDepth,
  whineHz, whineGain, drive, cutoff, q, roar, binderHz, detune,
});

/** Distinct acoustic fingerprint for every `EngineStyle` in `data.ts`. */
export const ENGINE_VOICES: Record<EngineStyle, EngineVoiceSpec> = {
  turbine:    ev(46, 0.96, 1.503, 'sawtooth', 'triangle', 0.95, 13.0, 0.24, 1020, 1.00, 0.45, 560, 2.8, 1.00, 122, 9),
  long:       ev(44, 1.02, 1.498, 'sawtooth', 'sawtooth', 0.92, 11.0, 0.28, 1160, 1.08, 0.50, 620, 2.6, 1.06, 130, 11),
  split:      ev(35, 0.78, 1.334, 'sawtooth', 'square',   1.28,  8.6, 0.54,  760, 0.65, 0.84, 460, 3.8, 1.18, 104, 15),
  heavy:      ev(34, 0.74, 1.252, 'sawtooth', 'square',   1.32,  7.8, 0.48,  690, 0.58, 0.80, 430, 3.2, 1.24, 100, 13),
  needle:     ev(62, 1.28, 2.004, 'sawtooth', 'triangle', 0.62, 20.0, 0.14, 1560, 1.35, 0.34, 780, 2.2, 0.86, 168, 7),
  quad:       ev(40, 0.88, 1.499, 'sawtooth', 'square',   1.14, 15.5, 0.36,  940, 0.92, 0.62, 520, 3.0, 1.14, 118, 18),
  ring:       ev(52, 1.08, 1.996, 'triangle', 'sawtooth', 0.78, 16.5, 0.18, 1340, 1.22, 0.36, 680, 3.1, 0.92, 152, 10),
  blade:      ev(54, 1.14, 1.506, 'sawtooth', 'triangle', 0.76, 17.5, 0.22, 1380, 1.20, 0.48, 710, 2.7, 0.95, 146, 8),
  rotor:      ev(38, 0.80, 1.500, 'sawtooth', 'triangle', 1.10,  9.8, 0.50,  780, 0.72, 0.56, 490, 2.4, 1.12, 114, 14),
  hoop:       ev(56, 1.12, 2.002, 'triangle', 'sine',     0.72, 18.0, 0.15, 1480, 1.30, 0.28, 740, 3.4, 0.88, 164, 9),
  slab:       ev(49, 1.06, 1.668, 'sawtooth', 'triangle', 0.86, 14.5, 0.20, 1260, 1.12, 0.44, 650, 2.5, 1.05, 138, 10),
  cage:       ev(50, 1.04, 1.992, 'square',   'triangle', 0.82, 21.0, 0.32, 1420, 1.28, 0.58, 690, 3.6, 0.90, 184, 16),
  sunburst:   ev(48, 1.05, 1.504, 'sawtooth', 'sawtooth', 0.96, 13.8, 0.26, 1180, 1.14, 0.52, 630, 2.9, 1.08, 134, 11),
  talon:      ev(53, 1.18, 1.752, 'sawtooth', 'square',   0.84, 16.0, 0.30, 1360, 1.18, 0.60, 670, 3.3, 1.02, 148, 12),
  compressor: ev(41, 0.90, 1.496, 'sawtooth', 'square',   1.12, 12.2, 0.38, 1120, 1.16, 0.66, 540, 3.5, 1.16, 120, 12),
  scythe:     ev(57, 1.22, 1.800, 'sawtooth', 'triangle', 0.74, 18.5, 0.22, 1490, 1.26, 0.50, 730, 2.8, 0.96, 158, 9),
  stack:      ev(36, 0.76, 1.333, 'sawtooth', 'square',   1.26,  9.2, 0.44,  740, 0.68, 0.76, 450, 3.1, 1.22, 108, 19),
  cryofan:    ev(47, 1.00, 1.501, 'sawtooth', 'triangle', 0.90, 14.0, 0.20, 1320, 1.24, 0.40, 660, 2.6, 1.04, 142, 10),
  triad:      ev(51, 1.10, 1.500, 'sawtooth', 'sawtooth', 0.92, 16.8, 0.34, 1240, 1.10, 0.56, 610, 3.2, 1.06, 144, 14),
  gyre:       ev(43, 0.92, 1.414, 'sawtooth', 'triangle', 1.04, 10.6, 0.40,  980, 0.94, 0.54, 530, 2.9, 1.02, 126, 13),
  // 2026-12-20 new racers
  warden:     ev(42, 0.94, 1.502, 'sawtooth', 'square',   1.16, 11.5, 0.36, 1080, 1.06, 0.68, 540, 3.3, 1.16, 128, 12),
  helix:      ev(60, 1.26, 2.006, 'sawtooth', 'triangle', 0.68, 19.5, 0.18, 1740, 1.48, 0.32, 920, 3.4, 0.92, 176, 11),
  mandible:   ev(33, 0.72, 1.335, 'sawtooth', 'square',   1.36,  7.2, 0.56,  660, 0.54, 0.88, 420, 3.9, 1.28,  98, 16),
};

export function engineVoice(style: string): EngineVoiceSpec {
  return (ENGINE_VOICES as Record<string, EngineVoiceSpec>)[style] ?? ENGINE_VOICES.turbine;
}

export interface SurfaceAudioSpec {
  freq: number;      // hover-wake bandpass centre (Hz)
  q: number;         // wake filter Q
  gain: number;      // wake loudness at race speed (0..1 scale)
  slideFreq: number; // slide-hiss base frequency (Hz)
  slideQ: number;    // slide-hiss Q
  grit: number;      // granular crackle/spray mix (0..1)
  ringHz: number;    // optional subtle resonant shimmer (ice/crystal/metal deck), 0 = none
}

const sf = (freq: number, q: number, gain: number, slideFreq: number, slideQ: number, grit: number, ringHz = 0): SurfaceAudioSpec =>
  ({ freq, q, gain, slideFreq, slideQ, grit, ringHz });

export const SURFACE_AUDIO: Record<string, SurfaceAudioSpec> = {
  road:     sf(620,  0.9, 0.32, 1650, 2.2, 0.12, 0),
  sand:     sf(980,  0.8, 0.68, 2100, 1.6, 0.42, 0),
  dunes:    sf(760,  0.7, 0.86, 1750, 1.4, 0.50, 0),
  rock:     sf(520,  1.2, 0.44, 1400, 2.6, 0.28, 0),
  plateau:  sf(560,  1.1, 0.38, 1500, 2.4, 0.22, 0),
  snow:     sf(1250, 0.7, 0.58, 2350, 1.5, 0.25, 0),
  powder:   sf(880,  0.6, 0.82, 1850, 1.3, 0.32, 0),
  ice:      sf(2200, 2.4, 0.48, 3200, 3.8, 0.35, 1180),
  icelake:  sf(2450, 2.8, 0.52, 3500, 4.2, 0.30, 1340),
  basalt:   sf(440,  1.1, 0.46, 1320, 2.5, 0.34, 0),
  crust:    sf(390,  1.0, 0.64, 1280, 2.2, 0.72, 0),
  lavalake: sf(290,  0.8, 0.92, 1120, 1.6, 0.92, 0),
  ash:      sf(820,  0.7, 0.62, 1780, 1.6, 0.36, 0),
  soil:     sf(640,  0.8, 0.48, 1450, 1.8, 0.26, 0),
  mud:      sf(480,  0.9, 0.84, 1180, 1.5, 0.62, 0),
  swamp:    sf(720,  0.7, 0.88, 1620, 1.4, 0.68, 0),
  gravel:   sf(1120, 1.1, 0.78, 2250, 2.0, 0.85, 0),
  methane:  sf(960,  0.8, 0.90, 2050, 1.5, 0.78, 0),
  water:    sf(1380, 0.6, 0.96, 2600, 1.2, 0.74, 0),
  beach:    sf(1040, 0.8, 0.66, 2150, 1.6, 0.44, 0),
  reef:     sf(920,  1.0, 0.72, 2000, 1.9, 0.64, 0),
  regolith: sf(860,  0.9, 0.60, 1920, 1.9, 0.56, 0),
  deck:     sf(420,  2.2, 0.42, 1720, 3.4, 0.18, 240),
  crystal:  sf(2650, 3.2, 0.50, 3800, 4.5, 0.38, 1760),
  mirror:   sf(1520, 0.7, 0.88, 2750, 1.4, 0.64, 1480),
};

export function surfaceAudio(id: string): SurfaceAudioSpec {
  return SURFACE_AUDIO[id] ?? SURFACE_AUDIO.road;
}

export interface BiomeAudioSpec {
  droneHz: number;
  droneRatio: number;
  droneGain: number;
  bedFreq: number;
  bedQ: number;
  bedGain: number;
  reverbLp: number;
  alarm: boolean;
}

const bm = (droneHz: number, droneRatio: number, droneGain: number, bedFreq: number, bedQ: number, bedGain: number, reverbLp: number, alarm = false): BiomeAudioSpec =>
  ({ droneHz, droneRatio, droneGain, bedFreq, bedQ, bedGain, reverbLp, alarm });

const SILENT_BIOME: BiomeAudioSpec = bm(55, 1.5, 0, 300, 1, 0, 2600, false);

export const BIOME_AUDIO: Record<string, BiomeAudioSpec> = {
  desert:    bm(58,  1.50, 0.016, 290, 1.6, 0.036, 2400),
  mesa:      bm(52,  1.50, 0.020, 340, 2.1, 0.038, 2600),
  ice:       bm(96,  1.498, 0.022, 680, 3.4, 0.042, 3400),
  lava:      bm(38,  1.26, 0.052, 165, 0.9, 0.068, 1800),
  jungle:    bm(74,  1.50, 0.014, 1450, 1.8, 0.038, 2200),
  aquilaris: bm(62,  1.50, 0.018, 420, 0.8, 0.054, 3000),
  oovo:      bm(46,  1.492, 0.068, 210, 2.2, 0.046, 3600, true),
  crystal:   bm(220, 1.498, 0.026, 1950, 4.2, 0.030, 4800),
  malastare: bm(43,  1.335, 0.044, 260, 1.4, 0.050, 2100),
};

export function biomeAudio(themeId: string): BiomeAudioSpec {
  return themeId ? (BIOME_AUDIO[themeId] ?? SILENT_BIOME) : SILENT_BIOME;
}

/** Physically shaped Doppler pitch factor from closing speed (m/s, + = approaching), clamped to [0.72, 1.32]. */
export function dopplerFactor(closingMs: number): number {
  const v = Math.max(-110, Math.min(110, Number.isFinite(closingMs) ? closingMs : 0));
  return Math.max(0.72, Math.min(1.32, 343 / (343 - v * 0.92)));
}

/** Stereo pan in [-0.92, 0.92] from listener-to-source offset `(dx, dz)` and camera-right `(rx, rz)`. */
export function stereoPan(dx: number, dz: number, rx: number, rz: number): number {
  const d = Math.hypot(dx, dz), r = Math.hypot(rx, rz);
  if (d < 1e-3 || r < 1e-3) return 0;
  const p = (dx * rx + dz * rz) / (d * r);
  return Math.max(-0.92, Math.min(0.92, p * Math.min(1, d / 6)));
}

/** Smooth asymmetric soft-saturation curve (zero at 0 → no DC offset, bounded in [-1, 1]). */
export function makeSaturationCurve(amount: number, samples = 257): Float32Array<ArrayBuffer> {
  const n = Math.max(17, samples | 1);
  const a = Math.max(0, Math.min(1.5, Number.isFinite(amount) ? amount : 0));
  const k = 1 + a * 5.2;
  const asym = 0.14 * a;
  const norm = Math.tanh(k + asym);
  const out = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    // Slight even-harmonic asymmetry for warm combustion/tube grit while keeping f(0) === 0 (master 22 Hz HP blocks DC)
    const y = Math.tanh(k * x + asym * x * x) / norm;
    out[i] = Math.max(-1, Math.min(1, y));
  }
  out[(n - 1) >> 1] = 0;
  return out;
}

/** Soft-ceiling limiter curve: linear up to ~0.65, smoothly rounded to 0.96 so peaks never hard-clip. */
function makeLimiterCurve(samples = 513): Float32Array<ArrayBuffer> {
  const out = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1;
    const ax = Math.abs(x);
    const y = ax <= 0.65 ? ax : 0.65 + 0.31 * Math.tanh((ax - 0.65) / 0.31);
    out[i] = x < 0 ? -y : y;
  }
  out[(samples - 1) >> 1] = 0;
  return out;
}

// ---- Boost alarm (2026-11-23, user request: a warning tone that slowly swells when the boost is close to its maximum) ----
/** Engine heat (0 … 1) from which the alarm sounds while the pod boosts. (The hatched danger zone of the HUD's heat bar starts at 0.8.) */
export const ALARM_FROM = 0.7;
/** How urgent, 0 … 1. Silent below `ALARM_FROM`, when the pod is not boosting and after the engines have cut out. Rises to 0.6 as the
 *  heat reaches its limit, then to 1 over the three seconds of overdrive (`overT`) – right before the cut-out. */
export function boostAlarmLevel(heat: number, boosting: boolean, overT: number, overheat: boolean): number {
  if (!boosting || overheat) return 0;
  const h = Math.min(1, heat);
  return h < 1 ? Math.max(0, (h - ALARM_FROM) / (1 - ALARM_FROM)) * 0.6 : 0.6 + 0.4 * Math.min(1, Math.max(0, overT) / 3);
}
/** What the alarm sounds like at a level: pulses per second, pitch (Hz), loudness (gain). All three rise with the level – a slow low
 *  beep at the start of the zone, a fast high trill before the cut-out. */
export function boostAlarmVoice(level: number): { rate: number; freq: number; gain: number } {
  const u = Math.max(0, Math.min(1, level));
  return { rate: 2.6 + 9.4 * u, freq: 620 * Math.pow(2, 0.9 * u), gain: 0.11 * Math.pow(u, 0.8) };
}
/** The alarm's voice on any audio context (the game's – or an offline one in a test): a warm fundamental-reinforced
 *  band-passed square avionics tone, chopped into soft-edged pulses by a low-passed square LFO (no clicks). */
export function makeBoostAlarm(ctx: BaseAudioContext, out: AudioNode) {
  const osc = ctx.createOscillator(); osc.type = 'square'; osc.frequency.value = 620;
  const body = ctx.createOscillator(); body.type = 'sine'; body.frequency.value = 620;
  const bodyG = ctx.createGain(); bodyG.gain.value = 0.28;
  const oscG = ctx.createGain(); oscG.gain.value = 0.78;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 1.6;
  const chop = ctx.createGain(); chop.gain.value = 0.5; // + the pulse oscillator (±0.5) → 0 … 1
  const vol = ctx.createGain(); vol.gain.value = 0;
  const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 2.6;
  const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 45; soft.Q.value = 0;
  const depth = ctx.createGain(); depth.gain.value = 0.5;
  lfo.connect(soft); soft.connect(depth); depth.connect(chop.gain);
  osc.connect(bp); bp.connect(oscG); oscG.connect(chop);
  body.connect(bodyG); bodyG.connect(chop);
  chop.connect(vol); vol.connect(out);
  osc.start(); body.start(); lfo.start();
  return {
    set(level: number, t: number) {
      const v = boostAlarmVoice(level);
      vol.gain.setTargetAtTime(v.gain, t, v.gain > 0 ? 0.07 : 0.03);
      if (v.gain > 0) {
        osc.frequency.setTargetAtTime(v.freq, t, 0.06);
        body.frequency.setTargetAtTime(v.freq, t, 0.06);
        bp.frequency.setTargetAtTime(v.freq, t, 0.06);
        lfo.frequency.setTargetAtTime(v.rate, t, 0.1);
      }
    },
  };
}

// ===================== Procedural buffer builders =====================

/** Deterministic fast PRNG (Mulberry32) so synthesized buffers and IRs have zero freak spikes. */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface NoiseBank {
  white: AudioBuffer;   // stereo crisp noise (sparks, hiss, thunder crack)
  pink: AudioBuffer;    // stereo 1/f warm noise (wind, jet roar, rain, water wake)
  brown: AudioBuffer;   // mono deep rumble (explosions, lava, thunder body, afterburner)
  crackle: AudioBuffer; // mono sparse impulse bursts (binder arcs, gravel, embers, welding)
}

function makeNoiseBank(ctx: BaseAudioContext): NoiseBank {
  const sr = ctx.sampleRate;
  const len = Math.max(1024, Math.floor(sr * 2.5));
  const rnd = mulberry(0x51a7c0de);
  const white = ctx.createBuffer(2, len, sr);
  const pink = ctx.createBuffer(2, len, sr);
  const brown = ctx.createBuffer(1, len, sr);
  const crackle = ctx.createBuffer(1, len, sr);

  for (let ch = 0; ch < 2; ch++) {
    const w = white.getChannelData(ch), p = pink.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const x = rnd() * 2 - 1;
      w[i] = x;
      // Paul Kellet refined pink-noise filter
      b0 = 0.99886 * b0 + x * 0.0555179;
      b1 = 0.99332 * b1 + x * 0.0750759;
      b2 = 0.96900 * b2 + x * 0.1538520;
      b3 = 0.86650 * b3 + x * 0.3104856;
      b4 = 0.55000 * b4 + x * 0.5329522;
      b5 = -0.7616 * b5 - x * 0.0168980;
      p[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.16));
      b6 = x * 0.115926;
    }
  }
  const br = brown.getChannelData(0), cr = crackle.getChannelData(0);
  let last = 0, hold = 0;
  const prob = Math.min(0.06, 95 / sr);
  for (let i = 0; i < len; i++) {
    const x = rnd() * 2 - 1;
    last = (last + 0.028 * x) / 1.028;
    br[i] = Math.max(-1, Math.min(1, last * 3.1));
    if (rnd() < prob) hold = (rnd() * 2 - 1) * (0.45 + 0.55 * rnd());
    else hold *= 0.62;
    cr[i] = hold;
  }
  // Gentle 64-sample seam fade on brown noise to eliminate loop thump
  const fade = Math.min(64, len >> 3);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    br[i] *= k; br[len - 1 - i] *= k;
  }
  return { white, pink, brown, crackle };
}

/** Stereo damped convolution impulse response with discrete early canyon/tunnel reflections. */
export function makeImpulseResponse(ctx: BaseAudioContext, seconds = 1.35, decay = 3.2): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.max(512, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  const rnd = mulberry(0x00f01425);
  const early = [0.017, 0.029, 0.043, 0.061, 0.079, 0.103];
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.exp(-decay * u) * (1 - Math.exp(-i / Math.max(1, sr * 0.012)));
      // Progressive high-frequency air/rock damping over the tail
      const alpha = 0.55 * (1 - u * 0.72) + 0.08;
      lp += alpha * ((rnd() * 2 - 1) - lp);
      d[i] = lp * env * 0.42;
    }
    for (let k = 0; k < early.length; k++) {
      const idx = Math.floor((early[k] + (ch === 1 ? 0.005 * (k % 2 ? 1 : -1) : 0)) * sr);
      if (idx > 0 && idx < len) d[idx] += (k % 2 === ch ? 1 : -1) * (0.28 / (1 + k * 0.45));
    }
  }
  return buf;
}

interface NacelleVoice {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  osc2Gain: GainNode;
  driveIn: GainNode;
  shaper: WaveShaperNode;
  filter: BiquadFilterNode;
  chugLfo: OscillatorNode;
  chugDepth: GainNode;
  chugGain: GainNode;
  dmgGain: GainNode;
  out: GainNode;
  pan: StereoPannerNode;
}

const clamp = (v: number, lo: number, hi: number) => v < lo ? lo : v > hi ? hi : v;
const DEFAULT_POD: PodAudioState = {
  hpL: 1, hpR: 1, steer: 0, heat: 0, overheat: false, airbrake: 0, repairing: false,
  grounded: true, zeroG: false, dead: false, cockpit: false, hood: false, surfId: 'road',
  slideCharge: 0, binderUnstable: false, methaneBoost: false, wet: 0,
};

export class AudioFX {
  ctx: AudioContext | null = null;
  /** Underlying context (equals `ctx` in live play, or the injected `OfflineAudioContext` in probes). */
  private ac: BaseAudioContext | null = null;
  private offline = false;
  private maxHz = 18000;
  initError = '';

  master!: GainNode;
  private worldBus!: GainNode;
  private cueBus!: GainNode;
  private cockpitLp!: BiquadFilterNode;
  private cockpitBody!: BiquadFilterNode;
  private reverbSend!: GainNode;
  private reverbLp!: BiquadFilterNode;
  private reverbOut!: GainNode;
  private echoSend!: GainNode;
  private echoFbL!: GainNode;
  private echoFbR!: GainNode;
  private thunderBus!: GainNode;

  // Kept as public aliases for compatibility with any external harness/inspector
  eng1!: OscillatorNode; eng2!: OscillatorNode; engGain!: GainNode; engFilter!: BiquadFilterNode;
  wind!: AudioBufferSourceNode; windGain!: GainNode; windFilter!: BiquadFilterNode;
  boostGain!: GainNode; boostOsc!: OscillatorNode;
  noiseBuf!: AudioBuffer;
  others!: OscillatorNode; othersGain!: GainNode;
  ventGain!: GainNode; ventFilter!: BiquadFilterNode;
  rotGain!: GainNode; rotFilter!: BiquadFilterNode;
  crawlOsc!: OscillatorNode; crawlGain!: GainNode;

  private bank!: NoiseBank;
  private nacL!: NacelleVoice;
  private nacR!: NacelleVoice;
  private spec: EngineVoiceSpec = ENGINE_VOICES.turbine;
  private engineCount = 2;
  private binderCount = 1;
  private splitScale = 1;

  // Extra own-pod continuous layers
  private whine!: OscillatorNode; private whine2!: OscillatorNode; private whineFilter!: BiquadFilterNode; private whineGain!: GainNode;
  private sub!: OscillatorNode; private subGain!: GainNode;
  private roarFilter!: BiquadFilterNode; private roarGain!: GainNode;
  private boostRoarFilter!: BiquadFilterNode; private boostRoarGain!: GainNode; private boostCrackleGain!: GainNode;
  private boostFilter!: BiquadFilterNode;
  private binder1!: OscillatorNode; private binder2!: OscillatorNode; private binderFilter!: BiquadFilterNode;
  private binderLfo!: OscillatorNode; private binderGain!: GainNode; private binderCrackleGain!: GainNode;
  private brakeFilter!: BiquadFilterNode; private brakeGain!: GainNode; private brakeLfo!: OscillatorNode;
  private repairOsc!: OscillatorNode; private repairGain!: GainNode; private repairArcGain!: GainNode;
  private wakeFilter!: BiquadFilterNode; private wakeGain!: GainNode; private wakeGritGain!: GainNode; private wakeGritFilter!: BiquadFilterNode;
  private wakeRing!: OscillatorNode; private wakeRingGain!: GainNode;
  private slideFilter!: BiquadFilterNode; private slideGain!: GainNode;
  private windEdgeFilter!: BiquadFilterNode; private windEdgeGain!: GainNode;
  private zgOsc1!: OscillatorNode; private zgOsc2!: OscillatorNode; private zgGain!: GainNode;
  private alarm: ReturnType<typeof makeBoostAlarm> | null = null;

  // Weather, biome & hazard layers
  private rainGain!: GainNode; private rainBodyGain!: GainNode; private rainFilter!: BiquadFilterNode; private rainSizzleGain!: GainNode;
  private howlFilter!: BiquadFilterNode; private howlFilter2!: BiquadFilterNode; private howlGain!: GainNode;
  private biomeOsc1!: OscillatorNode; private biomeOsc2!: OscillatorNode; private biomeDroneGain!: GainNode;
  private biomeBedFilter!: BiquadFilterNode; private biomeBedGain!: GainNode;
  private ventSubGain!: GainNode; private crawlClankGain!: GainNode; private rotThumpOsc!: OscillatorNode; private rotThumpGain!: GainNode;

  // Rival Doppler + pack rumble layers
  private others2!: OscillatorNode; private othersFilter!: BiquadFilterNode; private othersPan!: StereoPannerNode;
  private othersChug!: OscillatorNode; private othersChugDepth!: GainNode;
  private rivalRoarFilter!: BiquadFilterNode; private rivalRoarGain!: GainNode;
  private packGain!: GainNode; private packFilter!: BiquadFilterNode;

  private ext = { slide: 0, enclosure: 0, rain: 0, wind: 0, alarm: 0, own: 1 };
  private pod: PodAudioState = { ...DEFAULT_POD };
  private rival = { closing: 0, pack: 0, pan: 0, style: 'turbine' };
  private vol = 0.6;
  private suspended = false;
  private rotPhase = 0;
  private sputterPhase = 0;
  private nextBirdT = 3;
  private nextHerdT = 6;
  private nextKlaxonT = 9;
  private lastHitT = -10;
  private lastZapT = -10;
  private lastLandT = -10;
  private lastWhooshT = -10;
  private lastBrakeSnapT = -10;

  constructor(volume: number, externalCtx?: BaseAudioContext) {
    try {
      let ac: BaseAudioContext;
      if (externalCtx) {
        ac = externalCtx;
        this.offline = true;
        this.ctx = ac as unknown as AudioContext;
      } else {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const live = new Ctx();
        ac = live;
        this.ctx = live;
      }
      this.ac = ac;
      this.maxHz = Math.min(18500, ac.sampleRate * 0.45);
      this.vol = clamp(Number.isFinite(volume) ? volume : 0.6, 0, 1);

      // Master bus: DC-block -> glue compressor -> soft-ceiling limiter -> destination
      this.master = ac.createGain();
      this.master.gain.value = this.vol * 0.56;
      const dc = this.filt(ac, 'highpass', 22, 0.707);
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 16; comp.ratio.value = 4.5;
      comp.attack.value = 0.003; comp.release.value = 0.18;
      const limiter = ac.createWaveShaper();
      limiter.curve = makeLimiterCurve();
      this.master.connect(dc); dc.connect(comp); comp.connect(limiter); limiter.connect(ac.destination);

      // Exterior world bus (shaped by cockpit/zero-G acoustics) + clean cockpit-cue bus
      this.worldBus = this.gain(ac, 1);
      this.cockpitLp = this.filt(ac, 'lowpass', this.maxHz, 0.65);
      this.cockpitBody = this.filt(ac, 'peaking', 155, 1.1);
      this.cockpitBody.gain.value = 0;
      this.worldBus.connect(this.cockpitLp); this.cockpitLp.connect(this.cockpitBody); this.cockpitBody.connect(this.master);

      this.cueBus = this.gain(ac, 1);
      this.cueBus.connect(this.master);

      // Shared procedural noise bank
      this.bank = makeNoiseBank(ac);
      this.noiseBuf = this.bank.white;

      // Stereo convolution reverb + stereo ping-pong slap-back echo
      this.initSpace(ac);
      // Stereo twin-turbine + all continuous layers
      this.initEngines(ac);
      this.initLayers(ac);
      this.alarm = makeBoostAlarm(ac, this.cueBus);
      this.applyVoiceSpec(this.spec);
    } catch (err) {
      this.initError = err instanceof Error ? err.message : String(err);
      this.ctx = null;
      this.ac = null;
    }
  }

  private hz(f: number): number { return clamp(Number.isFinite(f) ? f : 100, 12, this.maxHz); }
  private ready(): BaseAudioContext | null {
    return this.ac && !this.suspended && (this.offline || this.ac.state === 'running') ? this.ac : null;
  }
  private gain(ac: BaseAudioContext, v = 0): GainNode { const g = ac.createGain(); g.gain.value = v; return g; }
  private filt(ac: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7): BiquadFilterNode {
    const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = this.hz(f); b.Q.value = q; return b;
  }
  private loopNoise(ac: BaseAudioContext, buf: AudioBuffer, offset: number): AudioBufferSourceNode {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true;
    s.start(0, offset % Math.max(0.1, buf.duration - 0.05));
    return s;
  }
  private panner(ac: BaseAudioContext, pan: number): StereoPannerNode {
    const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); return p;
  }
  private route(ac: BaseAudioContext, node: AudioNode, pan: number, rev = 0, echo = 0, toCue = false) {
    const dest = toCue ? this.cueBus : this.worldBus;
    const src = Math.abs(pan) > 0.01 ? (() => { const p = this.panner(ac, pan); node.connect(p); return p; })() : node;
    src.connect(dest);
    if (rev > 0) { const rg = this.gain(ac, rev); src.connect(rg); rg.connect(this.reverbSend); }
    if (echo > 0) { const eg = this.gain(ac, echo); src.connect(eg); eg.connect(this.echoSend); }
  }

  private initSpace(ac: BaseAudioContext) {
    this.reverbSend = this.gain(ac, 1);
    const conv = ac.createConvolver();
    conv.buffer = makeImpulseResponse(ac, 1.35, 3.2);
    this.reverbLp = this.filt(ac, 'lowpass', 2800, 0.55);
    this.reverbOut = this.gain(ac, 0.22);
    this.reverbSend.connect(conv); conv.connect(this.reverbLp); this.reverbLp.connect(this.reverbOut);
    this.reverbOut.connect(this.worldBus);

    // Stereo ping-pong slap-back echo for canyons, tunnels, caves and Oovo IV detention blocks
    this.echoSend = this.gain(ac, 0);
    const dlL = ac.createDelay(0.5); dlL.delayTime.value = 0.118;
    const dlR = ac.createDelay(0.5); dlR.delayTime.value = 0.176;
    const lpL = this.filt(ac, 'lowpass', 1950, 0.5);
    const lpR = this.filt(ac, 'lowpass', 1650, 0.5);
    const hp = this.filt(ac, 'highpass', 140, 0.5);
    this.echoFbL = this.gain(ac, 0.30);
    this.echoFbR = this.gain(ac, 0.28);
    const panL = this.panner(ac, -0.68), panR = this.panner(ac, 0.68);
    this.echoSend.connect(hp);
    hp.connect(dlL); hp.connect(dlR);
    dlL.connect(lpL); lpL.connect(this.echoFbL); this.echoFbL.connect(dlR);
    dlR.connect(lpR); lpR.connect(this.echoFbR); this.echoFbR.connect(dlL);
    lpL.connect(panL); lpR.connect(panR);
    panL.connect(this.worldBus); panR.connect(this.worldBus);

    this.thunderBus = this.gain(ac, 1.15);
    this.thunderBus.connect(this.worldBus);
    const tr = this.gain(ac, 0.45); this.thunderBus.connect(tr); tr.connect(this.reverbSend);
    this.thunderBus.connect(this.echoSend);
  }

  private makeNacelle(ac: BaseAudioContext, side: -1 | 1, curve: Float32Array<ArrayBuffer>): NacelleVoice {
    const osc1 = ac.createOscillator(); osc1.type = 'sawtooth'; osc1.frequency.value = 46;
    const osc2 = ac.createOscillator(); osc2.type = 'triangle'; osc2.frequency.value = 69;
    const osc2Gain = this.gain(ac, 0.42);
    const driveIn = this.gain(ac, 0.8);
    const shaper = ac.createWaveShaper(); shaper.curve = curve;
    const filter = this.filt(ac, 'lowpass', 620, 2.8);
    // Combustion-pulse AM: chugGain sits at (1 - depth/2), LFO swings ±depth/2
    const chugGain = this.gain(ac, 1);
    const chugLfo = ac.createOscillator(); chugLfo.type = 'sine'; chugLfo.frequency.value = 12 + side * 0.25;
    const chugDepth = this.gain(ac, 0.12);
    chugLfo.connect(chugDepth); chugDepth.connect(chugGain.gain);
    // Per-side damaged-engine rasp & misfire crackle
    const dmgSrc = this.loopNoise(ac, this.bank.crackle, side < 0 ? 0.15 : 1.15);
    const dmgBp = this.filt(ac, 'bandpass', 950, 1.1);
    const dmgGain = this.gain(ac, 0);
    dmgSrc.connect(dmgBp); dmgBp.connect(dmgGain);

    const out = this.gain(ac, 0.5);
    const pan = this.panner(ac, side * 0.42);
    osc1.connect(driveIn); osc2.connect(osc2Gain); osc2Gain.connect(driveIn);
    driveIn.connect(shaper); shaper.connect(filter); filter.connect(chugGain);
    chugGain.connect(out); dmgGain.connect(out);
    out.connect(pan); pan.connect(this.engGain);
    osc1.start(); osc2.start(); chugLfo.start();
    return { osc1, osc2, osc2Gain, driveIn, shaper, filter, chugLfo, chugDepth, chugGain, dmgGain, out, pan };
  }

  private initEngines(ac: BaseAudioContext) {
    this.engGain = this.gain(ac, 0);
    this.engGain.connect(this.worldBus);
    this.engGain.connect(this.echoSend);
    const engRev = this.gain(ac, 0.16); this.engGain.connect(engRev); engRev.connect(this.reverbSend);

    const curve = makeSaturationCurve(0.55);
    this.nacL = this.makeNacelle(ac, -1, curve);
    this.nacR = this.makeNacelle(ac, 1, curve);
    this.eng1 = this.nacL.osc1;
    this.eng2 = this.nacR.osc1;
    this.engFilter = this.nacL.filter;
  }

  private initLayers(ac: BaseAudioContext) {
    // Dual-harmonic compressor/turbine whine
    this.whine = ac.createOscillator(); this.whine.type = 'triangle'; this.whine.frequency.value = 1020;
    this.whine2 = ac.createOscillator(); this.whine2.type = 'sine'; this.whine2.frequency.value = 1650;
    const w2g = this.gain(ac, 0.36);
    this.whineFilter = this.filt(ac, 'bandpass', 1400, 2.2);
    this.whineGain = this.gain(ac, 0);
    this.whine.connect(this.whineFilter); this.whine2.connect(w2g); w2g.connect(this.whineFilter);
    this.whineFilter.connect(this.whineGain);
    this.whineGain.connect(this.worldBus); this.whineGain.connect(this.echoSend);
    this.whine.start(); this.whine2.start();

    // Sub-bass turbine chest thump (warmly rounded)
    this.sub = ac.createOscillator(); this.sub.type = 'sine'; this.sub.frequency.value = 32;
    this.subGain = this.gain(ac, 0);
    this.sub.connect(this.subGain); this.subGain.connect(this.worldBus);
    this.sub.start();

    // Jet exhaust roar (stereo pink noise)
    this.roarFilter = this.filt(ac, 'bandpass', 620, 0.65);
    this.roarGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 0.65).connect(this.roarFilter);
    this.roarFilter.connect(this.roarGain);
    this.roarGain.connect(this.worldBus); this.roarGain.connect(this.echoSend);
    const rr = this.gain(ac, 0.14); this.roarGain.connect(rr); rr.connect(this.reverbSend);

    // Afterburner boost: resonant harmonic scream + roaring brown/pink torch + plasma crackle
    this.boostOsc = ac.createOscillator(); this.boostOsc.type = 'sawtooth'; this.boostOsc.frequency.value = 780;
    this.boostFilter = this.filt(ac, 'bandpass', 1250, 1.8);
    this.boostGain = this.gain(ac, 0);
    this.boostOsc.connect(this.boostFilter); this.boostFilter.connect(this.boostGain);
    this.boostGain.connect(this.worldBus); this.boostGain.connect(this.echoSend);
    this.boostOsc.start();

    this.boostRoarFilter = this.filt(ac, 'lowpass', 900, 0.8);
    this.boostRoarGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.brown, 0.3).connect(this.boostRoarFilter);
    this.boostRoarFilter.connect(this.boostRoarGain);
    this.boostRoarGain.connect(this.worldBus);
    const brr = this.gain(ac, 0.22); this.boostRoarGain.connect(brr); brr.connect(this.reverbSend);

    const bcBp = this.filt(ac, 'bandpass', 2200, 0.9);
    this.boostCrackleGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.crackle, 0.8).connect(bcBp);
    bcBp.connect(this.boostCrackleGain); this.boostCrackleGain.connect(this.worldBus);

    // Energy binder plasma hum + flutter + electric arc crackle
    this.binder1 = ac.createOscillator(); this.binder1.type = 'sawtooth'; this.binder1.frequency.value = 122;
    this.binder2 = ac.createOscillator(); this.binder2.type = 'triangle'; this.binder2.frequency.value = 243.5;
    const b2g = this.gain(ac, 0.55);
    this.binderFilter = this.filt(ac, 'bandpass', 380, 3.2);
    const bMod = this.gain(ac, 0.78);
    this.binderLfo = ac.createOscillator(); this.binderLfo.type = 'sine'; this.binderLfo.frequency.value = 26;
    const bDepth = this.gain(ac, 0.22);
    this.binderLfo.connect(bDepth); bDepth.connect(bMod.gain);
    this.binderGain = this.gain(ac, 0);
    this.binder1.connect(this.binderFilter); this.binder2.connect(b2g); b2g.connect(this.binderFilter);
    this.binderFilter.connect(bMod); bMod.connect(this.binderGain); this.binderGain.connect(this.worldBus);
    this.binder1.start(); this.binder2.start(); this.binderLfo.start();

    const bcrHp = this.filt(ac, 'highpass', 2600, 0.9);
    this.binderCrackleGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.crackle, 1.7).connect(bcrHp);
    bcrHp.connect(this.binderCrackleGain); this.binderCrackleGain.connect(this.worldBus);

    // Airbrake turbulent drag & flap buffet
    this.brakeFilter = this.filt(ac, 'bandpass', 1100, 1.1);
    const brMod = this.gain(ac, 0.82);
    this.brakeLfo = ac.createOscillator(); this.brakeLfo.type = 'sine'; this.brakeLfo.frequency.value = 17;
    const brD = this.gain(ac, 0.18);
    this.brakeLfo.connect(brD); brD.connect(brMod.gain);
    this.brakeGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 1.35).connect(this.brakeFilter);
    this.brakeFilter.connect(brMod); brMod.connect(this.brakeGain); this.brakeGain.connect(this.worldBus);
    this.brakeLfo.start();

    // Repair servo hum + micro-arc welder crackle
    this.repairOsc = ac.createOscillator(); this.repairOsc.type = 'triangle'; this.repairOsc.frequency.value = 340;
    const repLfo = ac.createOscillator(); repLfo.type = 'sine'; repLfo.frequency.value = 9.5;
    const repD = this.gain(ac, 28); repLfo.connect(repD); repD.connect(this.repairOsc.frequency);
    const repBp = this.filt(ac, 'bandpass', 680, 2.0);
    this.repairGain = this.gain(ac, 0);
    this.repairOsc.connect(repBp); repBp.connect(this.repairGain); this.repairGain.connect(this.cueBus);
    this.repairOsc.start(); repLfo.start();

    const arcBp = this.filt(ac, 'bandpass', 3600, 1.4);
    this.repairArcGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.crackle, 0.42).connect(arcBp);
    arcBp.connect(this.repairArcGain); this.repairArcGain.connect(this.worldBus);

    // Surface-aware hover wake (pink body + crackle grit + subtle resonant ring for ice/crystal/deck)
    this.wakeFilter = this.filt(ac, 'bandpass', 700, 0.9);
    this.wakeGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 1.9).connect(this.wakeFilter);
    this.wakeFilter.connect(this.wakeGain); this.wakeGain.connect(this.worldBus);

    this.wakeGritFilter = this.filt(ac, 'bandpass', 1800, 1.0);
    this.wakeGritGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.crackle, 2.05).connect(this.wakeGritFilter);
    this.wakeGritFilter.connect(this.wakeGritGain); this.wakeGritGain.connect(this.worldBus);

    this.wakeRing = ac.createOscillator(); this.wakeRing.type = 'sine'; this.wakeRing.frequency.value = 1200;
    this.wakeRingGain = this.gain(ac, 0);
    this.wakeRing.connect(this.wakeRingGain); this.wakeRingGain.connect(this.worldBus);
    this.wakeRing.start();

    // Slide / drift hiss
    this.slideFilter = this.filt(ac, 'bandpass', 1800, 2.2);
    this.slideGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.white, 1.5).connect(this.slideFilter);
    this.slideFilter.connect(this.slideGain); this.slideGain.connect(this.worldBus);

    // Slipstream wind (warm stereo pink body + high-speed whistling edge)
    this.wind = this.loopNoise(ac, this.bank.pink, 0.05);
    this.windFilter = this.filt(ac, 'bandpass', 520, 0.55);
    this.windGain = this.gain(ac, 0);
    this.wind.connect(this.windFilter); this.windFilter.connect(this.windGain); this.windGain.connect(this.worldBus);

    this.windEdgeFilter = this.filt(ac, 'bandpass', 1900, 2.4);
    this.windEdgeGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.white, 0.92).connect(this.windEdgeFilter);
    this.windEdgeFilter.connect(this.windEdgeGain); this.windEdgeGain.connect(this.worldBus);

    // Zero-G magnetic tube resonance
    this.zgOsc1 = ac.createOscillator(); this.zgOsc1.type = 'sine'; this.zgOsc1.frequency.value = 92;
    this.zgOsc2 = ac.createOscillator(); this.zgOsc2.type = 'triangle'; this.zgOsc2.frequency.value = 138.4;
    const zg2g = this.gain(ac, 0.45);
    this.zgGain = this.gain(ac, 0);
    this.zgOsc1.connect(this.zgGain); this.zgOsc2.connect(zg2g); zg2g.connect(this.zgGain);
    this.zgGain.connect(this.master);
    this.zgOsc1.start(); this.zgOsc2.start();

    // Stereo Doppler nearest rival + separate pack rumble
    this.others = ac.createOscillator(); this.others.type = 'sawtooth'; this.others.frequency.value = 60;
    this.others2 = ac.createOscillator(); this.others2.type = 'square'; this.others2.frequency.value = 90;
    const o2g = this.gain(ac, 0.42);
    this.othersFilter = this.filt(ac, 'lowpass', 520, 2.2);
    const oMod = this.gain(ac, 0.85);
    this.othersChug = ac.createOscillator(); this.othersChug.type = 'sine'; this.othersChug.frequency.value = 12;
    this.othersChugDepth = this.gain(ac, 0.14);
    this.othersChug.connect(this.othersChugDepth); this.othersChugDepth.connect(oMod.gain);
    this.othersGain = this.gain(ac, 0);
    this.othersPan = this.panner(ac, 0);
    this.others.connect(this.othersFilter); this.others2.connect(o2g); o2g.connect(this.othersFilter);
    this.othersFilter.connect(oMod); oMod.connect(this.othersGain);
    this.othersGain.connect(this.othersPan); this.othersPan.connect(this.worldBus);
    this.othersPan.connect(this.echoSend);
    this.others.start(); this.others2.start(); this.othersChug.start();

    this.rivalRoarFilter = this.filt(ac, 'bandpass', 820, 0.75);
    this.rivalRoarGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 0.9).connect(this.rivalRoarFilter);
    this.rivalRoarFilter.connect(this.rivalRoarGain);
    this.rivalRoarGain.connect(this.othersPan);

    this.packFilter = this.filt(ac, 'lowpass', 240, 0.9);
    this.packGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.brown, 1.2).connect(this.packFilter);
    this.packFilter.connect(this.packGain); this.packGain.connect(this.worldBus);

    // Weather: two-layer rain (body + droplet patter + methane sizzle) & dual-band wind howl
    this.rainBodyGain = this.gain(ac, 0);
    const rb = this.filt(ac, 'bandpass', 1200, 0.5);
    this.loopNoise(ac, this.bank.pink, 0.2).connect(rb); rb.connect(this.rainBodyGain); this.rainBodyGain.connect(this.worldBus);

    this.rainGain = this.gain(ac, 0);
    const rh = this.filt(ac, 'highpass', 2800, 0.45);
    this.rainFilter = this.filt(ac, 'lowpass', 8800, 0.4);
    this.loopNoise(ac, this.bank.white, 0.55).connect(rh); rh.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain); this.rainGain.connect(this.worldBus);

    const ms = this.filt(ac, 'bandpass', 4200, 1.8);
    this.rainSizzleGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.crackle, 1.4).connect(ms); ms.connect(this.rainSizzleGain); this.rainSizzleGain.connect(this.worldBus);

    this.howlFilter = this.filt(ac, 'bandpass', 320, 3.8);
    this.howlFilter2 = this.filt(ac, 'bandpass', 580, 4.6);
    const h2g = this.gain(ac, 0.45);
    this.howlGain = this.gain(ac, 0);
    const hSrc = this.loopNoise(ac, this.bank.pink, 1.2);
    hSrc.connect(this.howlFilter); hSrc.connect(this.howlFilter2);
    this.howlFilter.connect(this.howlGain); this.howlFilter2.connect(h2g); h2g.connect(this.howlGain);
    this.howlGain.connect(this.worldBus);

    // Biome ambience (continuous subtle drone + filtered atmospheric bed; Oovo IV reactor drone!)
    this.biomeOsc1 = ac.createOscillator(); this.biomeOsc1.type = 'sawtooth'; this.biomeOsc1.frequency.value = 46;
    this.biomeOsc2 = ac.createOscillator(); this.biomeOsc2.type = 'sine'; this.biomeOsc2.frequency.value = 69;
    const bmLp = this.filt(ac, 'lowpass', 320, 1.6);
    const bm2g = this.gain(ac, 0.7);
    this.biomeDroneGain = this.gain(ac, 0);
    this.biomeOsc1.connect(bmLp); this.biomeOsc2.connect(bm2g); bm2g.connect(bmLp);
    bmLp.connect(this.biomeDroneGain); this.biomeDroneGain.connect(this.worldBus);
    this.biomeOsc1.start(); this.biomeOsc2.start();

    this.biomeBedFilter = this.filt(ac, 'bandpass', 300, 1.4);
    this.biomeBedGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 2.1).connect(this.biomeBedFilter);
    this.biomeBedFilter.connect(this.biomeBedGain); this.biomeBedGain.connect(this.worldBus);

    // Proximity hazards: geyser/waterfall/lavafall, spinning rotor/bridge, sandcrawler treads
    this.ventFilter = this.filt(ac, 'bandpass', 460, 0.9);
    this.ventGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 0.4).connect(this.ventFilter);
    this.ventFilter.connect(this.ventGain); this.ventGain.connect(this.worldBus);
    const vSubLp = this.filt(ac, 'lowpass', 170, 0.8);
    this.ventSubGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.brown, 0.75).connect(vSubLp); vSubLp.connect(this.ventSubGain); this.ventSubGain.connect(this.worldBus);

    this.rotFilter = this.filt(ac, 'bandpass', 240, 2.0);
    this.rotGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.pink, 1.1).connect(this.rotFilter);
    this.rotFilter.connect(this.rotGain); this.rotGain.connect(this.worldBus);
    this.rotThumpOsc = ac.createOscillator(); this.rotThumpOsc.type = 'sine'; this.rotThumpOsc.frequency.value = 54;
    this.rotThumpGain = this.gain(ac, 0);
    this.rotThumpOsc.connect(this.rotThumpGain); this.rotThumpGain.connect(this.worldBus);
    this.rotThumpOsc.start();

    this.crawlOsc = ac.createOscillator(); this.crawlOsc.type = 'sawtooth'; this.crawlOsc.frequency.value = 33;
    const cf = this.filt(ac, 'lowpass', 125, 2.8);
    this.crawlGain = this.gain(ac, 0);
    this.crawlOsc.connect(cf); cf.connect(this.crawlGain); this.crawlGain.connect(this.worldBus);
    this.crawlOsc.start();
    const ccBp = this.filt(ac, 'bandpass', 420, 3.5);
    this.crawlClankGain = this.gain(ac, 0);
    this.loopNoise(ac, this.bank.crackle, 0.6).connect(ccBp); ccBp.connect(this.crawlClankGain); this.crawlClankGain.connect(this.worldBus);
  }

  private applyVoiceSpec(s: EngineVoiceSpec) {
    this.spec = s;
    if (!this.ac) return;
    const curve = makeSaturationCurve(s.drive);
    for (const n of [this.nacL, this.nacR]) {
      n.osc1.type = s.wave;
      n.osc2.type = s.wave2;
      n.shaper.curve = curve;
      n.filter.Q.value = s.q;
    }
    this.nacL.osc1.detune.value = -s.detune * 0.5;
    this.nacR.osc1.detune.value = s.detune * 0.5;
    this.nacL.osc2.detune.value = -s.detune * 0.8;
    this.nacR.osc2.detune.value = s.detune * 0.8;
  }

  // ===================== Telemetry setters =====================

  /** Configure the player's pod acoustic profile (called once per race / pod change). */
  setPodProfile(style: string, engineCount = 2, binderCount = 1, splitScale = 1) {
    this.engineCount = Math.max(1, engineCount);
    this.binderCount = Math.max(0, binderCount);
    this.splitScale = clamp(splitScale, 0.4, 1);
    this.applyVoiceSpec(engineVoice(style));
  }

  /** Per-frame detailed telemetry of the viewer's own pod (zero allocations). */
  setPodState(s: PodAudioState) {
    const p = this.pod;
    p.hpL = clamp(s.hpL, 0, 1); p.hpR = clamp(s.hpR, 0, 1);
    p.steer = clamp(s.steer, -1, 1); p.heat = clamp(s.heat, 0, 1);
    p.overheat = s.overheat; p.airbrake = clamp(s.airbrake, 0, 1);
    p.repairing = s.repairing; p.grounded = s.grounded; p.zeroG = s.zeroG;
    p.dead = s.dead; p.cockpit = s.cockpit; p.hood = !!s.hood;
    p.surfId = s.surfId; p.slideCharge = clamp(s.slideCharge ?? 0, 0, 1);
    p.binderUnstable = !!s.binderUnstable; p.methaneBoost = !!s.methaneBoost;
    p.wet = clamp(s.wet ?? 0, 0, 1);
  }

  /** Per-frame driving/weather state: slide 0..1, enclosure 0..1 (canyon/tunnel), rain 0..1, wind 0..1 */
  setEnv(slide: number, enclosure: number, rain: number, wind: number) {
    const x = this.ext;
    x.slide = clamp(slide, 0, 1); x.enclosure = clamp(enclosure, 0, 1);
    x.rain = clamp(rain, 0, 1); x.wind = clamp(wind, 0, 1);
  }
  /** Intro flight: the listener is a camera far from the player's pod – its own engine layers are silent, wind and world stay. */
  setFlyover(on: boolean) { this.ext.own = on ? 0 : 1; }
  /** Boost alarm of the player's pod, 0 … 1 (`boostAlarmLevel`) – every frame before `update`. */
  setBoostAlarm(level: number) { this.ext.alarm = clamp(level, 0, 1); }
  /** Rival field around the player: closing speed (m/s, + = approaching), pods within 70 m, stereo pan, nearest engine style. */
  setRivals(closing: number, pack: number, pan = 0, style = 'turbine') {
    this.rival.closing = closing; this.rival.pack = Math.max(0, pack);
    this.rival.pan = clamp(pan, -0.92, 0.92); this.rival.style = style;
  }

  /** Pause must be silent even if the context refuses to suspend: the master gain is zeroed as well. */
  resume() {
    this.suspended = false;
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.vol * 0.56, t, 0.02);
    if (!this.offline && this.ctx) void this.ctx.resume();
  }
  suspend() {
    this.suspended = true;
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(0, t);
    this.master.gain.value = 0;
    if (!this.offline && this.ctx) void this.ctx.suspend();
  }
  setVolume(v: number) {
    this.vol = clamp(Number.isFinite(v) ? v : 0, 0, 1);
    if (this.ac && !this.suspended && (this.offline || this.ac.state === 'running')) {
      this.master.gain.setTargetAtTime(this.vol * 0.56, this.ac.currentTime, 0.025);
    }
  }
  dispose() {
    if (!this.offline) void this.ctx?.close().catch(() => {});
    this.ctx = null; this.ac = null;
  }

  // ===================== Per-frame continuous update =====================

  update(speed: number, throttle: number, boost: number, nearestOther: number, otherSpeed: number, world?: WorldAudioState, dt = 0.016) {
    const ac = this.ac;
    if (!ac) return;
    const t = ac.currentTime;
    const spd = Math.max(0, Number.isFinite(speed) ? speed : 0);
    const thr = clamp(Number.isFinite(throttle) ? throttle : 0, 0, 1);
    const bst = clamp(Number.isFinite(boost) ? boost : 0, 0, 1);
    const x = this.ext, p = this.pod, s = this.spec;
    const own = p.dead ? 0 : x.own * this.splitScale;
    const spdN = clamp(spd / 160, 0, 1.35);

    // Cockpit & zero-G master acoustic shaping
    const inZg = p.zeroG && x.own > 0;
    const lpTarget = inZg ? 2400 : p.cockpit && x.own > 0 ? 4400 : this.maxHz;
    this.cockpitLp.frequency.setTargetAtTime(this.hz(lpTarget), t, 0.09);
    this.cockpitBody.gain.setTargetAtTime(p.cockpit && x.own > 0 ? 3.2 : inZg ? 2.0 : 0, t, 0.09);

    // Stereo twin-turbine nacelles (differential steering RPM + per-side damage sputter/sag)
    this.sputterPhase = (this.sputterPhase + dt * 19.3) % 628.3;
    const fBase = s.baseHz + spd * s.speedHz + thr * 24 + bst * 32 - (p.overheat ? 10 : 0);
    const multiScale = 1 + Math.min(0.22, (this.engineCount - 2) * 0.055);
    const spread = p.cockpit || p.hood ? 0.64 : 0.48;
    const heatStrain = p.heat * 260;
    const updateNac = (n: NacelleVoice, side: -1 | 1, hp: number, phaseOff: number) => {
      const dmg = clamp((0.68 - hp) / 0.68, 0, 1);
      // Irregular sputtering dip when an engine drops below 68 % HP
      const sput = dmg > 0 ? Math.max(0, Math.sin(this.sputterPhase + phaseOff) * Math.sin(this.sputterPhase * 0.41 + phaseOff * 2.1)) * dmg : 0;
      const alive = hp > 0.001 ? 1 : 0;
      // Turning left (steer < 0) spools the outer (right) nacelle slightly higher, and vice versa
      const diff = 1 - side * p.steer * 0.055;
      const fn = this.hz(fBase * diff * (1 - dmg * 0.11 - sput * 0.16));
      n.osc1.frequency.setTargetAtTime(fn, t, 0.045);
      n.osc2.frequency.setTargetAtTime(this.hz(fn * s.ratio), t, 0.045);
      n.osc2Gain.gain.setTargetAtTime(0.32 + thr * 0.22 + bst * 0.16, t, 0.06);
      n.driveIn.gain.setTargetAtTime(0.62 + s.drive * 0.55 + thr * 0.35 + bst * 0.45 + dmg * 0.35, t, 0.06);
      const cut = s.cutoff + spd * 11.5 + thr * 640 + bst * 950 + heatStrain - (p.overheat ? 280 : 0) - dmg * 180;
      n.filter.frequency.setTargetAtTime(this.hz(cut), t, 0.05);
      const chugRate = (s.chugHz + spdN * 14 + thr * 5 + bst * 7) * (1 + side * 0.018);
      const depth = clamp(s.chugDepth * (1.05 - spdN * 0.28) + dmg * 0.22, 0.04, 0.68);
      n.chugLfo.frequency.setTargetAtTime(clamp(chugRate, 3, 60), t, 0.06);
      n.chugGain.gain.setTargetAtTime(1 - depth * 0.5, t, 0.06);
      n.chugDepth.gain.setTargetAtTime(depth * 0.5, t, 0.06);
      n.dmgGain.gain.setTargetAtTime(alive * dmg * (0.14 + thr * 0.18 + sput * 0.25), t, 0.05);
      n.out.gain.setTargetAtTime(alive * (0.52 * (1 - sput * 0.42) * (0.88 + 0.12 * diff)), t, 0.04);
      n.pan.pan.setTargetAtTime(clamp(side * spread - p.steer * 0.08, -0.85, 0.85), t, 0.08);
    };
    updateNac(this.nacL, -1, p.hpL, 0.3);
    updateNac(this.nacR, 1, p.hpR, 2.7);
    const camBoost = p.hood ? 1.12 : p.cockpit ? 1.04 : 1;
    const engLvl = (0.14 + thr * 0.13 + bst * 0.07) * multiScale * camBoost * (p.overheat ? 0.72 : 1) * (p.repairing ? 0.68 : 1);
    this.engGain.gain.setTargetAtTime(engLvl * own, t, 0.06);

    // Sub-bass + dual-harmonic turbine whine + jet exhaust roar
    this.sub.frequency.setTargetAtTime(this.hz(Math.max(26, fBase * 0.5)), t, 0.05);
    this.subGain.gain.setTargetAtTime((0.065 + thr * 0.065 + bst * 0.06) * s.sub * own, t, 0.08);

    const wf = s.whineHz + spd * 13.5 + thr * 340 + bst * 680;
    this.whine.frequency.setTargetAtTime(this.hz(wf), t, 0.07);
    this.whine2.frequency.setTargetAtTime(this.hz(wf * 1.502), t, 0.07);
    this.whineFilter.frequency.setTargetAtTime(this.hz(wf * 1.15), t, 0.07);
    this.whineGain.gain.setTargetAtTime(Math.min(0.065, (0.012 + spdN * 0.028) * (0.55 + thr * 0.45 + bst * 0.35) * s.whineGain) * own, t, 0.08);

    this.roarFilter.frequency.setTargetAtTime(this.hz(440 + spd * 5.8 + thr * 360 + bst * 980), t, 0.08);
    this.roarGain.gain.setTargetAtTime((0.032 + thr * 0.085 + spdN * 0.04 + bst * 0.14) * s.roar * own, t, 0.07);

    // Afterburner boost
    const bf = 680 + bst * (580 + spd * 4.5) + p.heat * 260;
    this.boostOsc.frequency.setTargetAtTime(this.hz(bf), t, 0.12);
    this.boostFilter.frequency.setTargetAtTime(this.hz(bf * 1.45), t, 0.1);
    this.boostGain.gain.setTargetAtTime(bst * 0.085 * own, t, 0.08);
    this.boostRoarFilter.frequency.setTargetAtTime(this.hz(360 + bst * 920 + (p.methaneBoost ? 480 : 0)), t, 0.08);
    this.boostRoarGain.gain.setTargetAtTime(bst * (p.methaneBoost ? 0.32 : 0.24) * own, t, 0.07);
    this.boostCrackleGain.gain.setTargetAtTime((bst * (p.methaneBoost ? 0.14 : 0.06) + Math.max(0, p.heat - 0.72) * 0.09) * own, t, 0.06);

    // Energy binder plasma hum & crackle
    const bScale = this.binderCount <= 0 ? 0 : 0.85 + Math.min(0.55, (this.binderCount - 1) * 0.28);
    const minHp = Math.min(p.hpL, p.hpR);
    const unst = p.binderUnstable ? 1 : clamp((0.5 - minHp) / 0.5, 0, 0.85);
    const bWob = unst * Math.sin(this.sputterPhase * 1.37) * 18;
    const bh = s.binderHz + Math.abs(p.steer) * 18 + spdN * 26 + bst * 24 + bWob;
    this.binder1.frequency.setTargetAtTime(this.hz(bh), t, 0.06);
    this.binder2.frequency.setTargetAtTime(this.hz(bh * 1.994), t, 0.06);
    this.binderFilter.frequency.setTargetAtTime(this.hz(bh * 3.1 + Math.abs(p.steer) * 240 + unst * 420), t, 0.06);
    this.binderLfo.frequency.setTargetAtTime(24 + Math.abs(p.steer) * 14 + unst * 22, t, 0.08);
    this.binderGain.gain.setTargetAtTime((0.022 + Math.abs(p.steer) * 0.016 + spdN * 0.012 + unst * 0.02) * bScale * own, t, 0.07);
    this.binderCrackleGain.gain.setTargetAtTime((0.012 + Math.abs(p.steer) * 0.018 + unst * 0.055) * bScale * own, t, 0.06);

    // Airbrake turbulent drag
    const brk = p.airbrake * clamp(spd / 105, 0, 1.2);
    this.brakeFilter.frequency.setTargetAtTime(this.hz(650 + spd * 8.5), t, 0.06);
    this.brakeLfo.frequency.setTargetAtTime(12 + spdN * 14, t, 0.08);
    this.brakeGain.gain.setTargetAtTime(brk * 0.16 * own, t, 0.05);

    // Repair servo & welding arc
    const rep = p.repairing ? own : 0;
    const avgHp = (p.hpL + p.hpR) * 0.5;
    this.repairOsc.frequency.setTargetAtTime(this.hz(310 + avgHp * 240), t, 0.08);
    this.repairGain.gain.setTargetAtTime(rep * 0.055, t, 0.05);
    this.repairArcGain.gain.setTargetAtTime(rep * 0.095, t, 0.04);

    // Surface-aware hover wake & slide (fades away cleanly when airborne or in zero-G)
    const sa = surfaceAudio(p.surfId);
    const onGround = p.grounded && !p.zeroG ? clamp((spd - 6) / 115, 0, 1.15) : 0;
    const wetBoost = (p.wet ?? 0) * (p.surfId === 'road' || p.surfId === 'deck' ? 0.35 : 0.15);
    this.wakeFilter.frequency.setTargetAtTime(this.hz(sa.freq * (0.72 + spdN * 0.55) + wetBoost * 900), t, 0.08);
    this.wakeFilter.Q.setTargetAtTime(sa.q, t, 0.1);
    this.wakeGain.gain.setTargetAtTime(onGround * (sa.gain + wetBoost) * 0.12 * own, t, 0.07);
    this.wakeGritFilter.frequency.setTargetAtTime(this.hz(sa.freq * 1.45 + spd * 6), t, 0.08);
    this.wakeGritGain.gain.setTargetAtTime(onGround * clamp(sa.grit + wetBoost, 0, 1) * (0.075 + x.slide * 0.06) * own, t, 0.06);
    if (sa.ringHz > 0) {
      this.wakeRing.frequency.setTargetAtTime(this.hz(sa.ringHz * (0.9 + spdN * 0.25)), t, 0.08);
      this.wakeRingGain.gain.setTargetAtTime(onGround * (0.008 + x.slide * 0.018) * own, t, 0.08);
    } else {
      this.wakeRingGain.gain.setTargetAtTime(0, t, 0.06);
    }
    const sl = x.slide * (p.grounded && !p.zeroG ? clamp(spd / 70, 0, 1.2) : 0);
    this.slideFilter.frequency.setTargetAtTime(this.hz(sa.slideFreq + spd * 6 + (p.slideCharge ?? 0) * 650), t, 0.07);
    this.slideFilter.Q.setTargetAtTime(sa.slideQ, t, 0.08);
    this.slideGain.gain.setTargetAtTime(sl * 0.095 * own, t, 0.045);

    // Slipstream wind (stays alive in intro flyover, softens in zero-G)
    const airK = inZg ? 0.32 : 1;
    const wLvl = Math.min(0.32, Math.pow(spd / 210, 1.35) * 0.34) * airK * (x.own > 0 ? this.splitScale : 0.85);
    this.windGain.gain.setTargetAtTime(wLvl, t, 0.09);
    this.windFilter.frequency.setTargetAtTime(this.hz(260 + spd * 7.2 + bst * 320), t, 0.09);
    this.windEdgeGain.gain.setTargetAtTime(Math.max(0, spdN - 0.5) * 0.032 * airK * (x.own > 0 ? this.splitScale : 0.6), t, 0.1);
    this.windEdgeFilter.frequency.setTargetAtTime(this.hz(1400 + spd * 11), t, 0.1);

    // Zero-G magnetic tube hum
    this.zgGain.gain.setTargetAtTime(p.zeroG && x.own > 0 ? 0.055 * this.splitScale : 0, t, 0.18);
    this.zgOsc1.frequency.setTargetAtTime(this.hz(88 + spdN * 18), t, 0.15);
    this.zgOsc2.frequency.setTargetAtTime(this.hz(132.4 + spdN * 27), t, 0.15);

    // Stereo Doppler rivals + pack rumble (view 2 passes nearestOther=1e9, pack=0)
    const rv = this.rival, rs = engineVoice(rv.style);
    const near = nearestOther < 175 ? Math.pow(1 - nearestOther / 175, 1.35) : 0;
    const dop = dopplerFactor(rv.closing);
    const of0 = (rs.baseHz + otherSpeed * rs.speedHz * 0.92) * dop;
    this.others.frequency.setTargetAtTime(this.hz(of0), t, 0.06);
    this.others2.frequency.setTargetAtTime(this.hz(of0 * rs.ratio), t, 0.06);
    this.othersFilter.frequency.setTargetAtTime(this.hz((320 + near * 1650) * dop), t, 0.08);
    this.othersChug.frequency.setTargetAtTime(clamp((rs.chugHz + clamp(otherSpeed / 160, 0, 1.2) * 11) * dop, 3, 55), t, 0.08);
    this.othersChugDepth.gain.setTargetAtTime(rs.chugDepth * 0.35, t, 0.08);
    this.othersGain.gain.setTargetAtTime(Math.min(0.32, near * 0.30), t, 0.07);
    this.othersPan.pan.setTargetAtTime(rv.pan, t, 0.06);
    this.rivalRoarGain.gain.setTargetAtTime(near * near * 0.16 * rs.roar, t, 0.07);
    this.rivalRoarFilter.frequency.setTargetAtTime(this.hz((520 + otherSpeed * 6.2) * dop), t, 0.08);
    const pk = Math.min(5, rv.pack) / 5;
    this.packGain.gain.setTargetAtTime(pk * 0.12, t, 0.16);
    this.packFilter.frequency.setTargetAtTime(this.hz(160 + pk * 180), t, 0.18);

    // Weather (view 1 only; view 2 passes 0)
    const rainOpen = 1 - x.enclosure * 0.55;
    const isMeth = !!world?.methane;
    this.rainBodyGain.gain.setTargetAtTime(x.rain * (0.09 + 0.09 * x.rain) * rainOpen, t, 0.25);
    this.rainGain.gain.setTargetAtTime(x.rain * (0.06 + 0.07 * x.rain) * rainOpen, t, 0.25);
    this.rainFilter.frequency.setTargetAtTime(this.hz(isMeth ? 6400 : 8800), t, 0.3);
    this.rainSizzleGain.gain.setTargetAtTime(isMeth ? x.rain * 0.075 * rainOpen : 0, t, 0.25);
    this.howlGain.gain.setTargetAtTime(x.wind * 0.13 * (1 - x.enclosure * 0.35), t, 0.22);
    const gustWave = Math.sin(t * 0.67) * 75 + Math.sin(t * 1.31) * 30;
    this.howlFilter.frequency.setTargetAtTime(this.hz(250 + x.wind * 310 + gustWave), t, 0.25);
    this.howlFilter2.frequency.setTargetAtTime(this.hz(480 + x.wind * 460 - gustWave * 0.8), t, 0.25);

    // Spatial echo & reverb send
    const det = world?.detention ?? 0;
    const enc = clamp(Math.max(x.enclosure, det * 0.9), 0, 1);
    this.echoSend.gain.setTargetAtTime(enc * 0.44, t, 0.14);
    this.echoFbL.gain.setTargetAtTime(0.22 + enc * 0.20, t, 0.18);
    this.echoFbR.gain.setTargetAtTime(0.20 + enc * 0.19, t, 0.18);
    this.reverbOut.gain.setTargetAtTime(0.14 + enc * 0.30, t, 0.18);

    // Boost warning alarm
    this.alarm?.set(x.alarm, t);

    // World ambience & hazards
    if (world) {
      const ba = biomeAudio(world.themeId);
      if (ba.droneGain > 0 || ba.bedGain > 0) {
        const oovoBoost = world.themeId === 'oovo' ? 1 + det * 0.85 + x.enclosure * 0.35 : 1;
        this.biomeOsc1.frequency.setTargetAtTime(this.hz(ba.droneHz + Math.sin(t * 0.23) * 0.8), t, 0.25);
        this.biomeOsc2.frequency.setTargetAtTime(this.hz(ba.droneHz * ba.droneRatio), t, 0.25);
        this.biomeDroneGain.gain.setTargetAtTime(ba.droneGain * oovoBoost, t, 0.35);
        const surfWave = world.themeId === 'aquilaris' ? 0.65 + 0.35 * Math.sin(t * 0.55) : 1;
        this.biomeBedFilter.frequency.setTargetAtTime(this.hz(ba.bedFreq * (0.9 + 0.15 * Math.sin(t * 0.4))), t, 0.3);
        this.biomeBedFilter.Q.setTargetAtTime(ba.bedQ, t, 0.3);
        this.biomeBedGain.gain.setTargetAtTime(ba.bedGain * surfWave * (1 - x.enclosure * 0.4), t, 0.35);
        this.reverbLp.frequency.setTargetAtTime(this.hz(ba.reverbLp), t, 0.4);
      } else {
        this.biomeDroneGain.gain.setTargetAtTime(0, t, 0.2);
        this.biomeBedGain.gain.setTargetAtTime(0, t, 0.2);
      }

      // Geyser / lava-vent / canyon waterfall roar + sub rumble
      this.ventGain.gain.setTargetAtTime(world.geyser * 0.20, t, 0.08);
      this.ventSubGain.gain.setTargetAtTime(world.geyser * (world.themeId === 'lava' ? 0.24 : 0.14), t, 0.1);
      this.ventFilter.frequency.setTargetAtTime(this.hz(world.themeId === 'lava' ? 240 + world.geyser * 240 : 480 + world.geyser * 440), t, 0.1);

      // Rotor / swinging-bridge rhythmic blade whoosh + sub thump
      this.rotPhase = (this.rotPhase + dt * Math.max(0.4, world.rotorHz) * Math.PI * 2) % (Math.PI * 2);
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(this.rotPhase), 2.4);
      this.rotGain.gain.setTargetAtTime(world.rotor * (0.04 + 0.22 * pulse), t, 0.025);
      this.rotFilter.frequency.setTargetAtTime(this.hz(150 + pulse * 340), t, 0.035);
      this.rotThumpGain.gain.setTargetAtTime(world.rotor * pulse * 0.09, t, 0.025);
      this.rotThumpOsc.frequency.setTargetAtTime(this.hz(44 + pulse * 24), t, 0.03);

      // Sandcrawler deep pulsing tread rumble + metallic clank
      const tread = 0.75 + 0.25 * Math.sin(t * 5.2);
      this.crawlGain.gain.setTargetAtTime(world.crawler * 0.14 * tread, t, 0.12);
      this.crawlOsc.frequency.setTargetAtTime(this.hz(30 + Math.sin(t * 2.3) * 2.5), t, 0.15);
      this.crawlClankGain.gain.setTargetAtTime(world.crawler * 0.055 * tread, t, 0.12);

      // Occasional organic wildlife calls & distant Oovo IV prison klaxon
      if (this.offline || ac.state === 'running') {
        if (world.bird > 0.18 && t > this.nextBirdT) {
          this.birdCall(world.themeId, Math.min(0.11, world.bird * 0.13));
          this.nextBirdT = t + 3.4 + Math.random() * 5.5;
        }
        if (world.herd > 0.22 && t > this.nextHerdT) {
          this.herdBellow(Math.min(0.13, world.herd * 0.15));
          this.nextHerdT = t + 6.5 + Math.random() * 8.0;
        }
        if (ba.alarm && t > this.nextKlaxonT) {
          this.prisonKlaxon(det > 0.2 ? 0.11 : 0.055);
          this.nextKlaxonT = t + (det > 0.2 ? 7.5 + Math.random() * 4 : 15 + Math.random() * 9);
        }
      }
    }
  }

  // ===================== Layered One-Shot SFX =====================

  private burst(
    ac: BaseAudioContext, buf: AudioBuffer, t: number, dur: number,
    type: BiquadFilterType, f0: number, f1: number, q: number,
    peak: number, atk = 0.004,
  ): GainNode {
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = dur > 1.8;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(this.hz(f0), t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(this.hz(f1), t + Math.max(0.02, dur));
    const g = ac.createGain();
    const pk = Math.max(0.0004, peak), tAtk = t + Math.max(0.002, atk), tEnd = t + Math.max(atk + 0.015, dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pk, tAtk);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pk * 0.018), tEnd);
    g.gain.linearRampToValueAtTime(0.0001, tEnd + 0.025);
    src.connect(f); f.connect(g);
    const off = Math.random() * Math.max(0.05, buf.duration - (src.loop ? 0.1 : Math.min(buf.duration - 0.05, dur + 0.06)));
    src.start(t, off); src.stop(tEnd + 0.04);
    return g;
  }

  private tone(
    ac: BaseAudioContext, type: OscillatorType, t: number, dur: number,
    f0: number, f1: number, peak: number, atk = 0.004,
  ): GainNode {
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(this.hz(f0), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(this.hz(f1), t + Math.max(0.015, dur));
    const g = ac.createGain();
    const pk = Math.max(0.0004, peak), tAtk = t + Math.max(0.002, atk), tEnd = t + Math.max(atk + 0.015, dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pk, tAtk);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pk * 0.018), tEnd);
    g.gain.linearRampToValueAtTime(0.0001, tEnd + 0.022);
    o.connect(g); o.start(t); o.stop(tEnd + 0.035);
    return g;
  }

  /** Afterburner ignition punch ("THOOM-WHOOSH" + rising turbine spool). */
  boostIgnite() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'sine', t, 0.28, 128, 36, 0.34, 0.006), 0, 0.15, 0.15);
    this.route(ac, this.burst(ac, this.bank.pink, t, 0.42, 'bandpass', 280, 1950, 0.85, 0.34, 0.02), 0, 0.25, 0.3);
    this.route(ac, this.burst(ac, this.bank.brown, t, 0.38, 'lowpass', 900, 220, 0.7, 0.38, 0.012), 0, 0.2, 0.1);
    const sp = this.tone(ac, 'triangle', t + 0.02, 0.36, 420, 1380, 0.09, 0.02);
    this.route(ac, sp, 0, 0.18, 0.2);
  }

  /** Turbo wastegate / blow-off valve hiss when releasing boost. */
  boostRelease(heat = 0.4) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, k = clamp(0.45 + heat * 0.65, 0.4, 1);
    this.route(ac, this.burst(ac, this.bank.white, t, 0.28, 'bandpass', 3600, 1250, 1.2, 0.28 * k, 0.008), 0, 0.2, 0.15);
    this.route(ac, this.tone(ac, 'sine', t, 0.20, 1180, 480, 0.08 * k, 0.005), 0, 0.12, 0);
  }

  /** Thermal cut-out when engines overheat: spool-down whine + pressurized steam vent + warning double-chirp. */
  overheatCut() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.burst(ac, this.bank.white, t, 0.85, 'bandpass', 2900, 950, 0.9, 0.28, 0.015), 0, 0.25, 0.2);
    this.route(ac, this.burst(ac, this.bank.crackle, t, 0.65, 'highpass', 1800, 900, 0.8, 0.22, 0.01), 0, 0.15, 0);
    this.route(ac, this.tone(ac, 'sawtooth', t, 0.58, 920, 175, 0.11, 0.01), 0, 0.2, 0.2);
    for (let i = 0; i < 2; i++) {
      const g = this.tone(ac, 'triangle', t + i * 0.13, 0.11, 520 - i * 110, 390 - i * 90, 0.14, 0.005);
      this.route(ac, g, 0, 0, 0, true);
    }
  }

  /** Crisp subtle confirmation chime when overheated engines are cool enough to boost again. */
  overheatReady() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'sine', t, 0.11, 660, 660, 0.09, 0.004), 0, 0.08, 0, true);
    this.route(ac, this.tone(ac, 'triangle', t + 0.075, 0.16, 990, 990, 0.09, 0.004), 0, 0.1, 0, true);
  }

  /** Severe-damage afterburner blowout: backfire pop, sputtering spool-down, hiss & 3-pulse fault alert. */
  boostFail() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'sine', t, 0.24, 155, 34, 0.42, 0.003), 0, 0.22, 0.2);
    this.route(ac, this.burst(ac, this.bank.pink, t, 0.26, 'lowpass', 2200, 260, 0.9, 0.46, 0.004), 0, 0.24, 0.25);
    this.route(ac, this.burst(ac, this.bank.crackle, t + 0.03, 0.58, 'bandpass', 2100, 680, 0.9, 0.34, 0.008), 0, 0.2, 0.15);
    this.route(ac, this.tone(ac, 'sawtooth', t + 0.02, 0.62, 680, 115, 0.14, 0.008), 0, 0.22, 0.2);
    for (let i = 0; i < 3; i++) {
      this.route(ac, this.tone(ac, 'triangle', t + 0.04 + i * 0.12, 0.095, 420 - i * 65, 290 - i * 45, 0.16, 0.004), 0, 0, 0, true);
    }
  }

  /** Short muted sputter/fault chirp when pressing boost while the afterburner is knocked out. */
  boostDenied() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.burst(ac, this.bank.crackle, t, 0.14, 'bandpass', 1500, 520, 1.1, 0.22, 0.003), 0, 0.1, 0);
    this.route(ac, this.tone(ac, 'triangle', t, 0.08, 260, 185, 0.11, 0.003), 0, 0, 0, true);
    this.route(ac, this.tone(ac, 'triangle', t + 0.085, 0.09, 210, 155, 0.10, 0.003), 0, 0, 0, true);
  }

  /** Hydraulic actuator clack-whir when airbrake flaps snap open. */
  airbrakeSnap() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    if (t - this.lastBrakeSnapT < 0.18) return;
    this.lastBrakeSnapT = t;
    this.route(ac, this.burst(ac, this.bank.white, t, 0.12, 'bandpass', 1900, 680, 1.5, 0.26, 0.003), 0, 0.1, 0);
    this.route(ac, this.tone(ac, 'triangle', t, 0.14, 320, 155, 0.18, 0.003), 0, 0.08, 0);
  }

  /** Air-rush stereo sweep for the 90° knife-edge roll. */
  whoosh(dir = 0) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    if (t - this.lastWhooshT < 0.14) return;
    this.lastWhooshT = t;
    const p0 = clamp(-dir * 0.55, -0.7, 0.7);
    const pan = this.panner(ac, p0);
    if (dir !== 0) {
      pan.pan.setValueAtTime(p0, t);
      pan.pan.linearRampToValueAtTime(clamp(dir * 0.55, -0.7, 0.7), t + 0.34);
    }
    const body = this.burst(ac, this.bank.pink, t, 0.40, 'bandpass', 360, 2100, 0.9, 0.42, 0.055);
    const edge = this.burst(ac, this.bank.white, t + 0.03, 0.30, 'bandpass', 1400, 3400, 1.5, 0.16, 0.04);
    const dip = this.tone(ac, 'sine', t, 0.28, 185, 88, 0.16, 0.02);
    body.connect(pan); edge.connect(pan); dip.connect(pan);
    pan.connect(this.worldBus);
    const rg = this.gain(ac, 0.22); pan.connect(rg); rg.connect(this.reverbSend);
  }

  /** Ramp-launch repulsor unload whoosh. */
  jump(strength = 1) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, k = clamp(strength, 0.35, 1.2);
    this.route(ac, this.burst(ac, this.bank.pink, t, 0.36, 'bandpass', 420, 1850, 0.8, 0.34 * k, 0.02), 0, 0.22, 0.15);
    this.route(ac, this.tone(ac, 'sine', t, 0.28, 110, 260, 0.22 * k, 0.01), 0, 0.14, 0);
  }

  /** Repulsor-cushion landing thump + surface-colored splash/dust/ice/metal slap. */
  land(strength: number, surfId = 'road') {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    if (t - this.lastLandT < 0.12) return;
    this.lastLandT = t;
    const k = clamp(strength / 28, 0.2, 1.1);
    const sa = surfaceAudio(surfId);
    // Heavy pneumatic repulsor compression
    this.route(ac, this.tone(ac, 'sine', t, 0.26, 118, 34, 0.36 * k, 0.005), 0, 0.15, 0.1);
    this.route(ac, this.burst(ac, this.bank.brown, t, 0.32, 'lowpass', 420, 95, 0.8, 0.34 * k, 0.008), 0, 0.2, 0.15);
    // Surface slap (water splash, sand puff, ice ring, deck clang)
    this.route(ac, this.burst(ac, this.bank.pink, t, 0.28, 'bandpass', sa.freq * 1.1, sa.freq * 0.55, Math.min(2.5, sa.q), 0.22 * k * (0.6 + sa.gain * 0.5), 0.01), 0, 0.2, 0.1);
    if (sa.grit > 0.45) this.route(ac, this.burst(ac, this.bank.crackle, t, 0.26, 'bandpass', sa.freq * 1.6, 600, 1.0, 0.18 * k * sa.grit, 0.005), 0, 0.12, 0);
    if (sa.ringHz > 0) this.route(ac, this.tone(ac, 'triangle', t, 0.24, sa.ringHz, sa.ringHz * 0.86, 0.07 * k, 0.004), 0, 0.25, 0.15);
  }

  /** Layered material-aware collision impact (rock/wall, pod-on-pod metal, breakable obstacle, metal bulkhead). */
  hit(strength: number, kind: HitKind = 'rock', pan = 0) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    if (t - this.lastHitT < 0.042) return;
    this.lastHitT = t;
    const k = clamp(0.16 + strength * 0.022, 0.12, 1);
    const jit = 0.9 + Math.random() * 0.2;

    // 1. Sub-bass kinetic punch
    this.route(ac, this.tone(ac, 'sine', t, 0.24 + k * 0.12, (kind === 'pod' ? 150 : 118) * jit, 34, 0.62 * k, 0.003), pan, 0.2, 0.22);
    // 2. Crunch body
    const f0 = kind === 'pod' || kind === 'metal' ? 2100 : kind === 'break' ? 2600 : 1150;
    this.route(ac, this.burst(ac, this.bank.pink, t, 0.28 + k * 0.20, 'lowpass', (f0 + k * 1500) * jit, 240, 0.9, 0.78 * k, 0.003), pan, 0.28, 0.35);

    if (kind === 'pod' || kind === 'metal') {
      // Inharmonic metallic hull clang + spark scrape
      for (const [m, amp, d] of [[248, 0.28, 0.30], [587, 0.19, 0.24], [1135, 0.12, 0.16]] as const) {
        this.route(ac, this.tone(ac, 'triangle', t, d, m * jit, m * jit * 0.82, amp * k, 0.002), pan, 0.25, 0.3);
      }
      this.route(ac, this.burst(ac, this.bank.white, t, 0.24, 'bandpass', 3400 * jit, 1500, 1.4, 0.38 * k, 0.003), pan, 0.16, 0.2);
    } else if (kind === 'break') {
      // Crisp shatter snap + tumbling debris crackle
      this.route(ac, this.burst(ac, this.bank.white, t, 0.16, 'highpass', 1800, 680, 0.7, 0.44 * k, 0.002), pan, 0.22, 0.25);
      this.route(ac, this.burst(ac, this.bank.crackle, t + 0.03, 0.54, 'bandpass', 1600, 480, 0.8, 0.52 * k, 0.01), pan, 0.3, 0.3);
      this.route(ac, this.tone(ac, 'triangle', t, 0.20, 320 * jit, 140, 0.24 * k, 0.002), pan, 0.18, 0.2);
    } else {
      // Rock/wall scrape + gravel debris tail + hull knock
      this.route(ac, this.burst(ac, this.bank.brown, t, 0.26, 'lowpass', 720, 120, 0.8, 0.52 * k, 0.004), pan, 0.22, 0.25);
      this.route(ac, this.burst(ac, this.bank.crackle, t + 0.01, 0.36, 'bandpass', 1200 * jit, 420, 0.9, 0.42 * k, 0.005), pan, 0.25, 0.3);
      this.route(ac, this.tone(ac, 'triangle', t, 0.18, 195 * jit, 108, 0.22 * k, 0.003), pan, 0.16, 0.2);
    }
  }

  /** A Bruchteil shears off: sharp metallic tear, ringing scrap partials, spark burst & warning blip (when `warn`). */
  partBreak(pan = 0, vol = 1, warn = true) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.15, 1);
    this.route(ac, this.tone(ac, 'sine', t, 0.28, 160, 38, 0.58 * v, 0.003), pan, 0.22, 0.25);
    this.route(ac, this.burst(ac, this.bank.white, t, 0.32, 'bandpass', 3000, 860, 1.0, 0.52 * v, 0.002), pan, 0.25, 0.3);
    this.route(ac, this.burst(ac, this.bank.crackle, t + 0.02, 0.54, 'highpass', 1400, 600, 0.8, 0.48 * v, 0.005), pan, 0.22, 0.2);
    for (const [f, d, a] of [[310, 0.44, 0.24], [742, 0.36, 0.18], [1290, 0.26, 0.12], [1870, 0.18, 0.08]] as const) {
      const j = 0.92 + Math.random() * 0.16;
      this.route(ac, this.tone(ac, 'sawtooth', t, d, f * j, f * j * 0.68, a * v, 0.002), pan, 0.3, 0.35);
    }
    if (warn) {
      this.route(ac, this.tone(ac, 'triangle', t + 0.06, 0.16, 340, 220, 0.22 * v, 0.004), 0, 0, 0, true);
      this.route(ac, this.tone(ac, 'triangle', t + 0.21, 0.20, 240, 165, 0.20 * v, 0.004), 0, 0, 0, true);
    }
  }

  /** Multi-stage podracer explosion: supersonic crack, sub-boom, rolling fireball, secondary pop, debris & sparks. */
  boom(vol = 1, pan = 0) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.15, 1.1);
    // 1. Supersonic blast crack
    this.route(ac, this.burst(ac, this.bank.white, t, 0.24, 'highpass', 1400, 380, 0.6, 0.48 * v, 0.002), pan, 0.35, 0.4);
    // 2. Chest-punching sub shockwave
    this.route(ac, this.tone(ac, 'sine', t, 0.95, 118, 24, 0.62 * v, 0.005), pan, 0.3, 0.2);
    // 3. Rolling fireball roar
    this.route(ac, this.burst(ac, this.bank.brown, t, 1.85, 'lowpass', 1500, 95, 0.7, 0.72 * v, 0.015), pan, 0.48, 0.5);
    this.route(ac, this.burst(ac, this.bank.pink, t + 0.03, 1.35, 'bandpass', 620, 150, 0.75, 0.42 * v, 0.03), pan, 0.42, 0.45);
    // 4. Secondary fuel-cell detonation
    this.route(ac, this.tone(ac, 'sine', t + 0.22, 0.55, 86, 26, 0.38 * v, 0.008), clamp(pan + 0.18, -0.9, 0.9), 0.35, 0.3);
    this.route(ac, this.burst(ac, this.bank.pink, t + 0.22, 0.72, 'lowpass', 1900, 210, 0.8, 0.38 * v, 0.01), clamp(pan + 0.18, -0.9, 0.9), 0.38, 0.4);
    // 5. Scattering metallic debris pings & sizzling ember crackle
    this.route(ac, this.burst(ac, this.bank.crackle, t + 0.08, 1.45, 'bandpass', 2100, 620, 0.7, 0.32 * v, 0.04), pan, 0.3, 0.3);
    for (let i = 0; i < 4; i++) {
      const dt = 0.14 + i * 0.16 + Math.random() * 0.08;
      const fp = 520 + Math.random() * 1150;
      const dp = clamp(pan + (Math.random() * 2 - 1) * 0.65, -0.9, 0.9);
      this.route(ac, this.tone(ac, 'triangle', t + dt, 0.18, fp, fp * 0.74, 0.08 * v, 0.002), dp, 0.32, 0.25);
    }
  }

  /** Plunging into a chasm: descending turbine drop + rushing abyss wind. */
  fall() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'sawtooth', t, 0.78, 420, 72, 0.22, 0.02), 0, 0.4, 0.35);
    this.route(ac, this.burst(ac, this.bank.pink, t, 0.88, 'bandpass', 1100, 240, 0.85, 0.44, 0.06), 0, 0.45, 0.3);
  }

  /** Electric plasma-barrier deflection (FM-modulated arc + crackle burst). */
  fieldZap(strength: number, pan = 0) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    if (t - this.lastZapT < 0.055) return;
    this.lastZapT = t;
    const vol = clamp(0.18 + strength * 0.012, 0.16, 0.46);
    const f0 = 680 + Math.random() * 260;
    const car = ac.createOscillator(); car.type = 'sawtooth';
    car.frequency.setValueAtTime(this.hz(f0), t);
    car.frequency.exponentialRampToValueAtTime(145, t + 0.26);
    const mod = ac.createOscillator(); mod.type = 'square'; mod.frequency.value = 68 + Math.random() * 45;
    const modG = this.gain(ac, 220); mod.connect(modG); modG.connect(car.frequency);
    const bp = this.filt(ac, 'bandpass', 1100, 0.95);
    bp.frequency.setValueAtTime(this.hz(f0 * 1.4), t);
    bp.frequency.exponentialRampToValueAtTime(320, t + 0.26);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.003, t + 0.27);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.295);
    car.connect(bp); bp.connect(g);
    this.route(ac, g, pan, 0.24, 0.25);
    car.start(t); mod.start(t); car.stop(t + 0.31); mod.stop(t + 0.31);
    this.route(ac, this.burst(ac, this.bank.crackle, t, 0.24, 'highpass', 2000, 900, 0.8, vol * 1.25, 0.002), pan, 0.18, 0.15);
  }

  /** Heavy metallic portcullis gate slam: seismic thud, inharmonic iron-plate resonance, chain rattle. */
  gateSlam(vol: number, pan = 0) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.08, 1);
    this.route(ac, this.tone(ac, 'sine', t, 0.52, 96, 28, 0.46 * v, 0.005), pan, 0.42, 0.45);
    this.route(ac, this.burst(ac, this.bank.brown, t, 0.62, 'lowpass', 680, 110, 0.8, 0.44 * v, 0.008), pan, 0.45, 0.45);
    for (const [freq, amp, dur] of [[132, 0.18, 0.55], [298, 0.13, 0.46], [514, 0.09, 0.34], [842, 0.06, 0.24]] as const) {
      this.route(ac, this.tone(ac, 'triangle', t, dur, freq, freq * 0.72, amp * v, 0.003), pan, 0.42, 0.4);
    }
    this.route(ac, this.burst(ac, this.bank.crackle, t + 0.04, 0.48, 'bandpass', 1850, 720, 1.4, 0.22 * v, 0.01), pan, 0.35, 0.35);
  }

  /** Set-piece rockfall (`STEINSCHLAG!`) or glacial collapse (`EISBRUCH!`). */
  rockfall(vol: number, icy = false, pan = 0) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.1, 1);
    this.route(ac, this.burst(ac, this.bank.brown, t, 1.6, 'lowpass', icy ? 980 : 680, 90, 0.7, 0.72 * v, 0.08), pan, 0.5, 0.45);
    this.route(ac, this.burst(ac, this.bank.crackle, t + 0.05, 1.35, 'bandpass', icy ? 2800 : 1100, icy ? 1200 : 380, 0.9, 0.48 * v, 0.05), pan, 0.42, 0.4);
    if (icy) {
      for (let i = 0; i < 4; i++) {
        const f = 1400 + Math.random() * 1800;
        this.route(ac, this.tone(ac, 'sine', t + i * 0.11, 0.26, f, f * 0.78, 0.08 * v, 0.003), clamp(pan + (i - 1.5) * 0.2, -0.8, 0.8), 0.45, 0.35);
      }
    }
  }

  /** Stereo rolling thunder: jagged near crack, sub-bass shockwave, and 3–4 rolling swells. */
  thunder(vol: number) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.2, 1);
    const pan = (Math.random() * 2 - 1) * 0.55;
    const pNode = this.panner(ac, pan);
    pNode.connect(this.thunderBus);

    const pts: [number, number][] = [];
    let tt = 0.48;
    const n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const a = (0.58 - i * 0.11) * v * (0.72 + Math.random() * 0.55);
      tt += 0.34 + Math.random() * 0.42; pts.push([tt, Math.max(0.03, a)]);
      tt += 0.24 + Math.random() * 0.28; pts.push([tt, Math.max(0.015, a * 0.35)]);
    }
    const dur = tt + 1.25;
    pNode.pan.setValueAtTime(pan, t);
    pNode.pan.linearRampToValueAtTime(clamp(-pan * 0.6, -0.7, 0.7), t + dur);

    if (v > 0.42) {
      const crack = this.burst(ac, this.bank.white, t, 0.36, 'highpass', 2100, 720, 0.6, 0.68 * v, 0.006);
      const snap = this.burst(ac, this.bank.crackle, t, 0.42, 'bandpass', 1800, 520, 0.8, 0.48 * v, 0.004);
      crack.connect(pNode); snap.connect(pNode);
    }
    const src = ac.createBufferSource(); src.buffer = this.bank.brown; src.loop = true;
    const f = this.filt(ac, 'lowpass', 1400, 0.65);
    f.frequency.setValueAtTime(this.hz(1400), t);
    f.frequency.exponentialRampToValueAtTime(75, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.95 * v, t + 0.045);
    g.gain.exponentialRampToValueAtTime(0.38 * v, t + 0.48);
    for (const [pt, a] of pts) g.gain.linearRampToValueAtTime(a, t + pt);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(pNode);
    src.start(t, Math.random() * 1.4); src.stop(t + dur + 0.08);

    const sub = this.tone(ac, 'sine', t, dur * 0.9, 62, 26, 0.52 * v, 0.04);
    sub.connect(pNode);
  }

  /** A rival pod shooting past: stereo Doppler-dropping engine scream + roaring jet sweep + pressure thump. */
  flyby(strength: number, pan = 0, style = 'turbine') {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, a = clamp(strength, 0.1, 1);
    const rs = engineVoice(style);
    const p0 = clamp(pan * 0.85, -0.9, 0.9);
    const pNode = this.panner(ac, p0);
    // Slight arc across the listener's flank
    pNode.pan.setValueAtTime(p0, t);
    pNode.pan.linearRampToValueAtTime(clamp(pan * 0.45 + (pan >= 0 ? 0.25 : -0.25), -0.92, 0.92), t + 0.68);
    pNode.connect(this.worldBus);
    const rg = this.gain(ac, 0.26); pNode.connect(rg); rg.connect(this.reverbSend);
    pNode.connect(this.echoSend);

    // Jet rush sweep
    const src = ac.createBufferSource(); src.buffer = this.bank.pink;
    const f = this.filt(ac, 'bandpass', 420, 1.0);
    f.frequency.setValueAtTime(420, t);
    f.frequency.exponentialRampToValueAtTime(2200, t + 0.21);
    f.frequency.exponentialRampToValueAtTime(360, t + 0.68);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42 * a, t + 0.19);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.72);
    src.connect(f); f.connect(g); g.connect(pNode);
    src.start(t, Math.random() * 1.2); src.stop(t + 0.76);

    // Doppler-dropping turbine scream
    const fMid = (rs.baseHz + 120 * rs.speedHz) * 1.5;
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(this.hz(fMid * 1.28), t);
    o.frequency.exponentialRampToValueAtTime(this.hz(fMid * 1.12), t + 0.18);
    o.frequency.exponentialRampToValueAtTime(this.hz(fMid * 0.70), t + 0.62);
    const olp = this.filt(ac, 'lowpass', 1800, 1.8);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.18 * a, t + 0.19);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.66);
    o.connect(olp); olp.connect(og); og.connect(pNode);
    o.start(t); o.stop(t + 0.7);

    // Tight air-pressure thump right at closest approach
    const th = this.tone(ac, 'sine', t + 0.14, 0.22, 95, 38, 0.22 * a, 0.03);
    th.connect(pNode);
  }

  /** Boonta-style resonant start-gate countdown horn (`step` 3, 2, 1 → tick; 0 → GO!). */
  countdown(step: number) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    const horn = (freq: number, dur: number, vol: number, cut: number) => {
      const o1 = ac.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = this.hz(freq);
      const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = this.hz(freq * 2.002);
      const g2 = this.gain(ac, 0.35);
      const lp = this.filt(ac, 'lowpass', cut, 1.6);
      lp.frequency.setValueAtTime(this.hz(cut * 1.4), t);
      lp.frequency.exponentialRampToValueAtTime(this.hz(cut * 0.65), t + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.linearRampToValueAtTime(vol * 0.85, t + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
      this.route(ac, g, 0, 0.32, 0.18, true);
      o1.start(t); o2.start(t); o1.stop(t + dur + 0.03); o2.stop(t + dur + 0.03);
    };
    if (step > 0) {
      const f = step === 3 ? 330 : step === 2 ? 370 : 415.3;
      horn(f, 0.28, 0.20, 1450);
      this.route(ac, this.tone(ac, 'sine', t, 0.14, 130, 58, 0.16, 0.004), 0, 0.1, 0, true);
    } else {
      // GO! Bright triumphant open-fifth arena horn + punch
      horn(587.3, 0.68, 0.22, 2600);
      horn(880.0, 0.68, 0.15, 3200);
      this.route(ac, this.tone(ac, 'sine', t, 0.32, 165, 52, 0.26, 0.005), 0, 0.2, 0, true);
    }
  }

  /** Lap-completion chime (urgent 4-note rising arpeggio on the final lap). */
  lap(finalLap: boolean) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    const notes = finalLap ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 783.99];
    const step = finalLap ? 0.085 : 0.11;
    notes.forEach((f, i) => {
      const t0 = t + i * step, dur = i === notes.length - 1 ? 0.36 : 0.16;
      this.route(ac, this.tone(ac, 'triangle', t0, dur, f, f, 0.15, 0.006), 0, 0.24, 0.1, true);
      this.route(ac, this.tone(ac, 'sine', t0, dur, f * 2, f * 2, 0.05, 0.006), 0, 0.2, 0, true);
    });
  }

  /** Finish-line fanfare scaled by finishing place (1 = victory, 2–3 = podium, 4+ = checkered cadence). */
  finish(place: number) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    const seq = place === 1 ? [392, 523.25, 659.25, 783.99, 1046.5]
      : place <= 3 ? [392, 493.88, 587.33, 783.99]
      : [440, 523.25, 392];
    seq.forEach((f, i) => {
      const t0 = t + i * 0.105, last = i === seq.length - 1, dur = last ? 0.95 : 0.28;
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.hz(f);
      const lp = this.filt(ac, 'lowpass', place === 1 ? 2400 : 1750, 1.1);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(last ? 0.16 : 0.12, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(lp); lp.connect(g);
      this.route(ac, g, (i - (seq.length - 1) / 2) * 0.14, 0.35, 0.15, true);
      o.start(t0); o.stop(t0 + dur + 0.03);
    });
  }

  /** Manual track-reset repulsor sweep. */
  reset() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'triangle', t, 0.16, 480, 210, 0.13, 0.005), 0, 0.15, 0, true);
    this.route(ac, this.tone(ac, 'sine', t + 0.11, 0.22, 240, 520, 0.11, 0.01), 0, 0.18, 0, true);
  }

  /** Post-crash respawn: twin-turbine re-ignition spool-up + energy binder snap. */
  respawn() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'sawtooth', t, 0.44, 95, 340, 0.18, 0.02), -0.35, 0.22, 0.15);
    this.route(ac, this.tone(ac, 'sawtooth', t + 0.06, 0.44, 100, 355, 0.18, 0.02), 0.35, 0.22, 0.15);
    this.route(ac, this.burst(ac, this.bank.crackle, t + 0.18, 0.20, 'highpass', 2200, 1400, 0.9, 0.26, 0.004), 0, 0.15, 0);
  }

  /** Subtle tactile HUD/optics click when switching camera perspectives. */
  cameraClick() {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    this.route(ac, this.tone(ac, 'sine', t, 0.045, 1180, 720, 0.055, 0.002), 0, 0, 0, true);
  }

  /** Distant, muffled, reverberant Oovo IV prison-moon two-pulse klaxon. */
  prisonKlaxon(vol = 0.07) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.02, 0.2);
    const pan = (Math.random() * 2 - 1) * 0.5;
    for (let i = 0; i < 2; i++) {
      const t0 = t + i * 0.62;
      const o = ac.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(215, t0);
      o.frequency.linearRampToValueAtTime(192, t0 + 0.46);
      const bp = this.filt(ac, 'bandpass', 420, 3.2);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      o.connect(bp); bp.connect(g);
      this.route(ac, g, pan, 0.65, 0.45);
      o.start(t0); o.stop(t0 + 0.54);
    }
  }

  /** Biome-tuned distant multi-syllable bird / creature call (raptor cry, tropical warble, gull, crystal chime). */
  birdCall(themeId: string, vol: number) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.01, 0.2);
    const pan = (Math.random() * 2 - 1) * 0.7;
    const isCrystal = themeId === 'crystal', isJungle = themeId === 'jungle', isSea = themeId === 'aquilaris';
    const base = isCrystal ? 2450 : isJungle ? 1950 : isSea ? 1480 : 1720;
    const pitch = base * (0.88 + Math.random() * 0.24);
    const count = isJungle ? 3 : isSea || isCrystal ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const t0 = t + i * (isJungle ? 0.14 : 0.24);
      const dur = isJungle ? 0.15 : isCrystal ? 0.44 : 0.38;
      const p0 = pitch * (isCrystal ? (i === 0 ? 1 : 1.25) : isJungle ? 1 + i * 0.12 : 1 - i * 0.06);
      const o = ac.createOscillator(); o.type = isCrystal ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(this.hz(p0), t0);
      if (isJungle) {
        o.frequency.exponentialRampToValueAtTime(this.hz(p0 * 1.34), t0 + dur * 0.45);
        o.frequency.exponentialRampToValueAtTime(this.hz(p0 * 0.88), t0 + dur);
      } else if (isCrystal) {
        o.frequency.exponentialRampToValueAtTime(this.hz(p0 * 1.03), t0 + dur);
      } else {
        o.frequency.exponentialRampToValueAtTime(this.hz(p0 * 1.08), t0 + 0.06);
        o.frequency.exponentialRampToValueAtTime(this.hz(p0 * 0.62), t0 + dur);
      }
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v * (i === 0 ? 1 : 0.78), t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      this.route(ac, g, pan, 0.5, 0.25);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
  }

  /** Dual-formant resonant Bantha / long-necked giant bellow with breathiness and vibrato. */
  herdBellow(vol: number) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime, v = clamp(vol, 0.01, 0.22);
    const pan = (Math.random() * 2 - 1) * 0.65;
    const f0 = 78 + Math.random() * 24;
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * 1.18, t + 0.30);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.68, t + 1.1);
    const vib = ac.createOscillator(); vib.type = 'sine'; vib.frequency.value = 5.4;
    const vibG = this.gain(ac, 3.2); vib.connect(vibG); vibG.connect(o.frequency);
    const f1 = this.filt(ac, 'bandpass', 210, 2.0);
    const f2 = this.filt(ac, 'bandpass', 490, 2.6);
    f2.frequency.setValueAtTime(420, t); f2.frequency.linearRampToValueAtTime(560, t + 0.32); f2.frequency.exponentialRampToValueAtTime(340, t + 1.05);
    const g2 = this.gain(ac, 0.55);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v * 1.65, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0015, t + 1.10);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.14);
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g2); g2.connect(g);
    this.route(ac, g, pan, 0.55, 0.3);
    this.route(ac, this.burst(ac, this.bank.pink, t + 0.04, 0.95, 'bandpass', 320, 190, 1.8, v * 0.4, 0.14), pan, 0.4, 0.2);
    o.start(t); vib.start(t); o.stop(t + 1.16); vib.stop(t + 1.16);
  }

  /** Click-free utility tone kept for backwards compatibility. */
  beep(freq: number, dur = 0.2, type: OscillatorType = 'sine', vol = 0.3) {
    const ac = this.ready(); if (!ac) return;
    const t = ac.currentTime;
    const g = this.tone(ac, type, t, dur, freq, freq, clamp(vol, 0.001, 0.6), 0.004);
    const lp = this.filt(ac, 'lowpass', Math.max(1200, freq * 3.5), 0.7);
    g.connect(lp);
    this.route(ac, lp, 0, 0.12, 0, true);
  }
}
