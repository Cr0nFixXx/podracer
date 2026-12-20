import { AudioKit, glide, harmonics, ping, stereo } from './audioKit';
import { doppler, exhaustNote, groundVoice, unit, type DriveVoice } from './soundDesign';

export interface WorldAudioState {
  themeId: string;
  geyser: number; rotor: number; rotorHz: number;
  crawler: number; bird: number; herd: number;
  ventPan?: number; rotorPan?: number; birdPan?: number; herdPan?: number; crawlerPan?: number;
}

export function makeWash(kit: AudioKit, out: AudioNode) {
  const air = [-1, 1].map(side => kit.wash(out, 700, 0.53, side * 0.81));
  const spray = kit.wash(out, 800, 0.6), slide = kit.wash(out, 1650, 2.1);
  return (t: number, speed: number, surface: string, grounded: boolean, drift: number, zeroG: boolean) => {
    const k = unit(speed / 161), ground = groundVoice(surface);
    for (const [i, layer] of air.entries()) {
      const breath = Math.sin(t * 2.9 + 3 * i);
      glide(layer.hz, 323 + k * (1143 + 124 * breath), t, 0.15);
      glide(layer.level, k * (zeroG ? 0.031 : 0.128 + 0.015 * breath), t, 0.12);
    }
    const on = grounded && !zeroG ? k : 0;
    glide(spray.level, on * ground.gain * (0.81 + 0.19 * Math.sin(t * 7.14)), t);
    glide(spray.hz, ground.hz * (0.58 + k), t); glide(spray.q, ground.q, t);
    glide(slide.hz, 510 + ground.hz * 0.82 + 901 * k, t);
    glide(slide.level, on * drift * 0.242, t, 0.039);
  };
}

export function makeTraffic(kit: AudioKit, out: AudioNode) {
  const panner = stereo(kit.ctx, out);
  const core = kit.motor(panner, harmonics(kit.ctx, 1, 0.61, 0.29, 0.23, 0.12, 0, 0.061));
  const shaft = kit.motor(panner, 'triangle');
  const roar = kit.wash(panner, 720, 0.66);
  const field = kit.wash(out, 147, 0.74);
  return (t: number, distance: number, speed: number, closing: number, pack: number, pan: number, voice: DriveVoice) => {
    const near = unit(1 - distance / 170) ** 1.58, shift = doppler(closing);
    const f = exhaustNote(voice, speed, unit(speed / 84), 0) * shift;
    glide(panner.pan, pan, t, 0.054);
    glide(core.hz, f, t); glide(core.level, near * (0.114 + voice.pulse * 0.038), t);
    glide(shaft.hz, f * (1.5 + voice.field * 2.55), t);
    glide(shaft.level, near * (0.026 + voice.field * 0.019), t);
    glide(roar.hz, (520 + 6.9 * speed) * shift, t);
    glide(roar.level, near ** 2 * (0.159 + voice.whistle * 0.096), t);
    glide(field.level, unit((pack - 1) / 5) * 0.244, t, 0.21);
  };
}

/** Only the first listener owns weather, site machinery and wildlife. */
export function makeWorld(kit: AudioKit, out: AudioNode) {
  const ctx = kit.ctx;
  const rain = [-1, 1].map(side => kit.wash(out, 4180, 0.8, side * 0.89));
  const wind = kit.wash(out, 375, 2.7), gust = kit.wash(out, 167, 0.5);
  const ventPan = stereo(ctx, out), rotorPan = stereo(ctx, out), crawlerPan = stereo(ctx, out);
  const vent = kit.wash(ventPan, 428, 0.64), jet = kit.wash(ventPan, 1570, 1.35);
  const rotor = kit.wash(rotorPan, 260, 1.72), hum = kit.motor(rotorPan, 'triangle', 92);
  const crawler = kit.motor(crawlerPan, harmonics(ctx, 1, 0.67, 0.19, 0.37, 0.11));
  const tread = kit.wash(crawlerPan, 417, 1.7);
  let phase = 0, birdAt = 1.5, herdAt = 3.7;
  return (t: number, dt: number, world: WorldAudioState | undefined, wet: number, howl: number, enc: number) => {
    const level = wet * (1 - enc * 0.67);
    for (const [i, layer] of rain.entries()) {
      glide(layer.hz, 3280 + 1470 * wet + i * 390, t, 0.36);
      glide(layer.level, level * (0.096 + 0.014 * Math.sin(2.6 * t + i * 4)), t, 0.25);
    }
    glide(wind.hz, 204 + 297 * howl + Math.sin(t * 0.61) * 54, t, 0.22);
    glide(wind.level, howl * 0.101, t, 0.34);
    glide(gust.level, howl * (0.101 + Math.sin(t * 1.3) * 0.037), t, 0.36);
    const lava = world?.themeId === 'lava', steam = world?.geyser ?? 0;
    glide(ventPan.pan, world?.ventPan ?? 0, t);
    glide(vent.level, steam * (lava ? 0.348 : 0.281), t);
    glide(vent.hz, (lava ? 179 : 463) + 243 * steam, t);
    glide(jet.level, steam * (lava ? 0.067 : 0.121), t);
    glide(jet.hz, (lava ? 774 : 1433) + steam * 1008, t);

    const rate = Math.max(0.4, world?.rotorHz ?? 2), rotorW = world?.rotor ?? 0;
    phase = (phase + dt * rate) % 1;
    const sweep = (0.5 + 0.5 * Math.cos(phase * 2 * Math.PI)) ** 3;
    glide(rotorPan.pan, world?.rotorPan ?? 0, t);
    glide(rotor.level, rotorW * (0.064 + 0.31 * sweep), t, 0.022);
    glide(rotor.hz, 152 + 566 * sweep, t, 0.026);
    glide(hum.hz, 51 + 11 * rate, t); glide(hum.level, rotorW * 0.055, t);
    const treadW = world?.crawler ?? 0;
    glide(crawlerPan.pan, world?.crawlerPan ?? 0, t);
    glide(crawler.hz, 37 + 2 * Math.sin(t * 1.8), t);
    glide(crawler.level, treadW * 0.094, t, 0.14);
    glide(tread.level, treadW * (0.109 + 0.086 * Math.sin(28 * t)), t, 0.017);

    if (!world) return;
    if (world.bird > 0.18 && t >= birdAt) {
      const tropical = world.themeId === 'jungle', glass = world.themeId === 'crystal';
      const f = (tropical ? 2120 : glass ? 2650 : world.themeId === 'aquilaris' ? 1360 : 1720) * (0.92 + 0.18 * kit.random());
      const a = world.bird * 0.064, pan = world.birdPan ?? 0;
      ping(ctx, out, t, f, f * (tropical ? 1.35 : 0.67), 0.44, a, pan, 0.061);
      ping(ctx, out, t + 0.024, f * 1.99, f * 1.4, 0.37, a * 0.23, pan, 0.07);
      ping(ctx, out, t + (tropical ? 0.17 : 0.34), f * 1.14, f * 0.87, 0.39, a * 0.65, pan, 0.04);
      birdAt = t + 3.2 + kit.random() * 5.5;
    }
    if (world.herd > 0.22 && t >= herdAt) {
      const f = 78 + 29 * kit.random(), a = world.herd * 0.115, pan = world.herdPan ?? 0;
      ping(ctx, out, t, f * 1.08, f * 0.64, 1.55, a, pan, 0.26, 'triangle');
      ping(ctx, out, t + 0.09, f * 1.98, f * 1.44, 1.36, a * 0.63, pan, 0.22);
      kit.burst(out, t + 0.12, f * 3.6, f * 1.8, 1.2, a * 2, pan, 0.18, 2.5);
      herdAt = t + 6.5 + kit.random() * 8;
    }
  };
}