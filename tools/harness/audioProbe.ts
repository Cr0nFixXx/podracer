import { AudioFX, makeRaceMix, type WorldAudioState } from '../../src/game/audio';
import { PODS } from '../../src/game/data';
import { IDLE } from '../../src/game/driveAudio';
import { driveVoice } from '../../src/game/soundDesign';

/** A held camera key can request audio again while a resume is pending.
 * Only a real-time context can exercise a close in that same event turn. */
export async function pauseExitProbe() {
  const audio = new AudioFX(0.4), ctx = audio.ctx;
  if (!ctx) throw new Error('Audio unavailable');
  const errors: string[] = [];
  const record = (e: PromiseRejectionEvent) => errors.push(String(e.reason));
  window.addEventListener('unhandledrejection', record);
  try {
    await ctx.resume();
    audio.suspend();
    await ctx.suspend(); // wait for the audio thread, not an arbitrary number of frames
    audio.setVolume(0.6);
    if (audio.master.gain.value !== 0) throw new Error('Audio unmuted during pause');
    audio.resume();
    audio.resume();
    audio.dispose();
    // Allow the browser to report any pending, unhandled rejections.
    await new Promise(resolve => setTimeout(resolve, 100));
    if (errors.length) throw new Error(errors.join('; '));
    if (ctx.state !== 'closed' || audio.ctx) throw new Error('Race audio still active after exit');
    return ctx.state;
  } finally {
    window.removeEventListener('unhandledrejection', record);
    audio.dispose();
  }
}

/** Exercise the production graph without speakers, game startup or autoplay permission. */
export async function soundProbe(rate = 24000) {
  const stats: Record<string, { left: number; right: number; peak: number; crossings: number; onset: number }> = {};
  const check = (ok: boolean, message: string) => { if (!ok) throw new Error('sound: ' + message); };
  const site: WorldAudioState = { themeId: 'lava', geyser: 1, rotor: 1, rotorHz: 4, crawler: 1, herd: 0, bird: 0 };
  async function render(id: string, play: (m: ReturnType<typeof makeRaceMix>) => void,
    pod = 'vortex', seat: -1 | 0 | 1 = 0, volume = 1, start = 0) {
    const ctx = new OfflineAudioContext(2, rate, rate);
    play(makeRaceMix(ctx, volume, PODS.find(p => p.id === pod)!, seat));
    const buffer = await ctx.startRendering(), l = buffer.getChannelData(0), r = buffer.getChannelData(1);
    let left = 0, right = 0, peak = 0, crossings = 0, onset = -1;
    for (let i = start; i < l.length; i++) {
      left += l[i] * l[i]; right += r[i] * r[i];
      if (i && l[i - 1] < 0 && l[i] >= 0) crossings++;
      peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
      if (onset < 0 && peak > 1e-5) onset = i / rate;
    }
    check(Number.isFinite(peak) && peak < (seat ? 0.5 : 0.93), `${id}: invalid peak ${peak}`);
    const n = l.length - start;
    stats[id] = { left: Math.sqrt(left / n), right: Math.sqrt(right / n), peak, crossings, onset };
    return stats[id];
  }
  for (const p of PODS) {
    const s = await render(p.id, m => m.update(93, 0.83, 0, Infinity, 0), p.id, 0, 1, rate / 2);
    check(s.left > 0.01 && s.right > 0.01, `${p.id}: missing bank`);
  }
  check(new Set([stats.khepra.crossings, stats.vortex.crossings, stats.helix.crossings]).size === 3, 'identical drive spectra');
  for (const side of [-1, 1]) {
    const s = await render(`pass${side}`, m => m.cues.pass(1, side * 0.83));
    check(side < 0 ? s.left > 2 * s.right : s.right > 2 * s.left, 'pass-by on wrong side');
  }
  for (const id of ['vortex', 'khepra', 'helix']) {
    for (const steer of [-1, 1]) {
      const turn = (axis: number) => render(`turn:${id}:${steer}:${axis}`, m => {
        m.input.axis = axis;
        m.update(84, 1, 0, Infinity, 0, undefined, 0.016, { ...IDLE, grounded: false, steer });
      }, id, 0, 1, rate / 2);
      const rear = await turn(-1), front = await turn(1);
      const [outer, inner] = steer > 0 ? [rear.left, rear.right] : [rear.right, rear.left];
      check(outer > 1.09 * inner, `${id}: opposite bank did not take the load, ${outer} / ${inner}`);
      check(Math.abs(front.right - rear.left) < 0.005 && Math.abs(front.left - rear.right) < 0.005, `${id}: camera flip`);
    }
    const voice = driveVoice(PODS.find(p => p.id === id)!);
    await render(`overtake:${id}`, m => m.cues.pass(0.85, 0.61, false, voice, 48));
  }
  check(new Set(['vortex', 'khepra', 'helix'].map(id => stats[`overtake:${id}`].crossings)).size === 3, 'identical fly-by');
  const lunar = (m: ReturnType<typeof makeRaceMix>) => {
    m.input.surface = 'deck'; m.input.fly = true;
    m.update(0, 0, 0, Infinity, 0, { ...site, themeId: 'oovo', rotor: 0, geyser: 0, crawler: 0 });
  };
  const hum = await render('station', lunar);
  const quiet = await render('secondStation', lunar, 'vortex', 1);
  check(hum.peak > 0.01 && quiet.peak === 0, 'station must play once');
  for (const surface of ['deck','road','regolith','gravel','sand','ice','water','mud','lavalake','crystal','methane']) {
    const sample = await render(`ground:${surface}`, m => {
      m.input.surface = surface; m.input.slide = 0.7;
      m.update(112, 0, 0, Infinity, 0, undefined, 0.016, { ...IDLE, hpL: 0, hpR: 0 });
    });
    check(sample.peak > 0.015, `no wake on ${surface}`);
  }
  check(stats['ground:regolith'].crossings !== stats['ground:deck'].crossings, 'deck and lunar wake identical');
  const damage = await render('damage', m => m.update(0, 1, 0, Infinity, 0, undefined, 0.016, { ...IDLE, hpL: 0 }));
  check(damage.left > damage.right, 'chase camera: local -X is screen right');
  const idle = await render('idle', m => m.update(0, 0, 0, Infinity, 0));
  const boost = await render('boost', m => m.update(113, 1, 1, Infinity, 0));
  check(boost.left > idle.left, 'boost quieter than idle');
  const fly = await render('fly', m => { m.input.fly = true; m.update(0, 1, 1, Infinity, 0); });
  check(fly.peak < 1e-5, 'intro leaks player');
  const worldOnly = (m: ReturnType<typeof makeRaceMix>) => {
    Object.assign(m.input, { fly: true, rain: 1, wind: 1, pack: 4 }); m.update(0, 0, 0, 12, 72, site);
  };
  const primary = await render('first', worldOnly, 'vortex', -1);
  const secondary = await render('second', worldOnly, 'vortex', 1);
  check(primary.peak > 0.05 && secondary.peak < 1e-5, 'duplicated or missing split ambience');
  const local = {
    warning: (m: ReturnType<typeof makeRaceMix>) => {
      m.input.alarm = 1;
      // Silence the shafts so a panned motor cannot mask a centred alarm.
      m.update(0, 0, 0, Infinity, 0, undefined, 0.016, { ...IDLE, hpL: 0, hpR: 0 });
    },
    cut: (m: ReturnType<typeof makeRaceMix>) => m.cues.valve('cut'),
    knock: (m: ReturnType<typeof makeRaceMix>) => m.cues.impact('wall', 55, 0),
    recovery: (m: ReturnType<typeof makeRaceMix>) => m.cues.signal('ready'),
    throttle: (m: ReturnType<typeof makeRaceMix>) => m.update(104, 1, 1, Infinity, 0),
  };
  for (const [key, play] of Object.entries(local)) {
    for (const seat of [-1, 1] as const) {
      const s = await render(`split:${key}:${seat}`, play, 'vortex', seat);
      const [own, other] = seat < 0 ? [s.left, s.right] : [s.right, s.left];
      check(own > 1.38 * other && other > 0.001, `${key} seat ${seat}: ${own} vs ${other}`);
    }
  }
  const count = await render('countdown', m => m.cues.signal('tick'), 'vortex', -1);
  check(count.left > 0.005 && Math.abs(count.left - count.right) < 1e-6, 'countdown follows player one');
  const remote = await render('remote', m => m.cues.impact('pod', 60, 0.76, 30), 'vortex', -1);
  check(remote.right > remote.left * 2, 'world impact follows seat instead of position');
  const blast = await render('farBlast', m => m.cues.boom(0.45, 120));
  check(remote.onset > 0.08 && remote.onset < 0.12 && blast.onset > 0.34 && blast.onset < 0.38, 'travel time');
  for (const name of ['open', 'release'] as const) {
    const events = [];
    for (const id of ['vortex', 'khepra', 'helix']) {
      const s = await render(`${name}:${id}`, m => m.cues.valve(name), id);
      events.push(`${s.crossings}:${s.peak.toFixed(4)}`);
    }
    check(new Set(events).size === 3, `shared ${name} sample for three different drives`);
  }
  for (const kind of ['pod','wall','obstacle','break','land','part','dust','slam','collapse','ice'] as const) {
    const s = await render(kind, m => m.cues.impact(kind, 48, 0));
    check(s.peak > 0.03, `${kind}: silent contact`);
  }
  for (const key of ['tick', 'go', 'lap', 'last', 'finish', 'victory', 'reset', 'fall', 'ready'] as const) {
    const s = await render(key, m => m.cues.signal(key));
    check(s.peak > 0.02, `${key}: missing race signal`);
  }
  for (const name of ['open', 'release', 'cut', 'repair', 'brake', 'zeroG'] as const) {
    const s = await render(name, m => m.cues.valve(name));
    check(s.peak > 0.02, `${name}: missing drive transition`);
  }
  const stress = (m: ReturnType<typeof makeRaceMix>) => {
    Object.assign(m.input, { rain: 1, wind: 1, enclosure: 1, alarm: 1, pack: 8, slide: 1, surface: 'water' });
    m.update(150, 1, 1, 4, 126, site);
    m.cues.signal('go'); m.cues.thunder(1); m.cues.boom(); m.cues.fieldZap(53, 0.28);
    for (let i = 0; i < 90; i++) m.cues.impact('wall', 105, -0.7);
  };
  check((await render('stress', stress)).peak > 0.1, 'missing stress mix');
  check((await render('muted', stress, 'vortex', 0, 0)).peak === 0, 'mute leaks');
  const first = await render('stress:left', stress, 'khepra', -1);
  const second = await render('stress:right', stress, 'helix', 1);
  // Two real contexts need not be in phase. Even their worst aligned peaks must fit.
  check(first.peak + second.peak < 0.92, 'two listeners can clip');
  const preview = new OfflineAudioContext(2, Math.ceil(rate * 4.6), rate);
  makeRaceMix(preview, 0.6, PODS[22]).audition(100);
  const result = await preview.startRendering();
  const level = (start: number, end: number, channel = 0) => {
    const samples = result.getChannelData(channel);
    let sum = 0;
    for (let i = Math.floor(start * rate); i < Math.floor(end * rate); i++) sum += samples[i] ** 2;
    return Math.sqrt(sum / ((end - start) * rate));
  };
  check(level(0.2, 0.4) > 0.01 && level(2.3, 2.8) > level(0.2, 0.4), 'preview does not accelerate');
  check(level(1,1.23,1) > level(1,1.23) && level(1.63,1.86) > level(1.63,1.86,1), 'missing stereo audition sweep');
  check(level(4.25, 4.6) === 0 && level(4.25,4.6,1) === 0, 'preview depends on main-thread stop timer');
  return stats;
}