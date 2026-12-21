import { AudioKit, filter, gain, glide, harmonics, nyq, saturator, stereo } from './audioKit';
import { bankPower, exhaustNote, unit, type DriveVoice } from './soundDesign';
import { bankLoad, thrustShift } from './driveLoad';

/** The same instruments are used on the test stand and by the player's pod. */
export interface MotorState {
  hpL: number; hpR: number; heat: number; steer: number;
  dead: number; repairing: boolean; overheat: boolean; airbraking: boolean;
  grounded: boolean; zeroG: boolean;
  visual?: { drive: { shift: number } } | null;
  rollCtl?: number;
  boostFault?: boolean;
  input?: { brake: number };
}
export const IDLE: MotorState = {
  hpL: 100, hpR: 100, heat: 0, steer: 0, dead: 0, repairing: false,
  overheat: false, airbraking: false, grounded: true, zeroG: false,
};

export function makeDrive(kit: AudioKit, out: AudioNode, voice: DriveVoice, seat = 0) {
  const { ctx } = kit, { pulse, field, whistle, blades, spread, spool } = voice;
  const boostRange = 290 + field * 128 + blades * 8.5;
  const wave = harmonics(ctx, 1, 0.22 + pulse * 0.58, 0.38 - field * 0.24, 0.22 * whistle,
    0.26 * pulse, 0.12 * field, 0.14 * whistle, 0.08 * pulse, 0.078 * whistle, 0.03 * field, 0.042 * pulse);
  const subWave = harmonics(ctx, 1, 0.34 + pulse * 0.28, 0.12 * pulse);
  const vaneWave = harmonics(ctx, 1, 0.28, 0.08);
  const drive = gain(ctx, out);

  const banks = [-1, 1].map(side => {
    const pan = stereo(ctx, drive), body = gain(ctx, pan, 1);
    // Warm soft-saturated combustion stage per bank gives heavy podracer growl.
    const chamber = filter(ctx, body, 'lowpass', 380, 1.8 + 1.35 * pulse);
    const grit = saturator(ctx, chamber, 1.5 + pulse * 1.1);
    const shaft = kit.motor(grit, wave, voice.idle);
    const sub = kit.motor(grit, subWave, Math.max(24, voice.idle * 0.5));
    // Textured pink intake rush + high-frequency compressor air shear.
    const intake = kit.wash(body, 540, 0.62, 0, 'pink');
    const vane = kit.motor(body, vaneWave, 380);
    // Per-bank stereo airbrake buffet responds to BOTH braking and inside-bank steering flaps.
    const flapAir = kit.wash(body, 690, 1.15, 0, 'pink');
    const flapHiss = kit.wash(body, 2100, 0.9, 0, 'white');
    // Damaged-bank metallic rattle and sputtering misfire crackle.
    const rattle = kit.wash(body, 1520, 1.65, 0, 'crackle');
    // Audio-rate amplitude modulation preserves the iconic podracer "chug" even at low FPS.
    const piston = kit.motor(body.gain, 'sine', 8);
    const wobble = kit.motor(shaft.hz, 'sine', 2.2 + side * 0.31);
    return { side, pan, chamber, shaft, sub, intake, vane, flapAir, flapHiss, rattle, piston, wobble };
  });

  // Shared center/stereo layers (all muted when drive.gain = 0 or hp = 0).
  const core = kit.motor(drive, 'sine', 38);
  const hover = kit.motor(drive, harmonics(ctx, 1, 0.18, 0.05), 62);
  // Energy binder: FM plasma hum + sparse high-voltage crackling arc discharges.
  const fieldPan = stereo(ctx, drive);
  const coils = kit.motor(fieldPan, harmonics(ctx, 1, 0.30, 0.15, 0.05, 0.06), 135);
  const induction = kit.motor(coils.hz, 'sine', 90);
  const arcCrackle = kit.wash(fieldPan, 2900, 1.35, 0, 'crackle');
  // Multi-band fighter-jet afterburner: deep sub-rumble + turbulent throat + supersonic crackle + spool whine.
  const abSub = kit.wash(drive, 125, 0.65, 0, 'brown', 'lowpass');
  const abThroatGain = gain(ctx, drive, 0);
  const abThroat = kit.wash(abThroatGain, 440, 0.54, 0, 'pink');
  const abTurb = kit.motor(abThroatGain.gain, 'sine', 18.5);
  const abCrackle = kit.wash(drive, 2850, 0.85, 0, 'crackle');
  const turbine = kit.motor(drive, vaneWave, 700);
  // Overheat steam blowout & repair hydraulic servo + magnetic weld crackle.
  const cooling = kit.wash(drive, 1980, 0.58, 0, 'white');
  const coolLow = kit.wash(drive, 620, 0.72, 0, 'pink');
  const servo = kit.motor(drive, 'triangle', 270);
  const weld = kit.wash(drive, 3400, 1.8, 0, 'crackle');
  kit.motor(servo.hz, 'sine', 6.4, 28);

  // Orientation stays live during an audition even though the motor automation
  // itself is queued up front. It never restarts or seeks the engine.
  const orient = (t: number, axis: number) => {
    for (const b of banks) glide(b.pan.pan, b.side * axis * (seat ? 0.28 : 0.58), t, 0.043);
  };
  function update(t: number, speed: number, throttle: number, boost: number, p = IDLE, own = true) {
    const live = own && p.dead <= 0, temp = unit(p.heat), travel = unit(speed / 147);
    const load = p.overheat ? 0 : unit(throttle) * (p.repairing ? 0.26 : 1);
    const power = p.overheat || p.repairing || p.boostFault ? 0 : unit(boost);
    const note = exhaustNote(voice, speed, load, power) * (p.overheat ? 0.53 : 1);
    const left = bankPower(p.hpL), right = bankPower(p.hpR), hp = (left + right) * 0.5;
    const damage = 1 - hp;
    const shift = p.overheat || p.repairing ? 0 : p.visual?.drive.shift ?? thrustShift(p.steer, load, power,
      p.airbraking ? 1 : (p.input?.brake ?? 0) * 0.78, p.rollCtl);
    glide(drive.gain, live ? 1 : 0, t, live ? 0.068 : 0.022);

    for (const b of banks) {
      const health = b.side < 0 ? left : right, wear = 1 - health;
      const insideTurn = unit(-b.side * p.steer);
      const bias = b.side * (spread + shift * (0.028 + pulse * 0.011 + travel * 0.018));
      const hz = nyq(ctx, note * (1 + bias) * (1 - 0.19 * wear), 22);
      const pressure = bankLoad(b.side, shift);
      const force = health * (p.overheat ? 0.34 : pressure);
      glide(b.shaft.hz, hz, t, spool);
      glide(b.shaft.level, (0.068 + load * 0.072 + power * 0.030) * force, t);
      glide(b.sub.hz, nyq(ctx, hz * 0.5, 22), t, spool * 1.1);
      glide(b.sub.level, (0.038 + pulse * 0.034 + load * 0.038 + power * 0.028) * force, t);
      glide(b.chamber.frequency, nyq(ctx, 210 + hz * (2.5 + load * 4.6 * pressure) + power * 920), t, spool);
      // Iconic pulsing firing order; chops rougher when the bank is damaged.
      glide(b.piston.hz, nyq(ctx, hz * (0.095 + pulse * 0.068), 3), t, spool);
      glide(b.piston.level, 0.055 + pulse * 0.27 + wear * 0.44, t);
      glide(b.wobble.level, 0.48 + 0.62 * load + 13 * wear, t);
      glide(b.rattle.level, wear * (0.048 + load * 0.19) * health, t);
      glide(b.rattle.hz, nyq(ctx, 1180 + hz * 4.2 + wear * 460), t);
      glide(b.intake.hz, nyq(ctx, 230 + hz * (3.1 + whistle * 1.9) + load * 490 + power * 360), t);
      glide(b.intake.level, (0.024 + load * 0.092 + power * 0.064) * force, t);
      glide(b.vane.hz, nyq(ctx, 180 + hz * (2.2 + 0.215 * blades)), t, spool * 1.32);
      glide(b.vane.level, force * whistle * (0.009 + load * 0.020 + power * 0.012), t);

      // Stereo airbrake/steering-flap aero buffet (boost streamlines flaps shut so steering drag quiets).
      const flapOpen = p.airbraking ? 1.0 : insideTurn * 0.56 * (1 - 0.6 * power);
      const aero = flapOpen * travel * health;
      glide(b.flapAir.level, aero * (p.airbraking ? 0.165 : 0.095), t, 0.036);
      glide(b.flapAir.hz, nyq(ctx, 420 + travel * 1180 + (p.airbraking ? 280 : 0)), t);
      glide(b.flapHiss.level, aero * (p.airbraking ? 0.068 : 0.032), t, 0.032);
      glide(b.flapHiss.hz, nyq(ctx, 1650 + travel * 2250), t);
    }

    glide(core.hz, nyq(ctx, note * 0.5, 28), t, spool);
    glide(core.level, hp * (0.044 + pulse * 0.042 + power * 0.056), t);
    // Warm anti-gravity repulsor cushion hum when riding near the surface.
    const hoverOn = p.grounded && !p.zeroG ? 1 : 0.15;
    glide(hover.hz, nyq(ctx, 56 + travel * 34 + (p.zeroG ? 24 : 0), 30), t, 0.14);
    glide(hover.level, hp * hoverOn * (0.018 + 0.016 * (1 - travel) + 0.012 * field), t, 0.1);

    // Energy binder plasma hum & crackling arc discharge (wilder on boost, hard turns, or damage).
    glide(coils.hz, nyq(ctx, (1.49 + field * 0.45) * note), t, spool);
    glide(coils.level, hp * (0.008 + field * 0.038 + power * 0.022), t);
    glide(induction.hz, nyq(ctx, note * 0.71, 18), t, spool);
    glide(induction.level, (26 + power * 96 + temp * 26 + damage * 54) * (0.28 + 0.72 * field), t);
    const arcEnergy = (0.014 + field * 0.034 + power * 0.046 + Math.abs(shift) * 0.043 + damage * 0.052) * hp;
    glide(arcCrackle.level, arcEnergy, t, 0.04);
    glide(arcCrackle.hz, nyq(ctx, 2400 + field * 1100 + power * 1450 + Math.abs(shift) * 640), t, 0.05);

    // Multi-band afterburner roar.
    glide(abSub.level, hp * power * 0.28, t, 0.048);
    glide(abSub.hz, nyq(ctx, 98 + power * 92 + travel * 35), t, 0.06);
    glide(abThroatGain.gain, hp * power * 0.26, t, 0.042);
    glide(abThroat.level, 1, t, 0.04);
    glide(abThroat.hz, nyq(ctx, 310 + power * 520 + speed * 2.9), t, 0.055);
    glide(abTurb.hz, 16 + power * 9, t, 0.1);
    glide(abTurb.level, hp * power * 0.055, t, 0.06);
    glide(abCrackle.level, hp * power * (0.072 + 0.045 * whistle), t, 0.04);
    glide(abCrackle.hz, nyq(ctx, 2100 + power * 2300 + speed * 8), t, 0.05);
    glide(turbine.level, hp * power * (0.022 + 0.018 * whistle), t, 0.05);
    glide(turbine.hz, nyq(ctx, 480 + power * 640 + boostRange * travel), t, 0.095);

    // Overheat steam & repair servo/weld.
    const steam = p.overheat ? 1 : p.repairing ? 0.38 : 0;
    glide(cooling.level, hp > 0 || p.overheat ? steam * 0.165 : 0, t, 0.08);
    glide(cooling.hz, nyq(ctx, p.overheat ? 2450 - temp * 520 : 1720), t, 0.12);
    glide(coolLow.level, hp > 0 || p.overheat ? steam * 0.115 : 0, t, 0.09);
    glide(servo.level, p.repairing ? 0.052 : 0, t);
    glide(servo.hz, nyq(ctx, 185 + 135 * hp), t);
    glide(weld.level, p.repairing ? 0.058 : 0, t, 0.05);
    return shift;
  }
  const fieldPosition = (t: number, axis: number, shift: number) => {
    glide(fieldPan.pan, shift * axis * (seat ? 0.19 : 0.37), t, 0.081);
  };
  return { update, orient, fieldPosition };
}
