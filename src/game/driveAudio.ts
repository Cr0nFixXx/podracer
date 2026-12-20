import { AudioKit, filter, gain, glide, harmonics, stereo } from './audioKit';
import { bankPower, exhaustNote, unit, type DriveVoice } from './soundDesign';

/** The same instruments are used on the test stand and by the player's pod. */
export interface MotorState {
  hpL: number; hpR: number; heat: number; steer: number;
  dead: number; repairing: boolean; overheat: boolean; airbraking: boolean;
  grounded: boolean; zeroG: boolean;
}
export const IDLE: MotorState = {
  hpL: 100, hpR: 100, heat: 0, steer: 0, dead: 0, repairing: false,
  overheat: false, airbraking: false, grounded: true, zeroG: false,
};

export function makeDrive(kit: AudioKit, out: AudioNode, voice: DriveVoice, seat = 0) {
  const { ctx } = kit, { pulse, field, whistle, blades, spread, spool } = voice;
  const boostRange = 273 + field * 122 + blades * 8;
  const wave = harmonics(ctx, 1, 0.15 + pulse * 0.56, 0.36 - field * 0.27, 0.19 * whistle,
    0.23 * pulse, 0.1 * field, 0.129 * whistle, 0.065 * pulse, 0.072 * whistle, 0, 0.034 * pulse);
  const drive = gain(ctx, out);
  const banks = [-1, 1].map(side => {
    const pan = stereo(ctx, drive), body = gain(ctx, pan, 1);
    const chamber = filter(ctx, body, 'lowpass', 360, 1.6 + 1.1 * pulse);
    const shaft = kit.motor(chamber, wave, voice.idle);
    const intake = kit.wash(body, 570, 0.7);
    const vane = kit.motor(body, 'sine', 380);
    const rattle = kit.wash(body, 1450, 1.75);
    // Audio-rate amplitude modulation keeps the bank's firing order even at low FPS.
    const piston = kit.motor(body.gain, 'sine', 8);
    const wobble = kit.motor(shaft.hz, 'sine', 2.1 + side * 0.28);
    return { side, pan, chamber, shaft, intake, vane, rattle, piston, wobble };
  });
  const core = kit.motor(drive, 'sine');
  const coils = kit.motor(drive, harmonics(ctx, 1, 0.24, 0.11, 0, 0.04), 135);
  const induction = kit.motor(coils.hz, 'sine', 90);
  const flame = kit.wash(drive, 450, 0.47), turbine = kit.motor(drive, 'triangle', 700);
  const cooling = kit.wash(drive, 1820, 0.65), brake = kit.wash(drive, 790, 1.8);
  const servo = kit.motor(drive, 'triangle', 270);
  kit.motor(servo.hz, 'sine', 5.6, 24);

  return (t: number, speed: number, throttle: number, boost: number, p = IDLE, axis = -1, own = true) => {
    const live = own && p.dead <= 0, temp = unit(p.heat), travel = unit(speed / 147);
    const load = p.overheat ? 0 : unit(throttle) * (p.repairing ? 0.26 : 1);
    const power = p.overheat || p.repairing ? 0 : unit(boost);
    const note = exhaustNote(voice, speed, load, power) * (p.overheat ? 0.53 : 1);
    const left = bankPower(p.hpL), right = bankPower(p.hpR), hp = (left + right) * 0.5;
    glide(drive.gain, live ? 1 : 0, t, live ? 0.075 : 0.023);
    for (const b of banks) {
      const health = b.side < 0 ? left : right, wear = 1 - health;
      const bias = b.side * (spread + p.steer * travel * 0.027);
      const hz = note * (1 + bias) * (1 - 0.19 * wear);
      const force = health * (p.overheat ? 0.34 : 1);
      glide(b.pan.pan, seat * 0.28 + b.side * axis * (seat ? 0.28 : 0.51), t);
      glide(b.shaft.hz, hz, t, spool);
      glide(b.shaft.level, (0.073 + load * 0.072 + power * 0.029) * force, t);
      glide(b.chamber.frequency, 240 + hz * (2.6 + load * 4.2) + power * 745, t, spool);
      glide(b.piston.hz, hz * (0.091 + pulse * 0.062), t, spool);
      glide(b.piston.level, 0.043 + pulse * 0.25 + wear * 0.41, t);
      glide(b.wobble.level, 0.45 + 0.54 * load + 11 * wear, t);
      glide(b.rattle.level, wear * (0.04 + load * 0.18) * health, t);
      glide(b.intake.hz, 246 + hz * (2.9 + whistle * 1.8) + load * 420, t);
      glide(b.intake.level, (0.025 + load * 0.099 + power * 0.066) * force, t);
      glide(b.vane.hz, 165 + hz * (2 + 0.205 * blades), t, spool * 1.35);
      glide(b.vane.level, force * whistle * (0.0041 + load * 0.011 + power * 0.006), t);
    }
    glide(core.hz, Math.max(35, note * 0.54), t, spool);
    glide(core.level, hp * (0.048 + pulse * 0.046 + power * 0.058), t);
    // Light field modulation at idle, denser sidebands as nozzle pressure builds.
    glide(coils.hz, (1.49 + field * 0.45) * note, t, spool);
    glide(coils.level, hp * (0.005 + field * 0.036 + power * 0.019), t);
    glide(induction.hz, note * 0.71, t, spool);
    glide(induction.level, (22 + power * 83 + temp * 21) * field, t);
    glide(flame.level, power * 0.256, t, 0.046);
    glide(flame.hz, 410 + 750 * power + speed * 3.7, t);
    glide(turbine.level, power * 0.023, t);
    glide(turbine.hz, 430 + power * 580 + boostRange * travel, t, 0.11);
    glide(brake.level, p.airbraking ? 0.207 * travel : 0, t, 0.043);
    glide(brake.hz, 530 + travel * 1520, t);
    glide(cooling.level, p.overheat ? 0.235 : p.repairing ? 0.101 : 0, t, 0.09);
    glide(servo.level, p.repairing ? 0.047 : 0, t);
    glide(servo.hz, 182 + 118 * hp, t);
  };
}