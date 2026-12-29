// Cinder CX-32, 3C-4a: der Servo am Segmentring. Baustein, NOCH NICHT IM SPIEL: den Einbau macht 3C-4b (ein Winkel je Segment statt ein Winkel je Bank).
// Reines Modul wie podSegRing.ts: kein three, kein Browsercode. Die Node-Pruefung (tools/ci/podsRingServo.ts) laedt es genauso wie das Spiel.
//
// Ausgangslage: `FlapServos` (rotor.ts) kennt nur `left` und `right`, EINEN Winkel je Bank (`angle(side)`, hoechstens 1,05 * 1,06). Alle vier Segmente einer Bank
// oeffnen daher gleich. Der Plan (PLAN.PART3.md 3C Punkt 4) verlangt: innen und aussen getrennt beim Lenken, oben und unten versetzt.
// Dieses Modul nimmt den Bankwinkel und verteilt ihn auf die vier Segmente. Die Fahrwirkung bleibt: `flapTarget` und `FlapServos` bestimmen weiter, wie weit
// eine Bank oeffnet (abDecel und turn lesen sie). Hier entsteht nur das Bild der vier Segmente, nicht die Kraft.
//
// Regel 1, innen / aussen (Lenken): Die Bank auf der Kurveninnenseite oeffnet (`ringInside`, dieselbe Zahl wie `inside` in `flapTarget`). Auf dieser Bank
//   oeffnen die Segmente, die zur Fahrzeugmitte schauen, um bis zu RING_SPLIT mehr, die abgewandten um ebensoviel weniger. Zwei Segmente je Seite: der Mittelwert
//   ueber die vier Segmente bleibt 1. Bremsen oeffnet alle vier fast gleich (RING_BRAKE_FADE nimmt der Spreizung den Anteil bei voller Bremse).
// Regel 2, oben / unten (Federung): Das obere Paar folgt dem Bankwinkel sofort, das untere mit der Zeitkonstante RING_LAG_BOTTOM (Entwurf 25 ms). Beim schnellen
//   Oeffnen und Schliessen laeuft der Ring von oben nach unten durch. Geschlossen bleibt geschlossen: Null bleibt Null.
// Anschlag: Die Hardware (podRingHw.ts, Metadaten `aMax`) ist nur bis RING_GAIN * RING_SERVO_MAX nachgerechnet. Ein Faktor ueber 1 klemmt daher an RING_SERVO_MAX.
//
// Winkel der Segmente wie `RING.centers`: Grad ab +y nach +x. `side` wie `FlapServos.angle`: kleiner 0 = linke Bank (x < 0), sonst rechte Bank.
import { RING } from './podSegRing';

export const RING_SEGS = RING.centers.length;
/** Groesster Servo-Winkel, `FlapServos.angle`: 1,05 * Anschlag 1,06. Die Hardware ist bis RING_GAIN * RING_SERVO_MAX geprueft (Test gegen `ringHwMeta().aMax`). */
export const RING_SERVO_MAX = 1.05 * 1.06;
/** Spreizung innen / aussen bei voller Kurveninnenlage ohne Bremse: zur Mitte schauende Segmente +15 %, abgewandte -15 %. */
export const RING_SPLIT = 0.15;
/** Anteil der Spreizung, den volle Bremse nimmt (Rest 30 %). */
export const RING_BRAKE_FADE = 0.7;
/** Zeitkonstante (s) des unteren Segmentpaars. Das obere Paar folgt ohne Verzug. */
export const RING_LAG_BOTTOM = 0.025;
/** Groesster Schritt (s), wie `FlapServos.step`. */
export const RING_DT_MAX = 0.1;
/** Unter diesem Abstand (Servo-Einheiten, 1e-12 mal RING_GAIN rad) rastet das untere Paar exakt ein: Null bleibt Null, auch am Ende des Ausklingens. */
export const RING_SNAP = 1e-12;

const clamp01 = (v: number) => (v > 0 ? (v > 1 ? 1 : v) : 0); // -0 und NaN werden 0
const rad = (deg: number) => (deg * Math.PI) / 180;
const seg = (k: number): number => {
  if (!Number.isInteger(k) || k < 0 || k >= RING_SEGS) throw new RangeError(`ring segment ${k} (0..${RING_SEGS - 1})`);
  return rad(RING.centers[k]);
};

/** Index des Segments, dessen Mitte dem Winkel (Bogenmass, ab +y nach +x, wie `ringAngle` in podRing.ts) am naechsten liegt. Jeder Winkel ist erlaubt. */
export function ringSegIndex(angle: number): number {
  let best = 0, bd = Infinity;
  for (let k = 0; k < RING_SEGS; k++) {
    const c = seg(k), d = Math.abs(Math.atan2(Math.sin(angle - c), Math.cos(angle - c)));
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

/** Das Segment schaut zur Fahrzeugmitte (linke Bank: nach +x, rechte Bank: nach -x). */
export function ringSegFacesCenter(k: number, side: number): boolean {
  return -(side < 0 ? -1 : 1) * Math.sin(seg(k)) > 0;
}

/** Das Segment gehoert zum oberen Paar (nach +y). */
export function ringSegIsTop(k: number): boolean {
  return Math.cos(seg(k)) > 0;
}

/** Zeitkonstante des Segments in s (0 = folgt sofort). */
export function ringSegLag(k: number): number {
  return ringSegIsTop(k) ? 0 : RING_LAG_BOTTOM;
}

/** Wie weit die Bank wegen der Lenkung oeffnet, 0 bis 1: dieselbe Rechnung wie `inside` in `flapTarget` (rotor.ts), Vorzeichen im Test daran festgemacht. */
export function ringInside(side: number, steering: number): number {
  return clamp01(-(side < 0 ? -1 : 1) * steering);
}

/** Faktor um 1 fuer das Segment k der Bank `side`. `demand` ist die Bremsanforderung 0 bis 1 (Luftbremse oder Bremse). Mittel ueber die vier Segmente: immer 1. */
export function ringSegMult(k: number, side: number, steering: number, demand: number): number {
  const split = RING_SPLIT * ringInside(side, steering) * (1 - RING_BRAKE_FADE * clamp01(demand));
  return 1 + (ringSegFacesCenter(k, side) ? split : -split);
}

/** Zielwinkel des Segments k in Servo-Einheiten (wie `FlapServos.angle`, mal RING_GAIN gibt das Bogenmass). Null bleibt Null, nie ueber RING_SERVO_MAX. */
export function ringSegTarget(k: number, side: number, bankAngle: number, steering: number, demand: number): number {
  const a = bankAngle > 0 ? bankAngle : 0;
  return Math.min(a * ringSegMult(k, side, steering, demand), RING_SERVO_MAX);
}

/** Die vier Segmente einer Bank. Ein Objekt je Bank. */
export class RingSegServo {
  /** Winkel je Segment, Servo-Einheiten. */
  readonly a: number[] = new Array(RING_SEGS).fill(0);

  constructor(readonly side: number) {}

  reset() { this.a.fill(0); }

  /** Winkelversatz je Segment gegen den Bankwinkel (`a[k] - bankAngle`), fuer den Shader der Hardware (3C-4b): `theta = signedGain * (flapAngle + versatz[k])`,
   *  `flapAngle` ist der Bankwinkel. Ein Versatz statt eines Faktors: das untere Paar klingt nach dem Schliessen noch ab, wenn der Bankwinkel schon 0 ist. */
  offsets(bankAngle: number, out: { set(x: number, y: number, z: number, w: number): unknown }): void {
    out.set(this.a[0] - bankAngle, this.a[1] - bankAngle, this.a[2] - bankAngle, this.a[3] - bankAngle);
  }

  /** `dt` in s (hoechstens RING_DT_MAX, nicht positiv: das untere Paar bleibt stehen), `bankAngle` = `FlapServos.angle(side)`. */
  step(dt: number, bankAngle: number, steering: number, demand: number): readonly number[] {
    const h = dt > 0 ? Math.min(dt, RING_DT_MAX) : 0;
    for (let k = 0; k < RING_SEGS; k++) {
      const target = ringSegTarget(k, this.side, bankAngle, steering, demand), tau = ringSegLag(k);
      if (tau <= 0) this.a[k] = target;
      else {
        const d = target - this.a[k];
        this.a[k] = Math.abs(d) < RING_SNAP ? target : this.a[k] + d * (1 - Math.exp(-h / tau));
      }
    }
    return this.a;
  }
}
