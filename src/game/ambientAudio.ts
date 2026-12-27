import { AudioKit, glide, harmonics, nyq, ping, safePan, stereo } from './audioKit';
import { doppler, exhaustNote, groundVoice, unit, type DriveVoice } from './soundDesign';

export interface WorldAudioState {
  /** wind that howls in bored rock beside the road, 0 … 1 */ pipes?: number;
  themeId: string;
  geyser: number; rotor: number; rotorHz: number;
  crawler: number; bird: number; herd: number;
  ventPan?: number; rotorPan?: number; birdPan?: number; herdPan?: number; crawlerPan?: number;
}

export function makeWash(kit: AudioKit, out: AudioNode) {
  const { ctx } = kit;
  // Wide stereo pink speed-wind + deep brown aerodynamic hull-pressure rumble.
  const air = [-1, 1].map(side => kit.wash(out, 680, 0.50, side * 0.82, 'pink'));
  const hullWind = kit.wash(out, 115, 0.55, 0, 'brown', 'lowpass');
  // Dual-layer ground-effect hover wash (broadband surface spray + subtle resonant ground tone).
  // Preallocate the textures: crossing a seam should crossfade, not replace
  // the playing buffer or allocate a source on every physics tick.
  const textures = (['pink','brown','white','crackle'] as const).map(kind => ({ kind, layer: kit.wash(out, 800, 0.58, 0, kind) }));
  const sprayHi = kit.wash(out, 2400, 0.72, 0, 'white');
  const surfTone = kit.motor(out, 'sine', 180);
  // Two-band lateral drift/slide (gritty low-mid roar + resonant tire/repulsor shear).
  const slide = kit.wash(out, 1520, 1.9, 0, 'pink');
  const slideHi = kit.wash(out, 3100, 2.4, 0, 'white');

  return (t: number, speed: number, surface: string, grounded: boolean, drift: number, zeroG: boolean) => {
    const k = unit(speed / 161), ground = groundVoice(surface);
    for (const [i, layer] of air.entries()) {
      const breath = Math.sin(t * 2.9 + 3 * i);
      glide(layer.hz, nyq(ctx, 290 + k * (1180 + 140 * breath)), t, 0.14);
      glide(layer.level, k * (zeroG ? 0.028 : 0.132 + 0.018 * breath), t, 0.11);
    }
    glide(hullWind.hz, nyq(ctx, 78 + k * 96), t, 0.15);
    glide(hullWind.level, k * k * (zeroG ? 0.022 : 0.125), t, 0.14);

    const on = grounded && !zeroG ? k : 0;
    const flutter = 0.82 + 0.18 * Math.sin(t * 7.4);
    for (const { layer, kind } of textures) {
      const selected = ground.kind === kind;
      glide(layer.level, selected ? on * ground.gain * flutter : 0, t, 0.052);
      if (selected) {
        glide(layer.hz, nyq(ctx, ground.hz * (0.56 + k)), t);
        glide(layer.q, ground.q, t);
      }
    }
    const bright = ground.kind === 'white' || ground.kind === 'crackle' ? 0.42 : ground.kind === 'pink' ? 0.22 : 0.06;
    glide(sprayHi.level, on * ground.gain * bright * flutter, t);
    glide(sprayHi.hz, nyq(ctx, Math.max(1200, ground.hz * 1.45) * (0.7 + 0.6 * k)), t);
    glide(surfTone.hz, nyq(ctx, (ground.toneHz || 160) * (0.85 + 0.35 * k)), t, 0.12);
    glide(surfTone.level, on * (ground.toneGain || 0) * (0.85 + 0.15 * Math.sin(t * 5.2)), t, 0.1);

    glide(slide.hz, nyq(ctx, 480 + ground.hz * 0.78 + 880 * k), t);
    glide(slide.level, on * drift * 0.22, t, 0.036);
    glide(slideHi.hz, nyq(ctx, 1950 + ground.hz * 0.6 + 1350 * k), t);
    glide(slideHi.level, on * drift * (0.048 + 0.055 * bright), t, 0.036);
  };
}

export function makeTraffic(kit: AudioKit, out: AudioNode) {
  const { ctx } = kit;
  const panner = stereo(ctx, out);
  const core = kit.motor(panner, harmonics(ctx, 1, 0.64, 0.32, 0.24, 0.14, 0.04, 0.07));
  const sub = kit.motor(panner, 'sine', 40);
  const shaft = kit.motor(panner, harmonics(ctx, 1, 0.32, 0.1));
  const roar = kit.wash(panner, 680, 0.58, 0, 'pink');
  const hiss = kit.wash(panner, 2100, 0.85, 0, 'white');
  const field = [-1, 1].map(side => kit.wash(out, 145, 0.68, side * 0.48, 'brown'));

  return (t: number, distance: number, speed: number, closing: number, pack: number, pan: number, voice: DriveVoice,
    pressure: number, health: number) => {
    const near = unit(1 - distance / 175) ** 1.55 * (0.4 + 0.6 * health), shift = doppler(closing);
    const f = nyq(ctx, exhaustNote(voice, speed, unit(speed / 84), pressure) * shift * (0.82 + 0.18 * health), 24);
    glide(panner.pan, safePan(pan), t, 0.048);
    glide(core.hz, f, t); glide(core.level, near * (0.118 + voice.pulse * 0.044), t);
    glide(sub.hz, nyq(ctx, f * 0.5, 24), t); glide(sub.level, near * near * (0.052 + voice.pulse * 0.028), t);
    glide(shaft.hz, nyq(ctx, f * (1.5 + voice.field * 2.55)), t);
    glide(shaft.level, near * (0.028 + voice.field * 0.022), t);
    glide(roar.hz, nyq(ctx, (480 + 7.2 * speed) * shift), t);
    glide(roar.level, near * near * (0.175 + voice.whistle * 0.095 + 0.095 * pressure), t);
    glide(hiss.hz, nyq(ctx, (1650 + 11 * speed + pressure * 780) * shift), t);
    glide(hiss.level, near * near * (0.042 + voice.whistle * 0.055), t);
    const packAmt = unit((pack - 1) / 5);
    for (const [i, layer] of field.entries()) {
      glide(layer.hz, nyq(ctx, 118 + i * 26 + packAmt * 38), t, 0.24);
      glide(layer.level, packAmt * 0.165, t, 0.21);
    }
  };
}

/** Only the first listener owns weather, site machinery and wildlife. */
export function makeWorld(kit: AudioKit, out: AudioNode) {
  const { ctx } = kit;
  // 3-layer rain (stereo pink patter + airy white drizzle + warm brown storm body).
  const rain = [-1, 1].map(side => kit.wash(out, 2850, 0.65, side * 0.88, 'pink'));
  const drizzle = [-1, 1].map(side => kit.wash(out, 5400, 0.72, side * 0.78, 'white'));
  const rainLow = kit.wash(out, 310, 0.6, 0, 'brown', 'lowpass');
  // 3-layer howling canyon wind (brown rumble + dual drifting resonant whistle formants).
  const windA = kit.wash(out, 360, 2.9, -0.35, 'pink');
  const windB = kit.wash(out, 510, 3.4, 0.35, 'pink');
  const gust = kit.wash(out, 155, 0.52, 0, 'brown');
  // … and the notes the wind blows on bored rock: two narrow resonances that slide against each other (Heulerschlucht, plan step 2LB)
  const pipeA = kit.wash(out, 610, 19, -0.5, 'pink'), pipeB = kit.wash(out, 905, 24, 0.5, 'pink');

  const ventPan = stereo(ctx, out), rotorPan = stereo(ctx, out), crawlerPan = stereo(ctx, out);
  const vent = kit.wash(ventPan, 410, 0.62, 0, 'pink');
  const ventLow = kit.wash(ventPan, 110, 0.7, 0, 'brown', 'lowpass');
  const jet = kit.wash(ventPan, 1750, 1.25, 0, 'crackle');
  const rotor = kit.wash(rotorPan, 240, 1.55, 0, 'pink');
  const rotorLow = kit.wash(rotorPan, 78, 0.75, 0, 'brown', 'lowpass');
  const hum = kit.motor(rotorPan, harmonics(ctx, 1, 0.35, 0.12), 92);
  const crawler = kit.motor(crawlerPan, harmonics(ctx, 1, 0.67, 0.22, 0.39, 0.14), 37);
  const tread = kit.wash(crawlerPan, 440, 1.55, 0, 'crackle');
  const station = kit.motor(out, harmonics(ctx, 1, 0.12, 0.35, 0.05, 0.17), 55);
  const transformers = kit.wash(out, 232, 2.6, 0, 'pink');
  let phase = 0, birdAt = 1.5, herdAt = 3.7;

  return (t: number, dt: number, world: WorldAudioState | undefined, wet: number, howl: number, enc: number, surface: string) => {
    const level = wet * (1 - enc * 0.67);
    for (const [i, layer] of rain.entries()) {
      const sway = 0.014 * Math.sin(2.4 * t + i * 4);
      glide(layer.hz, nyq(ctx, 2450 + 1350 * wet + i * 340), t, 0.32);
      glide(layer.level, level * (0.088 + sway), t, 0.24);
      glide(drizzle[i].hz, nyq(ctx, 4800 + 1850 * wet + i * 520), t, 0.32);
      glide(drizzle[i].level, level * (0.044 + sway * 0.5), t, 0.24);
    }
    glide(rainLow.level, level * level * 0.11, t, 0.3);

    glide(windA.hz, nyq(ctx, 198 + 295 * howl + Math.sin(t * 0.58) * 58), t, 0.22);
    glide(windA.level, howl * 0.072, t, 0.3);
    glide(windB.hz, nyq(ctx, 312 + 410 * howl + Math.cos(t * 0.43 + 1.2) * 76), t, 0.26);
    glide(windB.level, howl * howl * 0.052, t, 0.34);
    glide(gust.level, howl * (0.125 + Math.sin(t * 1.25) * 0.042), t, 0.34);
    const pipes = (world?.pipes ?? 0) * (0.45 + 0.55 * Math.max(howl, 0.35)), blow = 0.5 + 0.32 * Math.sin(t * 0.71) + 0.18 * Math.sin(t * 1.9 + 0.6);
    glide(pipeA.hz, nyq(ctx, 520 + 190 * blow + 60 * howl), t, 0.3); glide(pipeA.level, pipes * blow * 0.2, t, 0.35);
    glide(pipeB.hz, nyq(ctx, 830 + 240 * (1 - blow)), t, 0.42); glide(pipeB.level, pipes * (1 - blow) * 0.12, t, 0.4);

    // The prison grid resonates on steel decks and under the ceiling, not on open regolith.
    const grid = world?.themeId === 'oovo' ? Math.max(enc, surface === 'deck' ? 0.76 : 0) : 0;
    glide(station.level, grid * (0.048 + 0.008 * Math.sin(t * 3.9)), t, 0.23);
    glide(station.hz, 55 + grid * 2.8, t, 0.3);
    glide(transformers.level, grid * 0.105, t, 0.17);

    const lava = world?.themeId === 'lava', steam = world?.geyser ?? 0;
    const bubble = lava ? 0.8 + 0.2 * Math.sin(t * 9.5) : 1;
    glide(ventPan.pan, safePan(world?.ventPan ?? 0), t);
    glide(vent.level, steam * (lava ? 0.29 : 0.26) * bubble, t);
    glide(vent.hz, nyq(ctx, (lava ? 195 : 460) + 250 * steam), t);
    glide(ventLow.level, steam * (lava ? 0.28 : 0.14) * bubble, t);
    glide(jet.level, steam * (lava ? 0.078 : 0.115), t);
    glide(jet.hz, nyq(ctx, (lava ? 920 : 1680) + steam * 1120), t);

    const rate = Math.max(0.4, world?.rotorHz ?? 2), rotorW = world?.rotor ?? 0;
    phase = (phase + dt * rate) % 1;
    const sweep = (0.5 + 0.5 * Math.cos(phase * 2 * Math.PI)) ** 3;
    glide(rotorPan.pan, safePan(world?.rotorPan ?? 0), t);
    glide(rotor.level, rotorW * (0.068 + 0.30 * sweep), t, 0.022);
    glide(rotor.hz, nyq(ctx, 145 + 580 * sweep), t, 0.026);
    glide(rotorLow.level, rotorW * (0.05 + 0.22 * sweep), t, 0.022);
    glide(hum.hz, nyq(ctx, 51 + 11 * rate, 24), t); glide(hum.level, rotorW * 0.058, t);

    const treadW = world?.crawler ?? 0;
    glide(crawlerPan.pan, safePan(world?.crawlerPan ?? 0), t);
    glide(crawler.hz, nyq(ctx, 37 + 2 * Math.sin(t * 1.8), 22), t);
    glide(crawler.level, treadW * 0.102, t, 0.14);
    glide(tread.level, treadW * (0.092 + 0.082 * Math.sin(28 * t)), t, 0.017);

    if (!world) return;
    if (world.bird > 0.18 && t >= birdAt) {
      const tropical = world.themeId === 'jungle', glass = world.themeId === 'crystal';
      const f = (tropical ? 2120 : glass ? 2650 : world.themeId === 'aquilaris' ? 1360 : 1720) * (0.92 + 0.18 * kit.random());
      const a = world.bird * 0.062, pan = world.birdPan ?? 0;
      const pEnd = pan + (kit.random() - 0.5) * 0.22;
      ping(ctx, out, t, f, f * (tropical ? 1.38 : 0.68), 0.42, a, pan, 0.052, 'sine', pEnd);
      ping(ctx, out, t + 0.022, f * 2.0, f * (tropical ? 2.6 : 1.36), 0.34, a * 0.22, pan, 0.06, 'sine', pEnd);
      ping(ctx, out, t + (tropical ? 0.16 : 0.33), f * 1.15, f * (tropical ? 1.48 : 0.85), 0.38, a * 0.64, pan, 0.038, glass ? kit.bell : 'sine', pEnd);
      if (tropical) ping(ctx, out, t + 0.32, f * 1.32, f * 1.04, 0.28, a * 0.42, pEnd, 0.03, 'sine');
      birdAt = t + 3.2 + kit.random() * 5.5;
    }
    if (world.herd > 0.22 && t >= herdAt) {
      const f = 76 + 29 * kit.random(), a = world.herd * 0.112, pan = world.herdPan ?? 0;
      ping(ctx, out, t, f * 1.08, f * 0.62, 1.65, a, pan, 0.28, kit.brass);
      ping(ctx, out, t + 0.08, f * 2.0, f * 1.42, 1.42, a * 0.48, pan, 0.24, 'sine');
      kit.burst(out, t + 0.12, f * 3.4, f * 1.7, 1.28, a * 1.75, pan, 0.2, 2.2, 'pink');
      herdAt = t + 6.5 + kit.random() * 8;
    }
  };
}
