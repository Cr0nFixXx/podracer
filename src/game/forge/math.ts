// Kleine Zahlenhelfer der Pod-Schmiede. Bewusst ohne Abhängigkeit, damit die Schmiede in der Node-Prüfung läuft.
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Weicher Übergang 0..1 zwischen a und b (Hermite). */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
