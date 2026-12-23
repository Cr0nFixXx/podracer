import { PODS, type PodDef } from './data';
import { AudioKit, glide, harmonics, makeBus } from './audioKit';
import { makeTraffic, makeWash, makeWorld, type WorldAudioState } from './ambientAudio';
import { IDLE, makeDrive, type MotorState } from './driveAudio';
import { RaceCues } from './raceCues';
import { driveVoice, TEST_BRAKE, TEST_SECONDS, testStand, unit, type TestStandClock } from './soundDesign';
import { BOOST_TRIP } from './failure';

export type { WorldAudioState } from './ambientAudio';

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
/** The alarm's voice on any audio context (the game's – or an offline one in a test): a band-limited three-partial tone, chopped into pulses
 *  by a slow square oscillator on the gain. That oscillator is low-passed: soft edges, no clicks. Call `set(level, now)` every frame. */
export function makeBoostAlarm(ctx: BaseAudioContext, out: AudioNode) {
  // Warm dual-partial aerospace cockpit alert tone (band-limited, smooth low-passed chop, zero clicks).
  const osc = ctx.createOscillator(); osc.setPeriodicWave(harmonics(ctx, 1, 0.14, 0.18, 0.04)); osc.frequency.value = 620;
  const osc2 = ctx.createOscillator(); osc2.type = 'sine'; osc2.frequency.value = 930;
  const g2 = ctx.createGain(); g2.gain.value = 0.18;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 1.15;
  const chop = ctx.createGain(); chop.gain.value = 0.5; // + the pulse oscillator (±0.5) → 0 … 1
  const vol = ctx.createGain(); vol.gain.value = 0;
  const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 2.6;
  const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 45; soft.Q.value = 0;
  const depth = ctx.createGain(); depth.gain.value = 0.5;
  lfo.connect(soft); soft.connect(depth); depth.connect(chop.gain);
  osc.connect(bp); osc2.connect(g2); g2.connect(bp); bp.connect(chop); chop.connect(vol); vol.connect(out);
  osc.start(); osc2.start(); lfo.start();
  return {
    set(level: number, t: number) {
      const v = boostAlarmVoice(level);
      glide(vol.gain, v.gain, t, v.gain > 0 ? 0.07 : 0.03);
      if (v.gain > 0) {
        glide(osc.frequency, v.freq, t);
        glide(osc2.frequency, Math.min(ctx.sampleRate * 0.45, v.freq * 1.5), t);
        glide(bp.frequency, v.freq * 1.06, t);
        glide(lfo.frequency, v.rate, t, 0.1);
      }
      return v.freq;
    },
  };
}

/** Audio-time graph, independent of the DOM and renderer. The second local seat
 * has a complete engine and warning system but no duplicate weather or traffic. */
export function makeRaceMix(ctx: BaseAudioContext, volume: number, pod: PodDef, seat: -1 | 0 | 1 = 0) {
  const kit = new AudioKit(ctx, seat === 1), bus = makeBus(ctx, volume, seat);
  const voice = driveVoice(pod);
  const drive = makeDrive(kit, bus.personal.bed, voice, seat);
  const wash = makeWash(kit, bus.personal.bed);
  const traffic = seat === 1 ? null : makeTraffic(kit, bus.bed);
  const ambience = seat === 1 ? null : makeWorld(kit, bus.bed);
  const alarm = makeBoostAlarm(ctx, bus.personal.direct);
  const cues = new RaceCues(kit, bus, voice);
  const input = {
    fly: false, slide: 0, surface: 'road', enclosure: 0, rain: 0, wind: 0, alarm: 0,
    cockpit: false, axis: -1, closing: 0, pack: 0, pan: 0, other: PODS[0], rivalBoost: 0, rivalHealth: 1,
  };
  let boosted = false, hot = false, repairing = false, braking = false, tube = false, dead = false;
  function update(speed: number, throttle: number, boost: number, distance: number, otherSpeed: number,
    world?: WorldAudioState, dt = 0.016, p: MotorState = IDLE) {
    const t = ctx.currentTime, x = input, live = !x.fly && p.dead <= 0;
    const cut = p.overheat || !!p.boostFault;
    const pressure = live && !cut && !p.repairing && (boosted ? boost > 0.04 : boost > 0.19);
    if (live) {
      if (dead || (!cut && hot)) cues.signal('ready');
      if (cut && !hot) cues.valve('cut');
      else if (pressure !== boosted && !p.repairing) cues.valve(pressure ? 'open' : 'release');
      if (p.repairing && !repairing) cues.valve('repair');
      if (p.airbraking && !braking) cues.valve('brake');
      if (p.zeroG && !tube) cues.valve('zeroG');
    }
    boosted = pressure; hot = cut; repairing = p.repairing;
    braking = p.airbraking; tube = p.zeroG; dead = p.dead > 0;
    const shift = drive.update(t, speed, throttle, boost, p, live);
    drive.orient(t, x.axis); drive.fieldPosition(t, x.axis, shift);
    wash(t, x.fly && seat === 1 ? 0 : speed, x.surface, live && p.grounded, x.slide, p.zeroG && live);
    traffic?.(t, distance, otherSpeed, x.closing, x.pack, x.pan, driveVoice(x.other), x.rivalBoost, x.rivalHealth);
    ambience?.(t, dt, world, x.rain, x.wind, x.enclosure, x.surface);
    const warning = live ? unit(x.alarm) : 0;
    const warningHz = alarm.set(warning, t);
    // The warning and race director stay dry and clear over a crowded field.
    glide(bus.mask.frequency, warningHz, t);
    glide(bus.mask.gain, -6 * warning, t, 0.065);
    glide(bus.bed.gain, 0.73 - 0.156 * warning, t, 0.102);
    glide(bus.send, x.enclosure * 0.31, t, 0.15);
    glide(bus.cabin, Math.min(ctx.sampleRate * 0.47, x.cockpit && live ? 3580 : 15400), t, 0.135);
  }
  // Queue the throttle curve and its final fade on the audio clock. Compiling
  // a showroom shader can otherwise stall a JS timer with the motor at full power.
  function audition(health: number, view?: TestStandClock) {
    const start = ctx.currentTime + 0.025;
    const state = { ...IDLE, grounded: false, hpL: health, hpR: health, boostFault: health < BOOST_TRIP };
    // The hangar is front-facing, unlike the chase camera.
    const axis = view?.axis ?? 1;
    drive.orient(ctx.currentTime, axis);
    for (let frame = 0; frame <= TEST_SECONDS * 25; frame++) {
      const t = frame / 25;
      const { speed, throttle, pressure, steer, airbrake } = testStand(t);
      state.steer = steer; state.airbraking = airbrake > 0.1;
      const shift = drive.update(start + t, speed, throttle, pressure, state);
      drive.fieldPosition(start + t, axis, shift);
    }
    if (state.boostFault) cues.valve('cut', start + 2.04);
    else { cues.valve('open', start + 2.04); cues.valve('release', start + 3.08); }
    cues.valve('brake', start + TEST_BRAKE);
    bus.master.gain.setValueAtTime(volume, start + TEST_SECONDS - 0.2);
    bus.master.gain.linearRampToValueAtTime(0, start + TEST_SECONDS);
    return () => {
      if (view) drive.orient(ctx.currentTime, view.axis ?? 1);
      return ctx.currentTime - start;
    };
  }
  return { update, master: bus.master, input, cues, audition };
}

/** One context per local view, closed with Game.dispose. A browser with no
 * audio device can still run the same race without a half-initialised mixer. */
export class AudioFX {
  ctx: AudioContext | null = null;
  master!: GainNode;
  private mix?: ReturnType<typeof makeRaceMix>;
  private paused = false;
  constructor(private volume: number, pod = PODS[0], seat: -1 | 0 | 1 = 0) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.mix = makeRaceMix(this.ctx, volume, pod, seat);
      this.master = this.mix.master;
    } catch (error) {
      this.dispose();
      console.warn('Podracer: audio unavailable', error);
    }
  }

  get cues() { return !this.paused && this.volume && this.ctx?.state === 'running' ? this.mix?.cues : undefined; }
  audition(health: number, view?: TestStandClock) { this.resume(); return this.mix?.audition(health, view); }
  thunder(vol: number) { this.cues?.thunder(vol); }
  setEnv(slide: number, enclosure: number, rain: number, wind: number, surface = 'road', cockpit = false, axis = -1) {
    if (!this.mix) return;
    const x = this.mix.input;
    x.slide = slide; x.enclosure = enclosure; x.rain = rain; x.wind = wind;
    x.surface = surface; x.cockpit = cockpit; x.axis = axis;
  }
  setFlyover(on: boolean) { if (this.mix) this.mix.input.fly = on; }
  setBoostAlarm(level: number) { if (this.mix) this.mix.input.alarm = level; }
  setRivals(closing: number, pack: number, pan = 0, other = PODS[0], pressure = 0, health = 1) {
    if (!this.mix) return;
    const x = this.mix.input; x.closing = closing; x.pack = pack; x.pan = pan; x.other = other;
    x.rivalBoost = unit(pressure); x.rivalHealth = unit(health);
  }
  update(speed: number, throttle: number, boost: number, nearestOther: number, otherSpeed: number,
    world?: WorldAudioState, dt = 0.016, pod?: MotorState) {
    if (!this.paused && this.ctx?.state === 'running') {
      this.mix?.update(speed, throttle, boost, nearestOther, otherSpeed, world, dt, pod);
    }
  }
  setVolume(value: number) {
    this.volume = unit(value);
    if (!this.ctx || this.paused) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.volume, t, 0.014);
  }
  private readonly playbackError = (error: unknown) => {
    // Closing a race rejects any unfinished resume/suspend requests. Only
    // that cancellation is expected; report failures while the seat is live.
    if (!this.ctx && error instanceof DOMException && error.name === 'InvalidStateError') return;
    console.warn('Podracer: audio transition failed', error);
  };
  resume() {
    if (!this.ctx || this.ctx.state === 'closed' || (!this.paused && this.ctx.state === 'running')) return;
    this.paused = false; this.setVolume(this.volume);
    void this.ctx.resume().catch(this.playbackError);
  }
  suspend() {
    if (!this.ctx || this.ctx.state === 'closed' || this.paused) return;
    this.paused = true;
    // suspend() may freeze the context before the next automation quantum.
    this.master.gain.cancelScheduledValues(0); this.master.gain.value = 0;
    void this.ctx.suspend().catch(this.playbackError);
  }
  dispose() {
    const ctx = this.ctx; this.ctx = null; this.mix = undefined;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(error => console.warn('Podracer: audio close failed', error));
  }
}
