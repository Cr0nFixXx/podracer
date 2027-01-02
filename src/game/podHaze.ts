// 3D-3-1: das Hitzeflimmern als Volumen um den Strahl: Zahlen und CPU-Zwilling. Reines Modul: kein three, kein Bild, kein Spielverhalten.
// Plan: docs/verlauf/teil3/3D-3.md (Abschnitt 3D-3-0). Heute rechnet `render/grade.ts` (L110 bis L137) das Flimmern im Bildschirmraum ohne Tiefentest, gespeist von `Game.ts` (`emitPod`).
// Hier stehen dieselben Zahlen an EINEM Ort (das Aussehen bleibt, Abnahme A3) und die neue Rechnung: der Sehstrahl eines Pixels gegen die Achsenstrecke der Heissluft
// (im Weltraum), dazu das Tiefentor: nur was HINTER der Heissluft liegt, wird verzerrt (ein Koerper davor nicht). `render/heat.ts` (3D-3-2) baut dieselbe Formel als Shader.

/** Alle Zahlen des Flimmerns. Die ersten Bloecke sind die von heute (Game.ts `emitPod`, grade.ts), `gate` und die Tiefe sind neu. */
export const HAZE = Object.freeze({
  /** Slots (Spielerpod 6, zwei Gegner je 2), wie heute */
  slots: 10,
  /** Radius der Heissluft am Austritt (m) und Zuschlag je Boost: 0,72 + 0,22 boost */
  radius: 0.72, radiusBoost: 0.22,
  /** Laenge der Achse (m): 2,8 + (1,86 boost + 1 throttle) load */
  lenBase: 2.8, lenBoost: 1.86, lenThrottle: 1,
  /** Gewicht des Pods: min(cap, 0,22 + 0,56 throttle + 0,51 boost + 0,23 heat) (1 - 0,14 min(1, speed / 125)) scale */
  gainBase: 0.22, gainThrottle: 0.56, gainBoost: 0.51, gainHeat: 0.23, gainCap: 1.21, speedK: 0.14, speedRef: 125,
  /** Reichweite je Pod (m): Spieler 55, Gegner 82; Abnahme ab 0,57 der Reichweite; Gegner-Faktoren 0,92 und 0,85 */
  reachHero: 55, reachRival: 82, fadeFrom: 0.57, scaleRival1: 0.92, scaleRival2: 0.85,
  /** Form: wirksame Breite waechst zum Ende (R(u) = R0 / (1 - widen u)), Gewicht faellt (1 - fadeEnd u), Querprofil 1 - smoothstep(edgeFrom, edgeTo, q^2) */
  widen: 0.32, fadeEnd: 0.53, edgeFrom: 0.04, edgeTo: 2.55,
  /** NEU: weiche Tiefenkante in Radien der Heissluft; Summe aller Slots geklemmt wie heute */
  gate: 0.5, maxSum: 1.18,
});

const fin = (x: number) => (x === x && x !== Infinity && x !== -Infinity ? x : 0);
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(fin(x), a), b);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** Laenge der Heissluft-Achse (m) bei Schub `throttle`, Boost `boost` (je 0 ... 1,35) und Last `load` der Triebwerksbank (0 ... 1). */
export function hazeLen(throttle: number, boost: number, load: number): number {
  return HAZE.lenBase + (HAZE.lenBoost * clamp(boost, 0, 1.35) + HAZE.lenThrottle * clamp(throttle, 0, 1.35)) * clamp(load, 0, 1);
}

/** Radius der Heissluft am Austritt (m). */
export function hazeRadius(boost: number): number { return HAZE.radius + HAZE.radiusBoost * clamp(boost, 0, 1.35); }

/** Gewicht eines Pods vor Last und Entfernung: Schub, Boost und Hitze treiben es, die Fahrt dämpft es leicht; `scale` 1 fuer den Spieler, weniger fuer Gegner. */
export function hazeGain(throttle: number, boost: number, heat: number, speed: number, scale: number): number {
  const drive = Math.min(HAZE.gainCap, HAZE.gainBase + HAZE.gainThrottle * clamp(throttle, 0, 1.35) + HAZE.gainBoost * clamp(boost, 0, 1.35) + HAZE.gainHeat * clamp(heat, 0, 1.35));
  return drive * (1 - HAZE.speedK * Math.min(1, clamp(speed, 0, 1e9) / HAZE.speedRef)) * clamp(scale, 0, 2);
}

/** Entfernungsfaktor: 1 bis 0,57 der Reichweite, dann weich auf 0. Eine Reichweite ohne Laenge gibt 0. */
export function hazeFade(dist: number, reach: number): number {
  if (!(reach > 0) || reach === Infinity) return 0;
  return 1 - smooth(HAZE.fadeFrom * reach, reach, Math.max(0, fin(dist)));
}

/** Gewicht eines Slots: min(cap, Gewicht des Pods mal Last) mal Entfernungsfaktor. */
export function hazeSlotWeight(gain: number, load: number, fade: number): number {
  return Math.min(HAZE.gainCap, fin(gain) * clamp(load, 0, 1)) * clamp(fade, 0, 1);
}

/** Was ein Triebwerk an die Slots meldet (3D-3-3a): Laenge und Radius der Heissluft und das Gewicht des Slots. */
export interface HazeFeed { len: number; radius: number; w: number }
export const newHazeFeed = (): HazeFeed => ({ len: 0, radius: 0, w: 0 });

/**
 * 3D-3-3a: die Speisung eines Triebwerks aus den Bausteinen von oben, dieselben Formeln wie der alte Pfad (`Game.ts` `emitPod`), ohne Speicheranforderung (`out` wird beschrieben).
 * `hero` (der Spieler): Faktor 1 und Reichweite 55 m; ein Gegner: Faktor 0,885 (Mittel aus 0,92 und 0,85, der alte Pfad gibt dem naechsten 0,92 und dem zweiten 0,85, hier bekommt
 * jeder nach Abstand einen Slot) und Reichweite 82 m. `dist` = Abstand des Austritts zur Kamera, `load` = Last der Triebwerksbank, `speed` = Fahrt (m/s, waagerecht).
 * Ein Abstand, der keine Zahl, negativ oder unendlich ist, ergibt Gewicht 0 (`hazeFade` selbst wuerde ihn als 0 m lesen, also als Fade 1: hier nicht; `HeatField.put` weist ihn ohnehin ab).
 */
export function hazeFeed(throttle: number, boost: number, heat: number, speed: number, load: number, dist: number, hero: boolean, out: HazeFeed = newHazeFeed()): HazeFeed {
  const scale = hero ? 1 : (HAZE.scaleRival1 + HAZE.scaleRival2) / 2;
  const reach = hero ? HAZE.reachHero : HAZE.reachRival;
  out.len = hazeLen(throttle, boost, load);
  out.radius = hazeRadius(boost);
  out.w = hazeSlotWeight(hazeGain(throttle, boost, heat, speed, scale), load, dist >= 0 && dist < Infinity ? hazeFade(dist, reach) : 0);
  return out;
}

/** Querprofil: 1 in der Mitte, 0 ab `edgeTo`, `q2` = (Abstand zur Achse / wirksamer Radius) zum Quadrat. */
export function hazeProfile(q2: number): number { return 1 - smooth(HAZE.edgeFrom, HAZE.edgeTo, Math.max(0, fin(q2))); }

/**
 * Tiefentor: 1, wenn die Heissluft VOR der Flaeche liegt (das Licht der Flaeche geht durch sie hindurch), 0, wenn die Flaeche davor steht. `sceneT` = Abstand der Flaeche
 * entlang des Sehstrahls, `t` = Abstand des naechsten Punkts der Heissluft, `radius` = Radius der Heissluft (die weiche Kante ist `gate` Radien breit, in der Mitte 0,5).
 * Kein Tiefenwert (Himmel: Unendlich) oder NaN: 1, also der alte Anblick. Eine Flaeche bei minus Unendlich: 0.
 */
export function hazeGate(sceneT: number, t: number, radius: number): number {
  if (sceneT !== sceneT || sceneT === Infinity) return 1;
  if (sceneT === -Infinity) return 0;
  const g = HAZE.gate * Math.max(0, fin(radius));
  if (!(g > 0)) return fin(t) < sceneT ? 1 : 0;
  return 1 - smooth(sceneT - g, sceneT + g, fin(t));
}

/** Eine Heissluft-Achse in Weltkoordinaten: Austritt `o`, Richtung `a` (Einheitslaenge, vom Austritt weg), Laenge, Radius am Austritt, Gewicht, Abstand zur Kamera. */
export interface HazeSlot { ox: number; oy: number; oz: number; ax: number; ay: number; az: number; len: number; radius: number; w: number; dist: number }
export const newHazeSlot = (): HazeSlot => ({ ox: 0, oy: 0, oz: 0, ax: 0, ay: 0, az: -1, len: 0, radius: 0, w: 0, dist: Infinity });

/**
 * CPU-Zwilling des Shaders (`render/heat.ts`): Beitrag eines Slots fuer den Sehstrahl von `c` in Richtung `d` (Einheitslaenge) bei Flaechenabstand `sceneT`.
 * Naechster Punkt zwischen Sehstrahl und Achsenstrecke (erst die Strecke klemmen, dann den Strahl ab 0, dann die Strecke noch einmal), Profil im Abstand zur Achse,
 * Abfall zum Ende, Tiefentor am Strahlpunkt. Schlechte Eingaben (NaN, keine Laenge, kein Radius, kein Gewicht) geben genau 0.
 */
export function hazeAt(s: HazeSlot, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number, sceneT: number): number {
  const len = fin(s.len), radius = fin(s.radius), w = fin(s.w);
  if (!(len > 0) || !(radius > 0) || !(w > 0)) return 0;
  const wx = cx - s.ox, wy = cy - s.oy, wz = cz - s.oz;
  const b = dx * s.ax + dy * s.ay + dz * s.az, d = dx * wx + dy * wy + dz * wz, e = s.ax * wx + s.ay * wy + s.az * wz;
  const den = 1 - b * b;
  let z = den > 1e-9 ? (e - b * d) / den : e;
  z = Math.min(Math.max(z, 0), len);
  const t = Math.max(0, b * z - d);
  z = Math.min(Math.max(e + b * t, 0), len);
  const rx = cx + dx * t - (s.ox + s.ax * z), ry = cy + dy * t - (s.oy + s.ay * z), rz = cz + dz * t - (s.oz + s.az * z);
  const u = z / len, q = Math.sqrt(rx * rx + ry * ry + rz * rz) * (1 - HAZE.widen * u) / radius;
  const v = w * hazeProfile(q * q) * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);
  return v > 0 ? v : 0;
}

/** Summe der ersten `n` Slots, auf `maxSum` geklemmt, mal die Staerke (`gfx.heatHaze`, geglättet). Staerke 0 gibt genau 0. */
export function hazeSum(slots: HazeSlot[], n: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number, sceneT: number, strength: number): number {
  let sum = 0;
  for (let i = 0; i < n && i < slots.length; i++) sum += hazeAt(slots[i], cx, cy, cz, dx, dy, dz, sceneT);
  return Math.min(sum, HAZE.maxSum) * Math.max(0, fin(strength));
}

/**
 * Die zehn Slots eines Bildes: jedes Triebwerk meldet sich mit `claim(stamp, dist)` (Abstand zur Kamera) und schreibt seine Werte in den zurueckgegebenen Slot.
 * Ein neuer `stamp` (die Spielzeit des Bildes) setzt die Belegung zurueck; sind alle zehn belegt, verdraengt ein naeherer Kandidat den fernsten, ein fernerer (oder
 * gleich ferner) wird abgewiesen (`null`). Ein Abstand, der keine Zahl ist, wird abgewiesen. Ohne Speicheranforderung je Bild.
 */
export class HazeSlots {
  readonly slots: HazeSlot[] = Array.from({ length: HAZE.slots }, newHazeSlot);
  n = 0;
  private stamp = NaN;
  claim(stamp: number, dist: number): HazeSlot | null {
    if (stamp !== this.stamp) { this.stamp = stamp; this.n = 0; }
    if (!(dist >= 0) || dist === Infinity) return null;
    if (this.n < this.slots.length) { const s = this.slots[this.n++]; s.dist = dist; return s; }
    let far = 0;
    for (let i = 1; i < this.slots.length; i++) if (this.slots[i].dist > this.slots[far].dist) far = i;
    if (dist >= this.slots[far].dist) return null;
    const s = this.slots[far]; s.dist = dist; return s;
  }
}
